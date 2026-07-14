package saazvat.com.web_api.service.pdf;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.transaction.Transactional;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;
import saazvat.com.web_api.dto.pdf.SchemaResponse;
import saazvat.com.web_api.dto.pdf.WebhookPayload;
import saazvat.com.web_api.model.pdf.ExtractionRun;
import saazvat.com.web_api.model.pdf.FieldSchema;
import saazvat.com.web_api.model.pdf.PdfDocument;
import saazvat.com.web_api.model.pdf.DocTemplate;
import saazvat.com.web_api.model.pdf.enums.DocumentStatus;
import saazvat.com.web_api.repository.pdf.ExtractionRunRepository;
import saazvat.com.web_api.repository.pdf.FieldSchemaRepository;
import saazvat.com.web_api.repository.pdf.PdfDocumentRepository;
import saazvat.com.web_api.repository.pdf.PdfPageRepository;
import saazvat.com.web_api.repository.pdf.SectionRepository;
import saazvat.com.web_api.repository.pdf.TableDataRepository;
import saazvat.com.web_api.repository.pdf.ExtractedFieldRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
public class PdfExtractionServiceImpl implements PdfExtractionService {

    private static final org.slf4j.Logger logger = org.slf4j.LoggerFactory.getLogger(PdfExtractionServiceImpl.class);

    @Autowired
    private PdfDocumentRepository pdfDocumentRepository;

    @Autowired
    private ExtractionRunRepository extractionRunRepository;

    @Autowired
    private saazvat.com.web_api.service.bom.BomService bomService;

    @Autowired
    private FieldSchemaRepository fieldSchemaRepository;

    @Autowired
    private saazvat.com.web_api.repository.pdf.DocTemplateRepository docTemplateRepository;

    @PersistenceContext
    private EntityManager entityManager;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    @Value("${app.python.service.url:http://localhost:5000}")
    private String pythonServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private static final ScheduledExecutorService scheduler = Executors.newSingleThreadScheduledExecutor();

    @Override
    @Transactional
    public PdfDocument uploadPdf(MultipartFile file) throws Exception {
        return uploadPdfWithTemplate(null, file, null);
    }

    @Override
    @Transactional
    public PdfDocument uploadPdfWithTemplate(String templateId, MultipartFile file, String webhookUrl) throws Exception {
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        String filename = UUID.randomUUID() + "_" + Objects.requireNonNull(file.getOriginalFilename());
        Path filePath = uploadPath.resolve(filename);
        Files.write(filePath, file.getBytes());

        PdfDocument document = new PdfDocument();
        document.setFilename(file.getOriginalFilename());
        document.setStorageKey(filePath.toAbsolutePath().toString());
        document.setFileSizeBytes(file.getSize());
        document.setStatus(DocumentStatus.UPLOADED);
        document.setProcessingStartedAt(LocalDateTime.now());
        if (templateId != null && !templateId.isBlank()) {
            document.setTemplateId(templateId);
        }

        PdfDocument savedDocument = pdfDocumentRepository.save(document);

        // Trigger Python extraction after transaction commits
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            final Long documentId = savedDocument.getId();
            final String storedWebhookUrl = webhookUrl;

            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    scheduler.schedule(() -> {
                        // Reload document in async context to avoid lazy loading issues
                        PdfDocument doc = pdfDocumentRepository.findById(documentId).orElse(null);
                        if (doc != null) {
                            triggerPythonExtraction(doc, storedWebhookUrl);
                        } else {
                            logger.error("Document not found for extraction: {}", documentId);
                        }
                    }, 100, TimeUnit.MILLISECONDS);
                }
            });
        } else {
            scheduler.schedule(() -> triggerPythonExtraction(savedDocument, webhookUrl), 200, TimeUnit.MILLISECONDS);
        }
        return savedDocument;
    }

    private void triggerPythonExtraction(PdfDocument document, String webhookUrl) {
        // Bug #5 fix: Add retry logic with exponential backoff for Python service calls
        int maxRetries = 3;
        int retryDelayMs = 1000; // Start with 1 second
        
        for (int attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                String url = pythonServiceUrl + "/api/upload";
                String webhook = webhookUrl != null ? webhookUrl : "http://localhost:8080/api/pdf/webhook/" + document.getId();

                Path filePath = Paths.get(document.getStorageKey());
                if (!filePath.isAbsolute()) {
                    filePath = filePath.toAbsolutePath();
                }
                
                if (!Files.exists(filePath)) {
                    handleExtractionError(document.getId(), "File not found on disk: " + filePath);
                    return;
                }

                Map<String, Object> body = new HashMap<>();
                body.put("file_path", filePath.toString());
                body.put("webhook_url", webhook);
                body.put("document_id", document.getId());
                // Include template id and schema payload if available
                if (document.getTemplateId() != null && !document.getTemplateId().isBlank()) {
                    body.put("template_id", document.getTemplateId());
                    try {
                        Optional<DocTemplate> tplOpt = Optional.empty();
                        // templateId may be numeric string; try parse
                        try {
                            Long tplId = Long.parseLong(document.getTemplateId());
                            tplOpt = docTemplateRepository.findById(tplId);
                        } catch (NumberFormatException nfe) {
                            // not a numeric id - skip loading schema
                        }
                        if (tplOpt.isPresent()) {
                            DocTemplate tpl = tplOpt.get();
                            if (tpl.getFieldSchema() != null && !tpl.getFieldSchema().isBlank()) {
                                body.put("schema", tpl.getFieldSchema());
                            }
                        }
                    } catch (Exception ex) {
                        logger.warn("Failed to attach template schema for document {}: {}", document.getId(), ex.getMessage());
                    }
                }

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);

                HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
                ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

                if (!response.getStatusCode().is2xxSuccessful()) {
                    throw new RuntimeException("Python service returned: " + response.getStatusCode());
                }
                
                // Success - exit retry loop
                logger.info("Successfully triggered Python extraction for document: {} on attempt {}", document.getId(), attempt);
                return;
                
            } catch (Exception e) {
                if (attempt < maxRetries) {
                    logger.warn("Attempt {}/{} failed for document {}: {}. Retrying in {}ms...", 
                        attempt, maxRetries, document.getId(), e.getMessage(), retryDelayMs);
                    try {
                        Thread.sleep(retryDelayMs);
                        retryDelayMs *= 2; // Exponential backoff: 1s, 2s, 4s
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        handleExtractionError(document.getId(), "Retry interrupted: " + ie.getMessage());
                        return;
                    }
                } else {
                    logger.error("All {} attempts failed for document {}: {}", maxRetries, document.getId(), e.getMessage());
                    handleExtractionError(document.getId(), "Failed to trigger Python extraction after " + maxRetries + " attempts: " + e.getMessage());
                }
            }
        }
    }

    private void handleExtractionError(Long documentId, String errorMsg) {
        PdfDocument document = pdfDocumentRepository.findById(documentId)
                .orElse(null);
        if (document != null) {
            document.setStatus(DocumentStatus.FAILED);
            document.setErrorMessage(errorMsg);
            document.setProcessingCompletedAt(LocalDateTime.now());
            pdfDocumentRepository.save(document);
        } else {
            logger.error("Cannot update error status - document not found: {}", documentId);
        }
    }

    @Override
    @Transactional
    public void processWebhook(Long documentId, WebhookPayload payload) {
        PdfDocument document = pdfDocumentRepository.findById(documentId)
                .orElseThrow(() -> new RuntimeException("Document not found: " + documentId));

        try {
            document.setStatus(DocumentStatus.COMPLETED);
            document.setProcessingCompletedAt(LocalDateTime.now());
            // Persist extracted data snapshot on the document for quick access
            if (payload.getExtractedData() != null) {
                document.setExtractedData(payload.getExtractedData());
            }
            pdfDocumentRepository.save(document);

            ExtractionRun run = new ExtractionRun();
            run.setDocument(document);
            run.setStatus(payload.getStatus());
            run.setErrorMessage(payload.getErrorMessage());

            if (payload.getManifest() != null) {
                run.setPageManifest(payload.getManifest());
            }
            if (payload.getExtractedData() != null) {
                run.setExtractedData(payload.getExtractedData());
            }

            extractionRunRepository.save(run);

        } catch (Exception e) {
            document.setStatus(DocumentStatus.FAILED);
            document.setErrorMessage("Webhook processing failed: " + e.getMessage());
            document.setProcessingCompletedAt(LocalDateTime.now());
            pdfDocumentRepository.save(document);
            throw e;
        }
    }

    @Override
    public List<PdfDocument> getAllDocuments(String templateId) {
        if (templateId != null && !templateId.isEmpty()) {
            return getDocumentsByTemplate(templateId);
        }
        return pdfDocumentRepository.findAll();
    }

    @Override
    public List<PdfDocument> getDocumentsByTemplate(String templateId) {
        return pdfDocumentRepository.findAll().stream()
                .filter(doc -> templateId.equals(doc.getTemplateId()))
                .toList();
    }

    @Override
    public PdfDocument getDocument(Long id) {
        return pdfDocumentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found: " + id));
    }

    @Override
    @Transactional
    public void deleteDocument(Long id) {
        PdfDocument document = getDocument(id);
        
        // Delete from database first to ensure we have a valid transaction
        pdfDocumentRepository.delete(document);
        
        // Then delete the file from disk
        try {
            Files.deleteIfExists(Paths.get(document.getStorageKey()));
        } catch (IOException e) {
            logger.error("Failed to delete file from disk: {}", document.getStorageKey(), e);
            // File deletion failure is non-critical since DB record is already deleted
        }
    }

    @Override
    public SchemaResponse getActiveSchema() {
        List<FieldSchema> activeSchemas = fieldSchemaRepository.findByIsActiveTrue();
        if (activeSchemas.isEmpty()) {
            SchemaResponse defaultSchema = new SchemaResponse();
            return defaultSchema;
        }

        FieldSchema activeSchema = activeSchemas.get(0);
        try {
            String json = activeSchema.getSchemaData();
            SchemaResponse schema = objectMapper.readValue(json, SchemaResponse.class);
            return schema;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to parse schema", e);
        }
    }

    @Override
    @Transactional
    public SchemaResponse updateSchema(SchemaResponse schemaRequest) {
        List<FieldSchema> allSchemas = fieldSchemaRepository.findAll();
        for (FieldSchema fs : allSchemas) {
            fs.setIsActive(false);
            fieldSchemaRepository.save(fs);
        }

        FieldSchema newSchema = new FieldSchema();
        newSchema.setSchemaVersion("v" + System.currentTimeMillis());
        newSchema.setIsActive(true);

        try {
            String json = objectMapper.writeValueAsString(schemaRequest);
            newSchema.setSchemaData(json);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to serialize schema", e);
        }

        fieldSchemaRepository.save(newSchema);
        return schemaRequest;
    }

    public Object getExtractionResults(Long documentId) {
        List<ExtractionRun> runs = extractionRunRepository.findByDocumentIdOrderByRunTimestampDesc(documentId);
        if (runs.isEmpty()) {
            throw new RuntimeException("No extraction results for document: " + documentId);
        }
        ExtractionRun run = runs.get(0);
        
        try {
            return objectMapper.readValue(run.getExtractedData(), Map.class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to parse extraction results", e);
        }
    }

    @Override
    @Transactional
    public PdfDocument reprocessDocument(Long documentId) {
        PdfDocument document = getDocument(documentId);
        document.setStatus(DocumentStatus.PROCESSING);
        document.setProcessingStartedAt(LocalDateTime.now());
        document.setErrorMessage(null);
        pdfDocumentRepository.save(document);

        // Trigger re-extraction
        scheduler.schedule(() -> triggerPythonExtraction(document, null), 100, TimeUnit.MILLISECONDS);
        return document;
    }

    @Override
    @Transactional
    public void approveExtractionResults(Long documentId, Map<String, Object> approvalData) {
        PdfDocument document = getDocument(documentId);
        // Store approval metadata in the document or separate approval table
        // For now, we just mark it as approved in the error message field
        document.setErrorMessage("APPROVED: " + LocalDateTime.now());
        pdfDocumentRepository.save(document);
    }

    @Override
    @Transactional
    public PdfDocument updateDocument(Long documentId, Map<String, Object> updates) {
        PdfDocument document = getDocument(documentId);
        
        if (updates.containsKey("filename")) {
            document.setFilename((String) updates.get("filename"));
        }
        if (updates.containsKey("errorMessage")) {
            document.setErrorMessage((String) updates.get("errorMessage"));
        }
        if (updates.containsKey("status")) {
            document.setStatus(DocumentStatus.valueOf((String) updates.get("status")));
        }
        
        pdfDocumentRepository.save(document);
        return document;
    }

    @Override
    public List<?> getSchemaVersions() {
        List<FieldSchema> allSchemas = fieldSchemaRepository.findAll();
        List<Map<String, Object>> versions = new ArrayList<>();
        
        for (FieldSchema fs : allSchemas) {
            Map<String, Object> version = new HashMap<>();
            version.put("version", fs.getSchemaVersion());
            version.put("isActive", fs.getIsActive());
            versions.add(version);
        }
        
        return versions;
    }

    /**
     * Gracefully shutdown the executor service on application shutdown.
     * Prevents memory leaks and ensures pending tasks are handled.
     */
    @PreDestroy
    public void shutdown() {
        if (scheduler != null && !scheduler.isShutdown()) {
            logger.info("Shutting down PDF extraction scheduler...");
            scheduler.shutdown();
            try {
                // Wait up to 60 seconds for pending tasks to complete
                if (!scheduler.awaitTermination(60, TimeUnit.SECONDS)) {
                    logger.warn("Scheduler did not terminate in 60 seconds, forcing shutdown");
                    scheduler.shutdownNow();
                    if (!scheduler.awaitTermination(10, TimeUnit.SECONDS)) {
                        logger.error("Scheduler did not terminate after forced shutdown");
                    }
                }
            } catch (InterruptedException e) {
                logger.error("Scheduler shutdown interrupted", e);
                scheduler.shutdownNow();
                Thread.currentThread().interrupt();
            }
        }
    }
}

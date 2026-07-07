package saazvat.com.web_api.service.pdf;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;
import saazvat.com.web_api.dto.pdf.ExtractedDataPayload;
import saazvat.com.web_api.dto.pdf.SchemaResponse;
import saazvat.com.web_api.dto.pdf.WebhookPayload;
import saazvat.com.web_api.model.pdf.*;
import saazvat.com.web_api.model.pdf.enums.*;
import saazvat.com.web_api.repository.pdf.*;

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

    @Autowired
    private PdfDocumentRepository pdfDocumentRepository;

    @Autowired
    private PdfPageRepository pdfPageRepository;

    @Autowired
    private ExtractedFieldRepository extractedFieldRepository;

    @Autowired
    private SectionRepository sectionRepository;

    @Autowired
    private TableDataRepository tableDataRepository;

    @Autowired
    private ExtractionRunRepository extractionRunRepository;

    @Autowired
    private FieldSchemaRepository fieldSchemaRepository;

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
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        String filename = UUID.randomUUID() + "_" + Objects.requireNonNull(file.getOriginalFilename());
        Path filePath = uploadPath.resolve(filename);
        Files.write(filePath, file.getBytes());

        PdfDocument document = new PdfDocument();
        document.setFilename(file.getOriginalFilename());
        document.setFilePath(filePath.toAbsolutePath().toString());
        document.setFileSizeBytes(file.getSize());
        document.setStatus(DocumentStatus.PROCESSING);
        document.setProcessingStartedAt(LocalDateTime.now());
        pdfDocumentRepository.save(document);

        // Trigger Python extraction only AFTER transaction commits to avoid race condition
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    scheduler.schedule(() -> triggerPythonExtraction(document), 100, TimeUnit.MILLISECONDS);
                }
            });
        } else {
            // No active transaction, trigger with a short delay
            scheduler.schedule(() -> triggerPythonExtraction(document), 200, TimeUnit.MILLISECONDS);
        }
        return document;
    }

    private void triggerPythonExtraction(PdfDocument document) {
        try {
            String url = pythonServiceUrl + "/api/upload";
            String webhookUrl = "http://localhost:8080/api/pdf/webhook/" + document.getId();

            // Verify file exists and use absolute path
            Path filePath = Paths.get(document.getFilePath());
            if (!filePath.isAbsolute()) {
                filePath = filePath.toAbsolutePath();
            }
            
            if (!Files.exists(filePath)) {
                handleExtractionError(document, "File not found on disk: " + filePath);
                return;
            }

            Map<String, Object> body = new HashMap<>();
            body.put("file_path", filePath.toString());
            body.put("webhook_url", webhookUrl);
            body.put("document_id", document.getId());

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

            if (!response.getStatusCode().is2xxSuccessful()) {
                handleExtractionError(document, "Python service returned: " + response.getStatusCode());
            }
        } catch (Exception e) {
            handleExtractionError(document, "Failed to trigger Python extraction: " + e.getMessage());
        }
    }

    private void handleExtractionError(PdfDocument document, String errorMsg) {
        document.setStatus(DocumentStatus.FAILED);
        document.setErrorMessage(errorMsg);
        document.setProcessingCompletedAt(LocalDateTime.now());
        pdfDocumentRepository.save(document);
    }

    @Override
    @Transactional
    public void processWebhook(Long documentId, WebhookPayload payload) {
        PdfDocument document = pdfDocumentRepository.findById(documentId)
                .orElseThrow(() -> new RuntimeException("Document not found: " + documentId));

        try {
            document.setStatus(DocumentStatus.COMPLETED);
            document.setProcessingCompletedAt(LocalDateTime.now());
            pdfDocumentRepository.save(document);

            ExtractionRun run = new ExtractionRun();
            run.setDocument(document);
            run.setStatus(payload.getStatus());
            run.setErrorMessage(payload.getErrorMessage());

            try {
                if (payload.getManifest() != null) {
                    run.setPageManifest(payload.getManifest());
                }
                if (payload.getExtractedData() != null) {
                    run.setExtractedData(payload.getExtractedData());
                }
            } catch (Exception e) {
                System.err.println("Failed to save payload: " + e.getMessage());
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

    // Note: Structured data parsing skipped for now - raw JSON stored in ExtractionRun
    // You can parse the JSON later for structured queries
    @Transactional
    protected void processExtractedData(PdfDocument document, String extractedDataJson) {
        // Raw JSON is already stored in ExtractionRun
        // For now, we skip parsing to avoid DTO mismatch issues
    }

    @Override
    public List<PdfDocument> getAllDocuments() {
        return pdfDocumentRepository.findAll();
    }

    @Override
    public PdfDocument getDocument(Long id) {
        return pdfDocumentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found: " + id));
    }

    @Override
    public void deleteDocument(Long id) {
        PdfDocument document = pdfDocumentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Document not found: " + id));

        try {
            Files.deleteIfExists(Paths.get(document.getFilePath()));
        } catch (IOException e) {
            System.err.println("Failed to delete file: " + e.getMessage());
        }

        pdfDocumentRepository.delete(document);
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
}
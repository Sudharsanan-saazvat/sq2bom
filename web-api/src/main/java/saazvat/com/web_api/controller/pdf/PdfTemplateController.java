package saazvat.com.web_api.controller.pdf;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import saazvat.com.web_api.dto.pdf.SchemaResponse;
import saazvat.com.web_api.dto.pdf.WebhookPayload;
import saazvat.com.web_api.model.pdf.PdfDocument;
import saazvat.com.web_api.service.pdf.PdfExtractionService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/pdf")
public class PdfTemplateController {

    private static final Logger logger = LoggerFactory.getLogger(PdfTemplateController.class);
    private final PdfExtractionService pdfExtractionService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public PdfTemplateController(PdfExtractionService pdfExtractionService) {
        this.pdfExtractionService = pdfExtractionService;
    }

    // Backwards-compatible: support both POST /upload and POST /upload/{templateId}
    @PostMapping(value = {"/upload", "/upload/{templateId}"}, consumes = {"multipart/form-data"})
    public ResponseEntity<?> uploadPdfWithTemplate(
            @PathVariable(required = false) String templateId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "templateId", required = false) String templateIdForm,
            @RequestParam(value = "webhook_url", required = false) String webhookUrl) {
        // Prefer templateId from form if provided (frontend posts form field), else use path variable
        if ((templateId == null || templateId.isEmpty()) && templateIdForm != null && !templateIdForm.isBlank()) {
            templateId = templateIdForm;
        }
        try {
            // Bug #2 fix: Input validation
            if (file == null || file.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "PDF file is required and cannot be empty"));
            }
            
            if (file.getSize() > 50 * 1024 * 1024) { // 50MB limit
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "File size exceeds maximum limit of 50MB"));
            }
            
            String contentType = file.getContentType();
            if (contentType == null || !contentType.equals("application/pdf")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Invalid file type. Only PDF files are allowed"));
            }
            
            // Validate templateId format (alphanumeric, hyphens, underscores only)
            if (templateId != null && !templateId.matches("^[a-zA-Z0-9_-]+$")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Invalid templateId format. Only alphanumeric characters, hyphens, and underscores allowed"));
            }
            
            // Bug #3 fix: SSRF protection for webhook URL
            if (webhookUrl != null && !webhookUrl.isBlank()) {
                if (!isValidWebhookUrl(webhookUrl)) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body(Map.of("error", "Invalid webhook URL. Only HTTPS URLs are allowed"));
                }
            }
            
            logger.info("Uploading PDF with template: {}", templateId);
            
            PdfDocument document = pdfExtractionService.uploadPdfWithTemplate(templateId, file, webhookUrl);
            
            Map<String, Object> response = new HashMap<>();
            response.put("documentId", document.getId());
            response.put("filename", document.getFilename());
            response.put("fileSizeBytes", document.getFileSizeBytes());
            response.put("status", document.getStatus().name());
            response.put("templateId", templateId);
            response.put("message", "PDF uploaded successfully, processing started");
            
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
            
        } catch (Exception e) {
            logger.error("Failed to upload PDF with template", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Upload failed: " + e.getMessage()));
        }
    }

    @GetMapping("/documents/template/{templateId}")
    public ResponseEntity<List<PdfDocument>> getDocumentsByTemplate(@PathVariable String templateId) {
        try {
            List<PdfDocument> documents = pdfExtractionService.getDocumentsByTemplate(templateId);
            return ResponseEntity.ok(documents);
        } catch (Exception e) {
            logger.error("Failed to fetch documents for template: " + templateId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/documents")
    public ResponseEntity<List<PdfDocument>> getAllDocuments(
            @RequestParam(value = "templateId", required = false) String templateId) {
        try {
            List<PdfDocument> documents = pdfExtractionService.getAllDocuments(templateId);
            return ResponseEntity.ok(documents);
        } catch (Exception e) {
            logger.error("Failed to fetch documents", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/documents/{documentId}")
    public ResponseEntity<PdfDocument> getDocument(@PathVariable Long documentId) {
        try {
            PdfDocument document = pdfExtractionService.getDocument(documentId);
            return ResponseEntity.ok(document);
        } catch (Exception e) {
            logger.error("Failed to fetch document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @GetMapping("/documents/{documentId}/details")
    public ResponseEntity<?> getDocumentDetails(@PathVariable Long documentId) {
        try {
            PdfDocument document = pdfExtractionService.getDocument(documentId);
            return ResponseEntity.ok(document);
        } catch (Exception e) {
            logger.error("Failed to fetch document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @GetMapping("/documents/{documentId}/results")
    public ResponseEntity<?> getExtractionResults(@PathVariable Long documentId) {
        try {
            Object results = pdfExtractionService.getExtractionResults(documentId);
            return ResponseEntity.ok(results);
        } catch (Exception e) {
            logger.error("Failed to fetch extraction results for document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch results: " + e.getMessage()));
        }
    }

    @PostMapping("/extract/{documentId}")
    public ResponseEntity<?> triggerExtraction(@PathVariable Long documentId) {
        try {
            PdfDocument document = pdfExtractionService.reprocessDocument(documentId);
            return ResponseEntity.ok(Map.of(
                "documentId", document.getId(),
                "status", document.getStatus().name(),
                "message", "Extraction restarted"
            ));
        } catch (Exception e) {
            logger.error("Failed to trigger extraction for document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to trigger extraction: " + e.getMessage()));
        }
    }

    @GetMapping("/status/{documentId}")
    public ResponseEntity<?> getExtractionStatus(@PathVariable Long documentId) {
        try {
            PdfDocument document = pdfExtractionService.getDocument(documentId);
            return ResponseEntity.ok(Map.of(
                "documentId", document.getId(),
                "status", document.getStatus().name(),
                "errorMessage", document.getErrorMessage()
            ));
        } catch (Exception e) {
            logger.error("Failed to fetch extraction status for document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Failed to fetch status: " + e.getMessage()));
        }
    }

    @DeleteMapping("/documents/{documentId}")
    public ResponseEntity<?> deleteDocument(@PathVariable Long documentId) {
        try {
            pdfExtractionService.deleteDocument(documentId);
            return ResponseEntity.ok(Map.of("message", "Document deleted successfully"));
        } catch (Exception e) {
            logger.error("Failed to delete document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Delete failed: " + e.getMessage()));
        }
    }

    @PostMapping("/documents/{documentId}/reprocess")
    public ResponseEntity<?> reprocessDocument(@PathVariable Long documentId) {
        try {
            PdfDocument document = pdfExtractionService.reprocessDocument(documentId);
            return ResponseEntity.ok(Map.of(
                "id", document.getId(),
                "status", document.getStatus().name(),
                "message", "Reprocessing started"
            ));
        } catch (Exception e) {
            logger.error("Failed to reprocess document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Reprocess failed: " + e.getMessage()));
        }
    }

    @PostMapping("/documents/{documentId}/approve")
    public ResponseEntity<?> approveExtraction(@PathVariable Long documentId, @RequestBody Map<String, Object> approvalData) {
        try {
            pdfExtractionService.approveExtractionResults(documentId, approvalData);
            return ResponseEntity.ok(Map.of("message", "Extraction results approved"));
        } catch (Exception e) {
            logger.error("Failed to approve extraction for document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Approval failed: " + e.getMessage()));
        }
    }

    @PutMapping("/documents/{documentId}")
    public ResponseEntity<?> updateDocument(@PathVariable Long documentId, @RequestBody Map<String, Object> updates) {
        try {
            PdfDocument document = pdfExtractionService.updateDocument(documentId, updates);
            return ResponseEntity.ok(document);
        } catch (Exception e) {
            logger.error("Failed to update document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Update failed: " + e.getMessage()));
        }
    }

    @GetMapping("/schema")
    public ResponseEntity<?> getActiveSchema() {
        try {
            SchemaResponse schema = pdfExtractionService.getActiveSchema();
            return ResponseEntity.ok(schema);
        } catch (Exception e) {
            logger.error("Failed to fetch schema", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch schema: " + e.getMessage()));
        }
    }

    @PostMapping("/schema")
    public ResponseEntity<?> updateSchema(@RequestBody SchemaResponse schemaRequest) {
        try {
            SchemaResponse schema = pdfExtractionService.updateSchema(schemaRequest);
            return ResponseEntity.ok(Map.of(
                "message", "Schema updated successfully",
                "schema", schema
            ));
        } catch (Exception e) {
            logger.error("Failed to update schema", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Schema update failed: " + e.getMessage()));
        }
    }

    @GetMapping("/schema/versions")
    public ResponseEntity<?> getSchemaVersions() {
        try {
            List<?> versions = pdfExtractionService.getSchemaVersions();
            return ResponseEntity.ok(versions);
        } catch (Exception e) {
            logger.error("Failed to fetch schema versions", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch versions: " + e.getMessage()));
        }
    }
    
    /**
     * Bug #3 fix: Validate webhook URL to prevent SSRF attacks.
     * Only allows HTTPS URLs and blocks internal/private IP ranges.
     */
    private boolean isValidWebhookUrl(String url) {
        if (url == null || url.isBlank()) {
            return false;
        }
        
        try {
            java.net.URI uri = new java.net.URI(url);
            
            // Only allow HTTPS
            if (!"https".equalsIgnoreCase(uri.getScheme())) {
                return false;
            }
            
            // Block private/internal IP ranges
            String host = uri.getHost();
            if (host == null || host.isEmpty()) {
                return false;
            }
            
            // Block localhost and internal hostnames
            if (host.equalsIgnoreCase("localhost") || 
                host.equalsIgnoreCase("127.0.0.1") ||
                host.startsWith("192.168.") ||
                host.startsWith("10.") ||
                host.startsWith("172.16.") ||
                host.endsWith(".local") ||
                host.endsWith(".internal")) {
                return false;
            }
            
            return true;
        } catch (java.net.URISyntaxException e) {
            return false;
        }
    }

}

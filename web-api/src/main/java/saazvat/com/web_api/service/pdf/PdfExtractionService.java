package saazvat.com.web_api.service.pdf;

import org.springframework.web.multipart.MultipartFile;
import saazvat.com.web_api.dto.pdf.SchemaResponse;
import saazvat.com.web_api.dto.pdf.WebhookPayload;
import saazvat.com.web_api.model.pdf.PdfDocument;
import java.util.List;
import java.util.Map;

public interface PdfExtractionService {
    PdfDocument uploadPdf(MultipartFile file) throws Exception;
    PdfDocument uploadPdfWithTemplate(String templateId, MultipartFile file, String webhookUrl) throws Exception;
    List<PdfDocument> getAllDocuments(String templateId);
    List<PdfDocument> getDocumentsByTemplate(String templateId);
    PdfDocument getDocument(Long id);
    void deleteDocument(Long id);
    void processWebhook(Long documentId, WebhookPayload payload);
    SchemaResponse getActiveSchema();
    SchemaResponse updateSchema(SchemaResponse schemaRequest);
    Object getExtractionResults(Long documentId);
    
    // Document operations
    PdfDocument reprocessDocument(Long documentId);
    void approveExtractionResults(Long documentId, Map<String, Object> approvalData);
    PdfDocument updateDocument(Long documentId, Map<String, Object> updates);
    
    // Schema operations
    List<?> getSchemaVersions();
}
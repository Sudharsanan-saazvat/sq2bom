package saazvat.com.web_api.service.pdf;

import org.springframework.web.multipart.MultipartFile;
import saazvat.com.web_api.dto.pdf.SchemaResponse;
import saazvat.com.web_api.dto.pdf.WebhookPayload;
import saazvat.com.web_api.model.pdf.PdfDocument;
import java.util.List;

public interface PdfExtractionService {
    PdfDocument uploadPdf(MultipartFile file) throws Exception;
    List<PdfDocument> getAllDocuments();
    PdfDocument getDocument(Long id);
    void processWebhook(Long documentId, WebhookPayload payload);
    void deleteDocument(Long id);
    SchemaResponse getActiveSchema();
    SchemaResponse updateSchema(SchemaResponse schema);
}
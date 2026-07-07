package saazvat.com.web_api.controller.pdf;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import saazvat.com.web_api.dto.pdf.WebhookPayload;
import saazvat.com.web_api.service.pdf.PdfExtractionService;

@RestController
@RequestMapping("/api/pdf/webhook")
public class WebhookController {

    private static final Logger logger = LoggerFactory.getLogger(WebhookController.class);
    private final PdfExtractionService pdfExtractionService;

    public WebhookController(PdfExtractionService pdfExtractionService) {
        this.pdfExtractionService = pdfExtractionService;
    }

    @PostMapping("/{documentId}")
    public ResponseEntity<String> receiveWebhook(
            @PathVariable Long documentId,
            @RequestBody WebhookPayload payload) {
        
        try {
            logger.info("Received webhook for document: {}, status: {}", documentId, payload.getStatus());
            pdfExtractionService.processWebhook(documentId, payload);
            logger.info("Webhook processed successfully for document: {}", documentId);
            return ResponseEntity.ok("Webhook received");
        } catch (Exception e) {
            logger.error("Failed to process webhook for document: " + documentId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Webhook processing failed: " + e.getMessage());
        }
    }
}

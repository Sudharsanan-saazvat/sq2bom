package saazvat.com.web_api.controller.pdf;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import saazvat.com.web_api.dto.pdf.WebhookPayload;
import saazvat.com.web_api.service.pdf.PdfExtractionService;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import java.io.InputStream;
import java.security.MessageDigest;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

@RestController
@RequestMapping("/api/pdf/webhook")
public class WebhookController {

    private static final Logger logger = LoggerFactory.getLogger(WebhookController.class);
    private final PdfExtractionService pdfExtractionService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${app.webhook.secret:}")
    private String webhookSecret;

    public WebhookController(PdfExtractionService pdfExtractionService) {
        this.pdfExtractionService = pdfExtractionService;
    }

    @PostMapping("/{documentId}")
    public ResponseEntity<String> receiveWebhook(@PathVariable Long documentId, HttpServletRequest request) {
        try {
            // Read raw body bytes
            InputStream is = request.getInputStream();
            byte[] bodyBytes = is.readAllBytes();

            // Verify HMAC signature if configured
            String signatureHeader = request.getHeader("X-Hub-Signature-256");
            if (webhookSecret != null && !webhookSecret.isBlank()) {
                if (signatureHeader == null || signatureHeader.isBlank()) {
                    logger.warn("Missing signature header for webhook document: {}", documentId);
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Missing signature");
                }

                try {
                    String expected = "sha256=" + hmacSha256Hex(webhookSecret, bodyBytes);
                    // constant-time compare
                    if (!MessageDigest.isEqual(expected.getBytes(), signatureHeader.getBytes())) {
                        logger.warn("Invalid webhook signature for document: {}", documentId);
                        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid signature");
                    }
                } catch (Exception ex) {
                    logger.error("Error validating webhook signature", ex);
                    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Signature validation error");
                }
            } else {
                logger.warn("Webhook secret not configured; skipping signature validation");
            }

            // Parse payload
            WebhookPayload payload = objectMapper.readValue(bodyBytes, WebhookPayload.class);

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

    private static String hmacSha256Hex(String secret, byte[] data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec keySpec = new SecretKeySpec(secret.getBytes(), "HmacSHA256");
        mac.init(keySpec);
        byte[] raw = mac.doFinal(data);
        StringBuilder sb = new StringBuilder(raw.length * 2);
        for (byte b : raw) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }
}

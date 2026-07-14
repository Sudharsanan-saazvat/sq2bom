package saazvat.com.web_api.dto.pdf;

import lombok.Data;

@Data
public class WebhookPayload {
    private Long documentId;
    private String manifest;  // Raw JSON string
    private String extractedData;  // Raw JSON string
    private String schemaVersion;
    private String processedAt;
    private String status; // SUCCESS, FAILED
    private String errorMessage;
    private String fieldsSchemaId;  // Bug #8 fix: Track which schema version was used
}

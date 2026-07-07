package saazvat.com.web_api.dto.pdf;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ExtractionRunResponse {
    private Long id;
    private Long documentId;
    private LocalDateTime runTimestamp;
    private String settingsSnapshot;
    private Long fieldsSchemaId;
    private String pageManifest;
    private String extractedData;
    private Double durationSeconds;
    private String status;
    private String errorMessage;
    private LocalDateTime createdAt;
}
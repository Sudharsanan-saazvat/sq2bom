package saazvat.com.web_api.dto.pdf;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ExtractedFieldResponse {
    private Long id;
    private Long pageId;
    private String fieldName;
    private String fieldValue;
    private String source;
    private String confidence;
    private Boolean validationPassed;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
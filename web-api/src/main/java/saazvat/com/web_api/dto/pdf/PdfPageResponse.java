package saazvat.com.web_api.dto.pdf;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class PdfPageResponse {
    private Long id;
    private Integer pageNumber;
    private String classification;
    private Integer wordCount;
    private Integer drawingCount;
    private String classificationMetadata;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
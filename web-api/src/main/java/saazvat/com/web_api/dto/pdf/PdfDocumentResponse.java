package saazvat.com.web_api.dto.pdf;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class PdfDocumentResponse {
    private Long id;
    private String filename;
    private String filePath;
    private Long fileSizeBytes;
    private LocalDateTime uploadTimestamp;
    private Integer totalPages;
    private String status;
    private LocalDateTime processingStartedAt;
    private LocalDateTime processingCompletedAt;
    private String errorMessage;
    private String templateId;
    private String message;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

package saazvat.com.web_api.dto.pdf;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class SectionResponse {
    private Long id;
    private Long pageId;
    private String sectionName;
    private String sectionType;
    private String sectionData;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
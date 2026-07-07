package saazvat.com.web_api.dto.pdf;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class TableDataResponse {
    private Long id;
    private Long pageId;
    private Integer tableIndex;
    private String tableContent;
    private Integer rowCount;
    private Integer colCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
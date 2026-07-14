package saazvat.com.web_api.model.pdf;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "extraction_results")
@Data
@NoArgsConstructor
public class ExtractionResult {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "template_id", nullable = false, length = 100)
    private String templateId;

    @Column(name = "document_id", nullable = false)
    private Long documentId;

    @Column(name = "extraction_data", columnDefinition = "TEXT")
    private String extractionData;

    @Column(name = "overall_confidence")
    private Double overallConfidence;

    @Column(name = "fields_extracted")
    private Integer fieldsExtracted = 0;

    @Column(name = "fields_reviewed")
    private Integer fieldsReviewed = 0;

    @Column(name = "review_status", length = 50)
    private String reviewStatus = "PENDING";

    @Column(name = "reviewed_by", length = 100)
    private String reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "exported_at")
    private LocalDateTime exportedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
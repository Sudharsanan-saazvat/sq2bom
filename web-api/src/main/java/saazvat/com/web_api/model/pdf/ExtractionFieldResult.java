package saazvat.com.web_api.model.pdf;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "extraction_field_results")
@Data
@NoArgsConstructor
public class ExtractionFieldResult {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "extraction_result_id", nullable = false)
    private Long extractionResultId;

    @Column(name = "template_field_id", nullable = false)
    private Long templateFieldId;

    @Column(name = "field_name", length = 255)
    private String fieldName;

    @Column(name = "extracted_value", columnDefinition = "TEXT")
    private String extractedValue;

    @Column(name = "confidence_score")
    private Double confidenceScore;

    @Column(name = "source", length = 50)
    private String source = "DETERMINISTIC";

    @Column(name = "needs_review")
    private Boolean needsReview = false;

    @Column(name = "reviewed_value", columnDefinition = "TEXT")
    private String reviewedValue;

    @Column(name = "reviewed_by", length = 100)
    private String reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
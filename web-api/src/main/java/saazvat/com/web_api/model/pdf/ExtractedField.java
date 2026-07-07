package saazvat.com.web_api.model.pdf;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import saazvat.com.web_api.model.pdf.enums.ConfidenceLevel;
import saazvat.com.web_api.model.pdf.enums.ExtractionSource;
import java.time.LocalDateTime;

@Entity
@Table(name = "extracted_fields")
@Data
@NoArgsConstructor
public class ExtractedField {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonBackReference
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "page_id", nullable = false)
    private PdfPage page;

    @Column(name = "field_name", nullable = false, length = 255)
    private String fieldName;

    @Column(name = "field_value", columnDefinition = "TEXT")
    private String fieldValue;

    @Enumerated(EnumType.STRING)
    @Column(name = "source", length = 50)
    private ExtractionSource source;

    @Enumerated(EnumType.STRING)
    @Column(name = "confidence", length = 50)
    private ConfidenceLevel confidence;

    @Column(name = "validation_passed")
    private Boolean validationPassed;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
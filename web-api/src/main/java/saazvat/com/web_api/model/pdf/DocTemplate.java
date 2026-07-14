package saazvat.com.web_api.model.pdf;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "doc_templates")
@Data
@NoArgsConstructor
public class DocTemplate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "document_type", length = 100)
    private String documentType;

    @Column(name = "version")
    private Integer version = 1;

    @Column(name = "schema_version", length = 100)
    private String schemaVersion;

    @Column(name = "previous_version_id")
    private Long previousVersionId;

    @Column(name = "is_default")
    private Boolean isDefault = false;

    @Column(name = "status", length = 50)
    private String status = "ACTIVE";

    @Column(name = "sample_pdf_id")
    private Long samplePdfId;

    @Column(name = "field_schema", columnDefinition = "TEXT")
    private String fieldSchema;

    @Column(name = "extraction_config", columnDefinition = "TEXT")
    private String extractionConfig;

    @Column(name = "file_name", length = 255)
    private String fileName;

    @Column(name = "created_by", length = 100)
    private String createdBy;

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
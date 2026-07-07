package saazvat.com.web_api.model.pdf;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDateTime;

@Entity
@Table(name = "extraction_runs")
@Data
@NoArgsConstructor
public class ExtractionRun {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonBackReference
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "document_id", nullable = false)
    private PdfDocument document;

    @Column(name = "run_timestamp", nullable = false, updatable = false)
    private LocalDateTime runTimestamp;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "settings_snapshot", columnDefinition = "JSONB")
    private String settingsSnapshot;

    @Column(name = "fields_schema_id")
    private Long fieldsSchemaId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "page_manifest", columnDefinition = "JSONB")
    private String pageManifest;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "extracted_data", columnDefinition = "JSONB")
    private String extractedData;

    @Column(name = "duration_seconds")
    private Double durationSeconds;

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        runTimestamp = LocalDateTime.now();
    }
}
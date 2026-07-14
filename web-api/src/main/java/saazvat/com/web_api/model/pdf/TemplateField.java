package saazvat.com.web_api.model.pdf;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "template_fields")
@Data
@NoArgsConstructor
public class TemplateField {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "template_id", nullable = false)
    private Long templateId;

    @Column(name = "field_name", nullable = false, length = 255)
    private String fieldName;

    @Column(name = "field_label", length = 255)
    private String fieldLabel;

    @Column(name = "field_type", length = 50)
    private String fieldType = "TEXT";

    @Column(name = "page_number", nullable = false)
    private Integer pageNumber;

    @Column(name = "pos_x", nullable = false)
    private Double posX;

    @Column(name = "pos_y", nullable = false)
    private Double posY;

    @Column(name = "width", nullable = false)
    private Double width;

    @Column(name = "height", nullable = false)
    private Double height;

    @Column(name = "pdf_x")
    private Double pdfX;

    @Column(name = "pdf_y")
    private Double pdfY;

    @Column(name = "pdf_width")
    private Double pdfWidth;

    @Column(name = "pdf_height")
    private Double pdfHeight;

    @Column(name = "extracted_key", length = 255)
    private String extractedKey;

    @Column(name = "is_required")
    private Boolean isRequired = false;

    @Column(name = "sort_order")
    private Integer sortOrder = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private java.time.LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = java.time.LocalDateTime.now();
    }
}
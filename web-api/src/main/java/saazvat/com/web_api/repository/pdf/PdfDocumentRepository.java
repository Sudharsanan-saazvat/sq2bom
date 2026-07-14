package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.PdfDocument;
import saazvat.com.web_api.model.pdf.enums.DocumentStatus;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PdfDocumentRepository extends JpaRepository<PdfDocument, Long> {
    List<PdfDocument> findByStatus(DocumentStatus status);
    List<PdfDocument> findByUploadTimestampBetween(LocalDateTime start, LocalDateTime end);
    // Bug #10 fix: Optimize query for fetching documents by template ID
    List<PdfDocument> findByTemplateId(String templateId);
}

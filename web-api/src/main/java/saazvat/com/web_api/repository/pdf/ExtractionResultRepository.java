package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.ExtractionResult;

import java.util.List;

@Repository
public interface ExtractionResultRepository extends JpaRepository<ExtractionResult, Long> {
    List<ExtractionResult> findByDocumentId(Long documentId);
    List<ExtractionResult> findByTemplateId(String templateId);
    ExtractionResult findByDocumentIdAndReviewStatus(Long documentId, String reviewStatus);
}
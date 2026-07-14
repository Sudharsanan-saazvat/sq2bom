package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.ExtractionFieldResult;

import java.util.List;

@Repository
public interface ExtractionFieldResultRepository extends JpaRepository<ExtractionFieldResult, Long> {
    List<ExtractionFieldResult> findByExtractionResultId(Long extractionResultId);
    List<ExtractionFieldResult> findByTemplateFieldId(Long templateFieldId);
}
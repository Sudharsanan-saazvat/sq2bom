package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.ExtractionRun;
import java.util.List;

@Repository
public interface ExtractionRunRepository extends JpaRepository<ExtractionRun, Long> {
    List<ExtractionRun> findByDocumentIdOrderByRunTimestampDesc(Long documentId);
}
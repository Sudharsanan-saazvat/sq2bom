package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.PdfPage;
import java.util.List;

@Repository
public interface PdfPageRepository extends JpaRepository<PdfPage, Long> {
    List<PdfPage> findByDocumentId(Long documentId);
    List<PdfPage> findByDocumentIdAndPageNumber(Long documentId, Integer pageNumber);
}
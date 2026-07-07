package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.ExtractedField;
import java.util.List;

@Repository
public interface ExtractedFieldRepository extends JpaRepository<ExtractedField, Long> {
    List<ExtractedField> findByPageDocumentId(Long documentId);
    List<ExtractedField> findByPageId(Long pageId);
    List<ExtractedField> findByFieldName(String fieldName);
    void deleteByPageId(Long pageId);
}
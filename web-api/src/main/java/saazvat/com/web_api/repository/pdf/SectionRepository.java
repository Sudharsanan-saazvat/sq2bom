package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.Section;
import java.util.List;

@Repository
public interface SectionRepository extends JpaRepository<Section, Long> {
    List<Section> findByPageId(Long pageId);
    void deleteByPageId(Long pageId);
}
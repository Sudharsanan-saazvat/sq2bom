package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.TableData;
import java.util.List;

@Repository
public interface TableDataRepository extends JpaRepository<TableData, Long> {
    List<TableData> findByPageId(Long pageId);
    void deleteByPageId(Long pageId);
}
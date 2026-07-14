package saazvat.com.web_api.repository.bom;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.bom.BomEntry;
import java.util.List;

@Repository
public interface BomEntryRepository extends JpaRepository<BomEntry, Long> {
    List<BomEntry> findByDocumentId(Long documentId);
}

package saazvat.com.web_api.repository.pdf;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.pdf.FieldSchema;
import java.util.List;

@Repository
public interface FieldSchemaRepository extends JpaRepository<FieldSchema, Long> {
    List<FieldSchema> findByIsActiveTrue();
    FieldSchema findBySchemaVersion(String schemaVersion);
}
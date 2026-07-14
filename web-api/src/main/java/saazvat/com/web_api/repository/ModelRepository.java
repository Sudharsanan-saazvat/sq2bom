package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.Model;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ModelRepository extends JpaRepository<Model, UUID> {
    
    // Fetch only active, non-deleted models
    List<Model> findByIsDeletedFalse();
    
    Optional<Model> findByIdAndIsDeletedFalse(UUID id);

    Optional<Model> findByNameIgnoreCaseAndSeriesIdAndIsDeletedFalse(String name, UUID seriesId);
}
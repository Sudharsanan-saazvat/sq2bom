package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CategoryRepository extends JpaRepository<Category, UUID> {

    List<Category> findByIsDeletedFalse();

    Optional<Category> findByIdAndIsDeletedFalse(UUID id);

    // Check duplicate by name on create
    boolean existsByNameIgnoreCaseAndIsDeletedFalse(String name);

    // Check duplicate by name on update (excluding current record ID)
    boolean existsByNameIgnoreCaseAndIsDeletedFalseAndIdNot(String name, UUID id);
}
package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.Size;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SizeRepository extends JpaRepository<Size, UUID> {

    List<Size> findByIsDeletedFalse();
    
    Optional<Size> findByIdAndIsDeletedFalse(UUID id);

    Optional<Size> findByNameIgnoreCaseAndIsDeletedFalse(String name);
}
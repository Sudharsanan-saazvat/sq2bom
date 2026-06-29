package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.MisysPartNumber;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MisysPartNumberRepository extends JpaRepository<MisysPartNumber, UUID> {

    List<MisysPartNumber> findByIsDeletedFalse();

    Optional<MisysPartNumber> findByIdAndIsDeletedFalse(UUID id);

    boolean existsByName(String name);

    boolean existsByPartNumberAndIsDeletedFalse(String partNumber); // ✅

    Optional<MisysPartNumber> findByPartNumberAndIsDeletedFalse(String partNumber); // ✅
}
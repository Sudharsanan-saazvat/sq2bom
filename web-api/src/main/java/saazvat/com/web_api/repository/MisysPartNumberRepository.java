package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.MisysPartNumber;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.transaction.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MisysPartNumberRepository extends JpaRepository<MisysPartNumber, UUID> {

    List<MisysPartNumber> findByDeletedFalse();

    Optional<MisysPartNumber> findByIdAndDeletedFalse(UUID id);

    boolean existsByName(String name);

    boolean existsByPartNumberAndDeletedFalse(String partNumber);

    Optional<MisysPartNumber> findByPartNumberAndDeletedFalse(String partNumber);

    // 1. Direct UPDATE query (Executes ONLY an UPDATE statement)
    @Modifying
    @Transactional
    @Query("UPDATE MisysPartNumber m SET m.name = :name, m.description = :description, m.modifiedOn = :modifiedOn WHERE m.id = :id AND m.isDeleted = false")
    int updatePartDetails(@Param("id") UUID id,
            @Param("name") String name,
            @Param("description") String description,
            @Param("modifiedOn") LocalDateTime modifiedOn);

    // 2. Direct Soft-Delete UPDATE query
    @Modifying
    @Transactional
    @Query("UPDATE MisysPartNumber m SET m.isDeleted = true, m.deletedOn = :deletedOn, m.deletedBy = :deletedBy WHERE m.id = :id")
    int softDeleteById(@Param("id") UUID id,
            @Param("deletedOn") LocalDateTime deletedOn,
            @Param("deletedBy") String deletedBy);
}
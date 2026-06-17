package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.MisysPartSet;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MisysPartSetRepository extends JpaRepository<MisysPartSet, UUID> {

    List<MisysPartSet> findByIsDeletedFalse();

    Optional<MisysPartSet> findByIdAndIsDeletedFalse(UUID id);

    List<MisysPartSet> findByComponentIdAndIsDeletedFalse(UUID componentId);
}
package saazvat.com.web_api.repository;


import org.springframework.data.jpa.repository.JpaRepository;

import saazvat.com.web_api.model.BomConfig;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BomConfigRepository extends JpaRepository<BomConfig, UUID> {

    List<BomConfig> findByIsDeletedFalse();

    Optional<BomConfig> findByIdAndIsDeletedFalse(UUID id);

    List<BomConfig> findByComponentIdAndIsDeletedFalse(UUID componentId);

}
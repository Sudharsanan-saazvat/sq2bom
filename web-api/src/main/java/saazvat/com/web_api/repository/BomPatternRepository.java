package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.BomConfig;
import saazvat.com.web_api.model.BomPattern;
import saazvat.com.web_api.model.MisysPartNumber;
import saazvat.com.web_api.model.UnitFamily;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BomPatternRepository extends JpaRepository<BomPattern, UUID> {

    List<BomPattern> findByIsDeletedFalse();

    Optional<BomPattern> findByIdAndIsDeletedFalse(UUID id);

    List<BomPattern> findByUnitFamilyIdAndIsDeletedFalse(UUID unitFamilyId);

    List<BomPattern> findByBomConfigIdAndIsDeletedFalse(UUID bomConfigId);

    boolean existsByUnitFamilyAndBomConfigAndMisysPartNumberAndIsDeletedFalse(
            UnitFamily unitFamily,
            BomConfig bomConfig,
            MisysPartNumber misysPartNumber);

    // Check duplicate composite relationship on update (excluding current record
    // ID)
    boolean existsByUnitFamilyAndBomConfigAndMisysPartNumberAndIsDeletedFalseAndIdNot(
            UnitFamily unitFamily,
            BomConfig bomConfig,
            MisysPartNumber misysPartNumber,
            UUID id);
}
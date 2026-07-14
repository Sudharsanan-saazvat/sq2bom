package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.UnitFamily;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UnitFamilyRepository extends JpaRepository<UnitFamily, UUID> {

    List<UnitFamily> findByIsDeletedFalse();

    Optional<UnitFamily> findByIdAndIsDeletedFalse(UUID id);

    List<UnitFamily> findByModelIdAndIsDeletedFalse(UUID modelId);

    Optional<UnitFamily> findByModelIdAndSizeIdAndPowerSupplyIdAndIsDeletedFalse(UUID modelId, UUID sizeId, UUID powerSupplyId);
}
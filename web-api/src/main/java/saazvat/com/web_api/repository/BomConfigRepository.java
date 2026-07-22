package saazvat.com.web_api.repository;


import org.springframework.data.jpa.repository.JpaRepository;

import saazvat.com.web_api.enums.Uom;
import saazvat.com.web_api.model.BomConfig;
import saazvat.com.web_api.model.Component;
import saazvat.com.web_api.model.Quantity;
import saazvat.com.web_api.model.Routing;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BomConfigRepository extends JpaRepository<BomConfig, UUID> {

    List<BomConfig> findByIsDeletedFalse();

    Optional<BomConfig> findByIdAndIsDeletedFalse(UUID id);

    List<BomConfig> findByComponentIdAndIsDeletedFalse(UUID componentId);

  // Check duplicate composite relationship on create using Uom Enum
    boolean existsByComponentAndRoutingAndQuantityAndUomAndIsDeletedFalse(
            Component component,
            Routing routing,
            Quantity quantity,
            Uom uom
    );

    // Check duplicate composite relationship on update using Uom Enum (excluding current ID)
    boolean existsByComponentAndRoutingAndQuantityAndUomAndIsDeletedFalseAndIdNot(
            Component component,
            Routing routing,
            Quantity quantity,
            Uom uom,
            UUID id
    );

}
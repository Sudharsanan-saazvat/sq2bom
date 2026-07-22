package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.PowerSupply;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PowerSupplyRepository extends JpaRepository<PowerSupply, UUID> {

    List<PowerSupply> findByIsDeletedFalse();

    Optional<PowerSupply> findByIdAndIsDeletedFalse(UUID id);

    // Check duplicate by name on create
    boolean existsByNameIgnoreCaseAndIsDeletedFalse(String name);

    // Check duplicate by name on update (excluding current record ID)
    boolean existsByNameIgnoreCaseAndIsDeletedFalseAndIdNot(String name, UUID id);
}
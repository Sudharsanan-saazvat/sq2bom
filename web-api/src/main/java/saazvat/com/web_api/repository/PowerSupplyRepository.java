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

    Optional<PowerSupply> findByNameIgnoreCaseAndIsDeletedFalse(String name);
}
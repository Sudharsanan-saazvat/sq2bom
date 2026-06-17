package saazvat.com.web_api.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import saazvat.com.web_api.model.Quantity;

public interface QuantityRepository extends JpaRepository<Quantity, UUID> {

    List<Quantity> findByIsDeletedFalse();

    Optional<Quantity> findByIdAndIsDeletedFalse(UUID id);
}
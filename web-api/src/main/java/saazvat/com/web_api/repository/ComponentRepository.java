package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.Component;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ComponentRepository extends JpaRepository<Component, UUID> {

    List<Component> findByIsDeletedFalse();

    Optional<Component> findByIdAndIsDeletedFalse(UUID id);

    List<Component> findByCategoryIdAndIsDeletedFalse(UUID categoryId);
}
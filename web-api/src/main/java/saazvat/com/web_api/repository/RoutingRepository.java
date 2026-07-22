package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.Routing;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface RoutingRepository extends JpaRepository<Routing, UUID> {

    List<Routing> findByIsDeletedFalse();

    Optional<Routing> findByIdAndIsDeletedFalse(UUID id);

    // Check duplicate by name on create
    boolean existsByNameIgnoreCaseAndIsDeletedFalse(String name);

    // Check duplicate by name on update (excluding current record ID)
    boolean existsByNameIgnoreCaseAndIsDeletedFalseAndIdNot(String name, UUID id);
}
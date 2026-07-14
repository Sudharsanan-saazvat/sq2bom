package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.Series;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SeriesRepository extends JpaRepository<Series, UUID> {

    List<Series> findByIsDeletedFalse();

    Optional<Series> findByIdAndIsDeletedFalse(UUID id);

    Optional<Series> findByNameIgnoreCaseAndIsDeletedFalse(String name);
}
package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.Series;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SeriesRepository extends JpaRepository<Series, UUID> {

    List<Series> findByIsDeletedFalse();

    Optional<Series> findByIdAndIsDeletedFalse(UUID id);

    // Check duplicate by name among active records
    boolean existsByNameIgnoreCaseAndIsDeletedFalse(String name);

    // Check duplicate by abbreviation among active records
    boolean existsByAbbreviationIgnoreCaseAndIsDeletedFalse(String abbreviation);

    // Check duplicate for updates (excluding current record ID)
    boolean existsByNameIgnoreCaseAndIsDeletedFalseAndIdNot(String name, UUID id);

    boolean existsByAbbreviationIgnoreCaseAndIsDeletedFalseAndIdNot(String abbreviation, UUID id);
}
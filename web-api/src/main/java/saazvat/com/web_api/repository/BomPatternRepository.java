package saazvat.com.web_api.repository;

import saazvat.com.web_api.model.BomPattern;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BomPatternRepository extends JpaRepository<BomPattern, UUID> {

    List<BomPattern> findByIsDeletedFalse();

    Optional<BomPattern> findByIdAndIsDeletedFalse(UUID id);

    List<BomPattern> findByUnitFamilyIdAndIsDeletedFalse(UUID unitFamilyId);

    List<BomPattern> findByBomConfigIdAndIsDeletedFalse(UUID bomConfigId);

    @Query(value = """
        SELECT bp.id AS bom_pattern_id, c.name AS component_name,
               cat.name AS category_name, q.name AS quantity_name,
               r.name AS routing_name, mpn.id AS misys_part_id,
               mpn.name AS misys_part_number, mpn.description AS misys_description
        FROM public.bom_patterns bp
        INNER JOIN public.bom_configs bc ON bp.bom_config_id = bc.id
        INNER JOIN public.components c ON bc.component_id = c.id
        LEFT JOIN public.categories cat ON c.category_id = cat.id
        LEFT JOIN public.quantities q ON bc.quantity_id = q.id
        LEFT JOIN public.routings r ON bc.routing_id = r.id
        INNER JOIN public.misys_part_numbers mpn ON bp.misys_part_number_id = mpn.id
        WHERE bp.unit_family_id = :unitFamilyId
          AND bp.is_active = true AND bp.is_deleted = false
    """, nativeQuery = true)
    List<Object[]> findNativeByUnitFamilyId(@Param("unitFamilyId") UUID unitFamilyId);
}
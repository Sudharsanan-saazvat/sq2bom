package saazvat.com.web_api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.NomenclatureRule;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface NomenclatureRuleRepository extends JpaRepository<NomenclatureRule, UUID> {
    
    Optional<NomenclatureRule> findByTargetComponentTypeAndIsActiveTrueAndIsDeletedFalse(String targetComponentType);
}
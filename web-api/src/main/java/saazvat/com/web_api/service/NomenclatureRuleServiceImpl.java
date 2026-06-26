package saazvat.com.web_api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import saazvat.com.web_api.dto.NomenclatureRuleDto;
import saazvat.com.web_api.model.NomenclatureRule;
import saazvat.com.web_api.repository.NomenclatureRuleRepository;


import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NomenclatureRuleServiceImpl implements NomenclatureRuleService {

    private final NomenclatureRuleRepository ruleRepository;

    @Override
    public NomenclatureRuleDto.Response createRule(NomenclatureRuleDto.Request request, String username) {
        ruleRepository.findByTargetComponentTypeAndIsActiveTrueAndIsDeletedFalse(request.getTargetComponentType())
                .ifPresent(rule -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, 
                        "Active formula rule already exists for type: " + request.getTargetComponentType());
                });

        NomenclatureRule newRule = NomenclatureRule.builder()
                .targetComponentType(request.getTargetComponentType().toUpperCase().strip())
                .stringPatternFormula(request.getStringPatternFormula().strip())
                .createdBy(username)
                .build();

        return mapToResponse(ruleRepository.save(newRule));
    }

    @Override
    public NomenclatureRuleDto.Response getRuleByType(String targetComponentType) {
        return mapToResponse(ruleRepository.findByTargetComponentTypeAndIsActiveTrueAndIsDeletedFalse(targetComponentType.toUpperCase().strip())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, 
                    "Nomenclature formula rule not found for type: " + targetComponentType)));
    }

    @Override
    public List<NomenclatureRuleDto.Response> getAllActiveRules() {
        // Assuming your repository or custom JPQL filters out deleted/inactive components
        return ruleRepository.findAll().stream()
                .filter(rule -> rule.isActive() && !rule.isDeleted()).map(this::mapToResponse)
                .toList();
    }

    @Override
    public NomenclatureRuleDto.Response updateRule(UUID id, NomenclatureRuleDto.Request request, String username) {
        NomenclatureRule existingRule = ruleRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rule ID not found."));

        existingRule.setStringPatternFormula(request.getStringPatternFormula().strip());
        existingRule.setModifiedBy(username);
        // modifiedOn is automatically tracked via @PreUpdate hook

        return mapToResponse(ruleRepository.save(existingRule));
    }

    @Override
    public void deleteRule(UUID id, String username) {
        NomenclatureRule existingRule = ruleRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rule ID not found."));

        existingRule.setDeleted(true);
        existingRule.setActive(false);
        existingRule.setDeletedBy(username);
        existingRule.setDeletedOn(LocalDateTime.now());

        ruleRepository.save(existingRule);
    }

    private NomenclatureRuleDto.Response mapToResponse(NomenclatureRule rule) {
    return NomenclatureRuleDto.Response.builder()
            .id(rule.getId())
            .targetComponentType(rule.getTargetComponentType())
            .stringPatternFormula(rule.getStringPatternFormula())
            .isActive(rule.isActive())
            .createdOn(rule.getCreatedOn().toString())
            .createdBy(rule.getCreatedBy())
            .modifiedOn(rule.getModifiedOn().toString())
            .modifiedBy(rule.getModifiedBy())
            .build();
}
}
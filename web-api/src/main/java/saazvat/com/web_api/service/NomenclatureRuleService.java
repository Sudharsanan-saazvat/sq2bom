package saazvat.com.web_api.service;

import saazvat.com.web_api.dto.NomenclatureRuleDto;
import java.util.List;
import java.util.UUID;

public interface NomenclatureRuleService {
    
    // Ensure the return type is NomenclatureRuleDto.Response, not the raw Entity or old Response class
    NomenclatureRuleDto.Response createRule(NomenclatureRuleDto.Request request, String username);
    
    NomenclatureRuleDto.Response getRuleByType(String targetComponentType);
    
    List<NomenclatureRuleDto.Response> getAllActiveRules();
    
    NomenclatureRuleDto.Response updateRule(UUID id, NomenclatureRuleDto.Request request, String username);
    
    void deleteRule(UUID id, String username);
}
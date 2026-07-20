package saazvat.com.web_api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import saazvat.com.web_api.dto.BomCompilationDto;
import saazvat.com.web_api.model.UnitFamily;
import saazvat.com.web_api.repository.BomPatternRepository;
import saazvat.com.web_api.repository.UnitFamilyRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BomCompilationService {

    private final UnitFamilyRepository unitFamilyRepository;
    private final BomPatternRepository bomPatternRepository;
    private final TonnageParser tonnageParser;
    private final VoltageParser voltageParser;
    private final BomRuleFilter bomRuleFilter;

    public BomCompilationDto.Response compile(BomCompilationDto.Request request) {
        // 1. Parse tonnage and voltage
        String tonnageSize = tonnageParser.parse(request.getCoolingCapacity());
        String voltagePhase = voltageParser.parse(request.getMainPower());

        // 2. Find unit family
        Optional<UnitFamily> familyOpt = unitFamilyRepository
                .findBySize_NameAndPowerSupply_Name(tonnageSize, voltagePhase);

        if (familyOpt.isEmpty()) {
            return BomCompilationDto.Response.builder()
                    .status("FAILURE")
                    .message("No matching unit family for Size: '" + tonnageSize
                            + "' and Power: '" + voltagePhase + "'")
                    .build();
        }

        UnitFamily family = familyOpt.get();

        // 3. Fetch all BOM patterns for this unit family
        List<Object[]> rows = bomPatternRepository
                .findNativeByUnitFamilyId(family.getId());

        List<BomCompilationDto.ResponseLine> allItems = new ArrayList<>();
        for (Object[] row : rows) {
            allItems.add(BomCompilationDto.ResponseLine.builder()
                    .bomPatternId(toUUID(row[0]))
                    .componentName((String) row[1])
                    .category((String) row[2])
                    .quantity((String) row[3])
                    .routing((String) row[4])
                    .misysPartId(toUUID(row[5]))
                    .misysPartNumber((String) row[6])
                    .misysDescription((String) row[7])
                    .build());
        }

        // 4. Apply dynamic filter rules
        List<BomCompilationDto.ResponseLine> filtered = bomRuleFilter.filter(request, allItems);

        // 5. Build response
        return BomCompilationDto.Response.builder()
                .status("SUCCESS")
                .unitFamilyContext(BomCompilationDto.UnitFamilyContext.builder()
                        .unitFamilyId(family.getId())
                        .modelName(family.getModel() != null ? family.getModel().getName() : null)
                        .sizeName(family.getSize() != null ? family.getSize().getName() : null)
                        .powerSupplyName(family.getPowerSupply() != null ? family.getPowerSupply().getName() : null)
                        .searchedCriteria(BomCompilationDto.SearchedCriteria.builder()
                                .tonnageSize(tonnageSize)
                                .voltagePhase(voltagePhase)
                                .refrigerant(request.getRefrigerantType())
                                .build())
                        .build())
                .resolvedDatabaseBom(filtered)
                .build();
    }

    private UUID toUUID(Object obj) {
        if (obj instanceof UUID) return (UUID) obj;
        if (obj instanceof String) return UUID.fromString((String) obj);
        return null;
    }
}

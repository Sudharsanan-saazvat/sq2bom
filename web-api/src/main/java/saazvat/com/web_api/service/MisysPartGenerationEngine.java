package saazvat.com.web_api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import saazvat.com.web_api.dto.BomGenerationDto;
import saazvat.com.web_api.model.NomenclatureRule;
import saazvat.com.web_api.repository.MisysPartNumberRepository;
import saazvat.com.web_api.repository.NomenclatureRuleRepository;
import saazvat.com.web_api.service.BomCalculationService;
import saazvat.com.web_api.service.ElectricalSizingService;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MisysPartGenerationEngine {

    private final NomenclatureRuleRepository ruleRepository;
    private final MisysPartNumberRepository inventoryRepository;
    private final BomCalculationService calculationService;
    private final ElectricalSizingService sizingService;

    public List<BomGenerationDto.ResponseLine> processSalesQuoteToBom(BomGenerationDto.Request request) {
        List<BomGenerationDto.ResponseLine> generatedBom = new ArrayList<>();
        int orderQty = request.getOrderQuantity() != null ? request.getOrderQuantity() : 1;

        // 1. Character Normalization Wrapper Logic
        String cleanModel = request.getModelCode().replaceAll("[\\u2013\\u2014]", "-").replaceAll("\\s+", "_").toUpperCase();
        
        // 2. Identify Electrical Baseline Dimensions
        double voltage = cleanModel.endsWith("-4") ? 460.0 : 208.0;
        int phases = 3;

        // 3. Mathematical Sizing Calculator Pipelines (Fuses, Wires, Disconnect Panels)
        if (request.getCompressorRla() != null && request.getCompressorRla() > 0) {
            double mca = calculationService.calculateMca(request.getCompressorRla());
            double mop = calculationService.calculateMop(request.getCompressorRla());

            String wirePart = sizingService.resolveWireSize(mca);
            String discPart = sizingService.resolveDisconnect(mop);

            generatedBom.add(buildLine("Electrical", "Main Power Wire", wirePart, "FT", 15.0 * orderQty));
            generatedBom.add(buildLine("Electrical", "Unit Disconnect Switch", discPart, "EACH", 1.0 * orderQty));
        }

        // 4. Dynamic Token Formula Assembly Loops
        if (request.getCompressorRla() != null) {
            String typeKey = cleanModel.contains("COMPD") ? "COMPRESSOR_DIGITAL" : "COMPRESSOR_STANDARD";
            
            ruleRepository.findByTargetComponentTypeAndIsActiveTrueAndIsDeletedFalse(typeKey).ifPresent(rule -> {
                // Example pattern: COMP[REFRIGERANT]-[SIZE]-[VOLTAGE]-C
                String compiledPart = rule.getStringPatternFormula()
                        .replace("[REFRIGERANT]", "R454B")
                        .replace("[SIZE]", "083K1")
                        .replace("[VOLTAGE]", "4");
                
                generatedBom.add(buildLine("Refrigeration", "Main System Compressor", compiledPart, "EACH", 1.0 * orderQty));
            });
        }

        // Pressure Switches Assembly Logic
        ruleRepository.findByTargetComponentTypeAndIsActiveTrueAndIsDeletedFalse("SWITCH_LOW_PRESSURE").ifPresent(rule -> {
            String compiledPart = rule.getStringPatternFormula()
                    .replace("[CUTOUT]", "090")
                    .replace("[RESET]", "050");
            generatedBom.add(buildLine("Safety Controls", "Low Pressure Switch", compiledPart, "EACH", 1.0 * orderQty));
        });

        // 5. Inclusions / Feature Flags Evaluation
        if (request.getActiveFlags().contains("HUMIDIFIER")) {
            generatedBom.add(buildLine("Accessories", "Electrode Canister Humidifier", "HUM2-U10-440-600/1_ATTCE", "EACH", 1.0 * orderQty));
        }

        // 6. Final Validation Loop against master inventory records
        for (BomGenerationDto.ResponseLine line : generatedBom) {
            if (inventoryRepository.existsByName(line.getPartNumber())) {
                line.setStatus("VERIFIED");
            } else {
                // Fallback exception rule handler: Mark alert instead of throwing database crash
                line.setStatus("UNVERIFIED_INVENTORY_ALERT");
                line.setDescription("PART NOT FOUND IN MISYS DUMP - PLEASE ADD THIS NEW MISYS PART");
            }
        }

        return generatedBom;
    }

    private BomGenerationDto.ResponseLine buildLine(String cat, String name, String part, String uom, double qty) {
        return BomGenerationDto.ResponseLine.builder()
                .category(cat)
                .componentName(name)
                .partNumber(part)
                .quantity(qty)
                .uom(uom)
                .routing("Shop_Floor_Assembly")
                .build();
    }
}
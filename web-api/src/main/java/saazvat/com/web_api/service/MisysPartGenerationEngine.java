package saazvat.com.web_api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import saazvat.com.web_api.dto.BomGenerationDto;
import saazvat.com.web_api.repository.MisysPartNumberRepository;
import saazvat.com.web_api.repository.NomenclatureRuleRepository;

import java.util.ArrayList;
import java.util.Collections;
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
        
        try {
            int orderQty = request.getOrderQuantity() != null ? request.getOrderQuantity() : 1;

            // 1. Normalize model code (handles en-dash, em-dash, multiple spaces)
            String cleanModel = normalizeModelCode(request.getModelCode());

            // 2. Identify voltage
            double voltage = cleanModel.endsWith("-4") || cleanModel.contains("-4-") ? 460.0 : 208.0;
            int phases = 3;

            // 3. Electrical calculations (safe null check)
            if (request.getCompressorRla() != null && request.getCompressorRla() > 0) {
                double mca = calculationService.calculateMca(request.getCompressorRla());
                double mop = calculationService.calculateMop(request.getCompressorRla());

                String wirePart = sizingService.resolveWireSize(mca);
                String discPart = sizingService.resolveDisconnect(mop);

                generatedBom.add(buildLine("Electrical", "Main Power Wire", wirePart, "FT", 15.0 * orderQty));
                generatedBom.add(buildLine("Electrical", "Unit Disconnect Switch", discPart, "EACH", 1.0 * orderQty));
            }

            // 4. Nomenclature Rules (safe null checks)
            List<String> activeFlags = request.getActiveFlags() != null ? request.getActiveFlags() : Collections.emptyList();

            String typeKey = cleanModel.contains("COMPD") || cleanModel.contains("DIGITAL") 
                    ? "COMPRESSOR_DIGITAL" : "COMPRESSOR_STANDARD";

            ruleRepository.findByTargetComponentTypeAndIsActiveTrueAndIsDeletedFalse(typeKey)
                    .ifPresent(rule -> {
                        String compiledPart = rule.getStringPatternFormula()
                                .replace("[REFRIGERANT]", request.getRefrigerant() != null ? 
                                    request.getRefrigerant().replace("R-", "R") : "R410A")
                                .replace("[VOLTAGE]", voltage == 460.0 ? "4" : "2");
                        generatedBom.add(buildLine("Refrigeration", "Main System Compressor", 
                                compiledPart, "EACH", 1.0 * orderQty));
                    });

            // Pressure Switch
            ruleRepository.findByTargetComponentTypeAndIsActiveTrueAndIsDeletedFalse("SWITCH_LOW_PRESSURE")
                    .ifPresent(rule -> {
                        String compiledPart = rule.getStringPatternFormula()
                                .replace("[CUTOUT]", "090")
                                .replace("[RESET]", "050");
                        generatedBom.add(buildLine("Safety Controls", "Low Pressure Switch", 
                                compiledPart, "EACH", 1.0 * orderQty));
                    });

            // Feature Flags
            if (activeFlags.contains("HUMIDIFIER")) {
                generatedBom.add(buildLine("Accessories", "Electrode Canister Humidifier", 
                        "HUM2-U10-440-600/1_ATTCE", "EACH", 1.0 * orderQty));
            }

            // 5. Inventory Validation
            for (BomGenerationDto.ResponseLine line : generatedBom) {
                boolean exists = inventoryRepository.existsByName(line.getPartNumber());
                if (exists) {
                    line.setStatus("VERIFIED");
                } else {
                    line.setStatus("UNVERIFIED_INVENTORY_ALERT");
                    line.setDescription("PART NOT FOUND IN MISYS - PLEASE ADD");
                }
            }

            return generatedBom;

        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("Failed to generate BOM: " + e.getMessage(), e);
        }
    }

    private String normalizeModelCode(String modelCode) {
        if (modelCode == null) return "";
        return modelCode
                .replaceAll("[–—]", "-")           // Convert en-dash & em-dash to hyphen
                .replaceAll("\\s+", "_")
                .toUpperCase()
                .trim();
    }

    private BomGenerationDto.ResponseLine buildLine(String cat, String name, String part, 
                                                   String uom, double qty) {
        return BomGenerationDto.ResponseLine.builder()
                .category(cat)
                .componentName(name)
                .partNumber(part)
                .quantity(qty)
                .uom(uom)
                .routing("Shop_Floor_Assembly")
                .status("PENDING")
                .build();
    }
}
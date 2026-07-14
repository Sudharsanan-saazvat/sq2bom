package saazvat.com.web_api.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import saazvat.com.web_api.dto.BomResolutionDto;
import saazvat.com.web_api.repository.MisysPartNumberRepository;
import saazvat.com.web_api.service.*;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BomResolutionEngineImpl implements BomResolutionEngine {

    private final BomCalculationService calculationService;
    private final ElectricalSizingService sizingService;
    private final MisysPartNumberRepository inventoryRepository;

    @Override
    public List<BomResolutionDto.ComponentLine> resolveFinalBom(BomResolutionDto.Request request) {
        List<BomResolutionDto.ComponentLine> completedBom = new ArrayList<>();
        
        // 1. Isolate Power Coordinates from string (e.g., MCW-028S5-4 -> '4' = 460V)
        double unitVoltage = request.getModelCode().endsWith("-4") ? 460.0 : 208.0;
        int unitPhase = 3; 

        // 2. Execute Electrical Math Pipelines if options are present
        if (request.getCompressorRla() != null) {
            double mca = calculationService.calculateMca(request.getCompressorRla());
            double mop = calculationService.calculateMop(request.getCompressorRla());
            
            // Size wire and disconnect components dynamically
            String resolvedWire = sizingService.resolveWireSize(mca);
            String resolvedDisconnect = sizingService.resolveDisconnect(mop);
            
            completedBom.add(buildLineItem("Electrical", "Main Unit Power Wire", resolvedWire, "Ft", 15.0 * request.getOrderQuantity()));
            completedBom.add(buildLineItem("Electrical", "Unit Disconnect Switch", resolvedDisconnect, "Each", 1.0 * request.getOrderQuantity()));
        }

        if (request.getHeaterKw() != null && request.getHeaterKw() > 0) {
            double heaterFla = calculationService.calculateHeaterFla(request.getHeaterKw(), unitVoltage, unitPhase);
            // Apply stage fuse selection math logic here...
        }

        // 3. Process Deterministic Rules & Category Filters (Simulated database loop matching your SQL query output)
        boolean isR454B = "R-454B".equalsIgnoreCase(request.getRefrigerant());
        
        // Rule 1 & 2 Overrides: Refrigerant swaps and single-circuit scaling rules
        double circuitFactor = isR454B ? 1.0 : 2.0; 

        if (isR454B) {
            // Rule 5: Swap out to low-GWP equivalents dynamically
            completedBom.add(buildLineItem("Refrigeration", "Compressor", "COMP5-083K1-4-C", "Each", 1.0 * circuitFactor * request.getOrderQuantity()));
            completedBom.add(buildLineItem("Refrigeration", "Evaporator Coil", "COLE4-1018", "Each", 1.0 * request.getOrderQuantity()));
            // Rule 6: Inject special sensor accessories 
            completedBom.add(buildLineItem("Safety Controls", "R454B Leak Detector Sensor", "MC-SENS-DST-G54B", "Each", 1.0 * request.getOrderQuantity()));
        }

        // Rule 4: Explicit Feature Flag Checking
        if (request.getActiveFlags().contains("HUMIDIFIER")) {
            completedBom.add(buildLineItem("Accessories", "Electrode Canister Humidifier", "HUM2-U10-440-600/1_ATTCE", "Each", 1.0 * request.getOrderQuantity()));
        }

        // 4. Run Final Batch Warehouse Validation Sweeps
        for (BomResolutionDto.ComponentLine line : completedBom) {
            boolean partExists = inventoryRepository.existsByName(line.getPartNumber());
            if (partExists) {
                line.setStatus("VERIFIED");
            } else {
                // Fallback exception configuration rules applied here
                line.setStatus("UNVERIFIED_INVENTORY_ALERT");
                line.setDescription("PART NOT FOUND IN MISYS DUMP - PLEASE ADD THIS NEW MISYS PART");
            }
        }

        return completedBom;
    }

    private BomResolutionDto.ComponentLine buildLineItem(String cat, String name, String partNum, String uom, Double qty) {
        return BomResolutionDto.ComponentLine.builder()
                .category(cat)
                .componentName(name)
                .partNumber(partNum)
                .uom(uom)
                .quantity(qty)
                .routing("Shop_Floor")
                .build();
    }
}
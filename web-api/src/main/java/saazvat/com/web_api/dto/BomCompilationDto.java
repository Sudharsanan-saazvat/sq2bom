package saazvat.com.web_api.dto;

import lombok.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class BomCompilationDto {

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class Request {
        private String jobNumber;
        private String unitTag;
        private String modelNumber;
        private String coolingConfiguration;
        private String coolingCapacity;
        private String coolingCapacityControl;
        private String mainPower;
        private String unitMountedHeatType;
        private String humidification;
        private String headPressureControl;
        private String control;
        private String bms;
        private String additionalOutputs;
        private String additionalInputs;
        private String remoteSensors;
        private String ahuMainPowerOptions;
        private String unitMountedCondensatePump;
        private String filterOptions;
        private String refrigerantType;
        private String airHandlingAirPattern;
        private String pipingConnectionLocation;
        private String supplyAirPlenums;
        private String floorStands;
        private String airHandlingSectionVibrationIsolators;
        private String compressorSoundJackets;
        private String waterLeakDetectors;
        private String spareFilters;
        private String chilledWaterControlValve;
        private String dualCoolFreeCool;
        private String fanType;
        private String lifeSafetyOptions;
        private Map<String, Object> electricalData;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class ResponseLine {
        private UUID bomPatternId;
        private String componentName;
        private String category;
        private String quantity;
        private String routing;
        private UUID misysPartId;
        private String misysPartNumber;
        private String misysDescription;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class Response {
        private String status; // "SUCCESS" or "FAILURE"
        private String message;
        private UnitFamilyContext unitFamilyContext;
        private List<ResponseLine> resolvedDatabaseBom;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class UnitFamilyContext {
        private UUID unitFamilyId;
        private String modelName;
        private String sizeName;
        private String powerSupplyName;
        private SearchedCriteria searchedCriteria;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class SearchedCriteria {
        private String tonnageSize;
        private String voltagePhase;
        private String refrigerant;
    }
}

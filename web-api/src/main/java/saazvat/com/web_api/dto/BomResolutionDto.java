package saazvat.com.web_api.dto;

import lombok.*;
import java.util.List;

public class BomResolutionDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Request {
        private String modelCode;         // e.g., "MCW-028S5-4"
        private Double compressorRla;     // From compressor master if null
        private Double heaterKw;          // e.g., 15.0 kW
        private Integer heaterStages;     // e.g., 2
        private String refrigerant;       // "R-454B" or "R-410A"
        private List<String> activeFlags; // ["HUMIDIFIER", "SOUND_JACKET", etc.]
        private Integer orderQuantity;    // Default to 1
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ComponentLine {
        private String category;
        private String componentName;
        private String partNumber;
        private String description;
        private Double quantity;
        private String uom;
        private String routing;
        private String status;           // "VERIFIED" or "UNVERIFIED_INVENTORY_ALERT"
    }
}
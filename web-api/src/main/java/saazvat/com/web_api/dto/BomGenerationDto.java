package saazvat.com.web_api.dto;

import lombok.*;
import java.util.List;
import java.util.UUID;

public class BomGenerationDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Request {
        private String modelCode;         // e.g., "MCW-028S5-4"
        private Double compressorRla;     // e.g., 14.8
        private Double heaterKw;          // e.g., 15.0
        private Integer heaterStages;     // e.g., 2
        private String refrigerant;       // "R-454B" or "R-410A"
        private List<String> activeFlags; // ["HUMIDIFIER", "SOUND_JACKET", "FLOOR_STAND"]
        private Integer orderQuantity;    // e.g., 2
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResponseLine {
        private String category;
        private String componentName;
        private String partNumber;
        private String description;
        private Double quantity;
        private String uom;
        private String routing;
        private String status;            // "VERIFIED" or "UNVERIFIED_INVENTORY_ALERT"
    }
}
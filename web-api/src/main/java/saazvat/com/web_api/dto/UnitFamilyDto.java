package saazvat.com.web_api.dto;

import lombok.*;
import java.util.UUID;
import saazvat.com.web_api.enums.Refrigerant;

public class UnitFamilyDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {
        private UUID modelId;
        private UUID sizeId;
        private Refrigerant refrigerant;
        private UUID powerSupplyId;
        private String requestedBy;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private UUID id;
        private UUID modelId;
        private UUID sizeId;
        private Refrigerant refrigerant;
        private UUID powerSupplyId;
        private boolean isActive;
        private boolean isDeleted;
        private String createdBy;
        private String modifiedBy;
        private String deletedBy;
        private String createdOn;
        private String modifiedOn;
        private String deletedOn;
    }
}
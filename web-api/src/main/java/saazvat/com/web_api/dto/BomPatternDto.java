package saazvat.com.web_api.dto;

import lombok.*;
import java.util.UUID;

public class BomPatternDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {
        private UUID unitFamilyId;
        private UUID bomConfigId;
        private UUID misysPartNumberId;
        private String requestedBy;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private UUID id;
        private UUID unitFamilyId;
        private UUID bomConfigId;
        private UUID misysPartNumberId;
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
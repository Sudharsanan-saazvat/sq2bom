package saazvat.com.web_api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

public class PowerSupplyDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {
        private String name;
        private String requestedBy;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private UUID id;
        private String name;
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
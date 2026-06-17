package saazvat.com.web_api.dto;

import lombok.*;
import java.util.UUID;
import saazvat.com.web_api.enums.Uom;

public class MisysPartSetDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {
        private UUID componentId;
        private UUID misysPartId;
        private Uom uom;
        private UUID quantity;
        private UUID routingId;
        private String requestedBy;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private UUID id;
        private UUID componentId;
        private UUID misysPartId;
        private Uom uom;
        private UUID quantity;
        private UUID routingId;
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
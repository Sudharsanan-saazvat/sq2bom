package saazvat.com.web_api.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.UUID;

public class NomenclatureRuleDto {
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Request {
        private String targetComponentType;
        private String stringPatternFormula;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private UUID id;
        private String targetComponentType;
        private String stringPatternFormula;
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

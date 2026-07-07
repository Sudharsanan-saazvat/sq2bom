package saazvat.com.web_api.dto.pdf;

import lombok.Data;
import java.util.Map;

@Data
public class SchemaResponse {
    private Map<String, SchemaFieldSpec> fields;

    @Data
    public static class SchemaFieldSpec {
        private String type;
        private Boolean required;
        private String validation_regex;
        private java.util.List<String> aliases;
    }
}
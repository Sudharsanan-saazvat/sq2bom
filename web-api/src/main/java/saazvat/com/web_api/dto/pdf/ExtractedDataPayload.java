package saazvat.com.web_api.dto.pdf;

import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
public class ExtractedDataPayload {
    private Metadata metadata;
    private List<PagePayload> pages;

    @Data
    public static class Metadata {
        private String source_file;
        private String extraction_timestamp;
        private int total_pages;
    }

    @Data
    public static class PagePayload {
        private int page_number;
        private String classification;
        private Map<String, ExtractedFieldPayload> extracted_fields;
        private Map<String, SectionPayload> sections;
        private List<List<String>> tables;
    }

    @Data
    public static class ExtractedFieldPayload {
        private String value;
        private String source;
        private String confidence;
    }

    @Data
    public static class SectionPayload {
        private String type;
        private Object value; // Map for kv_pairs, List for bullet_list
    }
}
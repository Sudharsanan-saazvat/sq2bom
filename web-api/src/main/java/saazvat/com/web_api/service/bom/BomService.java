package saazvat.com.web_api.service.bom;

import saazvat.com.web_api.model.bom.BomEntry;

import java.util.List;

public interface BomService {
    List<BomEntry> generateBomFromExtraction(Long documentId, String extractedJson);
    List<BomEntry> getBomForDocument(Long documentId);
}

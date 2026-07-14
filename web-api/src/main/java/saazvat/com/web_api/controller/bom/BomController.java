package saazvat.com.web_api.controller.bom;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import saazvat.com.web_api.model.bom.BomEntry;
import saazvat.com.web_api.service.bom.BomService;

import java.util.List;

@RestController
@RequestMapping("/api/bom")
public class BomController {

    private final BomService bomService;

    public BomController(BomService bomService) {
        this.bomService = bomService;
    }

    @PostMapping("/generate/{documentId}")
    public ResponseEntity<List<BomEntry>> generateBom(@PathVariable Long documentId, @RequestBody String extractedJson) {
        List<BomEntry> entries = bomService.generateBomFromExtraction(documentId, extractedJson);
        return ResponseEntity.ok(entries);
    }

    @GetMapping("/{documentId}")
    public ResponseEntity<List<BomEntry>> getBom(@PathVariable Long documentId) {
        return ResponseEntity.ok(bomService.getBomForDocument(documentId));
    }
}

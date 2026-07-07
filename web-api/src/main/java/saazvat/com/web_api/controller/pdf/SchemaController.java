package saazvat.com.web_api.controller.pdf;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import saazvat.com.web_api.dto.pdf.SchemaResponse;
import saazvat.com.web_api.service.pdf.PdfExtractionService;

@RestController
@RequestMapping("/api")
public class SchemaController {

    private final PdfExtractionService pdfExtractionService;

    public SchemaController(PdfExtractionService pdfExtractionService) {
        this.pdfExtractionService = pdfExtractionService;
    }

    @GetMapping("/schema")
    public ResponseEntity<SchemaResponse> getSchema() {
        SchemaResponse schema = pdfExtractionService.getActiveSchema();
        return ResponseEntity.ok(schema);
    }

    @PostMapping("/schema")
    public ResponseEntity<SchemaResponse> updateSchema(@RequestBody SchemaResponse schema) {
        SchemaResponse updated = pdfExtractionService.updateSchema(schema);
        return ResponseEntity.ok(updated);
    }
}
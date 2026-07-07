package saazvat.com.web_api.controller.pdf;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import saazvat.com.web_api.dto.pdf.WebhookPayload;
import saazvat.com.web_api.model.pdf.PdfDocument;
import saazvat.com.web_api.service.pdf.PdfExtractionService;
import java.util.List;

@RestController
@RequestMapping("/api/pdf")
@Validated
public class PdfExtractionController {

    private final PdfExtractionService pdfExtractionService;

    public PdfExtractionController(PdfExtractionService pdfExtractionService) {
        this.pdfExtractionService = pdfExtractionService;
    }

    @PostMapping("/upload")
    public ResponseEntity<PdfDocument> uploadPdf(@RequestParam("file") MultipartFile file) throws Exception {
        PdfDocument document = pdfExtractionService.uploadPdf(file);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(document);
    }


    @GetMapping("/documents")
    public ResponseEntity<List<PdfDocument>> getAllDocuments() {
        List<PdfDocument> documents = pdfExtractionService.getAllDocuments();
        return ResponseEntity.ok(documents);
    }

    @GetMapping("/documents/{id}")
    public ResponseEntity<PdfDocument> getDocument(@PathVariable Long id) {
        PdfDocument document = pdfExtractionService.getDocument(id);
        return ResponseEntity.ok(document);
    }

    @DeleteMapping("/documents/{id}")
    public ResponseEntity<Void> deleteDocument(@PathVariable Long id) {
        pdfExtractionService.deleteDocument(id);
        return ResponseEntity.noContent().build();
    }
}
package saazvat.com.web_api.controller.pdf;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import saazvat.com.web_api.model.pdf.DocTemplate;
import saazvat.com.web_api.service.pdf.TemplateService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/templates")
public class TemplateController {

    private final TemplateService templateService;

    public TemplateController(TemplateService templateService) {
        this.templateService = templateService;
    }

    @GetMapping
    public ResponseEntity<List<DocTemplate>> getAllTemplates() {
        List<DocTemplate> templates = templateService.getAllTemplates();
        return ResponseEntity.ok(templates);
    }

    @GetMapping("/{id}")
    public ResponseEntity<DocTemplate> getTemplate(@PathVariable Long id) {
        DocTemplate template = templateService.getTemplateById(id);
        return ResponseEntity.ok(template);
    }

    @PostMapping
    public ResponseEntity<DocTemplate> createTemplate(@RequestBody DocTemplate template) {
        DocTemplate created = templateService.createTemplate(template);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<DocTemplate> updateTemplate(@PathVariable Long id, @RequestBody DocTemplate template) {
        DocTemplate updated = templateService.updateTemplate(id, template);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTemplate(@PathVariable Long id) {
        templateService.deleteTemplate(id);
        return ResponseEntity.ok(Map.of("message", "Template deleted successfully"));
    }

    @GetMapping("/{id}/fields")
    public ResponseEntity<?> getTemplateFields(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.getFieldsByTemplateId(id));
    }

    @PostMapping("/{id}/fields")
    public ResponseEntity<?> addTemplateField(@PathVariable Long id, @RequestBody Map<String, Object> fieldData) {
        return ResponseEntity.ok(templateService.addFieldToTemplate(id, fieldData));
    }

    @DeleteMapping("/{id}/fields/{fieldId}")
    public ResponseEntity<?> deleteTemplateField(@PathVariable Long id, @PathVariable Long fieldId) {
        templateService.deleteFieldFromTemplate(id, fieldId);
        return ResponseEntity.ok(Map.of("message", "Field deleted successfully"));
    }

    @GetMapping("/{id}/sample")
    public ResponseEntity<Resource> getTemplateSamplePdf(@PathVariable Long id) {
        try {
            DocTemplate template = templateService.getTemplateById(id);
            
            if (template.getSamplePdfId() == null) {
                return ResponseEntity.notFound().build();
            }

            // Retrieve the actual PDF document by samplePdfId
            byte[] pdfData = templateService.getSamplePdfData(template.getSamplePdfId());
            
            ByteArrayResource resource = new ByteArrayResource(pdfData);
            
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"sample.pdf\"")
                    .body(resource);
                    
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}

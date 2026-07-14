package saazvat.com.web_api.service.pdf;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import saazvat.com.web_api.model.pdf.DocTemplate;
import saazvat.com.web_api.model.pdf.TemplateField;
import saazvat.com.web_api.repository.pdf.DocTemplateRepository;
import saazvat.com.web_api.repository.pdf.TemplateFieldRepository;

import java.util.List;
import java.util.Map;

@Service
public class TemplateServiceImpl implements TemplateService {

    @Autowired
    private DocTemplateRepository docTemplateRepository;

    @Autowired
    private TemplateFieldRepository templateFieldRepository;

    @Override
    public List<DocTemplate> getAllTemplates() {
        return docTemplateRepository.findAll();
    }

    @Override
    public DocTemplate getTemplateById(Long id) {
        return docTemplateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Template not found: " + id));
    }

    @Override
    public DocTemplate createTemplate(DocTemplate template) {
        if (template.getSchemaVersion() == null || template.getSchemaVersion().isBlank()) {
            template.setSchemaVersion("v" + System.currentTimeMillis());
        }
        return docTemplateRepository.save(template);
    }

    @Override
    public DocTemplate updateTemplate(Long id, DocTemplate template) {
        DocTemplate existing = getTemplateById(id);
        existing.setName(template.getName());
        existing.setDescription(template.getDescription());
        existing.setDocumentType(template.getDocumentType());
        // Versioning: snapshot previous version and create new schemaVersion
        existing.setPreviousVersionId(existing.getId());
        existing.setVersion(existing.getVersion() + 1);
        existing.setFieldSchema(template.getFieldSchema());
        existing.setExtractionConfig(template.getExtractionConfig());
        existing.setFileName(template.getFileName());
        existing.setStatus(template.getStatus());
        existing.setSchemaVersion("v" + System.currentTimeMillis());
        return docTemplateRepository.save(existing);
    }

    @Override
    public void deleteTemplate(Long id) {
        DocTemplate template = getTemplateById(id);
        docTemplateRepository.delete(template);
    }

    @Override
    public List<TemplateField> getFieldsByTemplateId(Long templateId) {
        return templateFieldRepository.findByTemplateId(templateId);
    }

    @Override
    public TemplateField addFieldToTemplate(Long templateId, Map<String, Object> fieldData) {
        TemplateField field = new TemplateField();
        field.setTemplateId(templateId);
        field.setFieldName((String) fieldData.get("fieldName"));
        field.setFieldLabel((String) fieldData.get("fieldLabel"));
        field.setFieldType((String) fieldData.getOrDefault("fieldType", "TEXT"));
        field.setPageNumber((Integer) fieldData.get("pageNumber"));
        field.setPosX((Double) fieldData.get("posX"));
        field.setPosY((Double) fieldData.get("posY"));
        field.setWidth((Double) fieldData.get("width"));
        field.setHeight((Double) fieldData.get("height"));
        
        if (fieldData.containsKey("pdfX")) field.setPdfX((Double) fieldData.get("pdfX"));
        if (fieldData.containsKey("pdfY")) field.setPdfY((Double) fieldData.get("pdfY"));
        if (fieldData.containsKey("pdfWidth")) field.setPdfWidth((Double) fieldData.get("pdfWidth"));
        if (fieldData.containsKey("pdfHeight")) field.setPdfHeight((Double) fieldData.get("pdfHeight"));
        if (fieldData.containsKey("extractedKey")) field.setExtractedKey((String) fieldData.get("extractedKey"));
        
        return templateFieldRepository.save(field);
    }

    @Override
    public void deleteFieldFromTemplate(Long templateId, Long fieldId) {
        TemplateField field = templateFieldRepository.findById(fieldId)
                .orElseThrow(() -> new RuntimeException("Field not found: " + fieldId));
        if (!field.getTemplateId().equals(templateId)) {
            throw new RuntimeException("Field does not belong to template");
        }
        templateFieldRepository.delete(field);
    }

    @Override
    public byte[] getSamplePdfData(Long samplePdfId) {
        // TODO: Implement actual PDF retrieval from storage using samplePdfId
        // For now, return placeholder empty PDF bytes
        return new byte[0];
    }
}

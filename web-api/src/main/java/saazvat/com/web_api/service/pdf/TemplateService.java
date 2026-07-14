package saazvat.com.web_api.service.pdf;

import org.springframework.core.io.Resource;
import saazvat.com.web_api.model.pdf.DocTemplate;
import saazvat.com.web_api.model.pdf.TemplateField;

import java.util.List;
import java.util.Map;

public interface TemplateService {
    List<DocTemplate> getAllTemplates();
    DocTemplate getTemplateById(Long id);
    DocTemplate createTemplate(DocTemplate template);
    DocTemplate updateTemplate(Long id, DocTemplate template);
    void deleteTemplate(Long id);
    List<TemplateField> getFieldsByTemplateId(Long templateId);
    TemplateField addFieldToTemplate(Long templateId, Map<String, Object> fieldData);
    void deleteFieldFromTemplate(Long templateId, Long fieldId);
    byte[] getSamplePdfData(Long samplePdfId);
}

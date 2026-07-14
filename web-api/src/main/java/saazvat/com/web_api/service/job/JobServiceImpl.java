package saazvat.com.web_api.service.job;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import saazvat.com.web_api.model.job.Job;
import saazvat.com.web_api.model.pdf.PdfDocument;
import saazvat.com.web_api.repository.job.JobRepository;
import saazvat.com.web_api.repository.pdf.PdfDocumentRepository;
import saazvat.com.web_api.service.pdf.PdfExtractionService;

@Service
public class JobServiceImpl implements JobService {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private PdfDocumentRepository pdfDocumentRepository;

    @Autowired
    private PdfExtractionService pdfExtractionService;

    @Override
    @Transactional
    public Job createJob(Job job) {
        // Persist job
        Job saved = jobRepository.save(job);

        // If a pdfDocumentId is provided, attach template and trigger extraction
        if (saved.getPdfDocumentId() != null) {
            PdfDocument doc = pdfDocumentRepository.findById(saved.getPdfDocumentId()).orElse(null);
            if (doc != null) {
                doc.setTemplateId(saved.getTemplateId());
                pdfDocumentRepository.save(doc);
                // Trigger reprocessing using existing reprocess endpoint
                pdfExtractionService.reprocessDocument(doc.getId());
            }
        }

        return saved;
    }
}

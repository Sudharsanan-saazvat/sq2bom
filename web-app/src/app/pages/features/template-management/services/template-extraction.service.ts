import { Injectable } from '@angular/core';
import { Observable, of, delay, throwError, concatMap, map } from 'rxjs';
import { DocTemplate, TemplateField } from '../models/template.model';
import { DocumentStatus, PdfDocument } from '../models/pdf-document.model';
import { ExtractionMapping, MappedField } from '../models/extraction-result.model';
import { PdfDocumentService } from './pdf-document.service';
import { PdfExtractionService } from './pdf-extraction.service';

@Injectable({ providedIn: 'root' })
export class TemplateExtractionService {
  constructor(
    private pdfDocumentService: PdfDocumentService,
    private pdfExtractionService: PdfExtractionService
  ) {}

  uploadAndExtract(
    templateId: string,
    templateName: string,
    file: File,
    onProgress?: (status: string) => void
  ): Observable<PdfDocument> {
    onProgress?.('Uploading PDF...');

    return this.pdfDocumentService.uploadPdf({
      templateId,
      file
    }).pipe(
      concatMap(uploadResponse => {
        onProgress?.('Upload complete. Starting extraction...');
        const documentId = uploadResponse.documentId;

        return this.pdfExtractionService.triggerExtraction(documentId).pipe(
          concatMap(triggerResult => {
            if (!triggerResult.success) {
              throw new Error(triggerResult.message);
            }

            onProgress?.('Extraction in progress...');

            return this.pdfExtractionService.pollExtractionStatus(
              documentId,
              2000
            ).pipe(
              map(status => {
                if (status === 'COMPLETED') {
                  onProgress?.('Extraction complete!');
                } else if (status === 'FAILED') {
                  onProgress?.('Extraction failed.');
                }
                return status;
              })
            );
          }),
          concatMap(() => {
            return this.pdfDocumentService.getDocument(uploadResponse.documentId).pipe(
              map(doc => doc!)
            );
          })
        );
      })
    );
  }

  extractExistingDocument(
    documentId: number,
    template: DocTemplate
  ): Observable<ExtractionMapping> {
    return this.pdfExtractionService.mapExtractionToTemplate(
      documentId,
      template.id,
      template.fields
    );
  }

  getTemplateDocuments(templateId: string): Observable<{ document: PdfDocument; mappedFields?: MappedField[] }[]> {
    return this.pdfDocumentService.getDocuments(templateId).pipe(
      map(documents => {
        return documents.map(doc => ({
          document: doc,
          mappedFields: []
        }));
      })
    );
  }

  refreshExtraction(documentId: number, template: DocTemplate): Observable<ExtractionMapping> {
    return this.pdfExtractionService.getExtractionResults(documentId).pipe(
      map(results => {
        if (!results) {
          throw new Error('No extraction results available');
        }

        return {
          documentId,
          templateId: template.id,
          templateName: template.name,
          fields: template.fields.map(field => {
            let extractedValue = '';
            let confidence = 'none';
            let source = 'none';
            let matchFound = false;

            for (const page of results.pages) {
              const fieldKey = field.extractedKey || field.fieldName;
              if (fieldKey && page.extracted_fields[fieldKey]) {
                const extracted = page.extracted_fields[fieldKey];
                extractedValue = extracted.value;
                confidence = extracted.confidence;
                source = extracted.source;
                matchFound = true;
                break;
              }

              if (page.sections) {
                for (const section of Object.values(page.sections)) {
                  if (section.type === 'kv_pairs' &&
                      typeof section.value === 'object') {
                    const kvPairs = section.value as Record<string, any>;
                    if (fieldKey && kvPairs[fieldKey]) {
                      const extracted = kvPairs[fieldKey];
                      extractedValue = extracted.value;
                      confidence = extracted.confidence;
                      source = extracted.source;
                      matchFound = true;
                      break;
                    }
                  }
                }
                if (matchFound) break;
              }
            }

            return {
              templateFieldId: field.id,
              templateFieldName: field.fieldName || '',
              extractedKey: field.extractedKey || field.fieldName || '',
              extractedValue,
              confidence,
              source,
              matchFound
            };
          }),
          totalPages: results.metadata.total_pages,
          extractionTimestamp: results.metadata.extraction_timestamp
        };
      })
    );
  }

  updateTemplateFieldWithExtraction(
    templateId: string,
    fieldId: string,
    extractedValue: string
  ): Observable<any> {
    return of({
      id: fieldId,
      extractedValue,
      updatedAt: new Date().toISOString()
    }).pipe(delay(300));
  }

  approveExtractionResults(
    templateId: string,
    mapping: ExtractionMapping
  ): Observable<any> {
    const updates = mapping.fields
      .filter(field => field.matchFound)
      .map(field => 
        this.updateTemplateFieldWithExtraction(
          templateId,
          field.templateFieldId,
          field.extractedValue
        )
      );

    // Execute all updates and return success
    return of(updates).pipe(
      map(() => ({
        success: true,
        message: `Updated ${mapping.fields.filter(f => f.matchFound).length} fields`
      }))
    );
  }
}
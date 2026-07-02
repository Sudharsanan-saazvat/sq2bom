import { Injectable, signal, computed } from '@angular/core';
import { Observable, of, delay, throwError } from 'rxjs';
import {
  DocTemplate,
  DocumentType,
  TemplateField
} from '../models/template.model';

const MOCK_TEMPLATES: DocTemplate[] = [
  {
    id: 't1',
    name: 'Sales Quote Template',
    description: 'Template for extracting data from Sales Quote documents.',
    documentType: 'Sales Quote',
    version: 3,
    isDefault: true,
    status: 'ACTIVE',
    fileName: 'sales_quote_sample.pdf',
    fileSizeLabel: '1.2 MB',
    updatedAt: '2028-04-09T10:30:00',
    fields: [
      {
        id: 'f1',
        name: 'Model Family',
        dataType: 'Text',
        validation: 'Required',
        x: 8,
        y: 14,
        width: 28,
        height: 4,
        page: 1,
        color: '#22c55e',
        order: 1,
        extractedValue: 'MissionCritical Vertical',
        extractionType: 'PDF_TEXT_COORDINATE',
        confidence: 0.95
      },
      {
        id: 'f2',
        name: 'Cooling Configuration',
        dataType: 'Text',
        validation: 'Required',
        x: 8,
        y: 19,
        width: 28,
        height: 4,
        page: 1,
        color: '#3b82f6',
        order: 2,
        extractedValue: '',
        extractionType: 'PDF_TEXT_COORDINATE',
        confidence: 0
      },
      {
        id: 'f3',
        name: 'Cooling Capacity',
        dataType: 'Text',
        validation: 'Optional',
        x: 8,
        y: 24,
        width: 28,
        height: 4,
        page: 1,
        color: '#f97316',
        order: 3,
        extractedValue: '',
        extractionType: 'PDF_TEXT_COORDINATE',
        confidence: 0
      }
    ]
  },
  {
    id: 't2',
    name: 'Submittal Sheet Template',
    description: 'Template for Submittal Sheet documents.',
    documentType: 'Submittal Sheet',
    version: 2,
    isDefault: true,
    status: 'ACTIVE',
    fileName: 'submittal_sample.pdf',
    fileSizeLabel: '900 KB',
    updatedAt: '2028-04-08T16:05:00',
    fields: [
      {
        id: 'f1',
        name: 'Project Name',
        dataType: 'Text',
        validation: 'Required',
        x: 10,
        y: 12,
        width: 30,
        height: 4,
        page: 1,
        color: '#22c55e',
        order: 1,
        extractedValue: '',
        extractionType: 'PDF_TEXT_COORDINATE',
        confidence: 0
      },
      {
        id: 'f2',
        name: 'Submittal Date',
        dataType: 'Date',
        validation: 'Required',
        x: 10,
        y: 18,
        width: 30,
        height: 4,
        page: 1,
        color: '#3b82f6',
        order: 2,
        extractedValue: '',
        extractionType: 'PDF_TEXT_COORDINATE',
        confidence: 0
      }
    ]
  },
  {
    id: 't3',
    name: 'BOM Master Template',
    description: 'Master BOM lookup template.',
    documentType: 'BOM',
    version: 5,
    isDefault: true,
    status: 'ACTIVE',
    fileName: 'bom_master.pdf',
    fileSizeLabel: '2.4 MB',
    updatedAt: '2028-04-07T11:20:00',
    fields: [
      {
        id: 'f1',
        name: 'Item Number',
        dataType: 'Text',
        validation: 'Required',
        x: 8,
        y: 14,
        width: 28,
        height: 4,
        page: 1,
        color: '#22c55e',
        order: 1,
        extractedValue: '',
        extractionType: 'PDF_TEXT_COORDINATE',
        confidence: 0
      }
    ]
  },
  {
    id: 't4',
    name: 'Quotation Template (Old)',
    description: 'Legacy quotation template.',
    documentType: 'Quotation',
    version: 1,
    isDefault: false,
    status: 'ARCHIVED',
    fileName: 'quotation_old.pdf',
    fileSizeLabel: '650 KB',
    updatedAt: '2028-04-05T09:10:00',
    fields: []
  }
];

@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly _templates = signal<DocTemplate[]>([...MOCK_TEMPLATES]);

  readonly templates = computed(() => this._templates());

  private readonly LATENCY = 300;

  getTemplates(): Observable<DocTemplate[]> {
    return of(this.cloneTemplates(this._templates())).pipe(delay(this.LATENCY));
  }

  getTemplateById(id: string): Observable<DocTemplate | undefined> {
    const found = this._templates().find(template => template.id === id);

    return of(found ? this.cloneTemplate(found) : undefined).pipe(
      delay(this.LATENCY)
    );
  }

  createTemplate(
    template: Omit<DocTemplate, 'id' | 'updatedAt'>
  ): Observable<DocTemplate> {
    const newTemplate: DocTemplate = {
      ...template,
      id: 't' + (this._templates().length + 1) + '_' + Date.now(),
      updatedAt: new Date().toISOString(),
      fields: this.normalizeFields(template.fields ?? [])
    };

    this._templates.update(list => [newTemplate, ...list]);

    return of(this.cloneTemplate(newTemplate)).pipe(delay(this.LATENCY));
  }

  updateTemplate(
    id: string,
    changes: Partial<DocTemplate>
  ): Observable<DocTemplate | undefined> {
    let updated: DocTemplate | undefined;

    this._templates.update(list =>
      list.map(template => {
        if (template.id !== id) {
          return template;
        }

        updated = {
          ...template,
          ...changes,
          fields: changes.fields
            ? this.normalizeFields(changes.fields)
            : template.fields,
          updatedAt: new Date().toISOString()
        };

        return updated;
      })
    );

    if (!updated) {
      return throwError(() => new Error('Template not found'));
    }

    return of(this.cloneTemplate(updated)).pipe(delay(this.LATENCY));
  }

  deleteTemplate(id: string): Observable<boolean> {
    this._templates.update(list => list.filter(template => template.id !== id));

    return of(true).pipe(delay(this.LATENCY));
  }

  setDefault(id: string, documentType: DocumentType): Observable<boolean> {
    this._templates.update(list =>
      list.map(template =>
        template.documentType === documentType
          ? {
              ...template,
              isDefault: template.id === id,
              updatedAt:
                template.id === id
                  ? new Date().toISOString()
                  : template.updatedAt
            }
          : template
      )
    );

    return of(true).pipe(delay(this.LATENCY));
  }

  addField(templateId: string, field: TemplateField): Observable<TemplateField> {
    let savedField: TemplateField | undefined;

    this._templates.update(list =>
      list.map(template => {
        if (template.id !== templateId) {
          return template;
        }

        const nextOrder = template.fields.length + 1;

        const fieldToSave: TemplateField = {
          ...field,
          id: field.id || 'f_' + Date.now(),
          order: field.order || nextOrder,
          extractedValue: field.extractedValue ?? '',
          extractionType: field.extractionType ?? 'PDF_TEXT_COORDINATE',
          confidence: field.confidence ?? 0
        };

        savedField = fieldToSave;

        const fields = this.normalizeFields([...template.fields, fieldToSave]);

        return {
          ...template,
          fields,
          updatedAt: new Date().toISOString()
        };
      })
    );

    if (!savedField) {
      return throwError(() => new Error('Template not found'));
    }

    return of({ ...savedField }).pipe(delay(this.LATENCY));
  }

  updateField(
    templateId: string,
    fieldId: string,
    changes: Partial<TemplateField>
  ): Observable<TemplateField | undefined> {
    let updated: TemplateField | undefined;

    this._templates.update(list =>
      list.map(template => {
        if (template.id !== templateId) {
          return template;
        }

        const fields = template.fields.map(field => {
          if (field.id !== fieldId) {
            return field;
          }

          updated = {
            ...field,
            ...changes
          };

          return updated;
        });

        return {
          ...template,
          fields: this.normalizeFields(fields),
          updatedAt: new Date().toISOString()
        };
      })
    );

    return of(updated ? { ...updated } : undefined).pipe(delay(this.LATENCY));
  }

  deleteField(templateId: string, fieldId: string): Observable<boolean> {
    this._templates.update(list =>
      list.map(template => {
        if (template.id !== templateId) {
          return template;
        }

        const fields = template.fields.filter(field => field.id !== fieldId);

        return {
          ...template,
          fields: this.normalizeFields(fields),
          updatedAt: new Date().toISOString()
        };
      })
    );

    return of(true).pipe(delay(this.LATENCY));
  }

  clearFields(templateId: string): Observable<boolean> {
    this._templates.update(list =>
      list.map(template =>
        template.id === templateId
          ? {
              ...template,
              fields: [],
              updatedAt: new Date().toISOString()
            }
          : template
      )
    );

    return of(true).pipe(delay(this.LATENCY));
  }

  replaceFields(
    templateId: string,
    fields: TemplateField[]
  ): Observable<TemplateField[]> {
    const normalizedFields = this.normalizeFields(fields);

    let templateFound = false;

    this._templates.update(list =>
      list.map(template => {
        if (template.id !== templateId) {
          return template;
        }

        templateFound = true;

        return {
          ...template,
          fields: normalizedFields,
          updatedAt: new Date().toISOString()
        };
      })
    );

    if (!templateFound) {
      return throwError(() => new Error('Template not found'));
    }

    return of(this.cloneFields(normalizedFields)).pipe(delay(this.LATENCY));
  }

  private normalizeFields(fields: TemplateField[]): TemplateField[] {
    return fields
      .map((field, index) => ({
        ...field,
        order: index + 1,
        extractedValue: field.extractedValue ?? '',
        extractionType: field.extractionType ?? 'PDF_TEXT_COORDINATE',
        confidence: field.confidence ?? 0
      }))
      .sort((a, b) => a.order - b.order);
  }

  private cloneTemplate(template: DocTemplate): DocTemplate {
    return {
      ...template,
      fields: this.cloneFields(template.fields)
    };
  }

  private cloneTemplates(templates: DocTemplate[]): DocTemplate[] {
    return templates.map(template => this.cloneTemplate(template));
  }

  private cloneFields(fields: TemplateField[]): TemplateField[] {
    return fields.map(field => ({ ...field }));
  }
}
// ─────────────────────────────────────────────────────────────────────────────
// field-configuration.component.ts
// ─────────────────────────────────────────────────────────────────────────────

import { Component, EventEmitter, Input, Output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DocTemplate, TemplateField, FieldDataType, ValidationRule } from '../../../../../../models/template.model';

const PALETTE = ['#22c55e', '#3b82f6', '#f97316', '#a855f7', '#ef4444', '#14b8a6'];

@Component({
  selector: 'app-field-configuration',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './field-configuration.component.html'
})
export class FieldConfigurationComponent {

  @Input({ required: true }) template!: DocTemplate;
  @Output() templateChange = new EventEmitter<DocTemplate>();

  readonly searchTerm  = signal('');
  readonly dataTypes:  FieldDataType[]  = ['Text', 'Date', 'Number'];
  readonly validations: ValidationRule[] = ['Required', 'Optional'];

  readonly filteredFields = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    if (!term) return this.template.fields;
    return this.template.fields.filter(f =>
      f.name.toLowerCase().includes(term) ||
      f.sampleValue?.toLowerCase().includes(term)
    );
  });

  readonly mappedCount   = computed(() => this.template.fields.filter(f => !!f.sampleValue).length);
  readonly unmappedCount = computed(() => this.template.fields.filter(f => !f.sampleValue).length);

  onSearch(value: string): void {
    this.searchTerm.set(value);
  }

  updateFieldName(field: TemplateField, value: string): void {
    this.emit(field.id, { name: value || 'New Field' });
  }

  updateDataType(field: TemplateField, value: FieldDataType): void {
    this.emit(field.id, { dataType: value });
  }

  updateValidation(field: TemplateField, value: ValidationRule): void {
    this.emit(field.id, { validation: value });
  }

  addNewField(): void {
    const order = this.template.fields.length + 1;
    const field: TemplateField = {
      id:             'f_' + Date.now(),
      name:           'New Field',
      dataType:       'Text',
      validation:     'Required',
      order,
      page:           1,
      color:          PALETTE[(order - 1) % PALETTE.length],
      x: 10, y: 10, width: 30, height: 4,
      pdfX: 10, pdfY: 10, pdfWidth: 30, pdfHeight: 4,
      extractedKey:   '',
      extractedValue: '',
      sampleValue:    ''
    };
    this.templateChange.emit({ ...this.template, fields: [...this.template.fields, field] });
  }

  deleteField(field: TemplateField): void {
    if (!confirm(`Delete field "${field.name}"?`)) return;
    this.templateChange.emit({
      ...this.template,
      fields: this.template.fields.filter(f => f.id !== field.id)
    });
  }

  duplicateField(field: TemplateField): void {
    const order = this.template.fields.length + 1;
    const copy: TemplateField = {
      ...field,
      id:    'f_' + Date.now(),
      name:  field.name + ' (copy)',
      order
    };
    this.templateChange.emit({ ...this.template, fields: [...this.template.fields, copy] });
  }

  private emit(fieldId: string, changes: Partial<TemplateField>): void {
    this.templateChange.emit({
      ...this.template,
      fields: this.template.fields.map(f => f.id === fieldId ? { ...f, ...changes } : f)
    });
  }
}

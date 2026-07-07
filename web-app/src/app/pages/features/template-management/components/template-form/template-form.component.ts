// template-form.component.ts  (FIXED)
//
// FIXES:
// 1. updateField() had a bug: spread used 'value' as literal key instead of [key]
//    BEFORE: { ...template, value }   ← always sets a property named "value"
//    AFTER:  { ...template, [key]: value }  ← correctly sets the named property
//
// 2. Added onDefaultToggle() handler so the Default Template toggle works
// 3. Added onDocTypeChange() and onVersionChange() for live preview in Review & Save

import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { TemplateService } from '../../services/template.service';
import { DocTemplate, DocumentType } from '../../models/template.model';

import { TemplateListComponent } from '../template-list/template-list.component';
import { PdfFieldSelectionComponent } from '../tabs/pdf-field-selection/pdf-field-selection.component';
import { FieldConfigurationComponent } from '../tabs/field-configuration/field-configuration.component';
import { ReviewSaveComponent } from '../tabs/review-save/review-save.component';

type TabKey = 'pdf' | 'fields' | 'review';

const EMPTY_TEMPLATE: DocTemplate = {
  id: '',
  name: '',
  description: '',
  documentType: 'Service Quote',
  version: 1,
  isDefault: false,
  status: 'ACTIVE',
  updatedAt: new Date().toISOString(),
  fields: []
};

@Component({
  selector: 'app-template-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TemplateListComponent,
    PdfFieldSelectionComponent,
    FieldConfigurationComponent,
    ReviewSaveComponent
  ],
  templateUrl: './template-form.component.html'
})
export class TemplateFormComponent implements OnInit {

  readonly documentTypes: DocumentType[] = [
    'Service Quote',
    'Sales Quote',
    'Submittal Sheet',
    'BOM',
    'Quotation'
  ];

  readonly activeTab  = signal<TabKey>('pdf');
  readonly template   = signal<DocTemplate>({ ...EMPTY_TEMPLATE });
  readonly isEditMode = signal(false);
  readonly saving     = signal(false);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly templateService: TemplateService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.isEditMode.set(true);
    this.templateService.getTemplateById(id).subscribe({
      next:  t     => { if (t) this.template.set(t); },
      error: error => console.error('Failed to load template', error)
    });
  }

  setTab(tab: TabKey): void {
    this.activeTab.set(tab);
  }

  // ── FIXED: updateField now uses computed property key ─────────────────────────
  updateField<K extends keyof DocTemplate>(key: K, value: DocTemplate[K]): void {
    this.template.update(t => ({ ...t, [key]: value }));
    //                              ^^^^^ was `value` (literal) — now `[key]: value`
  }

  // ── Convenience handlers for template inputs ───────────────────────────────────

  /** Called by (ngModelChange) on the Template Name input */
  onNameChange(name: string): void {
    this.updateField('name', name);
  }

  /** Called by (ngModelChange) on the Description input */
  onDescriptionChange(description: string): void {
    this.updateField('description', description);
  }

  /** Called by (ngModelChange) on the Document Type select */
  onDocTypeChange(documentType: DocumentType): void {
    this.updateField('documentType', documentType);
  }

  /** Called by (ngModelChange) on the Version input */
  onVersionChange(version: number): void {
    this.updateField('version', version);
  }

  /**
   * Called by the Default Template toggle.
   * FIXED: was not wired up — toggling had no effect.
   */
  onDefaultToggle(checked: boolean): void {
    this.updateField('isDefault', checked);
  }

  onTemplateChange(updated: DocTemplate): void {
    this.template.set(updated);
  }

  cancel(): void {
    this.router.navigate(['/template-management/templates']);
  }

  saveTemplate(): void {
    this.persist({});
  }

  private persist(extra: Partial<DocTemplate>): void {
    this.saving.set(true);
    const current: DocTemplate = { ...this.template(), ...extra };

    const request = this.isEditMode() && current.id
      ? this.templateService.updateTemplate(current.id, current)
      : this.templateService.createTemplate({
          name:          current.name,
          description:   current.description,
          documentType:  current.documentType,
          version:       current.version,
          isDefault:     current.isDefault,
          status:        current.status,
          fileName:      current.fileName,
          fileSizeLabel: current.fileSizeLabel,
          fileUrl:       current.fileUrl,
          fields:        current.fields
        });

    request.subscribe({
      next:  () => { this.saving.set(false); this.router.navigate(['/template-management/templates']); },
      error: err => { console.error('Failed to save template', err); this.saving.set(false); }
    });
  }
}

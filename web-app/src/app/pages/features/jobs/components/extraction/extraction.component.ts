import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgxExtendedPdfViewerModule } from 'ngx-extended-pdf-viewer';
import { JobService } from '../../services/job.service';
import { ExtractedField } from '../../models/job.model';

function mockExtractedFields(): ExtractedField[] {
  return [
    { key: 'partNumber', label: 'Part Number', value: 'PN-4471-A', confidence: 96, status: 'valid' },
    { key: 'drawingTitle', label: 'Drawing Title', value: 'Pump Assembly Rev A', confidence: 94, status: 'valid' },
    { key: 'revision', label: 'Revision', value: 'A', confidence: 88, status: 'valid' },
    { key: 'material', label: 'Material Spec', value: 'SS316 / Unclear', confidence: 61, status: 'warning' },
    { key: 'tolerance', label: 'Tolerance', value: '', confidence: 12, status: 'error' },
    { key: 'scale', label: 'Drawing Scale', value: '1:5', confidence: 91, status: 'valid' }
  ];
}

@Component({
  selector: 'app-extraction',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxExtendedPdfViewerModule],
  templateUrl: './extraction.component.html'
})
export class ExtractionComponent implements OnInit {
  get job() {
    return this.jobService.draftJob;
  }

  fields = signal<ExtractedField[]>([]);

  constructor(private readonly router: Router, private readonly jobService: JobService) {}

  ngOnInit(): void {
    if (!this.job()) {
      this.router.navigate(['/jobs/new']);
      return;
    }
    const existing = this.job()?.extractedFields;
    this.fields.set(existing && existing.length ? existing : mockExtractedFields());
  }

  errorCount(): number {
    return this.fields().filter(f => f.status === 'error').length;
  }

  onBack(): void {
    this.router.navigate(['/jobs/new']);
  }

  onContinue(): void {
    this.jobService.setDraftExtractedFields(this.fields());
    this.router.navigate(['/jobs/processing']);
  }
}

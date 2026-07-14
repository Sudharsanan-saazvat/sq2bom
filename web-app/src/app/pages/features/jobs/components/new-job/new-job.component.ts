import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../../core/services/auth.service';
import { JobService } from '../../services/job.service';
import { JobHeaderComponent } from '../../../../../shared/components/job-header/job-header.component';
import { JobStatus } from '../../../../../shared/types/job-workflow.types';
import { PdfDocumentService } from '../../../template-management/services/pdf-document.service';
import { DocumentUploadRequest } from '../../../template-management/models/pdf-document.model';

interface TemplateOption {
  id: string;
  name: string;
  version: string;
}

const TEMPLATE_OPTIONS: TemplateOption[] = [
  { id: 'mechanical-bom-template', name: 'Mechanical BOM Template', version: 'v1.3' },
  { id: 'electrical-bom-template', name: 'Electrical BOM Template', version: 'v2.0' },
  { id: 'piping-bom-template', name: 'Piping BOM Template', version: 'v1.0' }
];

@Component({
  selector: 'app-new-job',
  standalone: true,
  imports: [CommonModule, FormsModule, JobHeaderComponent],
  templateUrl: './new-job.component.html'
})
export class NewJobComponent {
  readonly auth = inject(AuthService);
  readonly jobStatus: JobStatus = 'Draft';
  jobNumber = '';
  templateOptions = TEMPLATE_OPTIONS;

  fileName = signal<string>('');
  fileUrl = signal<string>('');
  error = signal<string>('');
  isUploading = signal<boolean>(false);

  private selectedFile?: File;

  constructor(
    private router: Router,
    private jobService: JobService,
    private pdfDocumentService: PdfDocumentService
  ) {}

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.cleanupFileUrl();
      this.selectedFile = file;
      this.fileName.set(file.name);
      this.fileUrl.set(URL.createObjectURL(file));
      this.error.set('');
    }
  }

  onContinue(): void {
    if (!this.jobNumber.trim() || !this.selectedFile) {
      this.error.set('Please enter a job number and upload a PDF before continuing.');
      return;
    }

    this.error.set('');
    const template = this.templateOptions[0];
    const jobName = this.jobNumber.trim();

    const draftJob = this.jobService.startNewJob(
      jobName,
      jobName,
      template.name,
      template.version,
      this.fileName(),
      this.fileUrl()
    );

    const uploadRequest: DocumentUploadRequest = {
      templateId: template.id,
      file: this.selectedFile
    };

    this.isUploading.set(true);
    this.pdfDocumentService.uploadPdf(uploadRequest).subscribe({
      next: uploadResponse => {
        this.jobService.updateDraftJob({ pdfDocumentId: uploadResponse.documentId });

        this.pdfDocumentService.createJob({
          jobNumber: draftJob.jobNumber,
          jobName: draftJob.jobName,
          templateId: template.id,
          pdfDocumentId: uploadResponse.documentId
        }).subscribe({
          next: () => {
            this.isUploading.set(false);
            this.router.navigate(['/jobs/processing']);
          },
          error: err => {
            console.error('Failed to create backend job', err);
            this.isUploading.set(false);
            this.router.navigate(['/jobs/processing']);
          }
        });
      },
      error: err => {
        console.error('Failed to upload PDF', err);
        this.error.set('Upload failed. Please try again.');
        this.isUploading.set(false);
      }
    });
  }

  private cleanupFileUrl(): void {
    const url = this.fileUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.fileUrl.set('');
    }
  }
}

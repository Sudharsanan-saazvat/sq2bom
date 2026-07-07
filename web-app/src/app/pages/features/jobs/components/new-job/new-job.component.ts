import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { JobService } from '../../services/job.service';

interface TemplateOption {
  name: string;
  version: string;
}

const TEMPLATE_OPTIONS: TemplateOption[] = [
  { name: 'Mechanical BOM Template', version: 'v1.3' },
  { name: 'Electrical BOM Template', version: 'v2.0' },
  { name: 'Piping BOM Template', version: 'v1.0' }
];

@Component({
  selector: 'app-new-job',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './new-job.component.html'
})
export class NewJobComponent {
  jobNumber = '';
  templateOptions = TEMPLATE_OPTIONS;

  fileName = signal<string>('');
  fileUrl = signal<string>('');
  error = signal<string>('');

  constructor(private router: Router, private jobService: JobService) {}

  onCancel(): void {
    this.cleanupFileUrl();
    this.router.navigate(['/job-history']);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.cleanupFileUrl();
      this.fileName.set(file.name);
      this.fileUrl.set(URL.createObjectURL(file));
      this.error.set('');
    }
  }

  onContinue(): void {
    if (!this.jobNumber.trim() || !this.fileName() || !this.fileUrl()) {
      this.error.set('Please enter a job number and upload a PDF before continuing.');
      return;
    }

    this.error.set('');
    const template = this.templateOptions[0];
    const jobName = this.jobNumber.trim();

    this.jobService.startNewJob(
      jobName,
      this.jobNumber.trim(),
      template.name,
      template.version,
      this.fileName(),
      this.fileUrl()
    );
    this.router.navigate(['/jobs/extraction']);
  }

  private cleanupFileUrl(): void {
    const url = this.fileUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.fileUrl.set('');
    }
  }
}

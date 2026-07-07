import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { JobService } from '../../../jobs/services/job.service';
import { BomItem, ExtractedField, Job } from '../../../jobs/models/job.model';

type WorkflowStep = 1 | 2 | 3 | 4;

@Component({
  selector: 'app-job-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './job-detail.component.html'
})
export class JobDetailComponent implements OnInit, OnDestroy {
  job = signal<Job | undefined>(undefined);
  editMode = signal(false);
  historyOpen = signal(false);
  editableItems = signal<BomItem[]>([]);
  reviewFields = signal<ExtractedField[]>([]);
  extractionLogs = signal<string[]>([]);
  jobReference = signal('');

  readonly steps = [
    { number: 1 as WorkflowStep, label: 'Details', description: 'Document intake' },
    { number: 2 as WorkflowStep, label: 'Extraction', description: 'AI processing' },
    { number: 3 as WorkflowStep, label: 'Review', description: 'Validate output' },
    { number: 4 as WorkflowStep, label: 'BOM', description: 'Finalize items' }
  ];

  readonly currentStep = computed(() => this.job()?.currentStep ?? 1);
  readonly extractionProgress = computed(() => this.job()?.extractionProgress ?? 0);
  readonly canContinue = computed(() => (this.job()?.extractionProgress ?? 0) >= 100);
  readonly confidenceScore = computed(() => this.job()?.confidenceScore ?? 0);
  readonly warningCount = computed(() => this.reviewFields().filter(field => field.status === 'warning').length);
  readonly errorCount = computed(() => this.reviewFields().filter(field => field.status === 'error').length);

  private extractionTimer?: number;

  constructor(private route: ActivatedRoute, private router: Router, private jobService: JobService) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const job = id ? this.jobService.getJobById(id) : undefined;

    if (!job) {
      this.router.navigate(['/job-history']);
      return;
    }

    this.job.set(job);
    this.editableItems.set(job.bomItems ? job.bomItems.map(item => ({ ...item })) : []);
    this.reviewFields.set(this.buildReviewFields(job));
    this.jobReference.set(job.jobNumber);
    this.extractionLogs.set([
      'Reading PDF…',
      'Detecting tables…',
      'Running AI model…',
      'Generating BOM…'
    ]);

    if (this.route.snapshot.queryParamMap.get('edit') === '1') {
      this.editMode.set(true);
    }
  }

  ngOnDestroy(): void {
    this.clearExtractionTimer();
  }

  private buildReviewFields(job?: Job): ExtractedField[] {
    if (job?.extractedFields?.length) {
      return job.extractedFields.map(field => ({ ...field }));
    }

    return [
      { key: 'material', label: 'Material', value: 'Steel Alloy', confidence: 94, status: 'valid' },
      { key: 'quantity', label: 'Quantity', value: '12', confidence: 91, status: 'valid' },
      { key: 'description', label: 'Description', value: 'Pump housing assembly', confidence: 88, status: 'warning' },
      { key: 'partNumber', label: 'Part Number', value: 'PN-1001', confidence: 97, status: 'valid' }
    ];
  }

  private renumber(): void {
    this.editableItems.update(list => list.map((item, index) => ({ ...item, slNo: index + 1 })));
  }

  private clearExtractionTimer(): void {
    if (this.extractionTimer) {
      window.clearInterval(this.extractionTimer);
      this.extractionTimer = undefined;
    }
  }

  private refreshJob(): void {
    const current = this.job();
    if (!current) return;
    this.job.set(this.jobService.getJobById(current.id));
  }

  startExtraction(): void {
    const job = this.job();
    if (!job) return;

    this.jobService.startExtraction(job.id);
    this.refreshJob();
    this.extractionLogs.set([
      'Reading PDF…',
      'Detecting tables…',
      'Running AI model…',
      'Extracting components…',
      'Generating BOM…'
    ]);

    this.clearExtractionTimer();
    let progress = 0;
    this.extractionTimer = window.setInterval(() => {
      progress = Math.min(progress + 10, 100);
      this.jobService.updateProgress(job.id, progress);
      this.refreshJob();

      if (progress >= 100) {
        this.jobService.completeExtraction(job.id);
        this.refreshJob();
        this.extractionLogs.set([
          'Reading PDF…',
          'Detecting tables…',
          'Running AI model…',
          'Extracting components…',
          'Generating BOM…',
          'Extraction complete. Ready for review.'
        ]);
        this.clearExtractionTimer();
      }
    }, 700);
  }

  continueToReview(): void {
    const job = this.job();
    if (!job || !this.canContinue()) return;
    this.jobService.goToStep(job.id, 3);
    this.refreshJob();
  }

  approveReview(): void {
    const job = this.job();
    if (!job) return;

    this.jobService.updateJobExtractedFields(job.id, this.reviewFields());
    this.jobService.approveReview(job.id);
    this.refreshJob();
  }

  goToStep(step: WorkflowStep): void {
    const job = this.job();
    if (!job) return;
    this.jobService.goToStep(job.id, step);
    this.refreshJob();
  }

  onReviewFieldChange(key: string, value: string): void {
    this.reviewFields.update(fields =>
      fields.map(field =>
        field.key === key ? { ...field, value, status: value ? field.status : 'warning' } : field
      )
    );
  }

  addRow(): void {
    this.editableItems.update(list => [
      ...list,
      {
        id: `bom_${Math.random().toString(36).slice(2, 9)}`,
        slNo: list.length + 1,
        partNumber: '',
        description: '',
        quantity: 1,
        unit: 'pcs',
        material: '',
        remarks: ''
      }
    ]);
  }

  removeRow(id: string): void {
    this.editableItems.update(list => list.filter(item => item.id !== id));
    this.renumber();
  }

  cancelEdit(): void {
    const job = this.job();
    this.editableItems.set(job?.bomItems ? job.bomItems.map(item => ({ ...item })) : []);
    this.editMode.set(false);
  }

  saveEdit(): void {
    const job = this.job();
    if (!job) return;
    this.jobService.updateJobBomItems(job.id, this.editableItems());
    this.job.set(this.jobService.getJobById(job.id));
    this.editMode.set(false);
  }

  exportExcel(): void {
    console.log('Export job to Excel', this.job()?.id);
  }

  exportPdf(): void {
    console.log('Export job to PDF', this.job()?.id);
  }

  getStatusClasses(status: string): string {
    switch (status) {
      case 'Completed':
        return 'bg-emerald-100 text-emerald-700';
      case 'Failed':
        return 'bg-red-100 text-red-700';
      case 'Processing':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  }

  getFieldStatusClasses(status: string): string {
    switch (status) {
      case 'warning':
        return 'bg-amber-100 text-amber-700';
      case 'error':
        return 'bg-rose-100 text-rose-700';
      default:
        return 'bg-emerald-100 text-emerald-700';
    }
  }

  getStepClasses(step: WorkflowStep): string {
    const current = this.currentStep();
    if (step < current) {
      return 'border-blue-600 bg-blue-600 text-white';
    }
    if (step === current) {
      return 'border-blue-600 bg-blue-50 text-blue-700';
    }
    return 'border-slate-200 bg-white text-slate-500';
  }
}

import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { interval, of, switchMap, takeWhile, catchError, map } from 'rxjs';
import { AuthService } from '../../../../../core/services/auth.service';
import { JobService } from '../../services/job.service';
import { PdfDocumentService } from '../../../template-management/services/pdf-document.service';
import { JobHeaderComponent } from '../../../../../shared/components/job-header/job-header.component';
import { WorkflowStep, JobStatus } from '../../../../../shared/types/job-workflow.types';

interface ProcessingStep {
  label: string;
  status: 'pending' | 'active' | 'done';
}

@Component({
  selector: 'app-processing',
  standalone: true,
  imports: [CommonModule, JobHeaderComponent],
  templateUrl: './processing.component.html'
})
export class ProcessingComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);

  readonly currentStep: WorkflowStep = 'PROCESSING';
  readonly jobStatus: JobStatus = 'Processing Fields';

  get job() {
    return this.jobService.draftJob;
  }

  progress = signal(0);
  steps = signal<ProcessingStep[]>([
    { label: 'Parsing PDF geometry', status: 'pending' },
    { label: 'Matching template fields', status: 'pending' },
    { label: 'Validating extracted values', status: 'pending' },
    { label: 'Building extraction data', status: 'pending' }
  ]);

  private timer?: ReturnType<typeof setInterval>;
  private subscriptionTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly router: Router,
    private readonly jobService: JobService,
    private readonly pdfDocumentService: PdfDocumentService
  ) {}

  ngOnInit(): void {
    const job = this.job();
    if (!job || !job.pdfDocumentId) {
      this.router.navigate(['/jobs/new']);
      return;
    }

    this.pollDocumentStatus(job.pdfDocumentId);
  }


  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.subscriptionTimer) clearInterval(this.subscriptionTimer);
  }

  private pollDocumentStatus(documentId: number): void {
    // Advance progress in a bounded way while waiting for backend processing
    const stepCount = this.steps().length;
    const updateSteps = (percent: number) => {
      const activeIndex = Math.min(Math.floor((percent / 100) * stepCount), stepCount - 1);
      this.steps.update(list =>
        list.map((s, i) => ({
          ...s,
          status: i < activeIndex ? 'done' : i === activeIndex ? 'active' : 'pending'
        }))
      );
    };

    this.subscriptionTimer = window.setInterval(() => {
      const next = Math.min(this.progress() + 8, 95);
      this.progress.set(next);
      updateSteps(next);
    }, 1000);

    interval(2000)
      .pipe(
        switchMap(() => this.pdfDocumentService.getDocument(documentId)),
        catchError(() => of(null)),
        takeWhile(document => {
          if (!document) {
            return true;
          }
          return document.status !== 'COMPLETED' && document.status !== 'FAILED';
        }, true)
      )
      .subscribe(document => {
        if (!document) {
          return;
        }

        if (document.status === 'COMPLETED') {
          this.progress.set(100);
          updateSteps(100);
          if (this.timer) clearInterval(this.timer);
          if (this.subscriptionTimer) clearInterval(this.subscriptionTimer);
          setTimeout(() => this.router.navigate(['/jobs/extraction']), 500);
          return;
        }

        if (document.status === 'FAILED') {
          this.progress.set(100);
          updateSteps(100);
          if (this.timer) clearInterval(this.timer);
          if (this.subscriptionTimer) clearInterval(this.subscriptionTimer);
          // Keep the user on the page so they can retry or review the failed document
          return;
        }
      });
  }

  onBack(): void {
  if (this.timer) clearInterval(this.timer);
  this.router.navigate(['/jobs/new']);
}
}

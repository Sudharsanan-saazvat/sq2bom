import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../../../core/services/auth.service';
import { JobService } from '../../services/job.service';
import { JobHeaderComponent } from '../../../../../shared/components/job-header/job-header.component';
import { WorkflowStep, JobStatus } from '../../../../../shared/types/job-workflow.types';

interface ReviewStep {
  label: string;
  status: 'pending' | 'active' | 'done';
}

@Component({
  selector: 'app-review',
  standalone: true,
  imports: [CommonModule, JobHeaderComponent],
  templateUrl: './review.component.html'
})
export class ReviewComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);

  readonly currentStep: WorkflowStep = 'REVIEW';
  readonly jobStatus: JobStatus = 'Reviewing Values';

  get job() {
    return this.jobService.draftJob;
  }

  progress = signal(0);
  steps = signal<ReviewStep[]>([
    { label: 'Validating components',    status: 'pending' },
    { label: 'Matching part numbers',    status: 'pending' },
    { label: 'Cross-checking materials', status: 'pending' },
    { label: 'Generating BOM table',     status: 'pending' }
  ]);

  private timer?: ReturnType<typeof setInterval>;

  constructor(private readonly router: Router, private readonly jobService: JobService) {}

  ngOnInit(): void {
    if (!this.job()) {
      this.router.navigate(['/jobs/new']);
      return;
    }
    this.runSimulatedProcessing();
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private runSimulatedProcessing(): void {
    const stepCount = this.steps().length;
    this.timer = setInterval(() => {
      const next = Math.min(this.progress() + 4, 100);
      this.progress.set(next);

      const activeIndex = Math.min(Math.floor((next / 100) * stepCount), stepCount - 1);
      this.steps.update(list =>
        list.map((s, i) => ({
          ...s,
          status: i < activeIndex ? 'done' : i === activeIndex ? 'active' : 'pending'
        }))
      );

      if (next >= 100) {
        this.steps.update(list => list.map(s => ({ ...s, status: 'done' })));
        clearInterval(this.timer);
        setTimeout(() => this.router.navigate(['/jobs/bom']), 500);
      }
    }, 160);
  }

  onBack(): void {
    if (this.timer) clearInterval(this.timer);
    this.router.navigate(['/jobs/extraction']);
  }

  onCancel(): void {
    if (this.timer) clearInterval(this.timer);
    this.jobService.clearDraftJob();
    this.router.navigate(['/jobs/new']);
  }
}
import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkflowStep, JobStatus, CurrentUser } from '../../types/job-workflow.types';

@Component({
  selector: 'app-job-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './job-header.component.html',
})
export class JobHeaderComponent {
  readonly jobNumber = input<string>('');
  readonly jobStatus = input<JobStatus>('Draft');
  readonly currentStep = input<WorkflowStep>('DETAILS');
  readonly user = input<CurrentUser>({ name: '', role: '', initials: '' });
  readonly pageTitle = input<string>('');
  readonly pageSubtitle = input<string>('');

  readonly steps: { key: WorkflowStep; label: string; number: number }[] = [
    { key: 'DETAILS', label: 'Details', number: 1 },
    { key: 'PROCESSING', label: 'Processing', number: 2 },
    { key: 'EXTRACTION', label: 'Extraction', number: 3 },
    { key: 'REVIEW', label: 'Review', number: 4 },
    { key: 'BOM', label: 'BOM', number: 5 },
  ];

  readonly stepOrder: Record<WorkflowStep, number> = {
    DETAILS: 1,
    PROCESSING: 2,
    EXTRACTION: 3,
    REVIEW: 4,
    BOM: 5,
  };

  isCompleted(stepKey: WorkflowStep): boolean {
    return this.stepOrder[stepKey] < this.stepOrder[this.currentStep()];
  }

  isCurrent(stepKey: WorkflowStep): boolean {
    return stepKey === this.currentStep();
  }

  isUpcoming(stepKey: WorkflowStep): boolean {
    return this.stepOrder[stepKey] > this.stepOrder[this.currentStep()];
  }

  getStatusBadgeClass(): string {
    const status = this.jobStatus();
    switch (status) {
      case 'Draft':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'Processing Fields':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Extraction':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200'; // ← add
      case 'Reviewing Values':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'BOM Ready':
        return 'bg-violet-50 text-violet-700 border-violet-200';
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Failed':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  }

  getStatusIcon(): string {
    const status = this.jobStatus();
    switch (status) {
      case 'Draft':
        return '○';
      case 'Processing Fields':
        return '⟳';
      case 'Extraction':
        return '⊡'; // ← add
      case 'Reviewing Values':
        return '◎';
      case 'BOM Ready':
        return '✦';
      case 'Completed':
        return '✓';
      case 'Failed':
        return '✕';
      default:
        return '○';
    }
  }
}

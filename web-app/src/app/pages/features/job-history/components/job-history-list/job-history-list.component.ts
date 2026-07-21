import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../../core/services/auth.service';
import { JobService } from '../../../jobs/services/job.service';
import { JobStatus } from '../../../jobs/models/job.model';

const PAGE_SIZE = 5;

@Component({
  selector: 'app-job-history-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './job-history-list.component.html'
})
export class JobHistoryListComponent {
  readonly auth = inject(AuthService);

  // Getter for the logged-in user's display name
  currentUserName = computed(() => {
    const user = this.auth.currentUser();
    return user?.fullName || user?.username || 'Current User';
  });

  // Convert plain properties to reactive Signals
  search = signal('');
  status = signal<JobStatus | 'All'>('All');
  template = signal('All');
  dateFrom = signal('');
  dateTo = signal('');
  page = signal(1);
  pageSize = PAGE_SIZE;

  statuses: JobStatus[];
  templates: string[];

  constructor(private jobService: JobService) {
    this.statuses = jobService.statuses;
    this.templates = jobService.templates;
  }

  // Automatically recalculates whenever any underlying filter signal changes
  filteredJobs = computed(() => {
    return this.jobService.filterJobs({
      search: this.search(),
      status: this.status(),
      template: this.template(),
      dateFrom: this.dateFrom(),
      dateTo: this.dateTo()
    });
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filteredJobs().length / PAGE_SIZE)));

  pagedJobs = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filteredJobs().slice(start, start + PAGE_SIZE);
  });

  clearFilters(): void {
    this.search.set('');
    this.status.set('All');
    this.template.set('All');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.page.set(1);
  }

  prevPage(): void {
    if (this.page() > 1) this.page.update(p => p - 1);
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) this.page.update(p => p + 1);
  }

  exportJob(id: string): void {
    console.log('Export job', id);
  }
}
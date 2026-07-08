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
  search = '';
  status: JobStatus | 'All' = 'All';
  template = 'All';
  dateFrom = '';
  dateTo = '';
  page = signal(1);
  pageSize = PAGE_SIZE;

  statuses: JobStatus[];
  templates: string[];

  constructor(private jobService: JobService) {
    this.statuses = jobService.statuses;
    this.templates = jobService.templates;
  }

  filteredJobs = computed(() => {
    // signal read forces recompute; ngModel fields are plain properties so we
    // recompute via the page signal changing on every filter interaction above
    return this.jobService.filterJobs({
      search: this.search,
      status: this.status,
      template: this.template,
      dateFrom: this.dateFrom,
      dateTo: this.dateTo
    });
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filteredJobs().length / PAGE_SIZE)));

  pagedJobs = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filteredJobs().slice(start, start + PAGE_SIZE);
  });

  clearFilters(): void {
    this.search = '';
    this.status = 'All';
    this.template = 'All';
    this.dateFrom = '';
    this.dateTo = '';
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

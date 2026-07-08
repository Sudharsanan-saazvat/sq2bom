import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { JobService } from '../../../jobs/services/job.service';
import { Job } from '../../../jobs/models/job.model';

@Component({
  selector: 'app-job-history-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './job-detail.component.html'
})
export class JobDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly jobService = inject(JobService);

  job: Job | null = null;

  ngOnInit(): void {
    const jobId = this.route.snapshot.paramMap.get('id');
    if (jobId) {
      this.job = this.jobService.getJobById(jobId) ?? null;
    }
  }

  downloadExcel(): void {
    console.log('Exporting data to Excel format...', this.job?.bomItems);
  }

  downloadPdf(): void {
    console.log('Exporting summary document to PDF layout...', this.job?.bomItems);
  }

  downloadOriginalPdf(): void {
    console.log('Fetching source file stream reference...');
  }
}
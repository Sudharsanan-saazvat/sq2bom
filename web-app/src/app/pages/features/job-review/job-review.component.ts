import { Component, Input } from '@angular/core';
import { NgIf, JsonPipe } from '@angular/common';
import { JobReviewService } from './services/job-review.service';

@Component({
  selector: 'app-job-review',
  standalone: true,
  imports: [NgIf, JsonPipe],
  template: `
    <div *ngIf="extraction">
      <!-- Minimal non-intrusive review UI (not routed by default) -->
      <h3>Job Review (hidden)</h3>
      <pre>{{ extraction | json }}</pre>
    </div>
  `
})
export class JobReviewComponent {
  @Input() documentId?: number;
  extraction: any;

  constructor(private reviewService: JobReviewService) {}

  ngOnInit() {
    if (this.documentId) {
      this.reviewService.fetchExtraction(this.documentId).subscribe(data => this.extraction = data);
    }
  }
}

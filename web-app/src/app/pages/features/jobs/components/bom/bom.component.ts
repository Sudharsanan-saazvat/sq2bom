import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../../core/services/auth.service';
import { JobService } from '../../services/job.service';
import { BomItem } from '../../models/job.model';
import { JobHeaderComponent } from '../../../../../shared/components/job-header/job-header.component';
import { WorkflowStep, JobStatus } from '../../../../../shared/types/job-workflow.types';

function uid(): string {
  return `bom_${Math.random().toString(36).slice(2, 9)}`;
}

const PAGE_SIZE = 6;

@Component({
  selector: 'app-bom',
  standalone: true,
  imports: [CommonModule, FormsModule, JobHeaderComponent],
  templateUrl: './bom.component.html',
})
export class BomComponent implements OnInit {
  readonly auth = inject(AuthService);

  get job() {
    return this.jobService.draftJob;
  }

  readonly currentStep: WorkflowStep = 'BOM';
  readonly jobStatus: JobStatus = 'BOM Ready';

  items = signal<BomItem[]>([]);
  page = signal(1);

  totalQuantity = computed(() =>
    this.items().reduce((sum, i) => sum + (Number(i.quantity) || 0), 0),
  );
  distinctMaterials = computed(() => new Set(this.items().map((i) => i.material)).size);
  totalPages = computed(() => Math.max(1, Math.ceil(this.items().length / PAGE_SIZE)));
  pagedItems = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.items().slice(start, start + PAGE_SIZE);
  });

  constructor(
    private readonly router: Router,
    private readonly jobService: JobService,
  ) {}

  ngOnInit(): void {
    if (!this.job()) {
      this.router.navigate(['/jobs/new']);
      return;
    }
    const existing = this.job()?.bomItems;
    this.items.set(
      existing && existing.length
        ? existing
        : [
            {
              id: uid(),
              slNo: 1,
              partNumber: 'PN-4471-A',
              description: 'Pump housing, cast iron',
              quantity: 1,
              unit: 'ea',
              material: 'Cast Iron',
              remarks: '',
            },
            {
              id: uid(),
              slNo: 2,
              partNumber: 'PN-4471-B',
              description: 'Impeller shaft',
              quantity: 1,
              unit: 'ea',
              material: 'SS316',
              remarks: '',
            },
            {
              id: uid(),
              slNo: 3,
              partNumber: 'PN-4471-C',
              description: 'Sealing gasket',
              quantity: 2,
              unit: 'ea',
              material: 'Rubber',
              remarks: 'Replace every service',
            },
          ],
    );
  }

  private renumber(): void {
    this.items.update((list) => list.map((it, i) => ({ ...it, slNo: i + 1 })));
  }

  addRow(): void {
    this.items.update((list) => [
      ...list,
      {
        id: uid(),
        slNo: list.length + 1,
        partNumber: '',
        description: '',
        quantity: 1,
        unit: 'ea',
        material: '',
        remarks: '',
      },
    ]);
    this.page.set(this.totalPages());
  }

  removeRow(id: string): void {
    this.items.update((list) => list.filter((i) => i.id !== id));
    this.renumber();
    if (this.page() > this.totalPages()) this.page.set(this.totalPages());
  }

  prevPage(): void {
    if (this.page() > 1) this.page.update((p) => p - 1);
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) this.page.update((p) => p + 1);
  }

  exportExcel(): void {
    // TODO: wire to real export service once backend is ready
    console.log('Export to Excel', this.items());
  }

  exportPdf(): void {
    // TODO: wire to real export service once backend is ready
    console.log('Export to PDF', this.items());
  }

  onBack(): void {
    this.router.navigate(['/jobs/review']);
  }

 onFinalize(): void {
    this.jobService.setDraftBomItems(this.items());
    const saved = this.jobService.finalizeDraftJob();
    if (saved) {
      // ⬇️ Updated from '/job-history' to '/quote-history'
      this.router.navigate(['/quote-history', saved.id]); 
    }
  
  }
}

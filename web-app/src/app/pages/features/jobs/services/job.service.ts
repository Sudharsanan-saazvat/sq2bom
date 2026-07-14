import { Injectable, signal, computed } from '@angular/core';
import { Job, BomItem, JobFilter, JobStatus, ExtractedField } from '../models/job.model';

function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function mockBomItems(count: number): BomItem[] {
  return Array.from({ length: count }).map((_, i) => ({
    id: uid('bom'),
    slNo: i + 1,
    partNumber: `PN-${1000 + i}`,
    description: `Component description ${i + 1}`,
    quantity: Math.ceil(Math.random() * 10),
    unit: ['pcs', 'kg', 'm', 'set'][i % 4],
    material: ['Steel', 'Aluminium', 'Copper', 'Plastic'][i % 4],
    remarks: ''
  }));
}

const MOCK_JOBS: Job[] = [
  {
    id: uid('job'),
    jobNumber: 'JOB-2026-001',
    jobName: 'Pump Assembly Rev A',
    template: 'Mechanical BOM Template',
    templateVersion: 'v1.2',
    status: 'Completed',
    createdBy: 'A. Kumar',
    createdAt: new Date('2026-06-02T10:15:00'),
    updatedAt: new Date('2026-06-02T11:02:00'),
    updatedBy: 'A. Kumar',
    pdfFileName: 'pump-assembly-rev-a.pdf',
    bomItems: mockBomItems(8),
    extractedFields: [
      { key: 'material', label: 'Material', value: 'Steel Alloy', confidence: 94, status: 'valid' },
      { key: 'quantity', label: 'Quantity', value: '12', confidence: 91, status: 'valid' },
      { key: 'description', label: 'Description', value: 'Pump housing assembly', confidence: 88, status: 'warning' },
      { key: 'partNumber', label: 'Part Number', value: 'PN-1001', confidence: 97, status: 'valid' }
    ],
    currentStep: 4,
    extractionProgress: 100,
    confidenceScore: 94,
    reviewCompleted: true,
    extractionStatus: 'Completed',
    history: [
      { id: uid('h'), action: 'Job created', by: 'A. Kumar', at: new Date('2026-06-02T10:15:00') },
      { id: uid('h'), action: 'Extraction completed', by: 'System', at: new Date('2026-06-02T10:22:00') },
      { id: uid('h'), action: 'BOM approved', by: 'A. Kumar', at: new Date('2026-06-02T11:02:00') }
    ]
  },
  {
    id: uid('job'),
    jobNumber: 'JOB-2026-002',
    jobName: 'Gearbox Housing',
    template: 'Mechanical BOM Template',
    templateVersion: 'v1.2',
    status: 'Failed',
    createdBy: 'S. Rao',
    createdAt: new Date('2026-06-05T09:00:00'),
    updatedAt: new Date('2026-06-05T09:05:00'),
    updatedBy: 'System',
    pdfFileName: 'gearbox-housing.pdf',
    bomItems: [],
    currentStep: 2,
    extractionProgress: 42,
    confidenceScore: 54,
    reviewCompleted: false,
    extractionStatus: 'Running',
    history: [
      { id: uid('h'), action: 'Job created', by: 'S. Rao', at: new Date('2026-06-05T09:00:00') },
      { id: uid('h'), action: 'Extraction failed — low OCR confidence', by: 'System', at: new Date('2026-06-05T09:05:00') }
    ]
  },
  {
    id: uid('job'),
    jobNumber: 'JOB-2026-003',
    jobName: 'Control Panel Wiring',
    template: 'Electrical BOM Template',
    templateVersion: 'v2.0',
    status: 'Processing',
    createdBy: 'M. Iyer',
    createdAt: new Date('2026-07-01T14:30:00'),
    pdfFileName: 'control-panel-wiring.pdf',
    bomItems: [],
    currentStep: 2,
    extractionProgress: 16,
    confidenceScore: 0,
    reviewCompleted: false,
    extractionStatus: 'Running',
    history: [
      { id: uid('h'), action: 'Job created', by: 'M. Iyer', at: new Date('2026-07-01T14:30:00') }
    ]
  },
  {
    id: uid('job'),
    jobNumber: 'JOB-2026-004',
    jobName: 'Conveyor Frame Rev C',
    template: 'Mechanical BOM Template',
    templateVersion: 'v1.2',
    status: 'Draft',
    createdBy: 'A. Kumar',
    createdAt: new Date('2026-07-05T16:45:00'),
    pdfFileName: 'conveyor-frame-rev-c.pdf',
    bomItems: [],
    currentStep: 1,
    extractionProgress: 0,
    confidenceScore: 0,
    reviewCompleted: false,
    extractionStatus: 'Idle',
    history: [
      { id: uid('h'), action: 'Job created', by: 'A. Kumar', at: new Date('2026-07-05T16:45:00') }
    ]
  },
  {
    id: uid('job'),
    jobNumber: 'JOB-2026-005',
    jobName: 'Hydraulic Cylinder Set',
    template: 'Mechanical BOM Template',
    templateVersion: 'v1.3',
    status: 'Completed',
    createdBy: 'S. Rao',
    createdAt: new Date('2026-07-06T08:20:00'),
    updatedAt: new Date('2026-07-06T09:00:00'),
    updatedBy: 'S. Rao',
    pdfFileName: 'hydraulic-cylinder-set.pdf',
    bomItems: mockBomItems(12),
    currentStep: 4,
    extractionProgress: 100,
    confidenceScore: 96,
    reviewCompleted: true,
    extractionStatus: 'Completed',
    history: [
      { id: uid('h'), action: 'Job created', by: 'S. Rao', at: new Date('2026-07-06T08:20:00') },
      { id: uid('h'), action: 'Extraction completed', by: 'System', at: new Date('2026-07-06T08:30:00') },
      { id: uid('h'), action: 'BOM approved', by: 'S. Rao', at: new Date('2026-07-06T09:00:00') }
    ]
  }
];

@Injectable({ providedIn: 'root' })
export class JobService {
  private readonly _jobs = signal<Job[]>(MOCK_JOBS);
  readonly jobs = this._jobs.asReadonly();

  readonly stats = computed(() => {
    const jobs = this._jobs();
    const now = new Date();
    const thisMonth = jobs.filter(
      j => j.createdAt.getMonth() === now.getMonth() && j.createdAt.getFullYear() === now.getFullYear()
    ).length;
    return {
      total: jobs.length,
      completed: jobs.filter(j => j.status === 'Completed').length,
      failed: jobs.filter(j => j.status === 'Failed').length,
      thisMonth
    };
  });

  // ----- draft-in-progress job (used while walking through steps 1-4) -----
  private readonly _draftJob = signal<Job | null>(null);
  readonly draftJob = this._draftJob.asReadonly();

  startNewJob(jobName: string, jobNumber: string, template: string, templateVersion: string, pdfFileName: string, pdfFileUrl?: string, pdfDocumentId?: number): Job {
    const job: Job = {
      id: uid('job'),
      jobNumber,
      jobName,
      template,
      templateVersion,
      status: 'Draft',
      createdBy: 'Current User',
      createdAt: new Date(),
      pdfFileName,
      pdfDocumentId,
      pdfFileUrl,
      bomItems: [],
      extractedFields: [],
      currentStep: 1,
      extractionProgress: 0,
      confidenceScore: 0,
      reviewCompleted: false,
      extractionStatus: 'Idle',
      history: [{ id: uid('h'), action: 'Job created', by: 'Current User', at: new Date() }]
    };
    this._draftJob.set(job);
    return job;
  }

  setDraftExtractedFields(fields: Job['extractedFields']): void {
    const job = this._draftJob();
    if (!job) return;
    this._draftJob.set({ ...job, extractedFields: fields });
  }

  setDraftBomItems(items: BomItem[]): void {
    const job = this._draftJob();
    if (!job) return;
    this._draftJob.set({ ...job, bomItems: items });
  }

  updateDraftJob(updates: Partial<Job>): void {
    const job = this._draftJob();
    if (!job) return;
    this._draftJob.set({ ...job, ...updates });
  }

  finalizeDraftJob(): Job | null {
    const job = this._draftJob();
    if (!job) return null;
    const finalized: Job = {
      ...job,
      status: 'Completed',
      updatedAt: new Date(),
      updatedBy: 'Current User',
      history: [...(job.history ?? []), { id: uid('h'), action: 'BOM approved', by: 'Current User', at: new Date() }]
    };
    this._jobs.update(list => [finalized, ...list]);
    this._draftJob.set(null);
    return finalized;
  }

  clearDraftJob(): void {
    this._draftJob.set(null);
  }

  // ----- job history / list -----
  getJobById(id: string): Job | undefined {
    return this._jobs().find(j => j.id === id);
  }

  filterJobs(filter: JobFilter): Job[] {
    let list = this._jobs();
    if (filter.search) {
      const s = filter.search.toLowerCase();
      list = list.filter(
        j => j.jobNumber.toLowerCase().includes(s) || j.jobName.toLowerCase().includes(s)
      );
    }
    if (filter.status && filter.status !== 'All') {
      list = list.filter(j => j.status === filter.status);
    }
    if (filter.template && filter.template !== 'All') {
      list = list.filter(j => j.template === filter.template);
    }
    if (filter.dateFrom) {
      const from = new Date(filter.dateFrom);
      list = list.filter(j => j.createdAt >= from);
    }
    if (filter.dateTo) {
      const to = new Date(filter.dateTo);
      to.setHours(23, 59, 59, 999);
      list = list.filter(j => j.createdAt <= to);
    }
    return [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  private updateJob(jobId: string, updates: Partial<Job>): void {
    this._jobs.update(list =>
      list.map(job => (job.id === jobId ? { ...job, ...updates } : job))
    );
  }

  startExtraction(jobId: string): void {
    this.updateJob(jobId, {
      status: 'Processing',
      currentStep: 2,
      extractionProgress: 0,
      confidenceScore: 0,
      reviewCompleted: false,
      extractionStatus: 'Running',
      history: this.buildHistory(jobId, 'Extraction started')
    });
  }

  updateProgress(jobId: string, progress: number): void {
    this.updateJob(jobId, {
      extractionProgress: Math.min(100, Math.max(0, progress)),
      extractionStatus: progress >= 100 ? 'Completed' : 'Running'
    });
  }

  completeExtraction(jobId: string): void {
    this.updateJob(jobId, {
      extractionProgress: 100,
      extractionStatus: 'Completed',
      confidenceScore: 92,
      history: this.buildHistory(jobId, 'Extraction completed')
    });
  }

  approveReview(jobId: string): void {
    this.updateJob(jobId, {
      currentStep: 4,
      reviewCompleted: true,
      status: 'Processing',
      confidenceScore: 92,
      history: this.buildHistory(jobId, 'Review approved')
    });
  }

  goToStep(jobId: string, step: 1 | 2 | 3 | 4): void {
    this.updateJob(jobId, { currentStep: step });
  }

  updateJobExtractedFields(jobId: string, fields: ExtractedField[]): void {
    this.updateJob(jobId, { extractedFields: fields, confidenceScore: this.calculateConfidence(fields) });
  }

  updateJobBomItems(jobId: string, items: BomItem[]): void {
    this.updateJob(jobId, {
      bomItems: items,
      updatedAt: new Date(),
      updatedBy: 'Current User',
      history: this.buildHistory(jobId, 'BOM edited')
    });
  }

  private buildHistory(jobId: string, action: string): Job['history'] {
    const job = this.getJobById(jobId);
    return [...(job?.history ?? []), { id: uid('h'), action, by: 'Current User', at: new Date() }];
  }

  private calculateConfidence(fields: ExtractedField[]): number {
    if (!fields.length) return 0;
    const average = fields.reduce((sum, field) => sum + field.confidence, 0) / fields.length;
    return Math.round(average);
  }

  get templates(): string[] {
    return Array.from(new Set(this._jobs().map(j => j.template)));
  }

  get statuses(): JobStatus[] {
    return ['Draft', 'Processing', 'Completed', 'Failed'];
  }
}

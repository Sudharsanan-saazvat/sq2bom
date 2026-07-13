import {
  Component,
  signal,
  computed,
  OnInit
}                              from '@angular/core';
import { CommonModule }         from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators
}                              from '@angular/forms';

// PrimeNG
import { CardModule }           from 'primeng/card';
import { ButtonModule }         from 'primeng/button';
import { InputTextModule }      from 'primeng/inputtext';
import { InputNumberModule }    from 'primeng/inputnumber';
import { DropdownModule }       from 'primeng/dropdown';
import { MultiSelectModule }    from 'primeng/multiselect';
import { FileUploadModule }     from 'primeng/fileupload';
import { TableModule }          from 'primeng/table';
import { TagModule }            from 'primeng/tag';
import { DividerModule }        from 'primeng/divider';
import { ToastModule }          from 'primeng/toast';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { AccordionModule }      from 'primeng/accordion';
import { BadgeModule }          from 'primeng/badge';
import { MessageModule }        from 'primeng/message';
import { TooltipModule }        from 'primeng/tooltip';
import { MessageService }       from 'primeng/api';

// Services & Models
import { ExtractionService }    from '../../core/services/extraction.service';
import { BomGeneratorService }  from '../../core/services/bom-generator.service';
import { ExtractionResult }     from '../../core/models/extraction.model';
import { BomResponseLine }      from '../../core/models/bom-generation.model';

@Component({
  selector:    'app-bom-generator',
  standalone:  true,
  imports:     [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    CardModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    DropdownModule,
    MultiSelectModule,
    FileUploadModule,
    TableModule,
    TagModule,
    DividerModule,
    ToastModule,
    ProgressSpinnerModule,
    AccordionModule,
    BadgeModule,
    MessageModule,
    TooltipModule
  ],
  templateUrl: './bom-generator.component.html',
  styleUrl:    './bom-generator.component.scss'
})
export class BomGeneratorComponent implements OnInit {

  // ── State Signals ──────────────────────────────
  currentStep       = signal<1 | 2 | 3>(1);
  extractionResult  = signal<ExtractionResult | null>(null);
  bomLines          = signal<BomResponseLine[]>([]);
  selectedFile      = signal<File | null>(null);

  // ── Computed ───────────────────────────────────
  verifiedLines = computed(() =>
    this.bomLines().filter(l => l.status === 'VERIFIED')
  );
  unverifiedLines = computed(() =>
    this.bomLines().filter(l => l.status === 'UNVERIFIED_INVENTORY_ALERT')
  );
  verificationRate = computed(() => {
    const total = this.bomLines().length;
    if (!total) return 0;
    return Math.round((this.verifiedLines().length / total) * 100);
  });

  // ── Form ───────────────────────────────────────
  bomForm!: FormGroup;

  // ── Dropdown Options ───────────────────────────
  refrigerantOptions = [
    { label: 'R-454B', value: 'R-454B' },
    { label: 'R-410A', value: 'R-410A' },
    { label: 'R-22',   value: 'R-22'   },
    { label: 'R-32',   value: 'R-32'   },
    { label: 'R-134A', value: 'R-134A' }
  ];

  flagOptions = [
    { label: 'Humidifier',    value: 'HUMIDIFIER'    },
    { label: 'Sound Jacket',  value: 'SOUND_JACKET'  },
    { label: 'Floor Stand',   value: 'FLOOR_STAND'   },
    { label: 'Hot Gas Reheat',value: 'HOT_GAS_REHEAT'},
    { label: 'EC Fan Motor',  value: 'EC_FAN_MOTOR'  }
  ];

  // ── Table Columns ──────────────────────────────
  columns = [
    { field: 'category',      header: 'Category',       width: '130px' },
    { field: 'componentName', header: 'Component',       width: '200px' },
    { field: 'partNumber',    header: 'Part Number',     width: '180px' },
    { field: 'quantity',      header: 'Qty',             width: '70px'  },
    { field: 'uom',           header: 'UOM',             width: '70px'  },
    { field: 'routing',       header: 'Routing',         width: '150px' },
    { field: 'status',        header: 'Status',          width: '120px' },
    { field: 'description',   header: 'Notes',           width: '200px' }
  ];

  constructor(
    private fb:               FormBuilder,
    private extractionService: ExtractionService,
    private bomService:        BomGeneratorService,
    private messageService:    MessageService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.checkExistingExtraction();
  }

  // ── Form Init ──────────────────────────────────
  private initForm(): void {
    this.bomForm = this.fb.group({
      modelCode:     ['', Validators.required],
      compressorRla: [null],
      heaterKw:      [null],
      heaterStages:  [null],
      refrigerant:   [null],
      activeFlags:   [[]],
      orderQuantity: [1, [Validators.required, Validators.min(1)]]
    });
  }

  // ── Check if we have a previous extraction ─────
  private checkExistingExtraction(): void {
    const existing = this.extractionService.getLastResult();
    if (existing) {
      this.extractionResult.set(existing);
      this.mapExtractionToForm(existing);
      this.currentStep.set(2);
    }
  }

  getBomRowClass(line: BomResponseLine): string {
  return line.status === 'UNVERIFIED_INVENTORY_ALERT' ? 'row-unverified' : '';
}
  // ── Step 1: PDF Upload ─────────────────────────
  onFileSelected(event: any): void {
    const file: File = event.files?.[0];
    if (!file) return;
    this.selectedFile.set(file);
    this.uploadAndExtract(file);
  }

  uploadAndExtract(file: File): void {
    this.messageService.add({
      severity: 'info',
      summary:  'Extracting PDF',
      detail:   'Sending to Python extraction engine...'
    });

    this.extractionService.extractPdf(file).subscribe({
      next: (result) => {
        this.extractionResult.set(result);
        this.mapExtractionToForm(result);
        this.currentStep.set(2);
        this.messageService.add({
          severity: 'success',
          summary:  'Extraction Complete',
          detail:   `Found ${result.final_record.summary.total_fields} fields across ${result.final_record.summary.total_sections} sections`
        });
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary:  'Extraction Failed',
          detail:   err?.error?.detail ?? 'Could not extract PDF. Check Python service.'
        });
      }
    });
  }

  // ── Map Extracted Fields to BOM Form ──────────
  private mapExtractionToForm(result: ExtractionResult): void {
    const specs    = result.final_record.specifications;
    const metadata = result.final_record.metadata;

    // Model number from metadata
    if (metadata.model_number) {
      this.bomForm.patchValue({ modelCode: metadata.model_number });
    }

    // Search all sections for key HVAC fields
    let compressorRla: number | null = null;
    let heaterKw:      number | null = null;
    let heaterStages:  number | null = null;
    let refrigerant:   string | null = null;

    for (const section of Object.values(specs)) {
      const fields = section.fields;

      // Compressor RLA
      for (const [label, value] of Object.entries(fields)) {
        const lbl = label.toLowerCase();

        if (!compressorRla && (lbl.includes('rla') || lbl.includes('comp') && lbl.includes('amp'))) {
          const parsed = parseFloat(value);
          if (!isNaN(parsed)) compressorRla = parsed;
        }

        // Heater kW
        if (!heaterKw && (lbl.includes('heater') || lbl.includes('heat')) && lbl.includes('kw')) {
          const parsed = parseFloat(value);
          if (!isNaN(parsed)) heaterKw = parsed;
        }

        // Heater Stages
        if (!heaterStages && lbl.includes('heater') && lbl.includes('stage')) {
          const parsed = parseInt(value);
          if (!isNaN(parsed)) heaterStages = parsed;
        }

        // Refrigerant
        if (!refrigerant && lbl.includes('refrigerant')) {
          const refMatch = value.match(/R-?\d{2,3}[A-Z]?/i);
          if (refMatch) {
            refrigerant = refMatch[0].toUpperCase().replace('R', 'R-').replace('R--', 'R-');
          }
        }
      }
    }

    // Patch form with found values
    this.bomForm.patchValue({
      compressorRla: compressorRla,
      heaterKw:      heaterKw,
      heaterStages:  heaterStages,
      refrigerant:   refrigerant
    });

    this.messageService.add({
      severity: 'info',
      summary:  'Form Auto-Filled',
      detail:   'Review extracted values before generating BOM'
    });
  }

  // ── Step 2: Generate BOM ───────────────────────
  generateBom(): void {
    if (this.bomForm.invalid) {
      this.bomForm.markAllAsTouched();
      this.messageService.add({
        severity: 'warn',
        summary:  'Validation Error',
        detail:   'Model Code and Order Quantity are required'
      });
      return;
    }

    const formVal = this.bomForm.value;
    const request = {
      modelCode:     formVal.modelCode.trim().toUpperCase(),
      compressorRla: formVal.compressorRla,
      heaterKw:      formVal.heaterKw,
      heaterStages:  formVal.heaterStages,
      refrigerant:   formVal.refrigerant,
      activeFlags:   formVal.activeFlags ?? [],
      orderQuantity: formVal.orderQuantity
    };

    this.bomService.generateBom(request).subscribe({
      next: (lines) => {
        this.bomLines.set(lines);
        this.currentStep.set(3);
        this.messageService.add({
          severity: 'success',
          summary:  'BOM Generated',
          detail:   `${lines.length} lines generated — ${this.verifiedLines().length} verified`
        });
      },
      error: (err) => {
        this.messageService.add({
          severity: 'error',
          summary:  'BOM Generation Failed',
          detail:   err?.error?.message ?? 'Check Spring Boot service'
        });
      }
    });
  }

  // ── Step 3: Export ─────────────────────────────
  exportCsv(): void {
    this.bomService.exportToCsv(this.bomLines());
    this.messageService.add({
      severity: 'success',
      summary:  'CSV Exported',
      detail:   `${this.bomLines().length} lines exported`
    });
  }

  // ── Navigation ─────────────────────────────────
  goToStep(step: 1 | 2 | 3): void {
    this.currentStep.set(step);
  }

  resetAll(): void {
    this.currentStep.set(1);
    this.extractionResult.set(null);
    this.bomLines.set([]);
    this.selectedFile.set(null);
    this.bomForm.reset({ orderQuantity: 1, activeFlags: [] });
    this.extractionService.clearResult();
    this.bomService.clearBom();
  }

  // ── Helpers ────────────────────────────────────
  getStatusSeverity(status: string): 'success' | 'danger' {
    return status === 'VERIFIED' ? 'success' : 'danger';
  }

  getStatusLabel(status: string): string {
    return status === 'VERIFIED' ? 'VERIFIED' : 'UNVERIFIED';
  }

  getSections(): { name: string; fields: { label: string; value: string }[] }[] {
    const result = this.extractionResult();
    if (!result) return [];
    return Object.entries(result.final_record.specifications).map(([name, data]) => ({
      name,
      fields: Object.entries(data.fields).map(([label, value]) => ({ label, value }))
    }));
  }

  isExtracting(): boolean {
    return this.extractionService.isExtracting();
  }

  isGenerating(): boolean {
    return this.bomService.isGenerating();
  }
}
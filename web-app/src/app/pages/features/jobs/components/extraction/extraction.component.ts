import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgxExtendedPdfViewerModule } from 'ngx-extended-pdf-viewer';
import { AuthService } from '../../../../../core/services/auth.service';
import { JobService } from '../../services/job.service';
import { ExtractedField } from '../../models/job.model';
import { JobHeaderComponent } from '../../../../../shared/components/job-header/job-header.component';
import { WorkflowStep, JobStatus } from '../../../../../shared/types/job-workflow.types';

function mockExtractedFields(): ExtractedField[] {
  return [
    // Unit Configuration
    { key: 'modelFamily',      label: 'Model Family',       value: 'MissionCritical Vertical', confidence: 96, status: 'valid' },
    { key: 'coolingConfig',    label: 'Cooling Config',      value: 'DX Packaged',              confidence: 95, status: 'valid' },
    { key: 'nominalCapacity',  label: 'Nominal Capacity',    value: '7 kW (2.0 tons)',          confidence: 94, status: 'valid' },
    { key: 'unitConfig',       label: 'Unit Config',         value: 'Upflow (Standard)',        confidence: 93, status: 'valid' },

    // Electrical & Condenser Data
    { key: 'unitPower',        label: 'Unit Power',          value: '277/1/60',                 confidence: 97, status: 'valid' },
    { key: 'heatRejection',    label: 'Heat Rejection',      value: '34.6 MBh',                 confidence: 91, status: 'valid' },
    { key: 'ewtLwt',           label: 'EWT / LWT',           value: '85 / 100°F',               confidence: 90, status: 'valid' },
    { key: 'flowRate',         label: 'Flow Rate',           value: '6.9 GPM',                  confidence: 88, status: 'valid' },
    { key: 'fluidType',        label: 'Fluid Type',          value: 'Water (100%)',             confidence: 92, status: 'valid' },
    { key: 'condenserType',    label: 'Condenser Type',      value: 'Coaxial / Plate',          confidence: 89, status: 'valid' },

    // Air Handling & Fan Data
    { key: 'airflowRate',      label: 'Airflow Rate',        value: '1,200 CFM',                confidence: 95, status: 'valid' },
    { key: 'espTsp',           label: 'ESP / TSP',           value: '0.3 / 0.89 in.w.g.',      confidence: 87, status: 'valid' },
    { key: 'fanType',          label: 'Fan Type',            value: 'ECM Direct Drive',         confidence: 94, status: 'valid' },
    { key: 'motorKw',          label: 'Motor KW / FLA',      value: '0.75 kW / 4.2A',          confidence: 91, status: 'valid' },
    { key: 'driveType',        label: 'Drive Type',          value: 'Direct Drive',             confidence: 96, status: 'valid' },
    { key: 'speedControl',     label: 'Speed Control',       value: 'Variable (0-10V)',         confidence: 93, status: 'valid' },
    { key: 'blowerQty',        label: 'Blower Qty',          value: '1',                        confidence: 98, status: 'valid' },
    { key: 'isolation',        label: 'Isolation',           value: 'Internal Spring',          confidence: 85, status: 'valid' },

    // Cooling & Reheat Data
    { key: 'grossNetCap',      label: 'Gross/Net Cap',       value: '28.9 / 26.4 TMBh',        confidence: 90, status: 'valid' },
    { key: 'mixedEat',         label: 'Mixed EAT',           value: '75 / 62.5°F',             confidence: 88, status: 'valid' },
    { key: 'coilLat',          label: 'Coil LAT',            value: '53.2 / 51.1°F',           confidence: 89, status: 'valid' },
    { key: 'highCapacity',     label: 'HGRH Capacity',       value: '18.2 MBh',                 confidence: 62, status: 'warning' },
    { key: 'sensibleCap',      label: 'Sensible Cap',        value: '23.1 TMBh',               confidence: 91, status: 'valid' },
    { key: 'shr',              label: 'SHR',                 value: '0.80',                     confidence: 93, status: 'valid' },

    // Component Config & Accessories
    { key: 'humidifier',       label: 'Humidifier Type/Cap', value: 'Infrared / 4.4 lbs/hr',   confidence: 88, status: 'valid' },
    { key: 'compressor',       label: 'Compressor Type/ERA', value: 'Scroll Hermetic / 58A',   confidence: 90, status: 'valid' },
    { key: 'filterOptions',    label: 'Filter Options',      value: 'MERV 8 (Standard)',        confidence: 92, status: 'valid' },
    { key: 'floorStands',      label: 'Floor Stands',        value: '12-inch Adjustable',      confidence: 87, status: 'valid' },
    { key: 'refrigerant',      label: 'Refrigerant',         value: 'R-454B',                   confidence: 12, status: 'error' },
    { key: 'controller',       label: 'Controller',          value: 'Advanced Microprocessor (BMS)', confidence: 95, status: 'valid' },
  ];
}

interface SectionDefinition {
  title: string;
  keywords: string[];
}

@Component({
  selector: 'app-extraction',
  standalone: true,
  imports: [CommonModule, FormsModule, NgxExtendedPdfViewerModule, JobHeaderComponent],
  templateUrl: './extraction.component.html'
})
export class ExtractionComponent implements OnInit {
  readonly auth = inject(AuthService);

  readonly currentStep: WorkflowStep = 'EXTRACTION';
  readonly jobStatus: JobStatus = 'Processing';

  get job() {
    return this.jobService.draftJob;
  }

  fields = signal<ExtractedField[]>([]);

  readonly sectionDefinitions: SectionDefinition[] = [
    {
      title: 'UNIT CONFIGURATION',
      keywords: ['model family', 'cooling config', 'nominal capacity', 'unit config', 'unit configuration', 'unit type']
    },
    {
      title: 'ELECTRICAL & CONDENSER DATA',
      keywords: ['unit power', 'heat rejection', 'ewt', 'lwt', 'ewt / lwt', 'flow rate', 'fluid type', 'condenser type']
    },
    {
      title: 'AIR HANDLING & FAN DATA',
      keywords: ['airflow rate', 'esp', 'tsp', 'esp / tsp', 'fan type', 'motor', 'drive type', 'speed control', 'blower qty', 'isolation']
    },
    {
      title: 'COOLING & REHEAT DATA',
      keywords: ['gross', 'net cap', 'mixed eat', 'coil lat', 'high capacity', 'hgrh', 'sensible cap', 'shr', 'reheat']
    },
    {
      title: 'COMPONENT CONFIG & ACCESSORIES',
      keywords: ['humidifier', 'compressor', 'filter', 'floor stand', 'refrigerant', 'controller']
    }
  ];

  constructor(private readonly router: Router, private readonly jobService: JobService) {}

  ngOnInit(): void {
    if (!this.job()) {
      this.router.navigate(['/jobs/new']);
      return;
    }

    const existing = this.job()?.extractedFields;
    this.fields.set(existing && existing.length ? existing : mockExtractedFields());
  }

  get sectionCards() {
    const normalised = this.fields().map(field => ({
      field,
      label: field.label.toLowerCase().replace(/[^a-z0-9]+/g, ' ')
    }));

    const sections = this.sectionDefinitions.map(section => ({
      title: section.title,
      fields: normalised
        .filter(item => section.keywords.some(keyword => item.label.includes(keyword)))
        .map(item => item.field)
    }));

    const matchedKeys = new Set(sections.flatMap(s => s.fields.map(f => f.key)));
    const remaining = this.fields().filter(field => !matchedKeys.has(field.key));

    const result = sections.filter(s => s.fields.length > 0);
    if (remaining.length) {
      result.push({ title: 'ADDITIONAL DATA', fields: remaining });
    }

    return result;
  }

  errorCount(): number {
    return this.fields().filter(f => f.status === 'error').length;
  }

  warningCount(): number {
    return this.fields().filter(f => f.status === 'warning').length;
  }

  onBack(): void {
    this.router.navigate(['/jobs/new']);
  }

  onReextract(): void {
    const existing = this.job()?.extractedFields;
    this.fields.set(existing && existing.length ? existing : mockExtractedFields());
  }

  onAddComponent(): void {
    // Opens a dialog / side panel to manually add a component field
    // Wire to your dialog service or emit an event as needed
    console.log('Add Component clicked');
  }

  onSaveDraft(): void {
    this.jobService.setDraftExtractedFields(this.fields());
  }

 onFinalizeBom(): void {
  this.jobService.setDraftExtractedFields(this.fields());
  this.router.navigate(['/jobs/processing']); 
}
}

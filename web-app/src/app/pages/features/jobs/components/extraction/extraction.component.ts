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
import { PdfExtractionService } from '../../../template-management/services/pdf-extraction.service';

function mockExtractedFields(): ExtractedField[] {
  return [
    // ── UNIT CONFIGURATION ──
    { key: 'modelFamily', label: 'Model Family', value: 'MissionCritical Vertical', confidence: 99, status: 'valid' },
    { key: 'coolingConfig', label: 'Cooling Configuration', value: 'DX Packaged Water Cooled', confidence: 99, status: 'valid' },
    { key: 'nominalCapacity', label: 'Cooling Capacity (Nominal)', value: '7 kW (2.0 Tons)', confidence: 99, status: 'valid' },
    { key: 'capacityControl', label: 'Cooling Capacity Control', value: 'Single Circuit Scroll Two-Stage Compressor', confidence: 98, status: 'valid' },
    { key: 'unitType', label: 'Unit Type Descriptive', value: '7 kW/2.0 Ton (Single 2-Speed) Nom. MC Packaged Air Handling Unit', confidence: 98, status: 'valid' },
    { key: 'economizer', label: 'Economizer Option', value: 'No Dual-Cool / Economizer Options', confidence: 99, status: 'valid' },

    // ── ELECTRICAL & CONDENSER DATA ──
    { key: 'unitPower', label: 'Main Power Source', value: '277V / 1 Phase / 60Hz', confidence: 99, status: 'valid' },
    { key: 'unitNameplate', label: 'Unit Nameplate Ratings', value: '25.0 FLA | 28.8 MCA | 40 MOP', confidence: 97, status: 'valid' },
    { key: 'heatRejection', label: 'Total Heat of Rejection', value: '34.6 MBh', confidence: 98, status: 'valid' },
    { key: 'ewtLwt', label: 'EWT / LWT Range', value: '85.0°F / 100.0°F', confidence: 99, status: 'valid' },
    { key: 'flowRate', label: 'Fluid Flow Rate @ PD', value: '4.6 gpm @ 5.4 ft w.g.', confidence: 98, status: 'valid' },
    { key: 'fluidType', label: 'Condenser Fluid Type', value: 'Water (100%)', confidence: 99, status: 'valid' },
    { key: 'condenserType', label: 'Coil Construction Type', value: 'Coaxial', confidence: 97, status: 'valid' },
    { key: 'controlValve', label: 'Condenser Control Valve', value: '2-Way, Modulating (400 psig) [Cv: 7.4]', confidence: 95, status: 'valid' },
    { key: 'headPressure', label: 'Head Pressure Control', value: 'Electronic 2-Way Control Valve + Low EWT Kit', confidence: 96, status: 'valid' },

    // ── AIR HANDLING & FAN DATA ──
    { key: 'airflowRate', label: 'Total Airflow Rate', value: '1,200 cfm', confidence: 99, status: 'valid' },
    { key: 'outdoorAirflow', label: 'Outdoor Airflow Rate', value: '00 cfm OA / 0.0%', confidence: 98, status: 'valid' },
    { key: 'espTsp', label: 'Static Pressure (ESP / TSP)', value: '0.30 in w.g. / 0.89 in w.g.', confidence: 96, status: 'valid' },
    { key: 'fanType', label: 'Fan Configuration & Qty', value: 'ECM Direct Drive BI Impeller (Qty 1)', confidence: 98, status: 'valid' },
    { key: 'motorKw', label: 'Motor Power / FLA', value: '1.0 kW / 3.7 FLA (Each)', confidence: 99, status: 'valid' },
    { key: 'speedControl', label: 'Fan Speed Control Type', value: 'Constant Speed', confidence: 95, status: 'valid' },
    { key: 'airPattern', label: 'Air Handling Air Pattern', value: 'Up-Flow: Free Front Return, Top Ducted Discharge', confidence: 97, status: 'valid' },
    { key: 'pipingLoc', label: 'Piping Connection Location', value: 'Top Piping Connections', confidence: 99, status: 'valid' },

    // ── COOLING & REHEAT DATA ──
    { key: 'grossCapacity', label: 'Cooling Gross Capacity', value: '28.9 TMBh / 24.5 SMBh', confidence: 97, status: 'valid' },
    { key: 'netCapacity', label: 'Cooling Net Capacity', value: '28.1 TMBh / 23.7 SMBh', confidence: 96, status: 'valid' },
    { key: 'mixedEat', label: 'Mixed Air EAT', value: '72.0°F DB / 60.0°F WB', confidence: 98, status: 'valid' },
    { key: 'coilLat', label: 'Cooling Coil LAT', value: '53.2°F DB / 51.1°F WB', confidence: 98, status: 'valid' },
    { key: 'coilStructure', label: 'Cooling Coil Construction', value: '3.2 ft² / 4 Rows / 12 FPI (Aluminum Finned, Copper Tube)', confidence: 95, status: 'valid' },
    { key: 'hgrhCapacity', label: 'Hot Gas Reheat Capacity', value: '23.4 MBh (Snap Acting)', confidence: 99, status: 'valid' },
    { key: 'reheatLat', label: 'Reheat LAT (@ Max Output)', value: '71.2°F DB / 58.3°F WB', confidence: 95, status: 'valid' },
    { key: 'reheatStructure', label: 'Reheat Coil Construction', value: '3.2 ft² / 1 Row / 12 FPI (Aluminum Finned, Copper Tube)', confidence: 94, status: 'valid' },
    { key: 'reheatControl', label: 'Reheat System Control', value: 'On/Off Control', confidence: 96, status: 'valid' },

    // ── COMPONENT CONFIG & ACCESSORIES ──
    { key: 'humidifier', label: 'Humidifier Type & Draw', value: 'Steam Canister (5 lb/hr / 6.1 FLA) [Always Available]', confidence: 99, status: 'valid' },
    { key: 'compressor', label: 'Compressor Specifications', value: '2-Speed Scroll (106.0 LRA / 15.2 RLA)', confidence: 98, status: 'valid' },
    { key: 'compLocation', label: 'Compressor Unit Location', value: 'Packaged Unit / Sound Jacket Included', confidence: 95, status: 'valid' },
    { key: 'filterOptions', label: 'Air Filter Options', value: '2” Merv-8 Filter (1 Set of Spare Filters Included)', confidence: 99, status: 'valid' },
    { key: 'floorStands', label: 'Floor Stands / Framework', value: '4" High Floor Stand (Adjustable 3.2" - 6")', confidence: 97, status: 'valid' },
    { key: 'refrigerant', label: 'Refrigerant Type Spec', value: 'R-454B (UL 60335-2-40 Compliant)', confidence: 100, status: 'valid' },
    { key: 'controller', label: 'System Control/BMS Type', value: 'MC-Series Controller, Unit-Mounted Display (RS-485 & Ethernet: BACnet, Modbus)', confidence: 96, status: 'valid' },
    { key: 'plenums', label: 'Supply Air Plenums', value: 'Top 2-Way Field Installed Plenum Discharge Box with Adjustable Grilles', confidence: 97, status: 'valid' },
    { key: 'safetyDevices', label: 'Safety & Leak Protection', value: 'Factory Installed Firestat / Remote Probe-Spot Water-Leak Detector', confidence: 95, status: 'valid' },
    { key: 'vibrationIsolators', label: 'Vibration Isolation Pack', value: 'Neoprene Floor Mounted Vibration Isolators', confidence: 98, status: 'valid' },
    { key: 'warranty', label: 'Equipment Warranty', value: '4 Year Extended (5 Yr Total) Compressor Warranty (Parts Only)', confidence: 99, status: 'valid' }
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
  private readonly router = inject(Router);
  private readonly jobService = inject(JobService);
  private readonly pdfExtractionService = inject(PdfExtractionService);

  readonly currentStep: WorkflowStep = 'EXTRACTION';
  readonly jobStatus: JobStatus = 'Extraction';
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
      keywords: ['unit power', 'unit nameplate', 'heat rejection', 'ewt', 'lwt', 'ewt / lwt', 'flow rate', 'fluid type', 'condenser type', 'control valve']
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

  ngOnInit(): void {
    const job = this.job();
    if (!job || !job.pdfDocumentId) {
      this.router.navigate(['/jobs/new']);
      return;
    }

    const existing = job.extractedFields;
    if (existing && existing.length) {
      this.fields.set(existing);
      return;
    }

    this.fetchExtractionResults(job.pdfDocumentId);
  }

  private fetchExtractionResults(documentId: number): void {
    this.pdfExtractionService.getExtractionResults(documentId).subscribe(result => {
      if (!result) {
        this.fields.set(mockExtractedFields());
        return;
      }

      const parsedFields = this.mapResultToFields(result);
      if (parsedFields.length) {
        this.fields.set(parsedFields);
        this.jobService.setDraftExtractedFields(parsedFields);
      } else {
        this.fields.set(mockExtractedFields());
      }
    });
  }

  private mapResultToFields(result: any): ExtractedField[] {
    const fields: ExtractedField[] = [];
    const pages = result.pages || [];

    for (const page of pages) {
      const extractedFields = page.extracted_fields || {};
      for (const [key, raw] of Object.entries(extractedFields)) {
        const field = this.toExtractedField(key, raw as any);
        fields.push(field);
      }

      const sections = page.sections || {};
      for (const section of Object.values(sections) as any[]) {
        if (section?.type === 'kv_pairs' && section?.value && typeof section.value === 'object') {
          for (const [key, raw] of Object.entries(section.value)) {
            const field = this.toExtractedField(key, raw as any);
            fields.push(field);
          }
        }
      }
    }

    return fields.reduce<ExtractedField[]>((uniq, field) => {
      const exists = uniq.find(f => f.key === field.key);
      if (!exists) {
        uniq.push(field);
      }
      return uniq;
    }, []);
  }

  private toExtractedField(key: string, raw: any): ExtractedField {
    const value = raw?.value ?? String(raw ?? '');
    const confidence = typeof raw?.confidence === 'number' ? raw.confidence : 0;
    return {
      key,
      label: this.formatFieldLabel(key),
      value,
      confidence,
      status: confidence >= 90 ? 'valid' : confidence >= 70 ? 'warning' : 'error'
    };
  }

  private formatFieldLabel(key: string): string {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/[_-]+/g, ' ')
      .replace(/\w/g, char => char.toUpperCase())
      .trim();
  }

  get sectionCards() {
    const normalised = this.fields().map(field => ({
      field,
      label: field.label ? field.label.toLowerCase().replace(/[^a-z0-9]+/g, ' ') : ''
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
  this.router.navigate(['/jobs/processing']); // Navigate back to the Processing step
}

  onReextract(): void {
    const existing = this.job()?.extractedFields;
    this.fields.set(existing && existing.length ? existing : mockExtractedFields());
  }

  onSaveDraft(): void {
    this.jobService.setDraftExtractedFields(this.fields());
  }

  /**
   * Adds a blank custom line item object directly to the signal.
   * It will automatically gather in the 'ADDITIONAL DATA' card via the 'sectionCards' getter.
   */
  addFieldRow(): void {
    const uniqueId = `custom_${Date.now()}`;
    const newField: ExtractedField = {
      key: uniqueId,
      label: '',         // Editable input in HTML bound via [(ngModel)]
      value: '',         // Editable input in HTML bound via [(ngModel)]
      confidence: 100,
      status: 'valid',
      isCustom: true     // Helpful flag to target custom rows specifically for a delete button
    };

    this.fields.update(currentFields => [...currentFields, newField]);
  }

  /**
   * Removes a field from the signal by filtering out its unique key identifier.
   */
  deleteFieldRow(key: string): void {
    this.fields.update(currentFields => currentFields.filter(f => f.key !== key));
  }

onFinalizeBom(): void {
  this.jobService.setDraftExtractedFields(this.fields());
  this.router.navigate(['/jobs/review']); // Navigate to the Review step after finalizing the BOM
}
}
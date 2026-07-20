import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BomCompileService, BomCompileResponse, BomCompileRequest } from '../../services/bom-compile.service';

type InputMode = 'json' | 'upload';

@Component({
  selector: 'app-bom-compile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bom-compile.component.html',
})
export class BomCompileComponent {
  private service = inject(BomCompileService);

  readonly inputMode = signal<InputMode>('json');
  readonly jsonInput = signal('');
  readonly error = signal('');
  readonly loading = signal(false);
  readonly result = signal<BomCompileResponse | null>(null);
  readonly fileName = signal('');

  readonly totalComponents = computed(() => this.result()?.resolvedDatabaseBom.length ?? 0);
  readonly totalQuantity = computed(() =>
    this.result()?.resolvedDatabaseBom.reduce((s, l) => s + (Number(l.quantity) || 0), 0) ?? 0
  );

  onCompile(): void {
    this.error.set('');
    this.result.set(null);

    let parsed: BomCompileRequest;
    try {
      parsed = JSON.parse(this.jsonInput());
    } catch {
      this.error.set('Invalid JSON input.');
      return;
    }

    this.loading.set(true);
    this.service.compile(parsed).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.status === 'SUCCESS') {
          this.result.set(res);
        } else {
          this.error.set(res.message || 'Compilation failed.');
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.message ?? 'Request failed.');
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      this.error.set('Only PDF files accepted.');
      return;
    }

    this.fileName.set(file.name);
    this.error.set('');
    this.result.set(null);
    this.loading.set(true);

    this.service.uploadPdf(file).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.status === 'SUCCESS') {
          this.result.set(res);
        } else {
          this.error.set(res.message || 'Compilation failed.');
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.message ?? 'Upload failed.');
      },
    });
  }

  loadSample(): void {
    this.inputMode.set('json');
    this.jsonInput.set(JSON.stringify({
      jobNumber: 'SAMPLE-001',
      unitTag: 'AHU-01',
      modelNumber: 'MCH-150',
      coolingConfiguration: 'DX Cooling',
      coolingCapacity: '150 kW',
      coolingCapacityControl: 'Hot Gas Bypass',
      mainPower: '400V/3Ph/50Hz',
      unitMountedHeatType: 'Electric Heater',
      humidification: 'None',
      headPressureControl: 'Fan Speed Control',
      control: 'DDC',
      bms: 'BACnet',
      additionalOutputs: 'None',
      additionalInputs: 'None',
      remoteSensors: 'None',
      ahuMainPowerOptions: 'Standard',
      unitMountedCondensatePump: 'No',
      filterOptions: 'MERV 13',
      refrigerantType: 'R410A',
      airHandlingAirPattern: 'Horizontal',
      pipingConnectionLocation: 'Left',
      supplyAirPlenums: 'None',
      floorStands: 'None',
      airHandlingSectionVibrationIsolators: 'Spring',
      compressorSoundJackets: 'Yes',
      waterLeakDetectors: 'No',
      spareFilters: 'No',
      chilledWaterControlValve: '2-way',
      dualCoolFreeCool: 'None',
      fanType: 'Plug Fan',
      lifeSafetyOptions: 'Smoke Detector',
    }, null, 2));
  }
}

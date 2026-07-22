import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

// Import all your services
import { CategoryService } from '../../../services/category.service';
import { ComponentService } from '../../../services/component.service';
import { MisysPartNumberService } from '../../../services/misys-part-number.service';
import { ModelService } from '../../../services/model.service';
import { PowerSupplyService } from '../../../services/power-supply.service';
import { QuantityService } from '../../../services/quantity.service';
import { RoutingService } from '../../../services/routing.service';
import { SeriesService } from '../../../services/series.service';
import { SizeService } from '../../../services/size.service';
import { UnitFamilyService } from '../../../services/unit-family.service';
import { ToastService } from '../../../services/toast-service';
import { ToastContainerComponent } from '../../components/toast-container-component/toast-container-component';

// Meta definitions for structural schema binding
export type EntityType = 'category' | 'component' | 'misysPartNumber' | 'model' | 'powerSupply' | 'quantity' | 'routing' | 'series' | 'size' | 'unitFamily';

interface FieldConfig {
  key: string;
  label: string;
  type: 'text' | 'select' | 'boolean';
  optionsSource?: EntityType; // Points to another entity if it's a foreign key dropdown
}

interface EntitySchema {
  id: EntityType;
  label: string;
  service: any;
  fields: FieldConfig[];
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastContainerComponent],
  templateUrl: './admin-dashboard-component.html',
  styleUrls: ['./admin-dashboard-component.css']
})
export class AdminDashboardComponent implements OnInit {


  // Inject services
  private toastService = inject(ToastService);
  private catService = inject(CategoryService);
  private compService = inject(ComponentService);
  private misysService = inject(MisysPartNumberService);
  private modelService = inject(ModelService);
  private psService = inject(PowerSupplyService);
  private qtyService = inject(QuantityService);
  private routService = inject(RoutingService);
  private seriesService = inject(SeriesService);
  private sizeService = inject(SizeService);
  private ufService = inject(UnitFamilyService);

  // Structural configurations for rendering properties dynamically
  readonly schemas: EntitySchema[] = [
    { id: 'category', label: 'Categories', service: this.catService, fields: [{ key: 'name', label: 'Name', type: 'text' }, { key: 'description', label: 'Description', type: 'text' }] },
    { id: 'component', label: 'Components', service: this.compService, fields: [{ key: 'name', label: 'Name', type: 'text' }, { key: 'categoryId', label: 'Category', type: 'select', optionsSource: 'category' }] },
    { id: 'misysPartNumber', label: 'Misys Parts', service: this.misysService, fields: [{ key: 'name', label: 'Part Number', type: 'text' }, { key: 'description', label: 'Description', type: 'text' }] },
    { id: 'model', label: 'Models', service: this.modelService, fields: [{ key: 'name', label: 'Model Name', type: 'text' }, { key: 'seriesId', label: 'Series', type: 'select', optionsSource: 'series' }] },
    { id: 'powerSupply', label: 'Power Supplies', service: this.psService, fields: [{ key: 'name', label: 'Specification', type: 'text' }] },
    { id: 'quantity', label: 'Quantities', service: this.qtyService, fields: [{ key: 'name', label: 'Multiplier/Value', type: 'text' }] },
    { id: 'routing', label: 'Routings', service: this.routService, fields: [{ key: 'name', label: 'Station Name', type: 'text' }] },
    { id: 'series', label: 'Series', service: this.seriesService, fields: [{ key: 'name', label: 'Platform Name', type: 'text' }, { key: 'abbreviation', label: 'Abbreviation', type: 'text' }] },
    { id: 'size', label: 'Sizes', service: this.sizeService, fields: [{ key: 'name', label: 'Capacity/Size', type: 'text' }] },
    { id: 'unitFamily', label: 'Unit Families', service: this.ufService, fields: [
        { key: 'modelId', label: 'Model', type: 'select', optionsSource: 'model' },
        { key: 'sizeId', label: 'Size', type: 'select', optionsSource: 'size' },
        { key: 'refrigerant', label: 'Refrigerant Type', type: 'text' },
        { key: 'powerSupplyId', label: 'Power Supply', type: 'select', optionsSource: 'powerSupply' }
      ]}
  ];

  // Reactive Workspace State
  activeTab = signal<EntityType>('category');
  recordsMap = signal<Record<string, any[]>>({});
  isLoading = signal(false);
  
  // Modal states
  showModal = signal(false);
  isEditing = signal(false);
  currentRecord = signal<any>({});
  operatorName = 'SYSTEM_ADMIN'; // Standard corporate auditing string

  // Compute schemas instantly for active view contexts
  currentSchema = computed(() => this.schemas.find(s => s.id === this.activeTab())!);
  currentRecords = computed(() => this.recordsMap()[this.activeTab()] || []);

  ngOnInit(): void {
    this.fetchAllData();
  }

  fetchAllData(): void {
    this.isLoading.set(true);
    const requests = this.schemas.map(s => s.service.getAll());

    forkJoin(requests).subscribe({
      next: (results) => {
        const newMap: Record<string, any[]> = {};
        this.schemas.forEach((s, index) => {
          newMap[s.id] = results[index].filter((r: any) => !r.isDeleted);
        });
        this.recordsMap.set(newMap);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Master data compilation failed:', err);
        this.toastService.error('Failed to load system data. Check server connectivity.');
        this.isLoading.set(false);
      }
    });
  }

  switchTab(tabId: EntityType): void {
    this.activeTab.set(tabId);
  }


  openCreateModal(): void {
    this.isEditing.set(false);
    const initialForm: any = {};
    this.currentSchema().fields.forEach(f => initialForm[f.key] = f.type === 'boolean' ? true : '');
    this.currentRecord.set(initialForm);
    this.showModal.set(true);
  }

  openEditModal(record: any): void {
    this.isEditing.set(true);
    this.currentRecord.set({ ...record });
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  saveRecord(): void {
  const schema = this.currentSchema();
  const rawForm = this.currentRecord();

  // 1. Build a clean payload with ONLY the editable fields + auditor
  const payload: any = {
    requestedBy: this.operatorName,
    createdBy: this.operatorName
  };

  // Extract only the schema-defined input keys
  schema.fields.forEach(field => {
    payload[field.key] = rawForm[field.key];
  });

  // 2. Dispatch based on Create vs Update mode
 if (this.isEditing()) {
      schema.service.update(rawForm.id, payload).subscribe({
        next: () => {
          this.toastService.success(`${schema.label.slice(0, -1)} updated successfully.`);
          this.fetchAllData();
          this.closeModal();
        },
        error: (err: any) => this.handleApiError(err)
      });
    } else {
      schema.service.create(payload).subscribe({
        next: () => {
          this.toastService.success(`${schema.label.slice(0, -1)} created successfully.`);
          this.fetchAllData();
          this.closeModal();
        },
        error: (err: any) => this.handleApiError(err)
      });
    }
  }

  deleteRecord(id: string): void {
    if (confirm('Are you sure you want to soft-delete this engineering record?')) {
      const schema = this.currentSchema();
      schema.service.delete(id, this.operatorName).subscribe({
        next: () => {
          this.toastService.success(`${schema.label.slice(0, -1)} deleted successfully.`);
          this.fetchAllData();
        },
        error: (err: any) => this.handleApiError(err)
      });
    }
  }

  private handleApiError(err: any): void {
  let userFriendlyMessage = 'An unexpected error occurred. Please try again.';

  // Extract the raw error message and status code from backend HTTP response
  const rawMsg = (err?.error?.message || err?.error || err?.message || '').toLowerCase();
  const status = err?.status;

  // Map backend failure modes to clean, clear user messages
  if (status === 409 || rawMsg.includes('already exists') || rawMsg.includes('duplicate')) {
    userFriendlyMessage = 'This record already exists.';
  } else if (status === 400 || rawMsg.includes('invalid') || rawMsg.includes('not found')) {
    userFriendlyMessage = 'Invalid data provided. Please check your entries.';
  } else if (status === 500) {
    userFriendlyMessage = 'System error occurred. Please contact support.';
  }

  // Pass user-friendly string directly into custom ToastService
  this.toastService.error(userFriendlyMessage);
}

  getRelationLabel(optionsSource: EntityType, foreignKeyId: string): string {
    const sourceRecords = this.recordsMap()[optionsSource] || [];
    const matched = sourceRecords.find(r => r.id === foreignKeyId);
    return matched ? matched.name || matched.label || foreignKeyId : 'Loading relation...';
  }
}
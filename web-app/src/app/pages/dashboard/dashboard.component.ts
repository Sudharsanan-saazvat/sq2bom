import { Component, OnInit, signal }     from '@angular/core';
import { CommonModule }                   from '@angular/common';
import { RouterLink }                     from '@angular/router';
import { CardModule }                     from 'primeng/card';
import { ButtonModule }                   from 'primeng/button';
import { TagModule }                      from 'primeng/tag';
import { SkeletonModule }                 from 'primeng/skeleton';
import { CategoryService }                from '../../core/services/category.service';
import { SeriesService }                  from '../../core/services/series.service';
import { ExtractionService }             from '../../core/services/extraction.service';
import { BomGeneratorService }           from '../../core/services/bom-generator.service';

interface StatCard {
  label:    string;
  value:    number;
  icon:     string;
  color:    string;
  route:    string;
}

@Component({
  selector:    'app-dashboard',
  standalone:  true,
  imports:     [
    CommonModule,
    RouterLink,
    CardModule,
    ButtonModule,
    TagModule,
    SkeletonModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl:    './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {

  isLoading      = signal<boolean>(true);
  totalCategories = signal<number>(0);
  totalSeries     = signal<number>(0);

  // Last extraction summary
  lastExtraction = signal<{
    identifier:  string;
    sections:    number;
    fields:      number;
    status:      string;
    pages:       number;
  } | null>(null);

  // Last BOM summary
  lastBom = signal<{
    total:      number;
    verified:   number;
    unverified: number;
  } | null>(null);

  quickActions = [
    {
      label:    'Generate BOM',
      icon:     'pi pi-cog',
      route:    '/bom-generator',
      severity: 'primary'
    },
    {
      label:    'Manage Categories',
      icon:     'pi pi-tag',
      route:    '/admin/categories',
      severity: 'secondary'
    },
    {
      label:    'Misys Parts',
      icon:     'pi pi-barcode',
      route:    '/admin/misys-parts',
      severity: 'secondary'
    },
    {
      label:    'Nomenclature Rules',
      icon:     'pi pi-book',
      route:    '/admin/nomenclature-rules',
      severity: 'secondary'
    }
  ];

  constructor(
    private categoryService:   CategoryService,
    private seriesService:     SeriesService,
    private extractionService: ExtractionService,
    private bomService:        BomGeneratorService
  ) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadLastResults();
  }

  private loadStats(): void {
    this.categoryService.getAll().subscribe({
      next:  (data) => this.totalCategories.set(data.length),
      error: ()     => this.totalCategories.set(0)
    });

    this.seriesService.getAll().subscribe({
      next:  (data) => {
        this.totalSeries.set(data.length);
        this.isLoading.set(false);
      },
      error: () => {
        this.totalSeries.set(0);
        this.isLoading.set(false);
      }
    });
  }

  private loadLastResults(): void {
    // Load last extraction from signal
    const extraction = this.extractionService.getLastResult();
    if (extraction) {
      const summary = extraction.final_record.summary;
      const verify  = extraction.verification;
      this.lastExtraction.set({
        identifier: extraction.final_record.primary_identifier,
        sections:   summary.total_sections,
        fields:     summary.total_fields,
        status:     verify.verification_status,
        pages:      summary.pages_processed
      });
    }

    // Load last BOM from signal
    const bomLines = this.bomService.bomLines();
    if (bomLines.length > 0) {
      const verified   = bomLines.filter(l => l.status === 'VERIFIED').length;
      const unverified = bomLines.filter(l => l.status === 'UNVERIFIED_INVENTORY_ALERT').length;
      this.lastBom.set({
        total:      bomLines.length,
        verified,
        unverified
      });
    }
  }

  getVerificationSeverity(status: string): 'success' | 'warn' | 'danger' {
    switch (status) {
      case 'PASS':               return 'success';
      case 'PASS_WITH_WARNINGS': return 'warn';
      default:                   return 'danger';
    }
  }
}
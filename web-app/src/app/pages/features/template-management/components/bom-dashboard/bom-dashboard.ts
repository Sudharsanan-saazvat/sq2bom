import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Import PrimeNG component modules
import { ProgressBarModule } from 'primeng/progressbar';
import { SelectButtonModule } from 'primeng/selectbutton'; // <-- Replaced DropdownModule
import { ChartModule } from 'primeng/chart';
import { InputTextModule } from 'primeng/inputtext';

interface ComponentItem {
  partNumber: string;
  name: string;
  type: 'MECH' | 'ELEC';
  usedInBoms: number;
  totalQty: number;
}

interface ProductSeries {
  name: string;
  bomCount: number;
  percentage: number;
  color: string;
}

@Component({
  selector: 'app-bom-dashboard',
  standalone: true, // Mark explicit standalone status
  imports: [
    CommonModule,     
    FormsModule,      
    ProgressBarModule,
    SelectButtonModule, // <-- Swap in here as well
    ChartModule,      
    InputTextModule   
  ],
  templateUrl: './bom-dashboard.html',
  styleUrl: './bom-dashboard.css',
})
export class BomDashboard implements OnInit {
  searchQuery: string = '';
  selectedSeries: string = 'All';
  selectedVariant: string = 'All';
  selectedTimeframe: string = 'Last 30 Days';

  // Short configuration arrays for the SelectButton labels
  seriesOptions = [
    { label: 'All Series', value: 'All' },
    { label: 'MC', value: 'MC' },
    { label: 'HK', value: 'HK' }
  ];

  variantOptions = [
    { label: 'All Variants', value: 'All' },
    { label: '230V Config', value: '230V' },
    { label: '110V Config', value: '110V' }
  ];

  chartData: any;
  chartOptions: any;

  seriesData = [
  { name: 'MC Series', bomCount: 450, percentage: 45, colorCode: 'bar-blue' },
  { name: 'HK Series', bomCount: 380, percentage: 35, colorCode: 'bar-orange' },
  { name: 'Custom Industrial builds', bomCount: 418, percentage: 40, colorCode: 'bar-slate' }
];

  topComponents: ComponentItem[] = [
    { partNumber: 'MECH-77402', name: 'NEMA 4X Enclosure', type: 'MECH', usedInBoms: 340, totalQty: 340 },
    { partNumber: 'ELEC-1042', name: 'Circuit Breaker 16A', type: 'ELEC', usedInBoms: 280, totalQty: 560 },
    { partNumber: 'ELEC-2201', name: '24VDC Relay', type: 'ELEC', usedInBoms: 195, totalQty: 780 }
  ];

  ngOnInit(): void {
    this.initializeChart();
  }

  initializeChart(): void {
    this.chartData = {
      labels: ['W1-1', 'W1-2', 'W1-3', 'W2-1', 'W2-2', 'W2-3', 'W3-1', 'W3-2', 'W4-1', 'W4-2'],
      datasets: [
        {
          label: 'Volume',
          backgroundColor: (context: any) => context.dataIndex === 6 ? '#2563eb' : '#bfdbfecc',
          borderRadius: 4,
          data: [35, 50, 40, 78, 55, 70, 90, 48, 62, 30]
        }
      ]
    };

    this.chartOptions = {
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, border: { display: false } },
        y: { display: false, grid: { display: false } }
      },
      responsive: true,
      maintainAspectRatio: false
    };
  }

  onFilterChange(): void {
    console.log('Filters updated:', this.selectedSeries, this.selectedVariant);
  }
}
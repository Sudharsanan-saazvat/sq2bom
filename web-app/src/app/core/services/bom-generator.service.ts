import { Injectable, signal }   from '@angular/core';
import { HttpClient }            from '@angular/common/http';
import { Observable }            from 'rxjs';
import { tap }                   from 'rxjs/operators';
import { environment }           from '../../../environments/environment';
import {
  BomGenerationRequest,
  BomResponseLine
} from '../models/bom-generation.model';

@Injectable({ providedIn: 'root' })
export class BomGeneratorService {

  private readonly apiUrl = `${environment.springApiUrl}/bom-generator`;

  bomLines      = signal<BomResponseLine[]>([]);
  isGenerating  = signal<boolean>(false);

  constructor(private http: HttpClient) {}

  generateBom(request: BomGenerationRequest): Observable<BomResponseLine[]> {
    this.isGenerating.set(true);

    return this.http
      .post<BomResponseLine[]>(`${this.apiUrl}/resolve`, request)
      .pipe(
        tap({
          next: (lines) => {
            this.bomLines.set(lines);
            this.isGenerating.set(false);
          },
          error: () => this.isGenerating.set(false)
        })
      );
  }

  exportToCsv(lines: BomResponseLine[]): void {
    const headers = [
      'Category',
      'Component Name',
      'Part Number',
      'Description',
      'Quantity',
      'UOM',
      'Routing',
      'Status'
    ];

    const rows = lines.map(line => [
      line.category,
      line.componentName,
      line.partNumber,
      line.description   ?? '',
      line.quantity,
      line.uom,
      line.routing,
      line.status
    ]);

    const csvContent = [headers, ...rows]
      .map(r => r.map(v => `"${v}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url  = window.URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `BOM_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  clearBom(): void {
    this.bomLines.set([]);
  }
}
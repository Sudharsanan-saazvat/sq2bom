import { Injectable, signal }    from '@angular/core';
import { HttpClient }             from '@angular/common/http';
import { Observable }             from 'rxjs';
import { tap }                    from 'rxjs/operators';
import { environment }            from '../../../environments/environment';
import { ExtractionResult }       from '../models/extraction.model';

@Injectable({ providedIn: 'root' })
export class ExtractionService {

  private readonly apiUrl = environment.pythonApiUrl;

  // Signals for shared state
  extractionResult = signal<ExtractionResult | null>(null);
  isExtracting     = signal<boolean>(false);

  constructor(private http: HttpClient) {}

  extractPdf(file: File): Observable<ExtractionResult> {
    const formData = new FormData();
    formData.append('file', file);
    this.isExtracting.set(true);

    return this.http
      .post<ExtractionResult>(`${this.apiUrl}/extract`, formData)
      .pipe(
        tap({
          next: (result) => {
            this.extractionResult.set(result);
            this.isExtracting.set(false);
          },
          error: () => this.isExtracting.set(false)
        })
      );
  }

  getLastResult(): ExtractionResult | null {
    return this.extractionResult();
  }

  clearResult(): void {
    this.extractionResult.set(null);
  }
}
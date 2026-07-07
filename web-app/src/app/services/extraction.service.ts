import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiBaseService } from './api-base.service';
import { ExtractionResult } from '../models/bom-extraction.model';

@Injectable({ providedIn: 'root' })
export class ExtractionService extends ApiBaseService {
  private readonly endpoint = `${this.bomExtApi}/extract`;

  extract(file: File): Observable<ExtractionResult> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<ExtractionResult>(this.endpoint, form).pipe(
      catchError(this.handleError<ExtractionResult>('POST /extract'))
    );
  }
}
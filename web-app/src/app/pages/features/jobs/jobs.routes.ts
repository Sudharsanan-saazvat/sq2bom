import { Routes } from '@angular/router';

export const JOBS_ROUTES: Routes = [
  { path: '', redirectTo: 'new', pathMatch: 'full' },
  {
    path: 'new',
    loadComponent: () => import('./components/new-job/new-job.component').then(m => m.NewJobComponent),
    data: { title: 'New Job' }
  },
  {
    path: 'processing',
    loadComponent: () => import('./components/processing/processing.component').then(m => m.ProcessingComponent),
    data: { title: 'Processing' }
  },
  {
    path: 'extraction',
    loadComponent: () => import('./components/extraction/extraction.component').then(m => m.ExtractionComponent),
    data: { title: 'Extraction' }
  },
  {
    path: 'review',
    loadComponent: () => import('./components/review/review.component').then(m => m.ReviewComponent),
    data: { title: 'Review' }
  },
  {
    path: 'bom',
    loadComponent: () => import('./components/bom/bom.component').then(m => m.BomComponent),
    data: { title: 'BOM' }
  }
];

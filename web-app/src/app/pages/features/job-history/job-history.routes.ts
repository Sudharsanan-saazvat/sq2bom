import { Routes } from '@angular/router';

export const JOB_HISTORY_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/job-history-list/job-history-list.component').then(m => m.JobHistoryListComponent),
    data: { title: 'Job History' }
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./components/job-detail/job-detail.component').then(m => m.JobDetailComponent),
    data: { title: 'Job Detail' }
  }
];

  import { Routes } from '@angular/router';

import { MainLayoutComponent } from './core/layout/main-layout/main-layout.component';
import { PlaceholderComponent } from './pages/features/placeholder/placeholder.component';
import { BomDashboard } from './pages/features/template-management/components/bom-dashboard/bom-dashboard';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
            { path: 'dashboard', component: BomDashboard, data: { title: 'Dashboard' } },
      { path: 'document-processing', component: PlaceholderComponent, data: { title: 'Document Processing' } },
      { path: 'bom-generation', component: PlaceholderComponent, data: { title: 'BOM Generation' } },
      { path: 'misys-lookup', component: PlaceholderComponent, data: { title: 'MISYS Lookup' } },
      {
        path: 'bom-compile',
        loadChildren: () => import('./pages/features/rule-bom/bom-compile.routes').then(m => m.BOM_COMPILE_ROUTES)
      },
      {
        path: 'template-management',
        loadChildren: () =>
          import('./pages/features/template-management/template-management.routes').then(
            m => m.TEMPLATE_MANAGEMENT_ROUTES
          )
      },
       {
          path: 'jobs',
          loadChildren: () => import('./pages/features/jobs/jobs.routes').then(m => m.JOBS_ROUTES)
        },
        {
          path: 'job-history',
          loadChildren: () => import('./pages/features/job-history/job-history.routes').then(m => m.JOB_HISTORY_ROUTES)
        },
      { path: 'field-mapping', component: PlaceholderComponent, data: { title: 'Field Mapping' } },
      { path: 'data-extraction-logs', component: PlaceholderComponent, data: { title: 'Data Extraction Logs' } },
      { path: 'users-roles', component: PlaceholderComponent, data: { title: 'Users & Roles' } },
      { path: 'settings', component: PlaceholderComponent, data: { title: 'Settings' } },
      { path: 'audit-logs', component: PlaceholderComponent, data: { title: 'Audit Logs' } },

    ]
  },
  { path: '**', redirectTo: '' }
];

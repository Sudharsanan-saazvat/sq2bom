  import { Routes } from '@angular/router';

  import { MainLayoutComponent } from './core/layout/main-layout/main-layout.component';
  import { PlaceholderComponent } from './pages/features/placeholder/placeholder.component';
import { AdminDashboardComponent } from './pages/features/admin-dashboard-component/admin-dashboard-component';

  export const routes: Routes = [
    {
      path: '',
      component: MainLayoutComponent,
      children: [
        { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
        { path: 'dashboard', component: PlaceholderComponent, data: { title: 'Dashboard' } },
        { path: 'document-processing', component: PlaceholderComponent, data: { title: 'Document Processing' } },
        { path: 'bom-generation', component: PlaceholderComponent, data: { title: 'BOM Generation' } },
        { path: 'misys-lookup', component: PlaceholderComponent, data: { title: 'MISYS Lookup' } },
          {
          path: 'jobs',
          loadChildren: () => import('./pages/features/jobs/jobs.routes').then(m => m.JOBS_ROUTES)
        },
        {
          path: 'job-history',
          loadChildren: () => import('./pages/features/job-history/job-history.routes').then(m => m.JOB_HISTORY_ROUTES)
        },{
          path: 'template-management',
          loadChildren: () =>
            import('./pages/features/template-management/template-management.routes').then(
              m => m.TEMPLATE_MANAGEMENT_ROUTES
            )
        },
        { path: 'field-mapping', component: PlaceholderComponent, data: { title: 'Field Mapping' } },
        { path: 'data-extraction-logs', component: PlaceholderComponent, data: { title: 'Data Extraction Logs' } },
        { path: 'users-roles', component: PlaceholderComponent, data: { title: 'Users & Roles' } },
        { path: 'settings', component: PlaceholderComponent, data: { title: 'Settings' } },
        { path: 'audit-logs', component: AdminDashboardComponent, data: { title: 'Audit Logs' } }
      ]
    },
    { path: '**', redirectTo: '' }
  ];

import { Routes } from '@angular/router';
import { MainLayoutComponent } from './core/layout/main-layout/main-layout.component';
import { authGuard } from './core/guard/auth.guard';
import { roleGuard } from './core/guard/role.guard';
import { PlaceholderComponent } from './pages/features/placeholder/placeholder.component';
import { BomDashboard } from './pages/features/template-management/components/bom-dashboard/bom-dashboard';

export const routes: Routes = [

  // ── Public ─────────────────────────────────────────────────────────────────
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/features/loginpage/login.component').then(m => m.LoginComponent),
  },

  // ── Protected — all inside MainLayout ──────────────────────────────────────
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [

      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // ── Shared (ADMIN + USER) ─────────────────────────────────────────────
      {
        path: 'dashboard',
        component: BomDashboard,
        data: { title: 'Dashboard' }
      },
  
      {
        path: 'jobs',
        loadChildren: () =>
          import('./pages/features/jobs/jobs.routes').then(m => m.JOBS_ROUTES)
      },
      {
        path: 'quote-history',
        loadChildren: () =>
          import('./pages/features/job-history/job-history.routes').then(m => m.JOB_HISTORY_ROUTES)
      },

      // ── Keep existing paths working ───────────────────────────────────────
      {
        path: 'document-processing',
        component: PlaceholderComponent,
        data: { title: 'Document Processing' }
      },
      {
        path: 'bom-generation',
        component: PlaceholderComponent,
        data: { title: 'BOM Generation' }
      },
      {
        path: 'misys-lookup',
        component: PlaceholderComponent,
        data: { title: 'MISYS Lookup' }
      },
      {
        path: 'field-mapping',
        component: PlaceholderComponent,
        data: { title: 'Field Mapping' }
      },
      {
        path: 'data-extraction-logs',
        component: PlaceholderComponent,
        data: { title: 'Data Extraction Logs' }
      },
      {
        path: 'settings',
        component: PlaceholderComponent,
        data: { title: 'Settings' }
      },
      {
        path: 'audit-logs',
        component: PlaceholderComponent,
        data: { title: 'Audit Logs' }
      },

      // ── ADMIN only ────────────────────────────────────────────────────────
      {
        path: 'template-management',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'] },
        loadChildren: () =>
          import('./pages/features/template-management/template-management.routes').then(
            m => m.TEMPLATE_MANAGEMENT_ROUTES
          )
      },
      {
        path: 'admin',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'], title: 'Admin' },
        loadChildren: () =>
          import('./pages/features/admin/admin.routes').then(m => m.ADMIN_ROUTES)
      },
      {
        path: 'users-roles',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'], title: 'Users & Roles' },
        component: PlaceholderComponent,
      },
    ]
  },

  { path: '**', redirectTo: '' }
];
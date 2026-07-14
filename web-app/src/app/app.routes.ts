import { Routes } from '@angular/router';

import { MainLayoutComponent } from './core/layout/main-layout/main-layout.component';
import { PlaceholderComponent } from './pages/features/placeholder/placeholder.component';
import { Setting } from './layout/settings/settings';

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
        path: 'template-management',
        loadChildren: () =>
          import('./pages/features/template-management/template-management.routes').then(
            m => m.TEMPLATE_MANAGEMENT_ROUTES
          )
      },
      { path: 'field-mapping', component: PlaceholderComponent, data: { title: 'Field Mapping' } },
      { path: 'data-extraction-logs', component: PlaceholderComponent, data: { title: 'Data Extraction Logs' } },
      { path: 'users-roles', component: PlaceholderComponent, data: { title: 'Users & Roles' } },
      { path: 'settings', component: Setting, data: { title: 'Settings' } },
      { path: 'audit-logs', component: PlaceholderComponent, data: { title: 'Audit Logs' } }
    ]
  },
  { path: '**', redirectTo: '' }
];

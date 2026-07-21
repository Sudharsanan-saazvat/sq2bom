import { Routes } from '@angular/router';
import { AdminPageComponent } from './admin-page.component';
import { PlaceholderComponent } from '../placeholder/placeholder.component';

export const ADMIN_ROUTES: Routes = [
  { path: '',               component: AdminPageComponent,   data: { title: 'Admin' } },
  { path: 'rule-settings',  component: PlaceholderComponent, data: { title: 'Rule Settings' } },
  {
    path: 'create-user',
    loadComponent: () =>
      import('../user-creation/create-user.component').then(m => m.UserCreationComponent),
    data: { title: 'Create User' }
  },
];

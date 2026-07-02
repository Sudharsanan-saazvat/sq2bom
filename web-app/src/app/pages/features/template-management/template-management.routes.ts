import { Routes } from '@angular/router';
import { TemplateListComponent } from './components/template-list/template-list.component';
import { TemplateFormComponent } from './components/template-form/template-form.component';

export const TEMPLATE_MANAGEMENT_ROUTES: Routes = [
  { path: 'templates', component: TemplateListComponent },
  { path: 'templates/add', component: TemplateFormComponent },
  { path: 'templates/:id/edit', component: TemplateFormComponent },
  { path: '', redirectTo: 'templates', pathMatch: 'full' }
];

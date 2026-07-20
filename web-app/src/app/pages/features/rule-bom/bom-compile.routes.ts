import { Routes } from '@angular/router';

export const BOM_COMPILE_ROUTES: Routes = [
  { path: '', redirectTo: 'compile', pathMatch: 'full' },
  {
    path: 'compile',
    loadComponent: () => import('./components/bom-compile/bom-compile.component').then(m => m.BomCompileComponent),
    data: { title: 'BOM Compile' }
  }
];

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CardModule } from 'primeng/card';
import { Theme, AppTheme } from '../../core/services/theme';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, CardModule],
  templateUrl: './settings.html'
})
export class Setting {
  private themeService = inject(Theme);
  
  activeTheme = this.themeService.currentTheme;

  themes = [
    { id: 'default' as AppTheme, name: 'Default Blue', color: '#3b82f6' },
    { id: 'emerald' as AppTheme, name: 'Emerald Green', color: '#10b981' },
    { id: 'amber' as AppTheme, name: 'Amber Gold', color: '#f59e0b' },
    { id: 'rose' as AppTheme, name: 'Rose Red', color: '#f43f5e' }
  ];

  selectTheme(themeId: AppTheme) {
    this.themeService.setTheme(themeId);
  }
}
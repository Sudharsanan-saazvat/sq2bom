import { Injectable, signal, effect } from '@angular/core';

export type AppTheme = 'default' | 'emerald' | 'amber' | 'rose';

@Injectable({
  providedIn: 'root'
})
export class Theme {
  // Signal tracking the active theme selection
  currentTheme = signal<AppTheme>((localStorage.getItem('app-theme') as AppTheme) || 'default');

  constructor() {
    // Automatically apply theme mutations whenever the signal changes value
    effect(() => {
      const theme = this.currentTheme();
      localStorage.setItem('app-theme', theme);
      
      // Inject the attribute directly onto the HTML root element
      if (theme === 'default') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', theme);
      }
    });
  }

  setTheme(newTheme: AppTheme) {
    this.currentTheme.set(newTheme);
  }
}
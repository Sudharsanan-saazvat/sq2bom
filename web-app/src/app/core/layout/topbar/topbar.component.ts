import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './topbar.component.html'
})
export class TopbarComponent {
  readonly userMenuOpen = signal(false);

  readonly currentUser = signal({
    name: 'Manoranjan Baskar',
    role: 'Administrator',
    initials: 'MB'
  });

  toggleUserMenu(): void {
    this.userMenuOpen.update(v => !v);
  }
}

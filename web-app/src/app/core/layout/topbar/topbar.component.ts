import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './topbar.component.html'
})
export class TopbarComponent {

  readonly userMenuOpen = signal(false);

  // Derived from real auth state
  readonly fullName = computed(() => this.auth.userFullName() ?? 'User');
  readonly role     = computed(() => this.auth.userRole() ?? '');
  readonly initials = computed(() => {
    const name = this.auth.userFullName() ?? '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
  });

  constructor(private auth: AuthService) {}

  toggleUserMenu(): void {
    this.userMenuOpen.update(v => !v);
  }

  signOut(): void {
    this.userMenuOpen.set(false);
    this.auth.logout();
  }
}

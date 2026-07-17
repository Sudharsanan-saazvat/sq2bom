import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {

  username        = signal('');
  password        = signal('');
  showPassword    = signal(false);
  isLoading       = signal(false);
  errorMessage    = signal('');
  usernameTouched = signal(false);
  passwordTouched = signal(false);

  isUsernameValid = computed(() => this.username().trim().length > 0);
  isPasswordValid = computed(() => this.password().trim().length > 0);

  readonly currentYear = new Date().getFullYear();

  constructor(private authService: AuthService, private router: Router) {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }
  }

  onLogin(): void {
    this.usernameTouched.set(true);
    this.passwordTouched.set(true);
    this.errorMessage.set('');

    if (!this.isUsernameValid() || !this.isPasswordValid()) return;

    this.isLoading.set(true);

    this.authService.login({
      username: this.username(),
      password: this.password(),
    }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.isLoading.set(false);
        const message = err?.error?.message ?? 'Invalid username or password.';
        this.errorMessage.set(message);
      },
    });
  }
}

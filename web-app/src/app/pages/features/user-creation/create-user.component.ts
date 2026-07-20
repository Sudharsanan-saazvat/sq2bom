import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';

interface CreateUserForm {
  username: string;
  password: string;
  fullName: string;
  role: string;
  email: string;
}

@Component({
  selector: 'app-user-creation',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './create-user.component.html', 
})
export class UserCreationComponent {

  form = signal<CreateUserForm>({
    username: '', password: '', fullName: '', role: 'USER', email: '',
  });

  showPassword = signal(false);
  isLoading    = signal(false);
  successMsg   = signal('');
  errorMsg     = signal('');
  touched      = signal(false);

  isValid = computed(() => {
    const f = this.form();
    return f.username.trim() && f.password.trim() && f.fullName.trim() && f.role;
  });

  constructor(private http: HttpClient) {}

  update(field: keyof CreateUserForm, value: string) {
    this.form.update(f => ({ ...f, [field]: value }));
  }

  onSubmit() {
    this.touched.set(true);
    this.successMsg.set('');
    this.errorMsg.set('');
    if (!this.isValid()) return;
    this.isLoading.set(true);

    const currentForm = this.form();
    
    // Convert empty or whitespace email to null so PostgreSQL ignores unique checks for empty emails
    const payload = {
      ...currentForm,
      email: currentForm.email?.trim() ? currentForm.email.trim() : null
    };

    this.http.post('http://localhost:8080/api/users', payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.successMsg.set(`User "${currentForm.username}" created successfully.`);
        this.form.set({ username: '', password: '', fullName: '', role: 'USER', email: '' });
        this.touched.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMsg.set(err?.error?.message ?? 'Failed to create user.');
      }
    });
  }
}
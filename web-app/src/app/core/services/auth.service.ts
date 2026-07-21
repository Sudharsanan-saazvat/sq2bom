import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { LoginRequest, AuthResponse, AuthUser } from '../models/auth.model';
import { CurrentUser } from '../../shared/types/job-workflow.types';

const TOKEN_KEY = 'auth_token';
const USER_KEY  = 'auth_user';
const API_BASE  = 'http://localhost:8080/api';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private _currentUser = signal<AuthUser | null>(this.loadUserFromStorage());

  readonly currentUser   = this._currentUser.asReadonly();
  readonly isLoggedIn    = computed(() => this._currentUser() !== null);
  readonly userRole      = computed(() => this._currentUser()?.role ?? null);
  readonly userFullName  = computed(() => this._currentUser()?.fullName ?? null);
  readonly username      = computed(() => this._currentUser()?.username ?? null);

  /** Maps AuthUser to CurrentUser shape expected by job-header component */
  readonly currentUserForHeader = computed<CurrentUser>(() => {
    const u = this._currentUser();
    if (!u) return { name: '', role: '', initials: '' };
    return { name: u.fullName, role: u.role, initials: u.initials };
  });

  constructor(private http: HttpClient, private router: Router) {}

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE}/auth/login`, request).pipe(
      tap(response => {
        localStorage.setItem(TOKEN_KEY, response.token);
        localStorage.setItem(USER_KEY, JSON.stringify({
          username: response.username,
          role:     response.role,
          fullName: response.fullName,
        }));
        this._currentUser.set({
          username: response.username,
          role:     response.role,
          fullName: response.fullName,
          initials: this.computeInitials(response.fullName),
        });
      })
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private computeInitials(fullName: string): string {
    return fullName
      .split(' ')
      .map(w => w.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  }

  private loadUserFromStorage(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      const user = JSON.parse(raw) as AuthUser;
      if (!user.initials) {
        user.initials = this.computeInitials(user.fullName);
      }
      return user;
    } catch {
      return null;
    }
  }
}

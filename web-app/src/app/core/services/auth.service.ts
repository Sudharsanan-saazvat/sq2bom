import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal({
    name: 'adam smith',
    role: 'Administrator',
    initials: 'AS'
  });
}

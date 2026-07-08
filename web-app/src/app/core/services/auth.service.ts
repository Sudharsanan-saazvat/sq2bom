import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal({
    name: 'Manoranjan Baskar',
    role: 'Administrator',
    initials: 'MB'
  });
}

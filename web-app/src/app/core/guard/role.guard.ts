import { inject } from '@angular/core';
import { CanActivateFn, ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth     = inject(AuthService);
  const router   = inject(Router);
  const required = route.data['roles'] as string[];

  if (!required || required.length === 0) return true;

  const userRole = auth.userRole();
  if (userRole && required.includes(userRole)) {
    return true;
  }

  // Logged in but wrong role → send to dashboard
  router.navigate(['/dashboard']);
  return false;
};

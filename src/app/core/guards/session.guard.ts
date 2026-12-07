import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const sessionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const session = auth.currentUser();
  if (!session?.token || session.rol !== route.data['rol']) return router.createUrlTree(['/login']);
  try {
    const encoded = session.token.split('.')[1];
    const payload = JSON.parse(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) return router.createUrlTree(['/login']);
  } catch { return router.createUrlTree(['/login']); }
  return true;
};

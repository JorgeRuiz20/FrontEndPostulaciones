import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const sessionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const rolesPermitidos: string[] = route.data['roles'] ?? (route.data['rol'] ? [route.data['rol']] : []);

  const validarSesion = (): boolean => {
    const session = auth.currentUser();
    return !!session?.token && auth.esTokenVigente(session.token) && rolesPermitidos.includes(session.rol);
  };

  if (validarSesion()) {
    return true;
  }

  return auth.intentarRefresh().pipe(
    map((res) => {
      if (res?.token && rolesPermitidos.includes(res.rol)) {
        return true;
      }
      return router.createUrlTree(['/login']);
    })
  );
};

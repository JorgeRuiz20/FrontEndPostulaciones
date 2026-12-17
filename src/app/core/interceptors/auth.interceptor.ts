import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const api = new URL(environment.apiUrl, window.location.origin);
  const destino = new URL(req.url, window.location.origin);
  const rutaApi = api.pathname.replace(/\/$/, '');
  if (destino.origin !== api.origin || (destino.pathname !== rutaApi && !destino.pathname.startsWith(rutaApi + '/'))) return next(req);
  const authService = inject(AuthService);
  const headers: Record<string, string> = {
    'ngrok-skip-browser-warning': 'true'
  };
  const raw = sessionStorage.getItem('hialpesa_session');
  if (raw) {
    try {
      const session = JSON.parse(raw);
      if (session?.token) {
        headers['Authorization'] = `Bearer ${session.token}`;
      }
    } catch {
      // Ignorar sesión corrupta
    }
  }
  return next(req.clone({ setHeaders: headers })).pipe(
    catchError(err => {
      if (err?.status === 401 && !req.url.includes('/api/auth/') && authService.isAuthenticated()) {
        authService.forzarCierrePorTokenInvalido();
      }
      return throwError(() => err);
    })
  );
};

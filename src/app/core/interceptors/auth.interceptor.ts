import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

function leerCookie(nombre: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const prefijo = `${encodeURIComponent(nombre)}=`;
  for (const parte of document.cookie.split(';')) {
    const item = parte.trim();
    if (item.startsWith(prefijo)) {
      return decodeURIComponent(item.slice(prefijo.length));
    }
  }
  return null;
}

function esMetodoMutante(method: string): boolean {
  const m = method.toUpperCase();
  return m === 'POST' || m === 'PUT' || m === 'PATCH' || m === 'DELETE';
}

function prepararRequest(req: HttpRequest<unknown>, token: string | null, csrfMemory: string | null): HttpRequest<unknown> {
  const headers: Record<string, string> = {
    'ngrok-skip-browser-warning': 'true',
    'X-Requested-With': 'XMLHttpRequest'
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (esMetodoMutante(req.method)) {
    const xsrf = csrfMemory || leerCookie('XSRF-TOKEN');
    if (xsrf) {
      headers['X-XSRF-TOKEN'] = xsrf;
    }
  }

  return req.clone({
    withCredentials: true,
    setHeaders: headers
  });
}

function esEndpointAuthSinRefresh(url: string): boolean {
  return (
    url.includes('/api/auth/refresh') ||
    url.includes('/api/auth/login') ||
    url.includes('/api/auth/validar-token') ||
    url.includes('/api/auth/logout')
  );
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const api = new URL(environment.apiUrl, window.location.origin);
  const destino = new URL(req.url, window.location.origin);
  const rutaApi = api.pathname.replace(/\/$/, '');
  if (destino.origin !== api.origin || (destino.pathname !== rutaApi && !destino.pathname.startsWith(rutaApi + '/'))) {
    return next(req);
  }

  const authService = inject(AuthService);
  const reqConCredenciales = prepararRequest(req, authService.getAccessToken(), authService.getCsrfToken());

  return next(reqConCredenciales).pipe(
    catchError((err) => {
      if (err?.status !== 401 || esEndpointAuthSinRefresh(req.url)) {
        return throwError(() => err);
      }

      // Cola única compartida: si varias requests reciben 401 a la vez, solo se dispara 1 refresh
      return authService.intentarRefresh().pipe(
        switchMap((res) => {
          if (!res?.token) {
            authService.forzarCierrePorTokenInvalido();
            return throwError(() => err);
          }
          const reqReintento = prepararRequest(req, res.token, res.csrfToken ?? authService.getCsrfToken());
          return next(reqReintento);
        }),
        catchError(() => {
          authService.forzarCierrePorTokenInvalido();
          return throwError(() => err);
        })
      );
    })
  );
};

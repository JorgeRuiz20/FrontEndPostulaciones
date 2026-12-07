import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const api = new URL(environment.apiUrl, window.location.origin);
  const destino = new URL(req.url, window.location.origin);
  const rutaApi = api.pathname.replace(/\/$/, '');
  if (destino.origin !== api.origin || (destino.pathname !== rutaApi && !destino.pathname.startsWith(rutaApi + '/'))) return next(req);
  const headers: Record<string, string> = {
    'ngrok-skip-browser-warning': 'true'
  };
  const raw = localStorage.getItem('hialpesa_session');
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
  return next(req.clone({ setHeaders: headers }));
};

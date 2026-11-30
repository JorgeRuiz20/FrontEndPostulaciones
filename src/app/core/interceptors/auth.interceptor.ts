import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const raw = localStorage.getItem('hialpesa_session');
  if (raw) {
    try {
      const session = JSON.parse(raw);
      if (session?.token) {
        const authReq = req.clone({
          setHeaders: {
            Authorization: `Bearer ${session.token}`
          }
        });
        return next(authReq);
      }
    } catch {
      // Ignorar sesión corrupta
    }
  }
  return next(req);
};

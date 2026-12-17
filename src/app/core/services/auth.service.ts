import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, firstValueFrom, map, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, SesionActivaDto } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/auth`;
  private avanceActual: { evaluacionId: string; respuestasJson: string } | null = null;
  private refreshInFlight$: Observable<AuthResponse | null> | null = null;
  guardandoAvance = false;
  cerrandoSesion = false;

  actualizarAvance(evaluacionId: string, respuestasJson: string): void {
    this.avanceActual = { evaluacionId, respuestasJson };
  }

  limpiarAvance(evaluacionId: string): void {
    if (this.avanceActual?.evaluacionId === evaluacionId) this.avanceActual = null;
  }

  // Estado exclusivamente en memoria (nunca localStorage/sessionStorage)
  private currentUserSignal = signal<AuthResponse | null>(null);

  readonly currentUser = computed(() => this.currentUserSignal());
  readonly isAuthenticated = computed(() => {
    const token = this.currentUserSignal()?.token;
    return !!token && this.esTokenVigente(token);
  });
  readonly isPostulante = computed(() => this.isAuthenticated() && this.currentUserSignal()?.rol === 'Postulante');
  readonly isRRHH = computed(() => this.isAuthenticated() && this.currentUserSignal()?.rol === 'RecursosHumanos');
  readonly isSuperAdmin = computed(() => this.isAuthenticated() && this.currentUserSignal()?.rol === 'SuperAdmin');
  readonly isAdmin = computed(() => {
    if (!this.isAuthenticated()) return false;
    const r = this.currentUserSignal()?.rol;
    return r === 'Administrador' || r === 'SuperAdmin';
  });

  esTokenVigente(token: string): boolean {
    try {
      const encoded = token.split('.')[1];
      if (!encoded) return false;
      const payload = JSON.parse(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  getAccessToken(): string | null {
    return this.currentUserSignal()?.token ?? null;
  }

  getCsrfToken(): string | null {
    return this.currentUserSignal()?.csrfToken ?? null;
  }

  private guardarSesion(auth: AuthResponse): void {
    this.currentUserSignal.set(auth);
  }

  limpiarSesionLocal(): void {
    this.avanceActual = null;
    this.currentUserSignal.set(null);
  }

  forzarCierrePorTokenInvalido(): void {
    this.limpiarSesionLocal();
    this.router.navigate(['/login']);
  }

  /**
   * Restaura sesión silenciosamente al arrancar la app usando la cookie HttpOnly de refresh.
   * Si no hay cookie o es rechazada (ej. bloqueo third-party en entorno de prueba), degrada sin error.
   */
  async inicializarSesion(): Promise<void> {
    try {
      await firstValueFrom(this.intentarRefresh());
    } catch {
      this.limpiarSesionLocal();
    }
  }

  /**
   * Ejecuta un único POST /api/auth/refresh compartido entre requests concurrentes.
   */
  intentarRefresh(): Observable<AuthResponse | null> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    this.refreshInFlight$ = this.http
      .post<AuthResponse>(`${this.apiUrl}/refresh`, {}, { withCredentials: true })
      .pipe(
        tap((res) => {
          if (res?.exitoso && res?.token) {
            this.guardarSesion(res);
          } else {
            this.limpiarSesionLocal();
          }
        }),
        map((res) => (res?.exitoso && res?.token ? res : null)),
        catchError(() => {
          this.limpiarSesionLocal();
          return of(null);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1)
      );

    return this.refreshInFlight$;
  }

  loginUnificado(usuario: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, {
      usuario,
      password
    }, { withCredentials: true }).pipe(
      tap(res => {
        if (res.exitoso) {
          this.guardarSesion(res);
        }
      })
    );
  }

  loginPostulante(dni: string, password?: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login-postulante`, {
      dni,
      password: password || dni
    }, { withCredentials: true }).pipe(
      tap(res => {
        if (res.exitoso) {
          this.guardarSesion(res);
        }
      })
    );
  }

  loginRRHH(username: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login-rrhh`, {
      username,
      password
    }, { withCredentials: true }).pipe(
      tap(res => {
        if (res.exitoso) {
          this.guardarSesion(res);
        }
      })
    );
  }

  validarToken(token: string): Observable<AuthResponse> {
    return this.http.get<AuthResponse>(`${this.apiUrl}/validar-token/${token}`, {
      withCredentials: true
    }).pipe(
      tap(res => {
        if (res.exitoso) {
          this.guardarSesion(res);
        }
      })
    );
  }

  logout(): void {
    if (this.guardandoAvance || this.cerrandoSesion) {
      window.alert('Espera a que termine el guardado antes de cerrar sesión.');
      return;
    }
    const esPostulante = this.isPostulante();
    if (esPostulante && this.currentUserSignal()?.token) {
      const id = this.currentUserSignal()?.postulanteId;
      const activa = id ? sessionStorage.getItem(`hialpesa_activa_${id}`) : null;
      const clave = activa && id ? `hialpesa_borrador_${id}_${activa}` : null;
      const respuestas = clave ? sessionStorage.getItem(clave) : null;
      const avance = this.avanceActual ?? { evaluacionId: activa, respuestasJson: respuestas };
      this.cerrandoSesion = true;
      this.http.post(`${this.apiUrl}/cerrar-sesion`, avance, { withCredentials: true }).subscribe({
        next: () => {
          this.cerrandoSesion = false;
          if (clave) sessionStorage.removeItem(clave);
          if (id) sessionStorage.removeItem(`hialpesa_activa_${id}`);
          this.limpiarYRedirigir();
        },
        error: (err) => {
          this.cerrandoSesion = false;
          if (err?.status === 401 || err?.status === 403) {
            if (clave) sessionStorage.removeItem(clave);
            if (id) sessionStorage.removeItem(`hialpesa_activa_${id}`);
            this.limpiarYRedirigir();
            return;
          }
          window.alert('No se pudo cerrar la sesión. Comprueba la conexión e inténtalo nuevamente.');
        }
      });
    } else {
      this.cerrandoSesion = true;
      this.http.post(`${this.apiUrl}/logout`, {}, { withCredentials: true }).subscribe({
        next: () => {
          this.cerrandoSesion = false;
          this.limpiarYRedirigir();
        },
        error: () => {
          this.cerrandoSesion = false;
          this.limpiarYRedirigir();
        }
      });
    }
  }

  private limpiarYRedirigir(): void {
    this.limpiarSesionLocal();
    this.router.navigate(['/login']);
  }

  obtenerSesiones(): Observable<SesionActivaDto[]> {
    return this.http.get<SesionActivaDto[]>(`${this.apiUrl}/sessions`, { withCredentials: true });
  }

  revocarSesion(id: string): Observable<{ revocada: boolean }> {
    return this.http.delete<{ revocada: boolean }>(`${this.apiUrl}/sessions/${id}`, { withCredentials: true });
  }

  cerrarOtrasSesiones(): Observable<{ cerradoTodas: boolean; excluyoActual: boolean; mensaje: string }> {
    return this.http.post<{ cerradoTodas: boolean; excluyoActual: boolean; mensaje: string }>(
      `${this.apiUrl}/logout-all?excluirActual=true`,
      {},
      { withCredentials: true }
    );
  }

  cerrarSesionPorInfraccion(evaluacionId?: string, respuestasJson?: string): Observable<unknown> {
    const id = this.currentUserSignal()?.postulanteId;
    const clave = evaluacionId && id ? `hialpesa_borrador_${id}_${evaluacionId}` : null;
    return this.http.post(`${this.apiUrl}/cerrar-sesion`, {
      evaluacionId: evaluacionId || null,
      respuestasJson: respuestasJson || null
    }, { withCredentials: true }).pipe(
      tap({
        next: () => {
          if (clave) sessionStorage.removeItem(clave);
          if (id) sessionStorage.removeItem(`hialpesa_activa_${id}`);
          this.limpiarSesionLocal();
        },
        error: () => {
          this.limpiarSesionLocal();
        }
      })
    );
  }
}

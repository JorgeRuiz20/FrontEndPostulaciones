import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${environment.apiUrl}/auth`;
  private avanceActual: { evaluacionId: string; respuestasJson: string } | null = null;
  guardandoAvance = false;
  cerrandoSesion = false;

  actualizarAvance(evaluacionId: string, respuestasJson: string): void {
    this.avanceActual = { evaluacionId, respuestasJson };
  }

  limpiarAvance(evaluacionId: string): void {
    if (this.avanceActual?.evaluacionId === evaluacionId) this.avanceActual = null;
  }

  // Estado con Signals
  private currentUserSignal = signal<AuthResponse | null>(this.obtenerSesionGuardada());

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

  private obtenerSesionGuardada(): AuthResponse | null {
    // Limpiar cualquier sesión heredada en localStorage para aislar sesiones por pestaña
    localStorage.removeItem('hialpesa_session');
    const raw = sessionStorage.getItem('hialpesa_session');
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as AuthResponse;
      if (!parsed?.token || !this.esTokenVigente(parsed.token)) {
        sessionStorage.removeItem('hialpesa_session');
        return null;
      }
      return parsed;
    } catch {
      sessionStorage.removeItem('hialpesa_session');
      return null;
    }
  }

  private guardarSesion(auth: AuthResponse): void {
    this.currentUserSignal.set(auth);
    sessionStorage.setItem('hialpesa_session', JSON.stringify(auth));
    localStorage.removeItem('hialpesa_session');
  }

  limpiarSesionLocal(): void {
    this.avanceActual = null;
    this.currentUserSignal.set(null);
    sessionStorage.removeItem('hialpesa_session');
    localStorage.removeItem('hialpesa_session');
  }

  forzarCierrePorTokenInvalido(): void {
    this.limpiarSesionLocal();
    this.router.navigate(['/login']);
  }

  loginUnificado(usuario: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, {
      usuario,
      password
    }).pipe(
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
    }).pipe(
      tap(res => {
        if (res.exitoso) {
          this.guardarSesion(res);
        }
      })
    );
  }

  loginRRHH(username: string, password: string):Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login-rrhh`, {
      username,
      password
    }).pipe(
      tap(res => {
        if (res.exitoso) {
          this.guardarSesion(res);
        }
      })
    );
  }

  validarToken(token: string): Observable<AuthResponse> {
    return this.http.get<AuthResponse>(`${this.apiUrl}/validar-token/${token}`).pipe(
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
      this.http.post(`${this.apiUrl}/cerrar-sesion`, avance).subscribe({
        next: () => {
          this.cerrandoSesion = false;
          if (clave) sessionStorage.removeItem(clave);
          if (id) sessionStorage.removeItem(`hialpesa_activa_${id}`);
          this.avanceActual = null;
          this.limpiarYRedirigir();
        },
        error: (err) => {
          this.cerrandoSesion = false;
          if (err?.status === 401 || err?.status === 403) {
            if (clave) sessionStorage.removeItem(clave);
            if (id) sessionStorage.removeItem(`hialpesa_activa_${id}`);
            this.avanceActual = null;
            this.limpiarYRedirigir();
            return;
          }
          window.alert('No se pudo cerrar la sesión. Comprueba la conexión e inténtalo nuevamente.');
        }
      });
    } else {
      this.limpiarYRedirigir();
    }
  }

  private limpiarYRedirigir(): void {
    this.limpiarSesionLocal();
    this.router.navigate(['/login']);
  }

  cerrarSesionPorInfraccion(evaluacionId?: string, respuestasJson?: string): Observable<unknown> {
    const id = this.currentUserSignal()?.postulanteId;
    const clave = evaluacionId && id ? `hialpesa_borrador_${id}_${evaluacionId}` : null;
    return this.http.post(`${this.apiUrl}/cerrar-sesion`, {
      evaluacionId: evaluacionId || null,
      respuestasJson: respuestasJson || null
    }).pipe(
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

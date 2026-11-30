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

  // Estado con Signals
  private currentUserSignal = signal<AuthResponse | null>(this.obtenerSesionGuardada());

  readonly currentUser = computed(() => this.currentUserSignal());
  readonly isAuthenticated = computed(() => !!this.currentUserSignal()?.token);
  readonly isPostulante = computed(() => this.currentUserSignal()?.rol === 'Postulante');
  readonly isRRHH = computed(() => this.currentUserSignal()?.rol === 'RecursosHumanos');

  private obtenerSesionGuardada(): AuthResponse | null {
    const raw = localStorage.getItem('hialpesa_session');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthResponse;
    } catch {
      return null;
    }
  }

  private guardarSesion(auth: AuthResponse): void {
    this.currentUserSignal.set(auth);
    localStorage.setItem('hialpesa_session', JSON.stringify(auth));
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
    const esPostulante = this.isPostulante();
    if (esPostulante && this.currentUserSignal()?.token) {
      this.http.post(`${this.apiUrl}/cerrar-sesion`, {}).subscribe({
        next: () => this.limpiarYRedirigir(),
        error: () => this.limpiarYRedirigir()
      });
    } else {
      this.limpiarYRedirigir();
    }
  }

  private limpiarYRedirigir(): void {
    this.currentUserSignal.set(null);
    localStorage.removeItem('hialpesa_session');
    this.router.navigate(['/login']);
  }
}

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-wrapper fade-in">
      <div class="login-card">
        
        <div class="login-type-switch">
          <button 
            type="button"
            [class.active]="modo() === 'postulante'" 
            (click)="setModo('postulante')">
            Postulante
          </button>
          <button 
            type="button"
            [class.active]="modo() === 'rrhh'" 
            (click)="setModo('rrhh')">
            Recursos Humanos
          </button>
        </div>

        <div class="login-header">
          <h2>{{ modo() === 'postulante' ? 'Bienvenido(a), postulante' : 'Módulo de Recursos Humanos' }}</h2>
          <p>{{ modo() === 'postulante' ? 'Ingresa con tus credenciales para iniciar' : 'Acceso autorizado para gestión de evaluaciones' }}</p>
        </div>

        <!-- Alerta de Error -->
        <div *ngIf="errorMessage()" class="alert-box error">
          <span>{{ errorMessage() }}</span>
        </div>

        <form (ngSubmit)="iniciarSesion()" class="login-form">
          <div class="form-group">
            <label for="usuario">{{ modo() === 'postulante' ? 'Usuario (DNI)' : 'Usuario RR. HH.' }}</label>
            <input
              id="usuario"
              type="text"
              name="usuario"
              [ngModel]="usuario"
              (ngModelChange)="usuario = modo() === 'postulante' ? ($event || '').replace(/\D/g, '').slice(0, 8) : $event"
              [placeholder]="modo() === 'postulante' ? 'Ejemplo: 12345678' : 'Usuario RR. HH.'"
              [attr.maxlength]="modo() === 'postulante' ? 8 : 60"
              [attr.inputmode]="modo() === 'postulante' ? 'numeric' : 'text'"
              required
              autocomplete="username"
            />
          </div>

          <div class="form-group">
            <label for="password">Contraseña</label>
            <input
              id="password"
              type="password"
              name="password"
              [(ngModel)]="password"
              placeholder="••••••••"
              required
              autocomplete="current-password"
            />
          </div>

          <button 
            type="submit" 
            class="btn-primary btn-submit"
            [disabled]="loading() || !usuario">
            <span *ngIf="!loading()">INGRESAR</span>
            <span *ngIf="loading()">VALIDANDO...</span>
          </button>
        </form>

        <!-- Accesos rápidos para prueba guiada -->
        <div class="demo-helpers">
          <p class="demo-title">Accesos de demostración:</p>
          <div class="demo-btns">
            <button type="button" (click)="cargarDemoPostulante()" class="btn-demo">
              👤 Postulante Demo (DNI: 12345678)
            </button>
            <button type="button" (click)="cargarDemoRRHH()" class="btn-demo">
              🏢 Administrador RR. HH.
            </button>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: calc(80vh - 80px);
      padding: 1rem;
    }
    .login-card {
      background: #ffffff;
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      padding: 2.5rem 2.5rem;
      width: 100%;
      max-width: 480px;
      border: 1px solid var(--color-border);
    }
    .login-type-switch {
      display: flex;
      background: #f1f5f9;
      border-radius: var(--radius-sm);
      padding: 4px;
      margin-bottom: 2rem;
    }
    .login-type-switch button {
      flex: 1;
      padding: 0.6rem;
      font-size: 0.88rem;
      font-weight: 600;
      border: none;
      background: transparent;
      color: var(--color-text-muted);
      cursor: pointer;
      border-radius: 4px;
      transition: all 0.2s ease;
    }
    .login-type-switch button.active {
      background: #ffffff;
      color: var(--color-text-main);
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .login-header {
      margin-bottom: 1.75rem;
      text-align: left;
    }
    .login-header h2 {
      font-size: 1.6rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin-bottom: 0.4rem;
    }
    .login-header p {
      font-size: 0.95rem;
      color: var(--color-text-muted);
    }
    .alert-box {
      padding: 0.75rem 1rem;
      border-radius: var(--radius-sm);
      font-size: 0.9rem;
      margin-bottom: 1.25rem;
    }
    .alert-box.error {
      background-color: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }
    .form-group {
      margin-bottom: 1.5rem;
    }
    .form-group label {
      display: block;
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--color-text-main);
      margin-bottom: 0.5rem;
    }
    .form-group input {
      width: 100%;
      padding: 0.85rem 1rem;
      font-size: 1rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      outline: none;
      transition: border-color 0.2s ease;
    }
    .form-group input:focus {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 3px rgba(240, 90, 34, 0.15);
    }
    .btn-submit {
      width: 100%;
      padding: 0.9rem;
      font-size: 1.05rem;
      margin-top: 0.5rem;
    }
    .demo-helpers {
      margin-top: 2rem;
      padding-top: 1.5rem;
      border-top: 1px dashed var(--color-border);
    }
    .demo-title {
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: uppercase;
      color: var(--color-text-muted);
      margin-bottom: 0.6rem;
    }
    .demo-btns {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .btn-demo {
      padding: 0.5rem 0.75rem;
      font-size: 0.85rem;
      background: #f8fafc;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      color: var(--color-text-muted);
      cursor: pointer;
      text-align: left;
      transition: all 0.2s ease;
    }
    .btn-demo:hover {
      background: #f1f5f9;
      color: var(--color-text-main);
    }
  `]
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  modo = signal<'postulante' | 'rrhh'>('postulante');
  usuario = '';
  password = '';
  loading = signal(false);
  errorMessage = signal<string | null>(null);

  setModo(modo: 'postulante' | 'rrhh'): void {
    this.modo.set(modo);
    this.errorMessage.set(null);
    this.usuario = '';
    this.password = '';
  }

  iniciarSesion(): void {
    if (!this.usuario) return;
    if (this.modo() === 'postulante' && !/^\d{8}$/.test(this.usuario.trim())) {
      this.errorMessage.set('El DNI debe tener exactamente 8 dígitos numéricos.');
      return;
    }
    this.loading.set(true);
    this.errorMessage.set(null);

    if (this.modo() === 'postulante') {
      this.authService.loginPostulante(this.usuario, this.password || this.usuario).subscribe({
        next: (res) => {
          this.loading.set(false);
          if (res.exitoso) {
            this.router.navigate(['/postulante']);
          } else {
            this.errorMessage.set(res.mensaje);
          }
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err.error?.mensaje || 'Error al conectar con el servidor.');
        }
      });
    } else {
      this.authService.loginRRHH(this.usuario, this.password).subscribe({
        next: (res) => {
          this.loading.set(false);
          if (res.exitoso) {
            this.router.navigate(['/rrhh']);
          } else {
            this.errorMessage.set(res.mensaje);
          }
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err.error?.mensaje || 'Credenciales inválidas.');
        }
      });
    }
  }

  cargarDemoPostulante(): void {
    this.modo.set('postulante');
    this.usuario = '12345678';
    this.password = '12345678';
    this.iniciarSesion();
  }

  cargarDemoRRHH(): void {
    this.modo.set('rrhh');
    this.usuario = 'rrhh';
    this.password = 'admin123';
    this.iniciarSesion();
  }
}

import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="login-page fade-in">
      <img src="assets/login-bg-algodon.jpg" alt="" class="login-bg-blur" aria-hidden="true" />
      <div class="login-bg-veil" aria-hidden="true"></div>
      <div class="login-shell">
        <!-- Panel izquierdo: imagen corporativa original HIALPESA intacta -->
        <aside class="login-brand-panel">
          <img
            src="assets/hero-hialpesa.png"
            alt="Bienvenido al portal de evaluaciones de HIALPESA"
            class="panel-bg-photo"
            onerror="this.style.display='none'"
          />
        </aside>

        <!-- Panel derecho: formulario de acceso -->
        <section class="login-form-panel">
          <div class="form-top-bar">
            <img
              src="assets/logo-hialpesa.png"
              alt="HIALPESA"
              class="login-brand-logo"
              onerror="this.style.display='none'"
            />
            <a routerLink="/" class="back-portal-link">&larr; Volver al portal</a>
          </div>

          <div class="login-header">
            <h2>Iniciar Sesión</h2>
            <p>Ingresa tu usuario o DNI y contraseña para continuar</p>
          </div>

          <!-- Alerta de Error -->
          <div *ngIf="errorMessage()" class="alert-box error" role="alert">
            <span>{{ errorMessage() }}</span>
          </div>

          <form (ngSubmit)="iniciarSesion()" class="login-form">
            <div class="form-group">
              <label for="usuario">Usuario o DNI</label>
              <input
                id="usuario"
                type="text"
                name="usuario"
                [(ngModel)]="usuario"
                placeholder="Ej. 72715192 o usuario"
                maxlength="60"
                required
                autocomplete="username"
              />
            </div>

            <div class="form-group">
              <label for="password">Contraseña</label>
              <div class="password-wrap">
                <input
                  id="password"
                  [type]="mostrarPassword() ? 'text' : 'password'"
                  name="password"
                  [(ngModel)]="password"
                  placeholder="••••••••"
                  required
                  autocomplete="current-password"
                  data-no-uppercase
                />
                <button
                  type="button"
                  class="btn-toggle-pass"
                  (click)="mostrarPassword.set(!mostrarPassword())"
                  [attr.aria-label]="mostrarPassword() ? 'Ocultar contraseña' : 'Ver contraseña'"
                >
                  {{ mostrarPassword() ? 'Ocultar' : 'Ver' }}
                </button>
              </div>
            </div>

            <button
              type="submit"
              class="btn-primary btn-submit"
              [disabled]="loading() || !usuario || !password"
            >
              <span *ngIf="!loading()">INGRESAR AL PORTAL</span>
              <span *ngIf="loading()">VALIDANDO ACCESO...</span>
            </button>
          </form>

          <div class="login-help-box">
            <div class="help-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
            </div>
            <div>
              <strong>¿Eres postulante o colaborador evaluado?</strong>
              <p>
                Revisa tu correo de invitación: allí encontrarás tu <strong>DNI</strong> y
                <strong>contraseña temporal</strong> (vigente por 24 horas).
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      position: relative;
      min-height: calc(100vh - 128px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem 0.5rem;
      background: transparent;
    }

    .login-bg-blur {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      filter: blur(4px) brightness(1.03);
      opacity: 0.82;
      pointer-events: none;
      z-index: 0;
    }

    .login-bg-veil {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      background:
        radial-gradient(circle at 50% 45%, rgba(255, 255, 255, 0.42) 0%, rgba(255, 250, 245, 0.18) 65%, rgba(245, 132, 38, 0.05) 100%);
      pointer-events: none;
      z-index: 0;
    }

    .login-shell {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 1280px;
      background: #ffffff;
      border-radius: 24px;
      border: 1px solid rgba(255, 255, 255, 0.85);
      box-shadow:
        0 28px 64px rgba(15, 23, 42, 0.13),
        0 8px 24px rgba(245, 132, 38, 0.08);
      overflow: hidden;
      display: grid;
      grid-template-columns: 1.52fr 1fr;
    }

    /* Panel Izquierdo: Imagen original HIALPESA intacta (proporción 3:2) */
    .login-brand-panel {
      position: relative;
      background: #ffffff;
      padding: 0;
      display: flex;
      align-items: stretch;
      overflow: hidden;
    }

    .panel-bg-photo {
      width: 100%;
      height: 100%;
      aspect-ratio: 3 / 2;
      object-fit: cover;
      object-position: center;
      display: block;
    }

    /* Panel Derecho */
    .login-form-panel {
      padding: 2.5rem 2.6rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: #ffffff;
      border-left: 1px solid #f1f5f9;
    }

    .form-top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 1.85rem;
    }

    .login-brand-logo {
      height: 30px;
      width: auto;
      max-width: 155px;
      object-fit: contain;
      display: block;
    }

    .back-portal-link {
      font-size: 0.84rem;
      font-weight: 600;
      color: #64748b;
      text-decoration: none;
      transition: color 0.15s ease;
    }

    .back-portal-link:hover {
      color: #F58426;
    }

    .login-header {
      margin-bottom: 1.5rem;
      text-align: left;
    }

    .login-header h2 {
      font-size: 1.72rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin-bottom: 0.35rem;
      letter-spacing: -0.01em;
    }

    .login-header p {
      font-size: 0.94rem;
      color: var(--color-text-muted);
    }

    .alert-box {
      padding: 0.8rem 1rem;
      border-radius: var(--radius-sm);
      font-size: 0.88rem;
      margin-bottom: 1.15rem;
      font-weight: 500;
    }

    .alert-box.error {
      background-color: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }

    .form-group {
      margin-bottom: 1.15rem;
    }

    .form-group label {
      display: block;
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--color-text-main);
      margin-bottom: 0.4rem;
    }

    .form-group input {
      width: 100%;
      padding: 0.82rem 1rem;
      font-size: 0.96rem;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      outline: none;
      background: #f8fafc;
      transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
    }

    .form-group input:focus {
      background: #ffffff;
      border-color: var(--color-primary);
      box-shadow: 0 0 0 3px rgba(245, 132, 38, 0.18);
    }

    .password-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .password-wrap input {
      padding-right: 4.5rem;
    }

    .btn-toggle-pass {
      position: absolute;
      right: 0.65rem;
      background: transparent;
      border: none;
      color: #64748b;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      padding: 0.3rem 0.5rem;
      border-radius: 6px;
    }

    .btn-toggle-pass:hover {
      color: #F58426;
      background: #FFF6EE;
    }

    .btn-submit {
      width: 100%;
      padding: 0.92rem;
      font-size: 0.98rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      border-radius: 10px;
      margin-top: 0.35rem;
      background: #F58426;
      box-shadow: 0 8px 20px rgba(245, 132, 38, 0.26);
    }

    .btn-submit:hover:not(:disabled) {
      background: #DF6E12;
    }

    .login-help-box {
      margin-top: 1.5rem;
      padding: 0.9rem 1rem;
      border-radius: 12px;
      background: #FFF6EE;
      border: 1px solid #FDE2C8;
      font-size: 0.8rem;
      color: #475569;
      line-height: 1.45;
      display: flex;
      align-items: flex-start;
      gap: 0.7rem;
    }

    .help-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: #FFE8D4;
      color: #F58426;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 0.1rem;
    }

    .help-icon svg {
      width: 17px;
      height: 17px;
    }

    .login-help-box strong {
      color: #C85E0A;
      display: block;
      margin-bottom: 0.18rem;
    }

    .login-help-box p {
      margin: 0;
    }

    .login-help-box p strong {
      display: inline;
      color: #1e293b;
    }

    @media (max-width: 960px) {
      .login-shell {
        grid-template-columns: 1fr;
        max-width: 560px;
      }

      .login-brand-panel {
        aspect-ratio: 3 / 2;
      }

      .login-form-panel {
        border-left: none;
        border-top: 1px solid #f1f5f9;
        padding: 1.75rem 1.4rem;
      }
    }

    @media (max-width: 520px) {
      .login-page {
        padding: 0.75rem 0.25rem;
        min-height: calc(100vh - 100px);
      }

      .login-brand-panel {
        display: none;
      }

      .login-form-panel {
        border-top: none;
        padding: 1.5rem 1.2rem;
      }
    }
  `]
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  usuario = '';
  password = '';
  loading = signal(false);
  mostrarPassword = signal(false);
  errorMessage = signal<string | null>(null);

  iniciarSesion(): void {
    const userTrim = this.usuario.trim();
    if (!userTrim || !this.password) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.loginUnificado(userTrim, this.password).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (!res.exitoso) {
          this.errorMessage.set(res.mensaje);
          return;
        }
        if (res.rol === 'Administrador' || res.rol === 'SuperAdmin') {
          this.router.navigate(['/admin']);
        } else if (res.rol === 'RecursosHumanos') {
          this.router.navigate(['/rrhh']);
        } else {
          this.router.navigate(['/postulante']);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.mensaje || 'Credenciales de acceso no válidas.');
      }
    });
  }
}

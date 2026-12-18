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
      <div class="login-shell">
        <!-- Panel izquierdo: identidad y bienvenida HIALPESA -->
        <aside class="login-brand-panel">
          <div class="brand-panel-top">
            <img
              src="assets/logo-hialpesa-blanco.png"
              alt="HIALPESA"
              class="panel-logo"
              onerror="this.style.display='none'"
            />
            <span class="panel-pill">HILANDERÍA DE ALGODÓN PERUANO S.A.</span>
            <h1>Bienvenido al Portal de Evaluaciones</h1>
            <p>
              Accede de forma segura para completar tus pruebas psicolaborales o gestionar procesos
              de selección y desarrollo de talento.
            </p>
          </div>

          <div class="panel-media-box">
            <img
              src="assets/hero-hialpesa.png"
              alt="Equipo HIALPESA"
              class="panel-hero-img"
              onerror="this.style.display='none'"
            />
          </div>

          <ul class="panel-highlights">
            <li>
              <span class="hl-dot"></span>
              <span>Plataforma 100% digital, adaptada a PC y celular</span>
            </li>
            <li>
              <span class="hl-dot"></span>
              <span>Postulantes: ingresa con tu DNI y contraseña temporal</span>
            </li>
            <li>
              <span class="hl-dot"></span>
              <span>Acceso protegido con sesión segura y control antifraude</span>
            </li>
          </ul>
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
            <strong>¿Eres postulante o colaborador evaluado?</strong>
            <p>
              Revisa tu correo de invitación: allí encontrarás tu <strong>DNI</strong> y
              <strong>contraseña temporal</strong> (vigente por 24 horas).
            </p>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: calc(100vh - 76px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem 1.25rem;
      background:
        radial-gradient(circle at top left, rgba(240, 90, 34, 0.09), transparent 42%),
        radial-gradient(circle at bottom right, rgba(38, 45, 61, 0.07), transparent 45%),
        #f8fafc;
    }

    .login-shell {
      width: 100%;
      max-width: 1020px;
      background: #ffffff;
      border-radius: 20px;
      border: 1px solid #e5e7eb;
      box-shadow: 0 22px 48px rgba(15, 23, 42, 0.1);
      overflow: hidden;
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
    }

    /* Panel Izquierdo */
    .login-brand-panel {
      background: linear-gradient(150deg, #f05a22 0%, #d94814 55%, #b9380b 100%);
      color: #ffffff;
      padding: 2.35rem 2.25rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1.35rem;
    }

    .panel-logo {
      height: 30px;
      width: auto;
      object-fit: contain;
      display: block;
      margin-bottom: 1rem;
    }

    .panel-pill {
      display: inline-block;
      background: rgba(255, 255, 255, 0.18);
      border: 1px solid rgba(255, 255, 255, 0.28);
      color: #ffffff;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.07em;
      padding: 0.3rem 0.75rem;
      border-radius: 999px;
      margin-bottom: 0.75rem;
    }

    .brand-panel-top h1 {
      font-size: 1.65rem;
      font-weight: 800;
      line-height: 1.22;
      margin: 0 0 0.6rem;
      color: #ffffff;
    }

    .brand-panel-top p {
      margin: 0;
      font-size: 0.92rem;
      line-height: 1.55;
      color: rgba(255, 255, 255, 0.92);
    }

    .panel-media-box {
      border-radius: 14px;
      overflow: hidden;
      background: #ffffff;
      border: 3px solid rgba(255, 255, 255, 0.35);
      box-shadow: 0 12px 26px rgba(0, 0, 0, 0.18);
    }

    .panel-hero-img {
      width: 100%;
      aspect-ratio: 3 / 2;
      object-fit: cover;
      display: block;
    }

    .panel-highlights {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .panel-highlights li {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-size: 0.84rem;
      color: rgba(255, 255, 255, 0.95);
      font-weight: 500;
    }

    .hl-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #ffffff;
      flex-shrink: 0;
    }

    /* Panel Derecho */
    .login-form-panel {
      padding: 2.5rem 2.4rem;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: #ffffff;
    }

    .form-top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 1.75rem;
    }

    .login-brand-logo {
      height: 28px;
      width: auto;
      max-width: 150px;
      object-fit: contain;
      display: block;
    }

    .back-portal-link {
      font-size: 0.82rem;
      font-weight: 600;
      color: #64748b;
      text-decoration: none;
      transition: color 0.15s ease;
    }

    .back-portal-link:hover {
      color: #f05a22;
    }

    .login-header {
      margin-bottom: 1.5rem;
      text-align: left;
    }

    .login-header h2 {
      font-size: 1.6rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin-bottom: 0.35rem;
    }

    .login-header p {
      font-size: 0.92rem;
      color: var(--color-text-muted);
    }

    .alert-box {
      padding: 0.8rem 1rem;
      border-radius: var(--radius-sm);
      font-size: 0.88rem;
      margin-bottom: 1.25rem;
      font-weight: 500;
    }

    .alert-box.error {
      background-color: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }

    .form-group {
      margin-bottom: 1.25rem;
    }

    .form-group label {
      display: block;
      font-size: 0.9rem;
      font-weight: 700;
      color: var(--color-text-main);
      margin-bottom: 0.45rem;
    }

    .form-group input {
      width: 100%;
      padding: 0.85rem 1rem;
      font-size: 0.98rem;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      outline: none;
      background: #f8fafc;
      transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
    }

    .form-group input:focus {
      background: #ffffff;
      border-color: var(--color-primary);
      box-shadow: 0 0 0 3px rgba(240, 90, 34, 0.15);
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
      color: #f05a22;
      background: #fff0e9;
    }

    .btn-submit {
      width: 100%;
      padding: 0.95rem;
      font-size: 1rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      border-radius: 10px;
      margin-top: 0.4rem;
      box-shadow: 0 8px 20px rgba(240, 90, 34, 0.22);
    }

    .login-help-box {
      margin-top: 1.65rem;
      padding: 0.95rem 1.05rem;
      border-radius: 12px;
      background: #fff7f2;
      border: 1px solid #fed7c3;
      font-size: 0.82rem;
      color: #475569;
      line-height: 1.48;
    }

    .login-help-box strong {
      color: #c2410c;
      display: block;
      margin-bottom: 0.2rem;
    }

    .login-help-box p {
      margin: 0;
    }

    .login-help-box p strong {
      display: inline;
      color: #1e293b;
    }

    @media (max-width: 900px) {
      .login-shell {
        grid-template-columns: 1fr;
        max-width: 520px;
      }

      .login-brand-panel {
        padding: 1.5rem 1.4rem;
        gap: 1rem;
      }

      .brand-panel-top h1 {
        font-size: 1.35rem;
      }

      .panel-highlights {
        display: none;
      }

      .login-form-panel {
        padding: 1.75rem 1.4rem;
      }
    }

    @media (max-width: 480px) {
      .login-page {
        padding: 1rem 0.75rem;
      }

      .login-brand-panel {
        display: none;
      }

      .login-form-panel {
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

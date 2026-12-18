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
        <!-- Panel izquierdo: estética luminosa HIALPESA -->
        <aside class="login-brand-panel">
          <img
            src="assets/hero-hialpesa.png"
            alt=""
            class="panel-bg-photo"
            aria-hidden="true"
            onerror="this.style.display='none'"
          />
          <div class="panel-soft-mask" aria-hidden="true"></div>

          <div class="brand-panel-top">
            <span class="panel-pill">HILANDERÍA DE ALGODÓN PERUANO S.A.</span>
            <h1>
              Bienvenido al
              <span class="panel-title-accent">Portal de Evaluaciones</span>
            </h1>
            <p>
              Un espacio seguro y amigable para que realices tus pruebas psicolaborales y avances
              en tu desarrollo profesional en <strong>Hialpesa</strong>.
            </p>
          </div>

          <div class="panel-wave-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Valoramos tu talento y te acompañamos en tu crecimiento.</span>
          </div>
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
      width: 100vw;
      margin: -2rem calc(50% - 50vw);
      min-height: calc(100vh - 60px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2.25rem 2rem;
      overflow: hidden;
      background: #fdf9f5;
    }

    .login-bg-blur {
      position: absolute;
      inset: -12px;
      width: calc(100% + 24px);
      height: calc(100% + 24px);
      object-fit: cover;
      object-position: center;
      filter: blur(4px) brightness(1.03);
      opacity: 0.78;
      pointer-events: none;
      z-index: 0;
    }

    .login-bg-veil {
      position: absolute;
      inset: 0;
      background:
        radial-gradient(circle at 50% 45%, rgba(255, 255, 255, 0.42) 0%, rgba(255, 250, 245, 0.18) 65%, rgba(245, 132, 38, 0.05) 100%);
      pointer-events: none;
      z-index: 0;
    }

    .login-shell {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 1180px;
      background: #ffffff;
      border-radius: 24px;
      border: 1px solid rgba(255, 255, 255, 0.85);
      box-shadow:
        0 28px 64px rgba(15, 23, 42, 0.13),
        0 8px 24px rgba(245, 132, 38, 0.08);
      overflow: hidden;
      display: grid;
      grid-template-columns: 1.2fr 0.8fr;
      min-height: 600px;
    }

    /* Panel Izquierdo Luminoso */
    .login-brand-panel {
      position: relative;
      background: #ffffff;
      padding: 2.85rem 2.75rem 1.85rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }

    .panel-bg-photo {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: right center;
      z-index: 0;
      pointer-events: none;
    }

    .panel-soft-mask {
      position: absolute;
      inset: 0;
      z-index: 1;
      pointer-events: none;
      background:
        linear-gradient(100deg, rgba(255, 255, 255, 0.99) 0%, rgba(255, 255, 255, 0.97) 42%, rgba(255, 255, 255, 0.76) 52%, rgba(255, 255, 255, 0) 65%),
        linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.58) 28%, rgba(255, 255, 255, 0) 62%);
    }

    .brand-panel-top {
      position: relative;
      z-index: 2;
      max-width: 325px;
    }

    .panel-pill {
      display: inline-block;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #475569;
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.07em;
      padding: 0.32rem 0.8rem;
      border-radius: 999px;
      margin-bottom: 1.25rem;
    }

    .brand-panel-top h1 {
      font-size: 2.12rem;
      font-weight: 800;
      line-height: 1.14;
      margin: 0 0 0.95rem;
      color: #334155;
      letter-spacing: -0.015em;
    }

    .panel-title-accent {
      display: block;
      color: #F58426;
      margin-top: 0.15rem;
    }

    .brand-panel-top p {
      margin: 0;
      font-size: 0.97rem;
      line-height: 1.6;
      color: #475569;
    }

    .brand-panel-top p strong {
      color: #F58426;
      font-weight: 700;
    }

    .panel-wave-badge {
      position: relative;
      z-index: 2;
      align-self: flex-end;
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      background: rgba(245, 132, 38, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.28);
      color: #ffffff;
      padding: 0.6rem 1.05rem;
      border-radius: 999px;
      font-size: 0.82rem;
      font-weight: 600;
      line-height: 1.3;
      max-width: 310px;
      box-shadow: 0 8px 20px rgba(245, 132, 38, 0.25);
      backdrop-filter: blur(6px);
    }

    .panel-wave-badge svg {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
    }

    /* Panel Derecho */
    .login-form-panel {
      padding: 2.85rem 2.75rem;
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
        max-width: 540px;
        min-height: auto;
      }

      .login-brand-panel {
        min-height: 280px;
        padding: 1.5rem 1.4rem;
      }

      .brand-panel-top {
        max-width: 240px;
      }

      .brand-panel-top h1 {
        font-size: 1.4rem;
      }

      .panel-wave-badge {
        display: none;
      }

      .login-form-panel {
        border-left: none;
        border-top: 1px solid #f1f5f9;
        padding: 1.75rem 1.4rem;
      }
    }

    @media (max-width: 768px) {
      .login-page {
        margin: -0.9rem calc(50% - 50vw);
      }
    }

    @media (max-width: 520px) {
      .login-page {
        padding: 1rem 0.75rem;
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

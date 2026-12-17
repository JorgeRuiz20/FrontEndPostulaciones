import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/services/auth.service';
import { ConfirmDialogService } from './core/services/confirm-dialog.service';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog.component';
import { SesionesActivasModalComponent } from './shared/components/sesiones-activas-modal.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, ConfirmDialogComponent, SesionesActivasModalComponent],
  template: `
    <header class="app-header">
      <a routerLink="/" class="app-brand" title="Inicio - Portal HIALPESA">
        <span class="brand-logo-wrap" *ngIf="!logoError">
          <img
            src="assets/logo-hialpesa.png"
            alt="Logo HIALPESA"
            class="brand-logo-img"
            (error)="logoError = true"
          />
        </span>
        <span class="brand-bold">HIALPESA</span>
        <span class="brand-sep">|</span>
        <span class="brand-sub">PORTAL DE EVALUACIONES</span>
      </a>

      <div class="header-user-badge" *ngIf="authService.isAuthenticated()">
        <div class="header-user-info">
          <span class="header-user-name">{{ authService.currentUser()?.nombreCompleto }}</span>
          <span class="header-user-role">
            {{ authService.isSuperAdmin()
              ? 'Super Administrador'
              : authService.isAdmin()
                ? 'Administrador'
                : authService.isRRHH()
                  ? 'Recursos Humanos'
                  : (authService.currentUser()?.puesto || 'Postulante') }}
          </span>
        </div>

        <a *ngIf="authService.isAdmin()" routerLink="/admin" class="btn-header-logout" style="text-decoration: none;">
          Panel Admin
        </a>
        <a *ngIf="authService.isRRHH()" routerLink="/rrhh" class="btn-header-logout" style="text-decoration: none;">
          Panel RR. HH.
        </a>

        <button
          *ngIf="puedeVerSesiones()"
          type="button"
          (click)="mostrarSesiones.set(true)"
          class="btn-header-logout"
          title="Ver y administrar sesiones activas">
          Sesiones
        </button>

        <button (click)="logout()" class="btn-header-logout" title="Cerrar sesión">
          Salir
        </button>
      </div>

      <!-- Si no está autenticado, enlace sutil a login de RRHH o Postulante -->
      <div class="header-user-badge" *ngIf="!authService.isAuthenticated()">
        <a routerLink="/login" class="btn-header-logout" style="text-decoration: none;">
          Iniciar Sesión
        </a>
      </div>
    </header>

    <main class="app-main-content">
      <router-outlet></router-outlet>
    </main>

    <app-confirm-dialog></app-confirm-dialog>
    <app-sesiones-activas-modal
      *ngIf="mostrarSesiones()"
      (onCerrar)="mostrarSesiones.set(false)">
    </app-sesiones-activas-modal>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      width: 100%;
      max-width: 100%;
      overflow-x: hidden;
    }
    .app-main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 1.25rem 1.5rem;
      max-width: 100%;
      margin: 0;
      width: 100%;
      overflow-x: hidden;
    }
    @media (max-width: 768px) {
      .app-main-content {
        padding: 0.9rem 0.65rem;
      }
    }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  authService = inject(AuthService);
  private router = inject(Router);
  private confirmDialog = inject(ConfirmDialogService);
  logoError = false;
  mostrarSesiones = signal(false);

  puedeVerSesiones(): boolean {
    return this.authService.isAuthenticated() && !this.router.url.includes('/evaluacion/');
  }

  private readonly onGlobalInput = (ev: Event): void => {
    const el = ev.target as HTMLInputElement | HTMLTextAreaElement | null;
    if (!el) return;
    const tag = el.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return;
    if (tag === 'INPUT') {
      const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
      if (type !== 'text' && type !== 'search') return;
    }
    if (el.hasAttribute('data-no-uppercase')) return;
    const upper = el.value.toUpperCase();
    if (el.value !== upper) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.value = upper;
      if (start !== null && end !== null) {
        try { el.setSelectionRange(start, end); } catch {}
      }
    }
  };

  ngOnInit(): void {
    document.addEventListener('input', this.onGlobalInput, true);
  }

  ngOnDestroy(): void {
    document.removeEventListener('input', this.onGlobalInput, true);
  }

  async logout(): Promise<void> {
    const ok = await this.confirmDialog.confirm({
      title: '¿Cerrar sesión?',
      message: '¿Estás seguro de salir del portal?',
      detail: this.authService.isPostulante()
        ? 'Si estás en medio de una evaluación, asegúrate de haber guardado o finalizado antes de salir.'
        : undefined,
      confirmText: 'Sí, cerrar sesión',
      cancelText: 'Permanecer',
      variant: 'warning'
    });
    if (!ok) return;
    this.authService.logout();
  }
}

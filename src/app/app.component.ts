import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink],
  template: `
    <header class="app-header">
      <div class="app-brand">
        <span class="brand-bold">HIALPESA</span>
        <span class="brand-sep">|</span>
        <span class="brand-sub">PORTAL DE EVALUACIONES</span>
      </div>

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
  `,
  styles: [`
    .app-main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 1.25rem 1.5rem;
      max-width: none;
      margin: 0;
      width: 100%;
    }
    @media (max-width: 768px) {
      .app-main-content {
        padding: 1rem 0.5rem;
      }
    }
  `]
})
export class AppComponent {
  authService = inject(AuthService);
  private router = inject(Router);

  logout(): void {
    this.authService.logout();
  }
}

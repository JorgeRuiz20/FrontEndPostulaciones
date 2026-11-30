import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-proceso-completado',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="completado-wrapper fade-in">
      <div class="completado-card">
        
        <!-- Círculo Verde con Check (Figura 4) -->
        <div class="success-icon-container">
          <svg class="check-svg" viewBox="0 0 52 52">
            <circle class="check-circle" cx="26" cy="26" r="25" fill="none"/>
            <path class="check-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
          </svg>
        </div>

        <h1 class="completado-title">¡Proceso completado!</h1>
        <p class="completado-desc">Has finalizado todas las pruebas asignadas.</p>
        <p class="completado-sub">Gracias por participar en el proceso.</p>

        <div class="completado-actions">
          <button (click)="volverAlInicio()" class="btn-secondary">
            Ver mis evaluaciones
          </button>
          <button (click)="salir()" class="btn-primary">
            Cerrar Sesión
          </button>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .completado-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: calc(80vh - 80px);
      padding: 1.5rem;
    }
    .completado-card {
      background: #ffffff;
      border-radius: var(--radius-lg);
      padding: 4rem 3.5rem;
      text-align: center;
      max-width: 580px;
      width: 100%;
      box-shadow: var(--shadow-lg);
      border: 1px solid var(--color-border);
    }
    .success-icon-container {
      width: 100px;
      height: 100px;
      margin: 0 auto 2rem;
      border-radius: 50%;
      background: #f0fdf4;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .check-svg {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      display: block;
      stroke-width: 3.5;
      stroke: #16a34a;
      stroke-miterlimit: 10;
      box-shadow: inset 0px 0px 0px #16a34a;
      animation: fill .4s ease-in-out .4s forwards, scale .3s ease-in-out .9s both;
    }
    .check-circle {
      stroke-dasharray: 166;
      stroke-dashoffset: 166;
      stroke-width: 3.5;
      stroke-miterlimit: 10;
      stroke: #16a34a;
      fill: none;
      animation: stroke 0.6s cubic-bezier(0.65, 0, 0.45, 1) forwards;
    }
    .check-check {
      transform-origin: 50% 50%;
      stroke-dasharray: 48;
      stroke-dashoffset: 48;
      stroke-linecap: round;
      animation: stroke 0.3s cubic-bezier(0.65, 0, 0.45, 1) 0.6s forwards;
    }
    @keyframes stroke {
      100% { stroke-dashoffset: 0; }
    }
    @keyframes scale {
      0%, 100% { transform: none; }
      50% { transform: scale3d(1.1, 1.1, 1); }
    }
    .completado-title {
      font-size: 2.2rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin-bottom: 0.75rem;
    }
    .completado-desc {
      font-size: 1.15rem;
      color: var(--color-text-muted);
      margin-bottom: 0.5rem;
    }
    .completado-sub {
      font-size: 1.05rem;
      color: #64748b;
      margin-bottom: 2.5rem;
    }
    .completado-actions {
      display: flex;
      justify-content: center;
      gap: 1rem;
      flex-wrap: wrap;
    }
    @media (max-width: 640px) {
      .completado-card {
        padding: 2.5rem 1.5rem;
      }
      .completado-actions {
        flex-direction: column;
      }
      .completado-actions button {
        width: 100%;
      }
    }
  `]
})
export class ProcesoCompletadoComponent {
  private router = inject(Router);
  private authService = inject(AuthService);

  volverAlInicio(): void {
    this.router.navigate(['/postulante']);
  }

  salir(): void {
    this.authService.logout();
  }
}

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-token-redirect',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="redirect-wrapper fade-in">
      <div class="redirect-card">
        <div *ngIf="loading()" class="status-box">
          <div class="spinner"></div>
          <h3>Validando enlace de acceso...</h3>
          <p>Por favor espera un momento mientras preparamos tus evaluaciones.</p>
        </div>

        <div *ngIf="error()" class="status-box error">
          <h3>Enlace no válido o expirado</h3>
          <p>{{ error() }}</p>
          <button (click)="irALogin()" class="btn-primary">Ir al inicio de sesión</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .redirect-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 60vh;
    }
    .redirect-card {
      background: white;
      padding: 3rem;
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-md);
      text-align: center;
      max-width: 450px;
    }
    .status-box h3 {
      margin: 1.5rem 0 0.5rem;
      font-size: 1.3rem;
    }
    .status-box p {
      color: var(--color-text-muted);
      margin-bottom: 1.5rem;
    }
    .spinner {
      width: 48px;
      height: 48px;
      border: 4px solid #f3f3f3;
      border-top: 4px solid var(--color-primary);
      border-radius: 50%;
      margin: 0 auto;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `]
})
export class TokenRedirectComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);

  loading = signal(true);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token');
    if (!token) {
      this.error.set('No se proporcionó ningún token de acceso.');
      this.loading.set(false);
      return;
    }

    this.authService.validarToken(token).subscribe({
      next: (res) => {
        if (res.exitoso) {
          this.router.navigate(['/postulante']);
        } else {
          this.error.set(res.mensaje);
          this.loading.set(false);
        }
      },
      error: (err) => {
        this.error.set(err.error?.mensaje || 'El enlace de acceso no es válido.');
        this.loading.set(false);
      }
    });
  }

  irALogin(): void {
    this.router.navigate(['/login']);
  }
}

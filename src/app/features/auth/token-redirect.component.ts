import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-token-redirect',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="redirect-wrapper fade-in">
      <div class="redirect-card">
        <div class="status-box">
          <div class="spinner"></div>
          <h3>Redirigiendo al inicio de sesión...</h3>
          <p>Por favor ingresa tu DNI y contraseña temporal en el portal.</p>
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
  private router = inject(Router);

  ngOnInit(): void {
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}

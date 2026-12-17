import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="landing-page fade-in">
      <!-- HERO SECTION -->
      <section class="hero-section">
        <div class="hero-grid">
          <div class="hero-content">
            <span class="hero-badge">
              {{ tokenAcceso() ? 'INVITACIÓN ACTIVA · TALENTO HIALPESA' : 'HILANDERÍA DE ALGODÓN PERUANO S.A. · TALENTO HIALPESA' }}
            </span>
            <h1 class="hero-title">
              Forma parte de una empresa líder en la industria
              <span class="hero-highlight">textil peruana</span>
            </h1>
            <p class="hero-subtitle">
              En <strong>HIALPESA</strong> impulsamos el talento, la innovación y el desarrollo
              profesional.
              {{ tokenAcceso()
                ? 'Tu enlace de evaluación está listo: cuando desees iniciar, presiona el botón naranja de abajo.'
                : 'Si recibiste tu invitación de postulación o eres colaborador en proceso de crecimiento interno, este es tu punto de partida.' }}
            </p>

            <div *ngIf="errorToken()" class="token-error-box" role="alert">
              <span>{{ errorToken() }}</span>
              <a routerLink="/login" class="token-error-link">Ir a Iniciar Sesión &rarr;</a>
            </div>

            <div class="hero-actions">
              <button
                *ngIf="tokenAcceso()"
                type="button"
                (click)="iniciarConToken()"
                [disabled]="validandoToken()"
                class="btn-hero-primary btn-hero-pulse"
              >
                <span>{{ validandoToken() ? 'Ingresando a tu evaluación...' : 'Comenzar mi evaluación' }}</span>
                <span aria-hidden="true" *ngIf="!validandoToken()">&rarr;</span>
              </button>

              <a
                *ngIf="!tokenAcceso() && !authService.isAuthenticated()"
                routerLink="/login"
                class="btn-hero-primary"
              >
                <span>Ingresar a mi evaluación</span>
                <span aria-hidden="true">&rarr;</span>
              </a>

              <a
                *ngIf="!tokenAcceso() && authService.isAuthenticated()"
                [routerLink]="getDashboardRoute()"
                class="btn-hero-primary"
              >
                <span>Ir a mi panel</span>
                <span aria-hidden="true">&rarr;</span>
              </a>

              <button type="button" (click)="scrollToProceso()" class="btn-hero-secondary">
                ¿Cómo funciona el proceso?
              </button>
            </div>

            <div class="hero-stats">
              <div class="stat-pill">
                <strong>100% Digital</strong>
                <span>Acceso desde PC o celular</span>
              </div>
              <div class="stat-pill">
                <strong>Proceso Ágil</strong>
                <span>Evaluación rápida y segura</span>
              </div>
              <div class="stat-pill">
                <strong>Cultura HIALPESA</strong>
                <span>Crecimiento y excelencia</span>
              </div>
            </div>
          </div>

          <!-- HERO VISUAL / SLOT PARA FOTO CORPORATIVA -->
          <div class="hero-visual">
            <div class="hero-image-frame" *ngIf="!heroImgError">
              <img
                src="assets/hero-hialpesa.jpg"
                alt="Equipo y planta textil HIALPESA"
                class="hero-photo"
                (error)="heroImgError = true"
              />
              <div class="hero-photo-caption">
                <span>Pasión por la calidad textil y nuestro equipo humano</span>
              </div>
            </div>

            <div class="hero-showcase-card" *ngIf="heroImgError">
              <div class="showcase-top">
                <div class="showcase-icon">🧵</div>
                <div>
                  <div class="showcase-kicker">OPORTUNIDAD LABORAL</div>
                  <div class="showcase-heading">Tu talento mueve nuestra industria</div>
                </div>
              </div>

              <div class="showcase-list">
                <div class="showcase-item">
                  <span class="check-badge">&#10003;</span>
                  <div>
                    <strong>Evaluación transparente</strong>
                    <p>Pruebas diseñadas para conocer tu potencial y perfil profesional.</p>
                  </div>
                </div>
                <div class="showcase-item">
                  <span class="check-badge">&#10003;</span>
                  <div>
                    <strong>Desarrollo continuo</strong>
                    <p>Oportunidades para postulantes externos y colaboradores internos.</p>
                  </div>
                </div>
                <div class="showcase-item">
                  <span class="check-badge">&#10003;</span>
                  <div>
                    <strong>Respaldo corporativo</strong>
                    <p>Empresa sólida comprometida con la seguridad y bienestar laboral.</p>
                  </div>
                </div>
              </div>

              <div class="showcase-footer">
                <span>¿Listo para comenzar?</span>
                <a routerLink="/login" class="showcase-link">Iniciar sesión &rarr;</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- POR QUÉ ELEGIR HIALPESA -->
      <section class="pillars-section">
        <div class="section-header">
          <span class="section-tag">NUESTRA PROPUESTA DE VALOR</span>
          <h2>¿Por qué crecer con HIALPESA?</h2>
          <p>
            Combinamos experiencia textil de clase mundial con un ambiente humano enfocado en el
            respeto, la mejora continua y el desarrollo de nuestro equipo.
          </p>
        </div>

        <div class="pillars-grid">
          <article class="pillar-card">
            <div class="pillar-visual" *ngIf="!pillarImgError[0]">
              <img
                src="assets/cultura-crecimiento.jpg"
                alt="Crecimiento profesional en HIALPESA"
                (error)="pillarImgError[0] = true"
              />
            </div>
            <div class="pillar-icon" *ngIf="pillarImgError[0]">🚀</div>
            <h3>Crecimiento y Línea de Carrera</h3>
            <p>
              Impulsamos el desarrollo interno y valoramos el compromiso, brindando oportunidades
              reales de aprendizaje y ascenso.
            </p>
          </article>

          <article class="pillar-card">
            <div class="pillar-visual" *ngIf="!pillarImgError[1]">
              <img
                src="assets/cultura-innovacion.jpg"
                alt="Innovación y calidad textil en HIALPESA"
                (error)="pillarImgError[1] = true"
              />
            </div>
            <div class="pillar-icon" *ngIf="pillarImgError[1]">⚙️</div>
            <h3>Innovación y Calidad Textil</h3>
            <p>
              Trabajamos con tecnología de vanguardia y estándares exigentes que posicionan al
              algodón peruano en los mejores mercados.
            </p>
          </article>

          <article class="pillar-card">
            <div class="pillar-visual" *ngIf="!pillarImgError[2]">
              <img
                src="assets/cultura-seguridad.jpg"
                alt="Seguridad y equipo humano en HIALPESA"
                (error)="pillarImgError[2] = true"
              />
            </div>
            <div class="pillar-icon" *ngIf="pillarImgError[2]">🤝</div>
            <h3>Cultura Segura y Humana</h3>
            <p>
              Priorizamos la seguridad industrial, el trabajo colaborativo y un trato cercano desde el
              primer día de tu postulación.
            </p>
          </article>
        </div>
      </section>

      <!-- CÓMO FUNCIONA EL PROCESO -->
      <section id="proceso" class="steps-section">
        <div class="section-header">
          <span class="section-tag">GUÍA PARA POSTULANTES</span>
          <h2>¿Cómo funciona tu evaluación en línea?</h2>
          <p>Solo necesitas seguir estos tres pasos para completar tu proceso con éxito.</p>
        </div>

        <div class="steps-grid">
          <div class="step-card">
            <div class="step-number">01</div>
            <h3>Recibe tus credenciales</h3>
            <p>
              Nuestro equipo de Gestión Humana te enviará un correo con tu usuario (DNI) y enlace
              de acceso directo al portal.
            </p>
          </div>

          <div class="step-card">
            <div class="step-number">02</div>
            <h3>Rinde tus pruebas sin distracciones</h3>
            <p>
              Verifica tus datos personales, revisa las instrucciones y responde cada evaluación
              concentrado dentro del tiempo indicado.
            </p>
          </div>

          <div class="step-card">
            <div class="step-number">03</div>
            <h3>Seguimiento oportuno</h3>
            <p>
              Al finalizar, tus resultados quedan registrados automáticamente para que Selección
              continúe con tu proceso.
            </p>
          </div>
        </div>
      </section>

      <!-- CTA FINAL -->
      <section class="cta-banner">
        <div class="cta-banner-inner">
          <div>
            <h2>¿Ya cuentas con tu usuario o enlace de evaluación?</h2>
            <p>Ingresa ahora con tu DNI o usuario asignado y da el siguiente paso hacia HIALPESA.</p>
          </div>
          <button
            *ngIf="tokenAcceso()"
            type="button"
            (click)="iniciarConToken()"
            [disabled]="validandoToken()"
            class="btn-cta-white"
          >
            {{ validandoToken() ? 'Ingresando...' : 'Comenzar mi evaluación' }} &rarr;
          </button>
          <a
            *ngIf="!tokenAcceso()"
            [routerLink]="authService.isAuthenticated() ? getDashboardRoute() : '/login'"
            class="btn-cta-white"
          >
            {{ authService.isAuthenticated() ? 'Ir a mi panel' : 'Comenzar ahora' }} &rarr;
          </a>
        </div>
      </section>

      <footer class="landing-footer">
        <span>HIALPESA &mdash; Portal Oficial de Evaluación y Selección de Talento</span>
      </footer>
    </div>
  `,
  styles: [`
    .landing-page {
      display: flex;
      flex-direction: column;
      gap: 3.5rem;
      padding-bottom: 1.5rem;
    }

    /* HERO */
    .hero-section {
      background: linear-gradient(135deg, #fff8f5 0%, #ffffff 60%, #fff1eb 100%);
      border: 1px solid #fde2d6;
      border-radius: 18px;
      padding: 3rem 2.5rem;
      box-shadow: 0 12px 32px rgba(240, 90, 34, 0.08);
    }

    .hero-grid {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 2.5rem;
      align-items: center;
    }

    .hero-badge {
      display: inline-block;
      background: #fff0e9;
      color: #d94814;
      border: 1px solid #ffd4c2;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      padding: 0.4rem 0.85rem;
      border-radius: 999px;
      margin-bottom: 1.25rem;
    }

    .hero-title {
      font-size: 2.5rem;
      line-height: 1.15;
      font-weight: 800;
      color: #1f2937;
      margin-bottom: 1.1rem;
    }

    .hero-highlight {
      color: var(--color-primary);
    }

    .hero-subtitle {
      font-size: 1.05rem;
      line-height: 1.65;
      color: #4b5563;
      margin-bottom: 1.8rem;
      max-width: 580px;
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.9rem;
      margin-bottom: 2rem;
    }

    .btn-hero-primary {
      background: linear-gradient(135deg, #f05a22 0%, #d94814 100%);
      color: #ffffff;
      text-decoration: none;
      border: none;
      cursor: pointer;
      font-weight: 700;
      font-size: 0.95rem;
      padding: 0.9rem 1.7rem;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.6rem;
      box-shadow: 0 8px 20px rgba(240, 90, 34, 0.28);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .btn-hero-pulse:disabled { opacity: 0.65; cursor: not-allowed; }
    .token-error-box {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      padding: 0.8rem 1rem;
      border-radius: 10px;
      margin-bottom: 1rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      font-size: 0.88rem;
      font-weight: 600;
    }
    .token-error-link {
      color: #b91c1c;
      font-weight: 800;
      text-decoration: underline;
    }

    .btn-hero-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 24px rgba(240, 90, 34, 0.36);
    }

    .btn-hero-secondary {
      background: #ffffff;
      color: #374151;
      border: 1px solid #d1d5db;
      font-weight: 600;
      font-size: 0.95rem;
      padding: 0.9rem 1.4rem;
      border-radius: 10px;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .btn-hero-secondary:hover {
      background: #f9fafb;
      border-color: #9ca3af;
    }

    .hero-stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.85rem;
    }

    .stat-pill {
      background: #ffffff;
      border: 1px solid #f3e8e2;
      border-radius: 10px;
      padding: 0.75rem 0.9rem;
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .stat-pill strong {
      color: #d94814;
      font-size: 0.9rem;
    }

    .stat-pill span {
      color: #6b7280;
      font-size: 0.78rem;
    }

    /* HERO VISUAL */
    .hero-image-frame {
      position: relative;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 18px 36px rgba(17, 24, 39, 0.14);
      border: 4px solid #ffffff;
    }

    .hero-photo {
      width: 100%;
      height: 360px;
      object-fit: cover;
      display: block;
    }

    .hero-photo-caption {
      background: linear-gradient(to top, rgba(17, 24, 39, 0.82), transparent);
      color: #ffffff;
      padding: 1.5rem 1.25rem 1rem;
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      font-size: 0.9rem;
      font-weight: 600;
    }

    .hero-showcase-card {
      background: #ffffff;
      border: 1px solid #f1dfd6;
      border-radius: 16px;
      padding: 1.75rem;
      box-shadow: 0 16px 34px rgba(240, 90, 34, 0.1);
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .showcase-top {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid #f3f4f6;
    }

    .showcase-icon {
      width: 52px;
      height: 52px;
      border-radius: 12px;
      background: #fff0e9;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.6rem;
      flex-shrink: 0;
    }

    .showcase-kicker {
      font-size: 0.72rem;
      font-weight: 800;
      color: var(--color-primary);
      letter-spacing: 0.06em;
    }

    .showcase-heading {
      font-size: 1.1rem;
      font-weight: 700;
      color: #1f2937;
    }

    .showcase-list {
      display: flex;
      flex-direction: column;
      gap: 0.95rem;
    }

    .showcase-item {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
    }

    .check-badge {
      width: 24px;
      height: 24px;
      border-radius: 999px;
      background: #fff0e9;
      color: #d94814;
      font-weight: 800;
      font-size: 0.85rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 0.1rem;
    }

    .showcase-item strong {
      display: block;
      font-size: 0.92rem;
      color: #1f2937;
      margin-bottom: 0.15rem;
    }

    .showcase-item p {
      font-size: 0.83rem;
      color: #6b7280;
      line-height: 1.45;
    }

    .showcase-footer {
      background: #fff8f5;
      border-radius: 10px;
      padding: 0.85rem 1rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.88rem;
      color: #4b5563;
    }

    .showcase-link {
      color: #d94814;
      font-weight: 700;
      text-decoration: none;
    }

    /* SECTIONS */
    .section-header {
      text-align: center;
      max-width: 680px;
      margin: 0 auto 2rem;
    }

    .section-tag {
      display: inline-block;
      color: var(--color-primary);
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      margin-bottom: 0.5rem;
    }

    .section-header h2 {
      font-size: 1.85rem;
      font-weight: 800;
      color: #1f2937;
      margin-bottom: 0.65rem;
    }

    .section-header p {
      color: #6b7280;
      font-size: 0.98rem;
      line-height: 1.6;
    }

    .pillars-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.5rem;
    }

    .pillar-card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      padding: 1.6rem;
      box-shadow: var(--shadow-sm);
      transition: transform 0.18s ease, box-shadow 0.18s ease;
    }

    .pillar-card:hover {
      transform: translateY(-3px);
      box-shadow: var(--shadow-md);
    }

    .pillar-visual {
      margin: -1.6rem -1.6rem 1.15rem;
      height: 165px;
      overflow: hidden;
      border-radius: 14px 14px 0 0;
    }

    .pillar-visual img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .pillar-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: #fff0e9;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
      margin-bottom: 1rem;
    }

    .pillar-card h3 {
      font-size: 1.1rem;
      font-weight: 700;
      color: #1f2937;
      margin-bottom: 0.5rem;
    }

    .pillar-card p {
      font-size: 0.9rem;
      color: #6b7280;
      line-height: 1.6;
    }

    /* STEPS */
    .steps-section {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 18px;
      padding: 2.5rem 2rem;
    }

    .steps-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.5rem;
    }

    .step-card {
      background: #f9fafb;
      border: 1px solid #eef0f3;
      border-radius: 14px;
      padding: 1.5rem;
    }

    .step-number {
      display: inline-block;
      background: var(--color-primary);
      color: #ffffff;
      font-weight: 800;
      font-size: 0.85rem;
      padding: 0.3rem 0.65rem;
      border-radius: 8px;
      margin-bottom: 0.9rem;
    }

    .step-card h3 {
      font-size: 1.05rem;
      font-weight: 700;
      color: #1f2937;
      margin-bottom: 0.45rem;
    }

    .step-card p {
      font-size: 0.88rem;
      color: #6b7280;
      line-height: 1.55;
    }

    /* CTA BANNER */
    .cta-banner {
      background: linear-gradient(135deg, #f05a22 0%, #d94814 100%);
      color: #ffffff;
      border-radius: 16px;
      padding: 2.2rem 2.5rem;
      box-shadow: 0 12px 28px rgba(240, 90, 34, 0.25);
    }

    .cta-banner-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1.5rem;
    }

    .cta-banner h2 {
      font-size: 1.5rem;
      font-weight: 800;
      margin-bottom: 0.35rem;
    }

    .cta-banner p {
      opacity: 0.92;
      font-size: 0.95rem;
    }

    .btn-cta-white {
      background: #ffffff;
      color: #d94814;
      text-decoration: none;
      border: none;
      cursor: pointer;
      font-size: 0.95rem;
      font-weight: 800;
      padding: 0.9rem 1.6rem;
      border-radius: 10px;
      white-space: nowrap;
      transition: transform 0.15s ease;
    }

    .btn-cta-white:hover {
      transform: translateY(-2px);
    }

    .landing-footer {
      text-align: center;
      color: #6b7280;
      font-size: 0.82rem;
      padding-top: 0.5rem;
    }

    /* RESPONSIVE */
    @media (max-width: 960px) {
      .hero-grid {
        grid-template-columns: 1fr;
      }

      .hero-title {
        font-size: 2rem;
      }

      .pillars-grid,
      .steps-grid {
        grid-template-columns: 1fr;
      }

      .cta-banner-inner {
        flex-direction: column;
        align-items: flex-start;
      }
    }

    @media (max-width: 600px) {
      .landing-page {
        gap: 2rem;
      }
      .hero-section {
        padding: 1.4rem 1.1rem;
      }

      .hero-title {
        font-size: 1.55rem;
      }

      .hero-actions {
        flex-direction: column;
      }

      .btn-hero-primary,
      .btn-hero-secondary,
      .btn-cta-white {
        width: 100%;
        justify-content: center;
        text-align: center;
        border: none;
      }

      .btn-hero-secondary {
        border: 1px solid #d1d5db;
      }

      .hero-stats {
        grid-template-columns: 1fr;
      }

      .steps-section,
      .cta-banner {
        padding: 1.4rem 1.1rem;
      }
    }
  `]
})
export class LandingComponent implements OnInit {
  authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  heroImgError = false;
  pillarImgError = [false, false, false];
  tokenAcceso = signal<string | null>(null);
  validandoToken = signal(false);
  errorToken = signal<string | null>(null);

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('acceso');
    if (token && token.trim().length > 0) {
      // Si se abre un enlace de invitación en la pestaña, limpiar cualquier sesión previa en esta pestaña
      this.authService.limpiarSesionLocal();
      this.tokenAcceso.set(token.trim());
    }
  }

  iniciarConToken(): void {
    const token = this.tokenAcceso();
    if (!token || this.validandoToken()) return;
    this.validandoToken.set(true);
    this.errorToken.set(null);
    this.authService.validarToken(token).subscribe({
      next: (res) => {
        this.validandoToken.set(false);
        if (res.exitoso) {
          this.router.navigate(['/postulante']);
        } else {
          this.errorToken.set(res.mensaje || 'El enlace de acceso no es válido o expiró.');
        }
      },
      error: (err) => {
        this.validandoToken.set(false);
        this.errorToken.set(err?.error?.mensaje || 'El enlace de acceso no es válido o expiró.');
      }
    });
  }

  scrollToProceso(): void {
    const el = document.getElementById('proceso');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  getDashboardRoute(): string {
    if (this.authService.isAdmin()) return '/admin';
    if (this.authService.isRRHH()) return '/rrhh';
    return '/postulante';
  }
}

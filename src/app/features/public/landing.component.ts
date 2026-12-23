import { Component, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

type PerfilCatalogo = 'Administrativo' | 'Operativo' | 'Practicante';
interface PuestoPerfil { area: string; codigo: string; puesto: string; perfil: string; }

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="landing-page fade-in">
      <!-- HERO SECTION -->
      <section class="hero-section">
        <div class="hero-banner-media" *ngIf="!heroImgError">
          <picture>
          <source media="(max-width: 700px)" srcset="assets/bienvenida-reclutamiento.jpg" width="1600" height="901" />
          <img
            src="assets/bienvenida-reclutamiento-panoramica.png"
            alt="¡Bienvenido! al Portal de Reclutamiento de HIALPESA"
            class="hero-banner-full"
            width="1983"
            height="793"
            fetchpriority="high"
            (error)="heroImgError = true"
          />
          </picture>
        </div>

        <div class="hero-banner-fallback" *ngIf="heroImgError">
          <span class="hero-badge">
            HILANDERÍA DE ALGODÓN PERUANO S.A. · TALENTO HIALPESA
          </span>
          <h1 class="hero-title">
            Forma parte de una empresa líder en la industria
            <span class="hero-highlight">textil peruana</span>
          </h1>
          <p class="hero-subtitle">
            En <strong>HIALPESA</strong> impulsamos el talento, la innovación y el desarrollo
            profesional. Si recibiste tu invitación de postulación o eres colaborador en proceso
            de crecimiento interno, este es tu punto de partida.
          </p>
        </div>

        <div class="hero-banner-bar">
          <div class="hero-bar-highlights">
            <span class="bar-chip"><strong>100% Digital</strong> · PC o celular</span>
            <span class="bar-chip"><strong>Proceso Ágil</strong> · Rápido y seguro</span>
            <span class="bar-chip"><strong>Cultura HIALPESA</strong> · Excelencia textil</span>
          </div>
          <div class="hero-bar-actions">
            <a
              *ngIf="!authService.isAuthenticated()"
              routerLink="/login"
              class="btn-hero-primary"
            >
              <span>Ingresar a mi evaluación</span>
              <span aria-hidden="true">&rarr;</span>
            </a>

            <a
              *ngIf="authService.isAuthenticated()"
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
        </div>
      </section>

      <section class="profiles-section" aria-labelledby="profiles-title">
        <div class="profiles-heading">
          <h2 id="profiles-title"><span aria-hidden="true">✦</span> Elige tu perfil de postulación <span aria-hidden="true">✦</span></h2>
          <p>Selecciona la opción que mejor se adapte a tu experiencia y objetivo profesional.</p>
        </div>
        <div class="profiles-grid">
          @for (perfil of perfiles; track perfil.id) {
            <button type="button" class="profile-card" [class.selected]="perfilSeleccionado() === perfil.id"
              [attr.aria-expanded]="perfilSeleccionado() === perfil.id"
              [attr.aria-controls]="perfilSeleccionado() === perfil.id ? 'puestos-perfil' : null" (click)="seleccionarPerfil(perfil.id)">
              <span class="profile-visual"><img [src]="perfil.foto" alt="" loading="lazy" /></span>
              <span class="profile-body">
                <span class="profile-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="perfil.icono" /></svg><strong>{{ perfil.titulo }}</strong></span>
                <span class="profile-description">{{ perfil.descripcion }}</span>
              </span>
              <span class="profile-arrow" aria-hidden="true">›</span>
            </button>
          }
        </div>
        @if (perfilSeleccionado()) {
          <div id="puestos-perfil" class="profile-results" aria-live="polite">
            <h3>Puestos · {{ perfilSeleccionado() }}</h3>
            @if (perfilSeleccionado() === 'Practicante') { <p>No hay puestos disponibles para este perfil por el momento.</p> }
            @else if (cargandoCatalogo()) { <p>Cargando puestos...</p> }
            @else if (errorCatalogo()) { <p>No se pudo cargar el catálogo. Inténtalo de nuevo.</p> }
            @else if (areasPorPerfil().length === 0) { <p>No hay puestos disponibles para este perfil por el momento.</p> }
            @else {
              <p>Consulta los puestos por área. Esta lista es referencial y no confirma vacantes abiertas.</p>
              <div class="area-list">
                @for (area of areasPorPerfil(); track area.nombre) {
                  <details><summary>{{ area.nombre }} <span>{{ area.puestos.length }} {{ area.puestos.length === 1 ? 'puesto' : 'puestos' }}</span></summary>
                    <ul>@for (puesto of area.puestos; track puesto.codigo + puesto.puesto) { <li>{{ puesto.puesto }}</li> }</ul>
                  </details>
                }
              </div>
            }
          </div>
        }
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
                src="assets/cultura-crecimiento.png"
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
                src="assets/cultura-innovacion.png"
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
                src="assets/cultura-seguridad.png"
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

      <section class="activities-section" aria-labelledby="actividades-title">
        <div class="activities-heading">
          <h2 id="actividades-title">Conoce nuestras <span>actividades</span></h2>
          <p>Descubre las iniciativas, campañas y eventos que realizamos para el bienestar, desarrollo y la integración de nuestra gente <strong>Hialpesa.</strong></p>
        </div>
        <div class="activities-grid">
          @for (actividad of actividades; track actividad.titulo) {
            <article class="activity-card">
              <div class="activity-photo"><img [src]="actividad.imagen" [alt]="actividad.alt" loading="lazy" /></div>
              <div class="activity-content">
                <svg class="activity-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="actividad.icono" /></svg>
                <div><h3>{{ actividad.titulo }}</h3><p>{{ actividad.descripcion }}</p></div>
              </div>
            </article>
          }
        </div>
        <p class="activity-note">Imágenes ilustrativas.</p>
        <div class="activities-actions">
          <button type="button" class="activities-more" [attr.aria-expanded]="mostrarActividades()" [attr.aria-controls]="mostrarActividades() ? 'actividades-info' : null" (click)="mostrarActividades.set(!mostrarActividades())">
            {{ mostrarActividades() ? 'Ocultar información' : 'Ver todas las actividades' }} <span aria-hidden="true">→</span>
          </button>
          @if (mostrarActividades()) { <p id="actividades-info" class="activities-info">Consulta con el equipo de Gestión Humana para conocer las actividades y convocatorias vigentes.</p> }
        </div>
      </section>

      <section class="access-cta" aria-labelledby="access-title">
        <div class="access-person"><img src="assets/perfil-practicante.png" alt="" loading="lazy" /></div>
        <svg class="access-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 16h40v28H9z M4 49h50 M23 30a6 6 0 1 0 12 0 6 6 0 0 0-12 0z M19 41c1-6 3-8 10-8s9 2 10 8 M45 12l4 4 8-9"/></svg>
        <div class="access-copy"><h2 id="access-title">¿Ya cuentas con tus <span>credenciales de acceso?</span></h2><p>Ingresa ahora con tu DNI o usuario asignado y da el siguiente paso hacia <strong>HIALPESA.</strong></p></div>
        <a [routerLink]="authService.isAuthenticated() ? getDashboardRoute() : '/login'" class="access-button">{{ authService.isAuthenticated() ? 'Ir a mi panel' : 'Comenzar ahora' }} <span aria-hidden="true">→</span></a>
      </section>

      <footer class="landing-footer">
        <span>HIALPESA &mdash; Portal Oficial de Evaluación y Selección de Talento</span>
      </footer>
    </div>
  `,
  styles: [`
    .activities-section { max-width:1600px; width:100%; margin:0 auto; padding:2.2rem 1.7rem 2rem; border:1px solid #ffe4d3; border-radius:22px; background:linear-gradient(155deg,#fff,#fff7f1); box-shadow:0 10px 28px #1d35500c; }
    .activities-heading { max-width:900px; margin:0 auto 1.8rem; text-align:center; }
    .activities-heading h2 { font-size:clamp(1.9rem,3.2vw,3rem); line-height:1.15; font-weight:850; font-style:italic; color:#142a48; }
    .activities-heading h2 span { background:#f97800; color:#fff; padding:0 .35em; border-radius:12px; display:inline-block; }
    .activities-heading p { margin:.75rem auto 0; color:#344861; max-width:800px; font-size:1.05rem; line-height:1.45; }
    .activities-heading strong { color:#ef7100; }
    .activities-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:1rem; }
    .activity-card { min-width:0; border-radius:20px; overflow:hidden; background:#fff; box-shadow:0 8px 18px #8b4b2118; border:1px solid #f1e9e2; }
    .activity-photo { aspect-ratio: 1.65; overflow:hidden; position:relative; background:#eef1f4; }
    .activity-photo img { width:100%; height:100%; object-fit:cover; display:block; }
    .activity-photo::after { content:''; position:absolute; bottom:0; right:0; width:55%; height:18%; background:#ff7b00; clip-path:polygon(100% 0,100% 100%,0 100%); }
    .activity-content { display:grid; grid-template-columns:3rem minmax(0,1fr); gap:.8rem; padding:1.1rem; align-items:start; }
    .activity-icon { width:2.7rem; height:2.7rem; color:#f57500; }
    .activity-content h3 { color:#142b4a; font-size:1.18rem; line-height:1.1; font-weight:800; }
    .activity-content p { margin-top:.5rem; font-size:.88rem; line-height:1.4; color:#4d5b6d; }
    .activity-note { text-align:right; color:#7b8796; font-size:.72rem; margin:.55rem 0 0; }
    .activities-actions { text-align:center; margin-top:1rem; }
    .activities-more, .access-button { display:inline-flex; align-items:center; justify-content:center; gap:1rem; color:white; background:linear-gradient(115deg,#ff8900,#ee6900); border:0; border-radius:999px; padding:.85rem 1.65rem; font:inherit; font-weight:800; text-decoration:none; cursor:pointer; box-shadow:0 7px 15px #ec79002e; }
    .activities-more span,.access-button span { font-size:1.4rem; line-height:1; }
    .activities-info { color:#526179; font-size:.9rem; margin:.8rem 0 0; }
    .access-cta { max-width:1600px; width:100%; min-height:230px; margin:0 auto; display:flex; align-items:center; gap:1.5rem; padding:0 2rem 0 0; border:1px solid #f8bd87; border-radius:24px; background:linear-gradient(115deg,#fff8f0,#fff 65%,#fff3e8); box-shadow:0 8px 22px #ed8b2a18; overflow:hidden; }
    .access-person { flex:0 0 20%; align-self:stretch; min-height:230px; position:relative; background:linear-gradient(158deg,#fff4e9 65%,#ff8a08 65%); overflow:hidden; }
    .access-person img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; object-position:center bottom; }
    .access-icon { flex:0 0 78px; width:78px; height:78px; color:#f47800; }
    .access-copy { flex:1; min-width:0; }
    .access-copy h2 { color:#132a49; font-size:clamp(1.5rem,2vw,2.25rem); font-style:italic; line-height:1.2; font-weight:850; }
    .access-copy h2 span { color:#fff; background:#f47800; border-radius:12px; padding:0 .25em; display:inline-block; }
    .access-copy p { margin-top:.7rem; color:#4b5c70; line-height:1.45; }.access-copy strong { color:#ef7100; }
    .access-button { white-space:nowrap; }
    @media(max-width:1050px) { .activities-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .access-icon { display:none; } }
    @media(max-width:700px) { .activities-section { padding:1.4rem 1rem; } .activities-grid { grid-template-columns:1fr; } .access-cta { flex-wrap:wrap; gap:1rem; padding:1rem; } .access-person { flex:0 0 90px; min-height:145px; border-radius:14px; } .access-copy { flex:1 1 160px; } .access-button { width:100%; } }
    .profiles-section { max-width:1600px; width:100%; margin:0 auto; padding:1.2rem 1.4rem 1.4rem; border-radius:20px; background:linear-gradient(115deg,#fff7f1,#fffdfb); border:1px solid #ffe5d6; box-shadow:0 8px 28px #1628420c; }
    .profiles-heading { text-align:center; margin-bottom:1.1rem; }
    .profiles-heading h2 { color:#ec6b00; text-transform:uppercase; font-size:clamp(1.2rem,1.8vw,1.75rem); font-weight:850; line-height:1.15; }
    .profiles-heading h2 span { color:#fb840e; font-size:.7em; }
    .profiles-heading p { margin-top:.4rem; color:#526179; font-size:.96rem; }
    .profiles-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1.35rem; }
    .profile-card { min-width:0; min-height:148px; display:flex; align-items:center; position:relative; overflow:hidden; padding:0 1rem 0 0; text-align:left; border:1px solid #f0e6df; border-radius:24px; background:#fff; color:#132b49; box-shadow:0 5px 14px #22344a14; cursor:pointer; transition:transform .18s,box-shadow .18s,border-color .18s; }
    .profile-card:hover { transform:translateY(-3px); box-shadow:0 9px 24px #e879151f; }
    .profile-card.selected, .profile-card:focus-visible { outline:3px solid #ff922e; outline-offset:2px; border-color:#f47c0a; }
    .profile-visual { align-self:stretch; flex:0 0 32%; min-width:92px; position:relative; overflow:hidden; background:linear-gradient(145deg,#f8e9dc,#f7fafb 67%,#ff8a12 67%); }
    .profile-visual img { width:100%; height:100%; position:absolute; inset:0; object-fit:contain; object-position:center bottom; }
    .profile-body { min-width:0; flex:1; padding:.9rem .55rem .9rem 1rem; display:flex; flex-direction:column; gap:.55rem; }
    .profile-title { display:flex; align-items:center; gap:.55rem; line-height:1.08; font-size:clamp(1rem,1.3vw,1.35rem); font-weight:800; }
    .profile-title svg { width:2.2rem; height:2.2rem; flex-shrink:0; color:#f57800; }
    .profile-description { color:#556579; font-size:.78rem; line-height:1.35; }
    .profile-arrow { flex:0 0 2.2rem; display:grid; place-items:center; width:2.2rem; height:2.2rem; color:white; background:#f57700; border-radius:50%; font-size:1.8rem; line-height:1; }
    @media(max-width:1100px) { .profiles-grid { gap:.7rem; } .profile-visual { flex-basis:27%; } .profile-body { padding-left:.6rem; } .profile-title svg { width:1.8rem; height:1.8rem; } }
    @media(max-width:800px) { .profiles-grid { grid-template-columns:1fr; } .profile-card { min-height:140px; } .profile-visual { flex-basis:28%; } .profiles-section { padding:1.1rem; } }
    .profile-results { margin-top:1rem; padding:1.25rem; background:#fff; border:1px solid #e5eaf0; border-radius:12px; }
    .profile-results h3 { color:#132e50; }.profile-results p { color:#62738b; margin:.5rem 0; }
    .area-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem; margin-top:1rem; }
    .area-list details { border:1px solid #e0e8f0; border-radius:9px; padding:.75rem; }.area-list summary { cursor:pointer; color:#193b60; font-weight:700; }.area-list summary span { float:right; color:#b95b00; font-size:.78rem; }.area-list ul { padding:.65rem 1.2rem 0; color:#495e76; line-height:1.8; }
    @media(max-width:850px) { .area-list { grid-template-columns:1fr; } }
    .landing-page {
      display: flex;
      flex-direction: column;
      gap: 3.5rem;
      padding-bottom: 1.5rem;
    }

    /* HERO */
    .hero-section {
      background: #ffffff;
      width: 100%;
      max-width: 1600px;
      margin-inline: auto;
      border: 1px solid #fde2d6;
      border-radius: 18px;
      padding: 0;
      overflow: hidden;
      box-shadow: 0 12px 32px rgba(245, 132, 38, 0.1);
    }

    .hero-banner-media {
      width: 100%;
      display: flex;
      justify-content: center;
      background: linear-gradient(105deg, #fff5eb 0%, #ffffff 34%, #f5f7fa 70%, #ffe6cd 100%);
    }

    .hero-banner-full {
      width: 100%;
      height: auto;
      display: block;
    }

    .hero-banner-media picture { display: block; width: 100%; }

    .hero-banner-fallback {
      padding: 2.5rem 2.5rem 1rem;
      background: linear-gradient(135deg, #fff8f5 0%, #ffffff 60%, #fff1eb 100%);
    }

    .hero-banner-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
      padding: 1rem 1.75rem;
      background: linear-gradient(180deg, #fffaf5 0%, #ffffff 100%);
      border-top: 1px solid #fde2d6;
    }

    .hero-bar-highlights {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-wrap: wrap;
    }

    .bar-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      font-size: 0.82rem;
      color: #4b5563;
      background: #ffffff;
      border: 1px solid #f3e4da;
      border-radius: 999px;
      padding: 0.38rem 0.8rem;
      white-space: nowrap;
    }

    .bar-chip strong {
      color: #DF6E12;
      font-weight: 800;
    }

    .hero-bar-actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    @media (max-width: 768px) {
      .hero-banner-bar {
        padding: 0.9rem 1rem;
        justify-content: center;
      }
      .hero-bar-highlights {
        justify-content: center;
      }
      .hero-bar-actions {
        width: 100%;
        justify-content: center;
      }
      .hero-bar-actions a,
      .hero-bar-actions button {
        width: 100%;
        justify-content: center;
      }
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
      color: #DF6E12;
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
      background: linear-gradient(135deg, #F58426 0%, #DF6E12 100%);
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
      box-shadow: 0 8px 20px rgba(245, 132, 38, 0.28);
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
      box-shadow: 0 10px 24px rgba(245, 132, 38, 0.36);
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
      color: #DF6E12;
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
      background: #ffffff;
      box-shadow: 0 18px 36px rgba(17, 24, 39, 0.14);
      border: 4px solid #ffffff;
    }

    .hero-photo {
      width: 100%;
      aspect-ratio: 16 / 9;
      height: auto;
      object-fit: cover;
      object-position: center;
      display: block;
    }

    .hero-showcase-card {
      background: #ffffff;
      border: 1px solid #f1dfd6;
      border-radius: 16px;
      padding: 1.75rem;
      box-shadow: 0 16px 34px rgba(245, 132, 38, 0.1);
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
      color: #DF6E12;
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
      color: #DF6E12;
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
      aspect-ratio: 3 / 2;
      overflow: hidden;
      border-radius: 14px 14px 0 0;
      background: #f8fafc;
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
      background: linear-gradient(135deg, #F58426 0%, #DF6E12 100%);
      color: #ffffff;
      border-radius: 16px;
      padding: 2.2rem 2.5rem;
      box-shadow: 0 12px 28px rgba(245, 132, 38, 0.25);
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
      color: #DF6E12;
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
        max-width: 100%;
        padding: 0;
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
export class LandingComponent {
  private http = inject(HttpClient);
  readonly mostrarActividades = signal(false);
  readonly actividades = [
    { titulo:'Integración y Cultura', descripcion:'Eventos que fortalecen nuestro trabajo en equipo y orgullo Hialpesa.', imagen:'assets/actividad-integracion.png', alt:'Colaboradores compartiendo en equipo', icono:'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.9' },
    { titulo:'Salud y Bienestar', descripcion:'Campañas preventivas, ferias de salud y programas para cuidar de ti y tu familia.', imagen:'assets/actividad-bienestar.png', alt:'Campaña de salud preventiva', icono:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z M4 12h4l2-3 3 6 2-3h5' },
    { titulo:'Capacitación y Desarrollo', descripcion:'Talleres, cursos y programas que impulsan tu crecimiento profesional.', imagen:'assets/actividad-capacitacion.png', alt:'Capacitación para colaboradores', icono:'M2 9l10-5 10 5-10 5z M6 11v5c3 3 9 3 12 0v-5 M22 9v6' },
    { titulo:'Seguridad y Prevención', descripcion:'Actividades y capacitaciones para un entorno de trabajo seguro y saludable.', imagen:'assets/actividad-seguridad.png', alt:'Colaboradores con equipo de seguridad', icono:'M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z M8.5 12l2.5 2.5 5-5' }
  ];
  readonly perfiles: { id: PerfilCatalogo; titulo: string; icono: string; foto: string; descripcion: string }[] = [
    { id: 'Administrativo', titulo: 'Puesto Administrativo', icono: 'M4 5h16v11H4z M2 19h20', foto: 'assets/perfil-administrativo.png', descripcion: 'Si cuentas con experiencia o formación en áreas de gestión, soporte o análisis.' },
    { id: 'Operativo', titulo: 'Puesto Operativo', icono: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9l2.1 2.1 M17 17l2.1 2.1 M19.1 4.9 17 7 M7 17l-2.1 2.1', foto: 'assets/perfil-operativo.png', descripcion: 'Si te interesa formar parte de nuestros procesos de producción, almacén u operaciones en planta.' },
    { id: 'Practicante', titulo: 'Practicante', icono: 'M2 9l10-5 10 5-10 5z M6 11v5c3 3 9 3 12 0v-5 M22 9v6', foto: 'assets/perfil-practicante.png', descripcion: 'Si buscas tu primera experiencia profesional y poner en práctica tus conocimientos.' }
  ];
  readonly perfilSeleccionado = signal<PerfilCatalogo | null>(null);
  readonly catalogoPerfiles = signal<PuestoPerfil[]>([]);
  readonly cargandoCatalogo = signal(false);
  readonly errorCatalogo = signal(false);
  readonly areasPorPerfil = computed(() => {
    const groups = new Map<string, PuestoPerfil[]>();
    for (const item of this.catalogoPerfiles()) {
      if (item.perfil !== this.perfilSeleccionado()) continue;
      const list = groups.get(item.area) ?? [];
      list.push(item); groups.set(item.area, list);
    }
    return Array.from(groups, ([nombre, puestos]) => ({ nombre, puestos }));
  });
  seleccionarPerfil(perfil: PerfilCatalogo): void {
    this.perfilSeleccionado.set(perfil);
    if (perfil === 'Practicante' || this.catalogoPerfiles().length || this.cargandoCatalogo()) return;
    this.cargandoCatalogo.set(true); this.errorCatalogo.set(false);
    this.http.get<PuestoPerfil[]>('assets/catalogo-perfiles.json').subscribe({
      next: data => { this.catalogoPerfiles.set(data); this.cargandoCatalogo.set(false); },
      error: () => { this.errorCatalogo.set(true); this.cargandoCatalogo.set(false); }
    });
  }
  authService = inject(AuthService);
  heroImgError = false;
  pillarImgError = [false, false, false];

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

import { Component, OnInit, OnDestroy, NgZone, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EvaluacionesService } from '../../core/services/evaluaciones.service';
import { AuthService } from '../../core/services/auth.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { EstadoGeneralPostulanteDto, EvaluacionResumenDto } from '../../core/models/models';

@Component({
  selector: 'app-dashboard-postulante',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dashboard-wrapper fade-in">
      <div class="dashboard-header">
        <h1>Mis pruebas de ingreso</h1>
        <p class="subtitle">Completa todas las evaluaciones asignadas para finalizar tu proceso.</p>
        
        <!-- Indicador de avance -->
        <div class="progress-box" *ngIf="datos()">
          <div class="progress-info">
            <span>Progreso del proceso:</span>
            <strong>{{ datos()?.totalCompletadas }} de {{ datos()?.totalAsignadas }} completadas</strong>
          </div>
          <div class="progress-track">
            <div 
              class="progress-fill" 
              [style.width.%]="calcularPorcentajeProgreso()">
            </div>
          </div>
        </div>
      </div>

      <!-- Alerta si todo está completado -->
      <div *ngIf="datos()?.procesoFinalizado" class="card-completed-notice">
        <div class="icon-circle">✓</div>
        <div class="notice-text">
          <h3>¡Felicitaciones! Has completado todas las evaluaciones asignadas.</h3>
          <p>Tu postulación está siendo revisada por el equipo de Recursos Humanos de HIALPESA.</p>
        </div>
        <button (click)="verPantallaFinal()" class="btn-primary">Ver constancia de finalización</button>
      </div>

      <!-- Estado de carga -->
      <div *ngIf="loading()" class="loading-state">
        <div class="spinner"></div>
        <p>Cargando tus evaluaciones asignadas...</p>
      </div>

      <!-- Ficha Personal Obligatoria antes de iniciar -->
      <div *ngIf="!loading() && !fichaCompleta() && !datos()?.procesoFinalizado" class="evaluacion-card" style="flex-direction:column;align-items:stretch;gap:1rem;">
        <div>
          <h3 class="eval-title" style="margin-bottom:0.25rem;">Completa tus datos personales antes de comenzar</h3>
          <p class="eval-desc">Esta información es necesaria para generar tu informe psicolaboral. Una vez guardada, se habilitarán tus evaluaciones.</p>
        </div>
        <div *ngIf="errorFicha()" style="background:#fef2f2;color:#b91c1c;padding:0.65rem 0.9rem;border-radius:6px;font-size:0.9rem;">
          {{ errorFicha() }}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem;">
          <div>
            <label style="display:block;font-weight:600;font-size:0.88rem;margin-bottom:0.35rem;">Fecha de nacimiento *</label>
            <input type="date" [(ngModel)]="fechaNacimiento" style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;" />
          </div>
          <div>
            <label style="display:block;font-weight:600;font-size:0.88rem;margin-bottom:0.35rem;">Número celular *</label>
            <input type="tel" [ngModel]="celular" (ngModelChange)="celular = ($event || '').replace(/\D/g, '').slice(0, 9)" inputmode="numeric" maxlength="9" placeholder="Ej: 987654321" style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;" />
          </div>
          <div>
            <label style="display:block;font-weight:600;font-size:0.88rem;margin-bottom:0.35rem;">Formación académica *</label>
            <select [(ngModel)]="formacionAcademica" style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;">
              <option value="">Seleccione nivel</option>
              <option value="Secundaria completa">Secundaria completa</option>
              <option value="Técnico en curso / egresado">Técnico en curso / egresado</option>
              <option value="Técnico titulado">Técnico titulado</option>
              <option value="Universitario en curso / egresado">Universitario en curso / egresado</option>
              <option value="Universitario titulado / Bachiller">Universitario titulado / Bachiller</option>
              <option value="Posgrado / Maestría">Posgrado / Maestría</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-weight:600;font-size:0.88rem;margin-bottom:0.35rem;">Especialidad / Carrera *</label>
            <input type="text" [(ngModel)]="especialidad" maxlength="150" placeholder="Ej: Ingeniería Industrial, Administración..." style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;" />
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn-primary" [disabled]="guardandoFicha()" (click)="guardarFicha()">
            {{ guardandoFicha() ? 'Guardando...' : 'Guardar datos y continuar' }}
          </button>
        </div>
      </div>

      <!-- Reglamento e Instrucciones Generales antes de empezar -->
      <div *ngIf="!loading() && datos() && fichaCompleta() && !datos()?.procesoFinalizado" class="reglas-banner">
        <div class="reglas-header">
          <strong>📋 Reglas e Instrucciones Generales antes de comenzar</strong>
        </div>
        <ul class="reglas-list">
          <li><strong>⏱️ Tiempo límite:</strong> Cada prueba cuenta con un temporizador regresivo. Al agotarse el tiempo, la prueba se enviará automáticamente.</li>
          <li><strong>🚫 Prohibido cambiar de pestaña o ventana:</strong> El sistema detecta salidas de pantalla. Tienes un máximo de <strong>3 intentos</strong>; al 3er cambio tu sesión se cerrará y bloqueará automáticamente.</li>
          <li><strong>💾 Guardado automático:</strong> Tus respuestas se guardan automáticamente. Completa las evaluaciones en orden secuencial sin cerrar el navegador.</li>
          <li><strong>🔒 Acceso personal y de un solo uso:</strong> Al finalizar todas tus evaluaciones o cerrar sesión, tu acceso quedará bloqueado por seguridad.</li>
        </ul>
      </div>

      <!-- Listado de Pruebas (Figura 2) -->
      <div *ngIf="!loading() && datos() && (fichaCompleta() || datos()?.procesoFinalizado)" class="evaluaciones-list">
        <div 
          *ngFor="let ev of datos()?.evaluaciones; let i = index" 
          class="evaluacion-card"
          [class.card-done]="ev.estado === 'Completado'">
          
          <div class="card-left">
            <h3 class="eval-title">{{ i + 1 }}. {{ ev.tituloPrueba }}</h3>
            <p class="eval-meta">Tiempo límite: {{ ev.minutosDuracion }} minutos</p>
            <p class="eval-desc">{{ ev.descripcionPrueba }}</p>
          </div>

          <div class="card-right">
            <!-- Botón Iniciar / Continuar -->
            <button 
              *ngIf="ev.estado === 'Pendiente'" 
              [disabled]="!puedeIniciar(ev, i)"
              (click)="iniciarPrueba(ev)"
              class="btn-primary btn-iniciar">
              {{ puedeIniciar(ev, i) ? 'INICIAR' : 'BLOQUEADA' }}
            </button>

            <button 
              *ngIf="ev.estado === 'EnCurso'" 
              (click)="iniciarPrueba(ev)"
              class="btn-primary btn-iniciar btn-continuar">
              CONTINUAR
            </button>

            <!-- Badge COMPLETADO (Figura 2) -->
            <div *ngIf="ev.estado === 'Completado'" class="badge-status badge-completado">
              COMPLETADO
            </div>
          </div>

        </div>
      </div>

      <div *ngIf="introduccion() as intro" class="intro-backdrop" role="dialog" aria-modal="true" aria-labelledby="intro-titulo">
        <div class="intro-card">
          <h2 id="intro-titulo">{{ intro.tituloPrueba }}</h2>
          <p>{{ intro.descripcionPrueba }}</p>
          <p><strong>Instrucciones:</strong> {{ instruccionesIntro() || 'Cargando instrucciones...' }}</p>
          <p><strong>Tiempo asignado:</strong> {{ intro.minutosDuracion }} minutos. El tiempo empezará al pulsar «Comenzar prueba».</p>
          <p style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;padding:0.75rem 0.9rem;border-radius:6px;font-size:0.88rem;">
            ⚠️ <strong>Importante:</strong> Durante la prueba no está permitido cambiar de pestaña o salir de la ventana (al 3er intento se cerrará y bloqueará tu acceso).
          </p>
          <div class="intro-actions">
            <button type="button" class="btn-secondary" (click)="introduccion.set(null)">Volver</button>
            <button type="button" class="btn-primary" [disabled]="!instruccionesIntro() || errorIntro()" (click)="comenzarPrueba(intro)">Comenzar prueba</button>
          </div>
        </div>
      </div>

      <!-- Advertencia por cambio de pestaña -->
      <div *ngIf="avisoPestana() && !sesionBloqueadaPestana()" class="intro-backdrop">
        <div class="intro-card">
          <h3>⚠️ Advertencia de Seguridad ({{ cambiosPestana() }} de {{ maxCambiosPestana }})</h3>
          <p style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;padding:0.85rem;border-radius:6px;">
            {{ avisoPestana() }}
          </p>
          <div class="intro-actions">
            <button type="button" class="btn-primary" (click)="avisoPestana.set(null)">Entendido, continuar</button>
          </div>
        </div>
      </div>

      <!-- Bloqueo por cambio de pestaña -->
      <div *ngIf="sesionBloqueadaPestana()" class="intro-backdrop">
        <div class="intro-card">
          <h3 style="color:#b91c1c;">🚫 Sesión cerrada y bloqueada por seguridad</h3>
          <p style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:0.85rem;border-radius:6px;">
            Se detectaron {{ maxCambiosPestana }} cambios de pestaña o ventana durante tu sesión de evaluación. Por seguridad, tu sesión se ha cerrado y tu acceso quedó bloqueado.
          </p>
          <p>Comunícate con Recursos Humanos si necesitas restablecer tus credenciales.</p>
          <div class="intro-actions">
            <button type="button" class="btn-primary" (click)="irALogin()">Ir al inicio de sesión</button>
          </div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .intro-backdrop { position: fixed; inset: 0; z-index: 100; background: rgba(15,23,42,.65); display: flex; align-items: center; justify-content: center; padding: 1rem; }
    .intro-card { background: white; border-radius: 12px; padding: 2rem; max-width: 650px; max-height: 90vh; overflow: auto; }
    .intro-card p { margin: 1rem 0; line-height: 1.5; }
    .intro-actions { display: flex; justify-content: flex-end; gap: 1rem; }
    .reglas-banner {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-left: 4px solid var(--color-primary);
      border-radius: var(--radius-md);
      padding: 1rem 1.25rem;
      margin-bottom: 1.25rem;
    }
    .reglas-header {
      font-size: 0.98rem;
      color: var(--color-text-main);
      margin-bottom: 0.5rem;
    }
    .reglas-list {
      margin: 0;
      padding-left: 1.2rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      font-size: 0.88rem;
      color: var(--color-text-muted);
      line-height: 1.45;
    }
    .dashboard-wrapper {
      max-width: 900px;
      margin: 1.5rem auto;
      width: 100%;
    }
    .dashboard-header {
      margin-bottom: 2rem;
    }
    .dashboard-header h1 {
      font-size: 2rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin-bottom: 0.35rem;
    }
    .subtitle {
      font-size: 1.05rem;
      color: var(--color-text-muted);
      margin-bottom: 1.25rem;
    }
    .progress-box {
      background: white;
      padding: 1.25rem;
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-sm);
      border: 1px solid var(--color-border);
    }
    .progress-info {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.6rem;
      font-size: 0.95rem;
    }
    .progress-track {
      background: #e2e8f0;
      height: 10px;
      border-radius: 9999px;
      overflow: hidden;
    }
    .progress-fill {
      background: var(--color-primary);
      height: 100%;
      transition: width 0.4s ease;
    }
    .card-completed-notice {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: var(--radius-md);
      padding: 1.5rem;
      display: flex;
      align-items: center;
      gap: 1.25rem;
      margin-bottom: 2rem;
      flex-wrap: wrap;
    }
    .icon-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: #22c55e;
      color: white;
      font-size: 1.5rem;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .notice-text {
      flex: 1;
      min-width: 250px;
    }
    .notice-text h3 {
      font-size: 1.1rem;
      color: #15803d;
      margin-bottom: 0.25rem;
    }
    .notice-text p {
      font-size: 0.9rem;
      color: #166534;
    }
    .evaluaciones-list {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .evaluacion-card {
      background: #ffffff;
      border-radius: var(--radius-lg);
      padding: 1.75rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: var(--shadow-sm);
      border: 1px solid var(--color-border);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      gap: 1.5rem;
    }
    .evaluacion-card:hover {
      box-shadow: var(--shadow-md);
      transform: translateY(-2px);
    }
    .evaluacion-card.card-done {
      background: #fafafa;
      opacity: 0.92;
    }
    .card-left {
      flex: 1;
    }
    .eval-title {
      font-size: 1.35rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin-bottom: 0.35rem;
    }
    .eval-meta {
      font-size: 0.95rem;
      color: var(--color-text-muted);
      margin-bottom: 0.4rem;
    }
    .eval-desc {
      font-size: 0.88rem;
      color: #64748b;
      line-height: 1.4;
    }
    .card-right {
      flex-shrink: 0;
      min-width: 140px;
      text-align: right;
    }
    .btn-iniciar {
      min-width: 130px;
      padding: 0.8rem 1.75rem;
      font-size: 0.95rem;
      border-radius: var(--radius-sm);
    }
    .btn-continuar {
      background-color: #0284c7;
    }
    .btn-continuar:hover {
      background-color: #0369a1;
    }
    .badge-completado {
      background: #dcfce7;
      color: #15803d;
      padding: 0.75rem 1.5rem;
      border-radius: 9999px;
      font-weight: 700;
      font-size: 0.95rem;
      letter-spacing: 0.05em;
    }
    .loading-state {
      text-align: center;
      padding: 4rem 1rem;
      color: var(--color-text-muted);
    }
    .spinner {
      width: 40px;
      height: 40px;
      border: 3px solid #e2e8f0;
      border-top-color: var(--color-primary);
      border-radius: 50%;
      margin: 0 auto 1rem;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    @media (max-width: 640px) {
      .evaluacion-card {
        flex-direction: column;
        align-items: flex-start;
      }
      .card-right {
        width: 100%;
        text-align: left;
      }
      .btn-iniciar, .badge-status {
        width: 100%;
      }
    }
  `]
})
export class DashboardPostulanteComponent implements OnInit, OnDestroy {
  private evaluacionesService = inject(EvaluacionesService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private catalogo = inject(CatalogoService);
  private ngZone = inject(NgZone);

  readonly maxCambiosPestana = 3;
  cambiosPestana = signal(0);
  avisoPestana = signal<string | null>(null);
  sesionBloqueadaPestana = signal(false);
  private postulanteId = '';
  private ultimoCambioPestanaMs = 0;
  private blurCheckTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly onVisibilityChangeBound = () => {
    if (document.hidden) this.ngZone.run(() => this.registrarSalidaDeVentana());
  };
  private readonly onWindowBlurBound = () => {
    if (this.blurCheckTimer) clearTimeout(this.blurCheckTimer);
    this.blurCheckTimer = setTimeout(() => {
      if (!document.hasFocus()) this.ngZone.run(() => this.registrarSalidaDeVentana());
    }, 150);
  };

  introduccion = signal<EvaluacionResumenDto | null>(null);
  instruccionesIntro = signal('');
  errorIntro = signal(false);

  datos = signal<EstadoGeneralPostulanteDto | null>(null);
  loading = signal(true);
  fichaCompleta = signal(true);
  guardandoFicha = signal(false);
  errorFicha = signal<string | null>(null);
  fechaNacimiento = '';
  formacionAcademica = '';
  especialidad = '';
  celular = '';

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (!user || !user.postulanteId) {
      this.router.navigate(['/login']);
      return;
    }
    this.postulanteId = user.postulanteId;
    const previos = Number(sessionStorage.getItem(`hialpesa_tab_strikes_${this.postulanteId}`) || '0');
    if (Number.isFinite(previos) && previos > 0) this.cambiosPestana.set(previos);
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    this.evaluacionesService.obtenerMiFicha(user.postulanteId).subscribe({
      next: (f) => {
        this.fichaCompleta.set(f.fichaCompleta);
        this.fechaNacimiento = f.fechaNacimiento ?? '';
        this.formacionAcademica = f.formacionAcademica ?? '';
        this.especialidad = f.especialidad ?? '';
        this.celular = f.celular ?? '';
      },
      error: () => this.fichaCompleta.set(true)
    });
    this.cargarEvaluaciones(user.postulanteId);
  }

  ngOnDestroy(): void {
    this.detenerVigilanciaPestana();
  }

  private detenerVigilanciaPestana(): void {
    document.removeEventListener('visibilitychange', this.onVisibilityChangeBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    if (this.blurCheckTimer) {
      clearTimeout(this.blurCheckTimer);
      this.blurCheckTimer = null;
    }
  }

  private registrarSalidaDeVentana(): void {
    if (this.loading() || !this.fichaCompleta() || this.datos()?.procesoFinalizado || this.sesionBloqueadaPestana()) return;
    const ahora = Date.now();
    if (ahora - this.ultimoCambioPestanaMs < 450) return;
    this.ultimoCambioPestanaMs = ahora;

    const nuevosIntentos = this.cambiosPestana() + 1;
    this.cambiosPestana.set(nuevosIntentos);
    sessionStorage.setItem(`hialpesa_tab_strikes_${this.postulanteId}`, String(nuevosIntentos));

    if (nuevosIntentos >= this.maxCambiosPestana) {
      this.detenerVigilanciaPestana();
      this.avisoPestana.set(null);
      this.introduccion.set(null);
      this.sesionBloqueadaPestana.set(true);
      sessionStorage.removeItem(`hialpesa_tab_strikes_${this.postulanteId}`);
      this.authService.cerrarSesionPorInfraccion().subscribe();
      return;
    }

    if (nuevosIntentos === 1) {
      this.avisoPestana.set('Se detectó que saliste de la ventana del portal (intento 1 de 3). Si alcanzas 3 intentos, tu sesión se cerrará y bloqueará automáticamente.');
    } else {
      this.avisoPestana.set('Última advertencia (intento 2 de 3): si vuelves a cambiar de pestaña o ventana, tu sesión se cerrará y tu acceso quedará bloqueado.');
    }
  }

  irALogin(): void {
    this.router.navigate(['/login']);
  }

  guardarFicha(): void {
    const user = this.authService.currentUser();
    if (!user?.postulanteId || this.guardandoFicha()) return;
    if (!this.fechaNacimiento || !this.formacionAcademica || !this.especialidad.trim() || !this.celular.trim()) {
      this.errorFicha.set('Por favor completa todos los campos obligatorios.');
      return;
    }
    if (!/^9\d{8}$/.test(this.celular.trim())) {
      this.errorFicha.set('El número de celular debe tener 9 dígitos y empezar con 9.');
      return;
    }
    if (this.especialidad.trim().length < 2 || /[<>]/.test(this.especialidad)) {
      this.errorFicha.set('Ingresa una especialidad válida.');
      return;
    }
    this.guardandoFicha.set(true);
    this.errorFicha.set(null);
    this.evaluacionesService.guardarMiFicha(user.postulanteId, {
      fechaNacimiento: this.fechaNacimiento,
      formacionAcademica: this.formacionAcademica,
      especialidad: this.especialidad.trim(),
      celular: this.celular.trim()
    }).subscribe({
      next: () => {
        this.guardandoFicha.set(false);
        this.fichaCompleta.set(true);
      },
      error: (err) => {
        this.guardandoFicha.set(false);
        this.errorFicha.set(err?.error?.mensaje || 'No se pudieron guardar tus datos. Verifica la fecha ingresada.');
      }
    });
  }

  cargarEvaluaciones(postulanteId: string): void {
    this.loading.set(true);
    this.evaluacionesService.obtenerMisEvaluaciones(postulanteId).subscribe({
      next: (data) => {
        this.datos.set(data);
        this.loading.set(false);
        // Si ya completó todo y aún no ha visto la pantalla final
        if (data.procesoFinalizado) {
          // Opcional: mostrar notificación o botón
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  calcularPorcentajeProgreso(): number {
    const d = this.datos();
    if (!d || d.totalAsignadas === 0) return 0;
    return Math.round((d.totalCompletadas / d.totalAsignadas) * 100);
  }

  puedeIniciar(ev: EvaluacionResumenDto, index: number): boolean {
    const lista = this.datos()?.evaluaciones || [];
    // Si hay otra prueba EnCurso, no puede iniciar una nueva
    if (lista.some(e => e.id !== ev.id && e.estado === 'EnCurso')) {
      return false;
    }
    // Debe haber completado todas las anteriores en orden secuencial
    for (let j = 0; j < index; j++) {
      if (lista[j].estado !== 'Completado') {
        return false;
      }
    }
    return true;
  }

  iniciarPrueba(ev: EvaluacionResumenDto): void {
    if (ev.estado === 'EnCurso') { this.comenzarPrueba(ev); return; }
    this.introduccion.set(ev);
    this.instruccionesIntro.set('');
    this.errorIntro.set(false);
    this.catalogo.obtenerPrueba(ev.codigoPrueba).subscribe({
      next: prueba => { if (this.introduccion()?.id === ev.id) this.instruccionesIntro.set(prueba.instrucciones || 'Sigue las instrucciones que aparecen en la prueba.'); },
      error: () => { if (this.introduccion()?.id === ev.id) { this.errorIntro.set(true); this.instruccionesIntro.set('No se pudieron cargar las instrucciones. Cierra esta ventana e inténtalo nuevamente.'); } }
    });
  }

  comenzarPrueba(ev: EvaluacionResumenDto): void {
    this.router.navigate(['/evaluacion', ev.id]);
  }

  verPantallaFinal(): void {
    this.router.navigate(['/proceso-completado']);
  }
}

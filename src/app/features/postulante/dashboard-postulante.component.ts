import { Component, OnInit, OnDestroy, NgZone, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EvaluacionesService } from '../../core/services/evaluaciones.service';
import { AuthService } from '../../core/services/auth.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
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
            <input type="date" [(ngModel)]="fechaNacimiento" required style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;" />
          </div>
          <div *ngIf="!generoYaRegistrado()">
            <label style="display:block;font-weight:600;font-size:0.88rem;margin-bottom:0.35rem;">Género *</label>
            <select [(ngModel)]="genero" required style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;">
              <option value="">Seleccione género</option>
              <option value="MASCULINO">MASCULINO</option>
              <option value="FEMENINO">FEMENINO</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-weight:600;font-size:0.88rem;margin-bottom:0.35rem;">Número celular *</label>
            <input type="tel" [ngModel]="celular" (ngModelChange)="celular = ($event || '').replace(/\D/g, '').slice(0, 9)" inputmode="numeric" maxlength="9" required placeholder="Ej: 987654321" style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;" />
          </div>
          <div>
            <label style="display:block;font-weight:600;font-size:0.88rem;margin-bottom:0.35rem;">Formación académica *</label>
            <select [(ngModel)]="formacionAcademica" required style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;">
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
            <input type="text" [(ngModel)]="especialidad" required maxlength="150" placeholder="Ej: INGENIERÍA INDUSTRIAL, ADMINISTRACIÓN..." style="width:100%;padding:0.6rem;border:1px solid #cbd5e1;border-radius:6px;" />
          </div>
          <div style="grid-column:1 / -1;">
            <label style="display:block;font-weight:600;font-size:0.88rem;margin-bottom:0.35rem;">
              Currículum Vitae (PDF o Word, máx. 5 MB) {{ cvEsObligatorio ? '*' : '(Opcional)' }}
            </label>
            <input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" (change)="onSeleccionarCv($event)" style="width:100%;padding:0.55rem;border:1px dashed #94a3b8;border-radius:6px;background:#f8fafc;" />
            <div *ngIf="archivoCvSeleccionado() || nombreCvGuardado()" style="margin-top:0.35rem;font-size:0.82rem;color:#166534;font-weight:600;">
              Archivo seleccionado: {{ archivoCvSeleccionado()?.name || nombreCvGuardado() }}
            </div>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn-primary" [disabled]="guardandoFicha()" (click)="guardarFicha()">
            {{ guardandoFicha() ? 'Guardando...' : 'Guardar datos y continuar' }}
          </button>
        </div>
      </div>

      <!-- Pantalla dedicada de Reglas e Instrucciones Generales (después de Ficha, antes de mostrar pruebas) -->
      <div *ngIf="!loading() && datos() && fichaCompleta() && !reglasAceptadas() && !datos()?.procesoFinalizado" class="reglas-screen fade-in">
        <div class="reglas-screen-header">
          <span class="reglas-eyebrow">INDICACIONES IMPORTANTES ANTES DE INICIAR</span>
          <h2>Reglas Generales de Evaluación</h2>
          <p>Hola <strong>{{ datos()?.nombreCompleto }}</strong>, lee atentamente cada punto antes de pasar a tus evaluaciones asignadas.</p>
        </div>

        <div class="reglas-cards-grid">
          <div class="regla-card">
            <span class="regla-icon">⏱️</span>
            <div>
              <strong>Tiempo Límite Estricto</strong>
              <p>Cada prueba tiene un temporizador regresivo. Al agotarse el tiempo, tus respuestas se enviarán automáticamente.</p>
            </div>
          </div>
          <div class="regla-card">
            <span class="regla-icon">🚫</span>
            <div>
              <strong>No Cambiar de Pestaña o Ventana</strong>
              <p>El sistema detecta salidas de pantalla. Al <strong>3er intento</strong> de cambiar de pestaña o ventana, la sesión se cerrará y bloqueará.</p>
            </div>
          </div>
          <div class="regla-card">
            <span class="regla-icon">🔄</span>
            <div>
              <strong>Orden Secuencial</strong>
              <p>Las evaluaciones se habilitan una por una. Debes finalizar la prueba actual para desbloquear la siguiente.</p>
            </div>
          </div>
          <div class="regla-card">
            <span class="regla-icon">💾</span>
            <div>
              <strong>Guardado Automático</strong>
              <p>Tu avance se guarda automáticamente. Evita cerrar, actualizar o retroceder en el navegador durante una evaluación.</p>
            </div>
          </div>
          <div class="regla-card">
            <span class="regla-icon">🤫</span>
            <div>
              <strong>Ambiente Sin Interrupciones</strong>
              <p>Ubícate en un espacio tranquilo, con buena conexión a internet y responde de forma personal sin ayuda externa.</p>
            </div>
          </div>
          <div class="regla-card">
            <span class="regla-icon">🔒</span>
            <div>
              <strong>Acceso Único y Confidencial</strong>
              <p>Tus credenciales tienen vigencia de 24 horas. Durante ese plazo puedes cerrar sesión y volver a ingresar.</p>
            </div>
          </div>
        </div>

        <div class="reglas-footer">
          <label class="reglas-chk">
            <input type="checkbox" [(ngModel)]="aceptaReglasCheck" />
            <span>He leído y acepto las reglas e indicaciones de evaluación.</span>
          </label>
          <button
            type="button"
            class="btn-primary btn-comenzar-reglas"
            [disabled]="!aceptaReglasCheck"
            (click)="aceptarReglasYContinuar()"
          >
            COMENZAR EVALUACIONES →
          </button>
        </div>
      </div>

      <!-- Listado de Pruebas (Figura 2) -->
      <div *ngIf="!loading() && datos() && ((fichaCompleta() && reglasAceptadas()) || datos()?.procesoFinalizado)" class="evaluaciones-list">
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
            ⚠️ <strong>Importante:</strong> Durante la prueba no está permitido cambiar de pestaña o salir de la ventana (al tercer intento se cerrará tu sesión).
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
          <h3 style="color:#b91c1c;">Sesión cerrada por seguridad</h3>
          <p style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:0.85rem;border-radius:6px;">
            Se detectaron {{ maxCambiosPestana }} cambios de pestaña o ventana durante tu sesión de evaluación. Por seguridad, tu sesión se ha cerrado.
          </p>
          <p>Puedes volver a ingresar mientras tus credenciales estén vigentes.</p>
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
    .reglas-screen {
      background: #ffffff;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: 2rem 2.25rem;
      box-shadow: var(--shadow-md);
    }
    .reglas-screen-header {
      text-align: center;
      margin-bottom: 1.75rem;
    }
    .reglas-eyebrow {
      display: inline-block;
      background: #fff7ed;
      color: #c2410c;
      border: 1px solid #fed7aa;
      border-radius: 999px;
      padding: 0.25rem 0.85rem;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      margin-bottom: 0.65rem;
    }
    .reglas-screen-header h2 {
      font-size: 1.65rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin: 0 0 0.4rem;
    }
    .reglas-screen-header p {
      color: var(--color-text-muted);
      font-size: 0.98rem;
      margin: 0;
    }
    .reglas-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1rem;
      margin-bottom: 1.75rem;
    }
    .regla-card {
      display: flex;
      gap: 0.85rem;
      align-items: flex-start;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: var(--radius-md);
      padding: 1rem 1.1rem;
    }
    .regla-icon {
      font-size: 1.45rem;
      line-height: 1;
      flex-shrink: 0;
    }
    .regla-card strong {
      display: block;
      font-size: 0.94rem;
      color: var(--color-text-main);
      margin-bottom: 0.25rem;
    }
    .regla-card p {
      margin: 0;
      font-size: 0.85rem;
      color: var(--color-text-muted);
      line-height: 1.45;
    }
    .reglas-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--color-border);
    }
    .reglas-chk {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-weight: 600;
      font-size: 0.92rem;
      cursor: pointer;
    }
    .reglas-chk input[type="checkbox"] {
      width: 18px;
      height: 18px;
      accent-color: var(--color-primary);
    }
    .btn-comenzar-reglas {
      padding: 0.85rem 1.75rem;
      font-size: 1rem;
      font-weight: 700;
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
      border: 1px solid #e3e9f0;
      border-left: 4px solid #f58216;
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
      border: 1px solid #e2e8f0;
      border-left: 4px solid #f58216;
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
  private confirmDialog = inject(ConfirmDialogService);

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
  reglasAceptadas = signal(false);
  aceptaReglasCheck = false;
  guardandoFicha = signal(false);
  errorFicha = signal<string | null>(null);
  fechaNacimiento = '';
  genero = '';
  generoYaRegistrado = signal(false);
  formacionAcademica = '';
  especialidad = '';
  celular = '';
  modalidadFicha = 'Postulante';
  tipoPostulanteFicha = '';
  tieneCv = signal(false);
  nombreCvGuardado = signal<string | null>(null);
  archivoCvSeleccionado = signal<File | null>(null);

  get cvEsObligatorio(): boolean {
    if (this.modalidadFicha === 'CambioPuesto') return false;
    const tipo = (this.tipoPostulanteFicha || '').trim().toLowerCase();
    if (tipo === 'operativo' || tipo === 'operario' || tipo === 'practicante' || tipo === 'personalizado') {
      return false;
    }
    return tipo === 'administrativo' || !tipo;
  }

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (!user || !user.postulanteId) {
      this.router.navigate(['/login']);
      return;
    }
    this.postulanteId = user.postulanteId;
    if (sessionStorage.getItem(`hialpesa_reglas_${this.postulanteId}`) === '1') {
      this.reglasAceptadas.set(true);
    }
    const previos = Number(sessionStorage.getItem(`hialpesa_tab_strikes_${this.postulanteId}`) || '0');
    if (Number.isFinite(previos) && previos > 0) this.cambiosPestana.set(previos);
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    this.evaluacionesService.obtenerMiFicha(user.postulanteId).subscribe({
      next: (f) => {
        this.fichaCompleta.set(f.fichaCompleta);
        this.fechaNacimiento = f.fechaNacimiento ?? '';
        this.genero = f.genero ?? '';
        this.generoYaRegistrado.set(!!(f.genero ?? '').trim());
        this.formacionAcademica = f.formacionAcademica ?? '';
        this.especialidad = f.especialidad ?? '';
        this.celular = f.celular ?? '';
        this.modalidadFicha = f.modalidad || 'Postulante';
        this.tipoPostulanteFicha = f.tipoPostulante || '';
        this.tieneCv.set(!!f.tieneCv);
        this.nombreCvGuardado.set(f.nombreArchivoCv ?? null);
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
      this.avisoPestana.set('Última advertencia (intento 2 de 3): si vuelves a cambiar de pestaña o ventana, tu sesión se cerrará.');
    }
  }

  irALogin(): void {
    this.router.navigate(['/login']);
  }

  onSeleccionarCv(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0] ?? null;
    if (!file) {
      this.archivoCvSeleccionado.set(null);
      return;
    }
    const ext = file.name.toLowerCase().split('.').pop() || '';
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      this.errorFicha.set('Formato de CV no permitido. Adjunta un archivo PDF o Word (.pdf, .doc, .docx).');
      this.archivoCvSeleccionado.set(null);
      if (input) input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.errorFicha.set('El CV no debe superar los 5 MB.');
      this.archivoCvSeleccionado.set(null);
      if (input) input.value = '';
      return;
    }
    this.errorFicha.set(null);
    this.archivoCvSeleccionado.set(file);
  }

  async guardarFicha(): Promise<void> {
    const user = this.authService.currentUser();
    if (!user?.postulanteId || this.guardandoFicha()) return;
    if (!this.fechaNacimiento || !this.genero || !this.formacionAcademica || !this.especialidad.trim() || !this.celular.trim()) {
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
    if (this.cvEsObligatorio && !this.tieneCv() && !this.archivoCvSeleccionado()) {
      this.errorFicha.set('Por favor adjunta tu Currículum Vitae en formato PDF o Word (máx. 5 MB).');
      return;
    }
    const ok = await this.confirmDialog.confirm({
      title: '¿Guardar datos personales?',
      message: '¿Confirmas que tu fecha de nacimiento, celular, formación y CV son correctos?',
      detail: 'Una vez guardados, pasarás a las instrucciones de evaluación.',
      confirmText: 'Sí, guardar y continuar',
      variant: 'primary'
    });
    if (!ok) return;
    this.guardandoFicha.set(true);
    this.errorFicha.set(null);
    const postulanteId = user.postulanteId;
    this.evaluacionesService.guardarMiFicha(postulanteId, {
      fechaNacimiento: this.fechaNacimiento,
      genero: this.genero.toUpperCase(),
      formacionAcademica: this.formacionAcademica.toUpperCase(),
      especialidad: this.especialidad.trim().toUpperCase(),
      celular: this.celular.trim()
    }).subscribe({
      next: () => {
        const archivoCv = this.archivoCvSeleccionado();
        if (!archivoCv) {
          this.guardandoFicha.set(false);
          this.fichaCompleta.set(true);
          return;
        }
        this.evaluacionesService.subirMiCv(postulanteId, archivoCv).subscribe({
          next: (res) => {
            this.guardandoFicha.set(false);
            this.tieneCv.set(res.tieneCv);
            this.nombreCvGuardado.set(res.nombreArchivoCv);
            this.fichaCompleta.set(true);
          },
          error: (err) => {
            this.guardandoFicha.set(false);
            this.errorFicha.set(err?.error?.mensaje || 'Tus datos se guardaron, pero no se pudo subir el CV. Intenta adjuntarlo nuevamente.');
          }
        });
      },
      error: (err) => {
        this.guardandoFicha.set(false);
        this.errorFicha.set(err?.error?.mensaje || 'No se pudieron guardar tus datos. Verifica la fecha ingresada.');
      }
    });
  }

  aceptarReglasYContinuar(): void {
    if (!this.aceptaReglasCheck) return;
    sessionStorage.setItem(`hialpesa_reglas_${this.postulanteId}`, '1');
    this.reglasAceptadas.set(true);
  }

  cargarEvaluaciones(postulanteId: string): void {
    this.loading.set(true);
    this.evaluacionesService.obtenerMisEvaluaciones(postulanteId).subscribe({
      next: (data) => {
        this.datos.set(data);
        if (data.procesoFinalizado || data.totalCompletadas > 0 || data.evaluaciones.some(e => e.estado !== 'Pendiente')) {
          this.reglasAceptadas.set(true);
        }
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

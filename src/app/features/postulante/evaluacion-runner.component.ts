import { Component, OnInit, OnDestroy, NgZone, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { EvaluacionesService } from '../../core/services/evaluaciones.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { AuthService } from '../../core/services/auth.service';
import { EvaluacionResumenDto, PruebaCatalogoDto } from '../../core/models/models';

import { DominosTestComponent } from './components/dominos-test.component';
import { DiscTestComponent } from './components/disc-test.component';
import { AnalogiasTestComponent } from './components/analogias-test.component';
import { ComprensionTestComponent } from './components/comprension-test.component';
import { WarteggTestComponent } from './components/wartegg-test.component';
import { InstruccionesTestComponent } from './components/instrucciones-test.component';

@Component({
  selector: 'app-evaluacion-runner',
  standalone: true,
  imports: [
    CommonModule,
    DominosTestComponent,
    DiscTestComponent,
    AnalogiasTestComponent,
    ComprensionTestComponent,
    WarteggTestComponent,
    InstruccionesTestComponent
  ],
  template: `
    <div class="runner-wrapper fade-in" *ngIf="evaluacion() && pruebaCatalogo()">
      
      <!-- Barra superior con Título de la prueba y Temporizador (Figura 3) -->
      <div class="runner-header-bar">
        <div class="header-left">
          <span class="proceso-tag">Evaluación Oficial de Ingreso</span>
          <h2 class="prueba-title">{{ evaluacion()?.tituloPrueba }}</h2>
          <p class="prueba-desc">{{ evaluacion()?.descripcionPrueba }}</p>
        </div>

        <!-- Caja de TIEMPO RESTANTE (Figura 3) -->
        <div class="timer-box" [class.timer-urgent]="segundosRestantes() <= 120">
          <span class="timer-label">TIEMPO RESTANTE</span>
          <span class="timer-value">{{ formatearTiempo(segundosRestantes()) }}</span>
        </div>
      </div>

      <!-- Barra de estado de guardado -->
      <div class="autosave-bar">
        <div class="save-status">
          <span class="save-dot" [class.saving]="guardando()"></span>
          <span *ngIf="!guardando() && ultimoGuardado()">Guardado automáticamente: {{ ultimoGuardado() }}</span>
          <span *ngIf="guardando()">Guardando respuestas...</span>
          <span *ngIf="errorGuardado()" role="alert">{{ errorGuardado() }}</span>
        </div>

        <button type="button" class="btn-secondary btn-sm" (click)="guardarAvanceManual()">
          💾 Guardar Avance
        </button>
      </div>

      <!-- Componente Dinámico según el tipo de prueba -->
      <div class="test-body-container">
        
        <!-- 1. Dominós TIG-2 -->
        <app-dominos-test 
          *ngIf="evaluacion()?.tipoPrueba === 'DominosTIG'"
          [items]="pruebaCatalogo()?.contenido"
          [initialRespuestas]="respuestasActuales"
          (respuestasChange)="onRespuestasModificadas($event)">
        </app-dominos-test>

        <!-- 2. Test DISC -->
        <app-disc-test 
          *ngIf="evaluacion()?.tipoPrueba === 'DISC'"
          [grupos]="pruebaCatalogo()?.contenido"
          [initialRespuestas]="respuestasActuales"
          (respuestasChange)="onRespuestasModificadas($event)">
        </app-disc-test>

        <!-- 3. WAIS Analogías -->
        <app-analogias-test 
          *ngIf="evaluacion()?.tipoPrueba === 'AnalogiasWAIS'"
          [items]="pruebaCatalogo()?.contenido"
          [initialRespuestas]="respuestasActuales"
          (respuestasChange)="onRespuestasModificadas($event)">
        </app-analogias-test>

        <!-- 4. WAIS Comprensión -->
        <app-comprension-test 
          *ngIf="evaluacion()?.tipoPrueba === 'ComprensionWAIS'"
          [items]="pruebaCatalogo()?.contenido"
          [initialRespuestas]="respuestasActuales"
          (respuestasChange)="onRespuestasModificadas($event)">
        </app-comprension-test>

        <!-- 5. Test de Wartegg -->
        <app-wartegg-test 
          *ngIf="evaluacion()?.tipoPrueba === 'Wartegg'"
          [items]="pruebaCatalogo()?.contenido"
          [initialRespuestas]="respuestasActuales"
          (respuestasChange)="onRespuestasModificadas($event)">
        </app-wartegg-test>

        <!-- 6. Test de Instrucciones Complejas -->
        <app-instrucciones-test 
          *ngIf="evaluacion()?.tipoPrueba === 'InstruccionesComplejas'"
          [items]="pruebaCatalogo()?.contenido"
          [initialRespuestas]="respuestasActuales"
          (respuestasChange)="onRespuestasModificadas($event)">
        </app-instrucciones-test>

      </div>

      <!-- Botón Inferior FINALIZAR PRUEBA (Figura 3) -->
      <div class="runner-footer-actions">
        <button 
          type="button" 
          class="btn-primary btn-finalizar"
          (click)="abrirModalConfirmacion()">
          FINALIZAR PRUEBA
        </button>
      </div>

      <!-- Modal de Advertencia por Cambio de Pestaña (Intentos 1 y 2) -->
      <div *ngIf="avisoPestana() && !sesionBloqueadaPestana()" class="modal-overlay">
        <div class="modal-card">
          <h3>⚠️ Advertencia de Seguridad ({{ cambiosPestana() }} de {{ maxCambiosPestana }})</h3>
          <div class="modal-warning-box" role="alert">
            {{ avisoPestana() }}
          </div>
          <p>
            Durante la evaluación no está permitido cambiar de pestaña o salir de la ventana del navegador.
          </p>
          <div class="modal-actions">
            <button type="button" class="btn-primary" (click)="avisoPestana.set(null)">
              Entendido, continuar evaluación
            </button>
          </div>
        </div>
      </div>

      <!-- Modal de Confirmación para Finalizar -->
      <div *ngIf="mostrarConfirmacion()" class="modal-overlay">
        <div class="modal-card">
          <h3>¿Desea finalizar la prueba?</h3>
          <div *ngIf="avisoIncompleto()" class="modal-warning-box" role="alert">
            ⚠️ {{ avisoIncompleto() }}
          </div>
          <p>
            Al confirmar, sus respuestas serán enviadas definitivamente al sistema de Recursos Humanos y la prueba se marcará como <strong>Completada</strong>. No podrá volver a modificar sus respuestas.
          </p>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" (click)="mostrarConfirmacion.set(false)">
              Continuar respondiendo
            </button>
            <button type="button" class="btn-primary" (click)="confirmarFinalizacion(false)">
              Sí, finalizar prueba
            </button>
          </div>
        </div>
      </div>

    </div>

    <!-- Estado de bloqueo por cambio de pestaña -->
    <div *ngIf="sesionBloqueadaPestana()" class="modal-overlay">
      <div class="modal-card">
        <h3 style="color:#b91c1c;">🚫 Sesión cerrada y bloqueada por seguridad</h3>
        <div class="modal-warning-box" role="alert" style="background:#fef2f2;border-color:#fecaca;color:#991b1b;">
          Se detectaron {{ maxCambiosPestana }} cambios de pestaña o ventana durante la evaluación.
        </div>
        <p>
          Por políticas de seguridad de <strong>HIALPESA</strong>, tu avance fue guardado, la sesión se ha cerrado automáticamente y tu acceso quedó bloqueado. No podrás volver a ingresar salvo que Recursos Humanos restablezca tus credenciales.
        </p>
        <div class="modal-actions">
          <button type="button" class="btn-primary" (click)="irALogin()">
            Ir al inicio de sesión
          </button>
        </div>
      </div>
    </div>

    <!-- Estado de carga inicial -->
    <div *ngIf="loading() && !sesionBloqueadaPestana()" class="loading-wrapper">
      <div class="spinner"></div>
      <p>Cargando la evaluación...</p>
    </div>
  `,
  styles: [`
    .runner-wrapper {
      max-width: 1000px;
      margin: 1rem auto;
      width: 100%;
    }
    .runner-header-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.25rem;
      gap: 1.5rem;
      background: white;
      padding: 1.5rem 2rem;
      border-radius: var(--radius-lg);
      border: 1px solid var(--color-border);
      box-shadow: var(--shadow-sm);
    }
    .header-left {
      flex: 1;
    }
    .proceso-tag {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--color-primary);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      display: block;
      margin-bottom: 0.25rem;
    }
    .prueba-title {
      font-size: 1.6rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin-bottom: 0.35rem;
    }
    .prueba-desc {
      font-size: 0.95rem;
      color: var(--color-text-muted);
    }
    .timer-box {
      border: 2px solid #fdba74;
      background: #fff7ed;
      padding: 0.85rem 1.5rem;
      border-radius: var(--radius-md);
      text-align: center;
      min-width: 170px;
      flex-shrink: 0;
      box-shadow: 0 2px 8px rgba(245, 132, 38, 0.08);
      transition: all 0.3s ease;
    }
    .timer-label {
      display: block;
      font-size: 0.75rem;
      font-weight: 800;
      color: #9a3412;
      letter-spacing: 0.06em;
      margin-bottom: 0.2rem;
    }
    .timer-value {
      font-size: 1.9rem;
      font-weight: 900;
      color: #ea580c;
      font-family: monospace;
      letter-spacing: 0.05em;
    }
    .timer-urgent {
      border-color: #f87171;
      background: #fef2f2;
      animation: pulseAlert 1.5s infinite;
    }
    .timer-urgent .timer-label {
      color: #991b1b;
    }
    .timer-urgent .timer-value {
      color: #dc2626;
    }
    @keyframes pulseAlert {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.02); }
    }
    .autosave-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      padding: 0.5rem 0.5rem;
      font-size: 0.85rem;
      color: var(--color-text-muted);
    }
    .save-status {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .save-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #22c55e;
    }
    .save-dot.saving {
      background: #f59e0b;
    }
    .btn-sm {
      padding: 0.4rem 0.85rem;
      font-size: 0.85rem;
    }
    .test-body-container {
      margin-bottom: 2rem;
    }
    .runner-footer-actions {
      display: flex;
      justify-content: flex-end;
      padding: 1.5rem 0 3rem;
      border-top: 1px solid var(--color-border);
    }
    .btn-finalizar {
      padding: 0.95rem 2.5rem;
      font-size: 1.1rem;
      letter-spacing: 0.04em;
    }
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
      padding: 1rem;
    }
    .modal-card {
      background: white;
      border-radius: var(--radius-lg);
      padding: 2rem;
      max-width: 500px;
      width: 100%;
      box-shadow: var(--shadow-lg);
    }
    .modal-card h3 {
      font-size: 1.35rem;
      font-weight: 800;
      margin-bottom: 0.75rem;
    }
    .modal-warning-box {
      background: #fffbeb;
      border: 1px solid #fcd34d;
      color: #92400e;
      border-radius: var(--radius-sm);
      padding: 0.75rem 1rem;
      font-size: 0.9rem;
      font-weight: 600;
      margin-bottom: 1rem;
      line-height: 1.4;
    }
    .modal-card p {
      color: var(--color-text-muted);
      line-height: 1.5;
      margin-bottom: 1.75rem;
    }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .loading-wrapper {
      text-align: center;
      padding: 5rem 1rem;
      color: var(--color-text-muted);
    }
    .spinner {
      width: 44px;
      height: 44px;
      border: 4px solid #f3f3f3;
      border-top: 4px solid var(--color-primary);
      border-radius: 50%;
      margin: 0 auto 1rem;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    @media (max-width: 640px) {
      .runner-header-bar {
        flex-direction: column;
      }
      .timer-box {
        width: 100%;
      }
      .btn-finalizar {
        width: 100%;
      }
    }
  `]
})
export class EvaluacionRunnerComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private evaluacionesService = inject(EvaluacionesService);
  private catalogoService = inject(CatalogoService);
  private authService = inject(AuthService);
  private ngZone = inject(NgZone);

  evaluacion = signal<EvaluacionResumenDto | null>(null);
  pruebaCatalogo = signal<PruebaCatalogoDto | null>(null);
  segundosRestantes = signal(0);
  loading = signal(true);
  guardando = signal(false);
  ultimoGuardado = signal<string | null>(null);
  errorGuardado = signal<string | null>(null);
  conflictoGuardado = signal(false);
  mostrarConfirmacion = signal(false);
  readonly maxCambiosPestana = 3;
  cambiosPestana = signal(0);
  avisoPestana = signal<string | null>(null);
  sesionBloqueadaPestana = signal(false);

  respuestasActuales = '';
  private timerInterval: any = null;
  private autoSaveInterval: any = null;
  private postulanteId = '';
  private limiteTiempo = 0;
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

  private claveBorrador(id: string): string {
    return `hialpesa_borrador_${this.postulanteId}_${id}`;
  }

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (!user || !user.postulanteId) {
      this.router.navigate(['/login']);
      return;
    }
    this.postulanteId = user.postulanteId;

    const evaluacionId = this.route.snapshot.paramMap.get('id');
    if (!evaluacionId) {
      this.router.navigate(['/postulante']);
      return;
    }

    this.cargarDatos(evaluacionId);
  }

  ngOnDestroy(): void {
    this.detenerVigilanciaPestana();
    this.limpiarIntervalos();
  }

  private cargarDatos(evaluacionId: string): void {
    this.loading.set(true);

    this.evaluacionesService.obtenerEstado(evaluacionId, this.postulanteId).subscribe({
      next: (ev) => {
        if (ev.estado === 'Completado') {
          // Si ya estaba completada, regresa al dashboard
          this.router.navigate(['/postulante']);
          return;
        }

        // Si está pendiente, llamar a iniciar
        if (ev.estado === 'Pendiente') {
          this.evaluacionesService.iniciarEvaluacion(ev.id, this.postulanteId).subscribe({
            next: (inicioRes) => {
              ev.estado = inicioRes.estado;
              ev.segundosRestantes = inicioRes.segundosRestantes;
              this.configurarEvaluacion(ev);
            },
            error: () => {
              this.loading.set(false);
              this.router.navigate(['/postulante']);
            }
          });
        } else {
          this.configurarEvaluacion(ev);
        }
      },
      error: () => {
        this.loading.set(false);
        this.router.navigate(['/postulante']);
      }
    });
  }

  private configurarEvaluacion(ev: EvaluacionResumenDto): void {
    this.evaluacion.set(ev);
    this.segundosRestantes.set(ev.segundosRestantes);
    this.respuestasActuales = sessionStorage.getItem(this.claveBorrador(ev.id)) ?? ev.respuestasGuardadas ?? '';
    if (this.respuestasActuales) this.authService.actualizarAvance(ev.id, this.respuestasActuales);

    // Cargar contenido del catálogo
    this.catalogoService.obtenerPrueba(ev.codigoPrueba).subscribe({
      next: (cat) => {
        this.pruebaCatalogo.set(cat);
        this.loading.set(false);
        this.iniciarTemporizador();
        this.iniciarAutoGuardado();
        this.iniciarVigilanciaPestana(ev.id);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  private claveIntentosPestana(id: string): string {
    return `hialpesa_tab_strikes_${this.postulanteId}_${id}`;
  }

  private iniciarVigilanciaPestana(evaluacionId: string): void {
    const previos = Number(sessionStorage.getItem(this.claveIntentosPestana(evaluacionId)) || '0');
    if (Number.isFinite(previos) && previos > 0) {
      this.cambiosPestana.set(previos);
    }
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);
    window.addEventListener('blur', this.onWindowBlurBound);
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
    const ev = this.evaluacion();
    if (this.loading() || !ev || this.sesionBloqueadaPestana()) return;

    const ahora = Date.now();
    if (ahora - this.ultimoCambioPestanaMs < 450) return;
    this.ultimoCambioPestanaMs = ahora;

    const nuevosIntentos = this.cambiosPestana() + 1;
    this.cambiosPestana.set(nuevosIntentos);
    sessionStorage.setItem(this.claveIntentosPestana(ev.id), String(nuevosIntentos));

    if (nuevosIntentos >= this.maxCambiosPestana) {
      this.detenerVigilanciaPestana();
      this.limpiarIntervalos();
      this.avisoPestana.set(null);
      this.mostrarConfirmacion.set(false);
      this.sesionBloqueadaPestana.set(true);
      sessionStorage.removeItem(this.claveIntentosPestana(ev.id));
      this.authService.cerrarSesionPorInfraccion(ev.id, this.respuestasActuales).subscribe();
      return;
    }

    if (nuevosIntentos === 1) {
      this.avisoPestana.set('Se detectó que saliste de la ventana de evaluación (intento 1 de 3). Si alcanzas 3 intentos, tu sesión se cerrará y bloqueará automáticamente.');
    } else {
      this.avisoPestana.set('Última advertencia (intento 2 de 3): si vuelves a cambiar de pestaña o ventana, tu evaluación se cerrará y tu acceso quedará bloqueado.');
    }
  }

  irALogin(): void {
    this.router.navigate(['/login']);
  }

  private iniciarTemporizador(): void {
    this.limpiarIntervalos();
    this.limiteTiempo = Date.now() + this.segundosRestantes() * 1000;
    this.timerInterval = setInterval(() => {
      const segs = Math.max(0, Math.ceil((this.limiteTiempo - Date.now()) / 1000));
      if (segs <= 0) {
        this.segundosRestantes.set(0);
        this.limpiarIntervalos();
        // Cierre automático por vencimiento (RB-06)
        this.confirmarFinalizacion(true);
      } else {
        this.segundosRestantes.set(segs);
      }
    }, 1000);
  }

  private iniciarAutoGuardado(): void {
    this.autoSaveInterval = setInterval(() => {
      this.guardarAvanceSilencioso();
    }, 25000); // Cada 25 segundos
  }

  private limpiarIntervalos(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (this.autoSaveInterval) clearInterval(this.autoSaveInterval);
  }

  formatearTiempo(totalSegundos: number): string {
    const mins = Math.floor(totalSegundos / 60);
    const segs = totalSegundos % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(mins)}:${pad(segs)}`;
  }

  onRespuestasModificadas(respuestasJson: string): void {
    this.respuestasActuales = respuestasJson;
    const ev = this.evaluacion();
    if (ev) {
      this.authService.actualizarAvance(ev.id, respuestasJson);
      try {
        sessionStorage.setItem(this.claveBorrador(ev.id), respuestasJson);
        sessionStorage.setItem(`hialpesa_activa_${this.postulanteId}`, ev.id);
      } catch {
        this.errorGuardado.set('No se pudo guardar una copia temporal. Guarda el avance antes de actualizar la página.');
      }
    }
  }

  guardarAvanceManual(): void {
    this.guardarAvanceSilencioso(true);
  }

  private guardarAvanceSilencioso(mostrarAlerta = false): void {
    const ev = this.evaluacion();
    if (!ev || !this.respuestasActuales || this.guardando() || this.authService.cerrandoSesion || this.conflictoGuardado()) return;

    this.guardando.set(true);
    this.authService.guardandoAvance = true;
    const enviado = this.respuestasActuales;
    this.evaluacionesService.guardarAvance(ev.id, this.postulanteId, enviado).subscribe({
      next: (res) => {
        this.guardando.set(false);
        this.authService.guardandoAvance = false;
        if (!res.guardado) {
          this.errorGuardado.set('La prueba ya finalizó; no se guardaron nuevos cambios.');
          return;
        }
        if (enviado === this.respuestasActuales) {
          try {
            if (sessionStorage.getItem(this.claveBorrador(ev.id)) === enviado)
              sessionStorage.removeItem(this.claveBorrador(ev.id));
          } catch { /* El avance ya está guardado en el servidor. */ }
          this.errorGuardado.set(null);
        }
        const ahora = new Date();
        this.ultimoGuardado.set(ahora.toLocaleTimeString());
      },
      error: (error) => {
        this.guardando.set(false);
        this.authService.guardandoAvance = false;
        if (error.status === 409) {
          this.conflictoGuardado.set(true);
          this.errorGuardado.set('La prueba cambió en otra sesión. No cierres esta pestaña y contacta a RR. HH. para revisar tu avance.');
        } else {
          this.errorGuardado.set('No se pudieron guardar las respuestas. Comprueba tu conexión y vuelve a intentar.');
        }
      }
    });
  }

  abrirModalConfirmacion(): void {
    this.mostrarConfirmacion.set(true);
  }

  avisoIncompleto(): string | null {
    const ev = this.evaluacion();
    const cat = this.pruebaCatalogo();
    if (!ev || !cat) return null;
    try {
      const parsed = this.respuestasActuales ? JSON.parse(this.respuestasActuales) : {};
      if (ev.tipoPrueba === 'DISC' && Array.isArray(cat.contenido)) {
        const total = cat.contenido.length;
        let completos = 0;
        for (const g of cat.contenido) {
          const r = parsed[g.numero];
          if (r && r.mas && r.menos && r.mas !== r.menos) completos++;
        }
        if (completos < total) {
          return `Te faltan ${total - completos} de ${total} grupos por completar en el Test DISC (cada grupo requiere marcar MÁS y MENOS en palabras distintas para calcular tu perfil).`;
        }
      } else if (ev.tipoPrueba === 'DominosTIG' && Array.isArray(cat.contenido)) {
        const total = cat.contenido.length;
        const respondidos = Object.values(parsed).filter((v: any) => v && v.superior !== null && v.superior !== undefined && v.inferior !== null && v.inferior !== undefined).length;
        if (respondidos < total) {
          return `Has respondido ${respondidos} de ${total} ejercicios de dominó.`;
        }
      } else if ((ev.tipoPrueba === 'AnalogiasWAIS' || ev.tipoPrueba === 'ComprensionWAIS') && Array.isArray(cat.contenido)) {
        const total = cat.contenido.length;
        const respondidos = Object.values(parsed).filter((v: any) => typeof v === 'string' && v.trim().length > 0).length;
        if (respondidos < total) {
          return `Has respondido ${respondidos} de ${total} preguntas.`;
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  confirmarFinalizacion(porVencimiento: boolean): void {
    const ev = this.evaluacion();
    if (!ev) return;

    this.detenerVigilanciaPestana();
    this.limpiarIntervalos();
    this.mostrarConfirmacion.set(false);
    this.loading.set(true);

    this.evaluacionesService.finalizarEvaluacion(
      ev.id,
      this.postulanteId,
      this.respuestasActuales,
      porVencimiento
    ).subscribe({
      next: (res) => {
        this.authService.limpiarAvance(ev.id);
        sessionStorage.removeItem(this.claveBorrador(ev.id));
        sessionStorage.removeItem(this.claveIntentosPestana(ev.id));
        sessionStorage.removeItem(`hialpesa_activa_${this.postulanteId}`);
        this.router.navigate([res.procesoFinalizado ? '/proceso-completado' : '/postulante']);
      },
      error: (error) => {
        this.loading.set(false);
        if (error.status === 409) this.conflictoGuardado.set(true);
        this.errorGuardado.set(error.status === 409
          ? 'La prueba cambió en otra sesión. Conserva esta pestaña y contacta a RR. HH. para revisar tu avance.'
          : 'No se pudo finalizar la prueba. Comprueba tu conexión y vuelve a intentarlo.');
      }
    });
  }
}

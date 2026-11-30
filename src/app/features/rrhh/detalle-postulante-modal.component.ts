import { Component, Input, Output, EventEmitter, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DetallePostulanteDto, DetalleEvaluacionPostulanteDto, PruebaCatalogoDto } from '../../core/models/models';
import { CatalogoService } from '../../core/services/catalogo.service';
import { RRHHService } from '../../core/services/rrhh.service';
import { ReportePostulantePdfService } from '../../core/services/reporte-postulante-pdf.service';

@Component({
  selector: 'app-detalle-postulante-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop fade-in">
      <div class="modal-window">
        
        <div class="modal-header">
          <div>
            <h2>Expediente del Postulante</h2>
            <p class="subtitle">{{ postulante.nombres }} {{ postulante.apellidos }} &mdash; DNI: {{ postulante.dni }} ({{ postulante.puesto }})</p>
          </div>
          <button type="button" class="btn-close" (click)="cerrar()">✕</button>
        </div>

        <div class="modal-body">
          
          <!-- Metadatos generales -->
          <div class="postulante-meta-card">
            <div class="meta-item"><span class="meta-label">Tipo de postulante:</span><span class="meta-val">{{ postulante.tipoPostulante || 'No registrado' }}</span></div>
            <div class="meta-item"><span class="meta-label">Área de trabajo:</span><span class="meta-val">{{ postulante.areaTrabajo || 'No registrada' }}</span></div>
            <div class="meta-item"><span class="meta-label">Fuente de reclutamiento:</span><span class="meta-val">{{ postulante.fuenteReclutamiento || 'No registrada' }}</span></div>
            <div class="meta-item">
              <span class="meta-label">Correo Electrónico:</span>
              <span class="meta-val">{{ postulante.email }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Proceso:</span>
              <span class="meta-val">{{ postulante.procesoId }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Fecha de Envío de Acceso:</span>
              <span class="meta-val">{{ postulante.fechaEnvioCorreo ? (postulante.fechaEnvioCorreo | date:'dd/MM/yyyy HH:mm') : 'No enviado' }}</span>
            </div>
          </div>

          <section class="asignar-card">
            <button type="button" class="btn-secondary" (click)="abrirAsignacion()" [disabled]="cargandoCatalogo()">{{ mostrandoAsignacion() ? 'Ocultar asignación' : 'Añadir pruebas' }}</button>
            <div *ngIf="mostrandoAsignacion()">
              <p>Seleccione las pruebas adicionales. Las pruebas ya asignadas no se repiten.</p>
              <p *ngIf="postulante.tokenAcceso.startsWith('USADO-')">El acceso anterior está bloqueado. Para que el postulante pueda ingresar, restablécelo desde la lista de RR. HH. después de asignar.</p>
              <p *ngIf="pruebasDisponibles.length === 0 && !cargandoCatalogo()">No hay pruebas adicionales disponibles.</p>
              <div *ngFor="let prueba of pruebasDisponibles" class="asignar-fila">
                <label><input type="checkbox" [(ngModel)]="prueba.seleccionada" [disabled]="asignando()" /> {{ prueba.titulo }}</label>
                <label *ngIf="prueba.seleccionada">Minutos <input type="number" min="1" max="120" [(ngModel)]="prueba.minutos" [disabled]="asignando()" /></label>
              </div>
              <p *ngIf="mensajeAsignacion()" role="status">{{ mensajeAsignacion() }}</p>
              <button type="button" class="btn-primary" (click)="asignarPruebas()" [disabled]="asignando() || !haySeleccion()">{{ asignando() ? 'Asignando...' : 'Guardar pruebas seleccionadas' }}</button>
            </div>
          </section>

          <!-- Selector de Evaluación Asignada -->
          <div class="evaluaciones-tabs">
            <button 
              *ngFor="let ev of postulante.evaluaciones; let idx = index" 
              type="button"
              class="tab-btn"
              [class.active]="evaluacionActiva()?.id === ev.id"
              (click)="seleccionarEvaluacion(ev)">
              {{ ev.tituloPrueba }}
              <span class="tab-badge" [class.badge-ok]="ev.estado === 'Completado'">{{ ev.estado }}</span>
            </button>
          </div>

          <div class="evaluaciones-navegacion" *ngIf="postulante.evaluaciones.length > 1">
            <button type="button" class="btn-secondary" (click)="cambiarEvaluacion(-1)" [disabled]="indiceEvaluacion() <= 0">← Prueba anterior</button>
            <span aria-live="polite">Prueba {{ indiceEvaluacion() + 1 }} de {{ postulante.evaluaciones.length }}</span>
            <button type="button" class="btn-secondary" (click)="cambiarEvaluacion(1)" [disabled]="indiceEvaluacion() >= postulante.evaluaciones.length - 1">Prueba siguiente →</button>
          </div>

          <!-- Detalle de la Evaluación Seleccionada -->
          <div class="eval-detail-view" *ngIf="evaluacionActiva()">
            
            <div class="eval-summary-header">
              <div class="stat-box">
                <span class="stat-label">Estado:</span>
                <span class="stat-val font-bold">{{ evaluacionActiva()?.estado }}</span>
              </div>
              <div class="stat-box">
                <span class="stat-label">Duración Configurada:</span>
                <span class="stat-val">{{ evaluacionActiva()?.minutosDuracion }} min</span>
              </div>
              <div class="stat-box">
                <span class="stat-label">Tiempo Utilizado:</span>
                <span class="stat-val">{{ evaluacionActiva()?.minutosUtilizados }} min</span>
              </div>
              <div class="stat-box">
                <span class="stat-label">Condición de Cierre:</span>
                <span class="stat-val">{{ evaluacionActiva()?.condicionCierre || '-' }}</span>
              </div>
              <div class="stat-box">
                <span class="stat-label">Inicio / Fin:</span>
                <span class="stat-val font-sm">
                  {{ evaluacionActiva()?.fechaInicio ? (evaluacionActiva()?.fechaInicio | date:'dd/MM HH:mm') : '-' }} al 
                  {{ evaluacionActiva()?.fechaFin ? (evaluacionActiva()?.fechaFin | date:'dd/MM HH:mm') : '-' }}
                </span>
              </div>
            </div>

            <!-- Desglose de respuestas según la prueba -->
            <div class="respuestas-content-card">
              
              <!-- 1. Si aún no ha respondido -->
              <div *ngIf="!evaluacionActiva()?.respuestasJson" class="empty-answers">
                <p>El postulante aún no ha registrado respuestas para esta prueba.</p>
              </div>

              <!-- 2. Si es WARTEGG (Galería de dibujos) -->
              <div *ngIf="evaluacionActiva()?.tipoPrueba === 'Wartegg' && evaluacionActiva()?.respuestasJson" class="wartegg-report">
                <h4>Dibujos del Test de Wartegg:</h4>
                <div class="wartegg-gallery">
                  <div *ngFor="let cuadro of [1,2,3,4,5,6,7,8]" class="draw-item">
                    <span class="draw-num">Cuadro {{ cuadro }} (Orden: {{ getWarteggData()?.ordenes?.[cuadro] || '-' }})</span>
                    <div class="draw-img-frame">
                      <img 
                        *ngIf="getWarteggData()?.dibujosBase64?.[cuadro]" 
                        [src]="getWarteggData().dibujosBase64[cuadro]" 
                        alt="Dibujo Wartegg {{ cuadro }}" 
                      />
                      <span *ngIf="!getWarteggData()?.dibujosBase64?.[cuadro]" class="no-draw">Sin trazo</span>
                    </div>
                    <span class="draw-title">"{{ getWarteggData()?.titulos?.[cuadro] || 'Sin título' }}"</span>
                  </div>
                </div>

                <div class="wartegg-answers-summary">
                  <h5>Preferencias declaradas:</h5>
                  <p><strong>Más le gustó:</strong> {{ getWarteggData()?.masGusto || '-' }}</p>
                  <p><strong>Menos le gustó:</strong> {{ getWarteggData()?.menosGusto || '-' }}</p>
                  <p><strong>Más fácil:</strong> {{ getWarteggData()?.masFacil || '-' }}</p>
                  <p><strong>Más difícil:</strong> {{ getWarteggData()?.masDificil || '-' }}</p>
                </div>
              </div>

              <!-- 3. Si es DISC -->
              <div *ngIf="evaluacionActiva()?.tipoPrueba === 'DISC' && evaluacionActiva()?.respuestasJson" class="disc-report">
                <div *ngIf="evaluacionActiva()?.resultadoResumen" class="disc-result-banner" style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1.25rem;">
                  <span style="font-size: 0.78rem; font-weight: 800; color: #1d4ed8; text-transform: uppercase; display: block; margin-bottom: 0.25rem;">Resultado Calculado Automáticamente (DISC)</span>
                  <strong style="font-size: 1.15rem; color: #1e3a8a;">{{ evaluacionActiva()?.resultadoResumen }}</strong>
                </div>
                <h4>Respuestas del Test DISC:</h4>
                <div class="disc-summary-grid">
                  <div *ngFor="let num of getDiscGrupos()" class="disc-item-card">
                    <strong>Grupo {{ num }}</strong>
                    <div class="disc-choices">
                      <span class="choice-mas">MÁS (+): {{ getDiscData()[num]?.mas || '-' }}</span>
                      <span class="choice-menos">MENOS (-): {{ getDiscData()[num]?.menos || '-' }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 4. Si es Dominós TIG-2 -->
              <div *ngIf="evaluacionActiva()?.tipoPrueba === 'DominosTIG' && evaluacionActiva()?.respuestasJson" class="dominos-report">
                <h4>Respuestas Fichas Dominós:</h4>
                <div class="dominos-answers-grid">
                  <div *ngFor="let item of getDominosAnswers()" class="domino-res-box">
                    <span class="domino-ej-num">Ej. {{ item.ejercicio }}</span>
                    <div class="domino-mini-ficha">
                      <span class="sup">{{ item.superior !== null ? item.superior : '-' }}</span>
                      <div class="sep"></div>
                      <span class="inf">{{ item.inferior !== null ? item.inferior : '-' }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 5. Si es WAIS Analogías o Comprensión -->
              <div *ngIf="(evaluacionActiva()?.tipoPrueba === 'AnalogiasWAIS' || evaluacionActiva()?.tipoPrueba === 'ComprensionWAIS') && evaluacionActiva()?.respuestasJson" class="text-report">
                <h4>Respuestas Abiertas del Postulante:</h4>
                <div class="text-answers-list">
                  <div *ngFor="let item of getTextAnswers()" class="text-answer-item">
                    <span class="item-index">Pregunta {{ item.numero }}:</span>
                    <p class="item-text">{{ item.respuesta || 'Sin respuesta' }}</p>
                  </div>
                </div>
              </div>

              <!-- 6. Si es Instrucciones Complejas (I.C.) -->
              <div *ngIf="evaluacionActiva()?.tipoPrueba === 'InstruccionesComplejas' && evaluacionActiva()?.respuestasJson" class="ic-report">
                <div *ngIf="evaluacionActiva()?.resultadoResumen" style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 1rem 1.25rem; margin-bottom: 1rem;">
                  <span style="font-size: 0.78rem; font-weight: 800; color: #1d4ed8; text-transform: uppercase; display: block; margin-bottom: 0.25rem;">Resultado Calculado Automáticamente (Instrucciones Complejas)</span>
                  <strong style="font-size: 1.1rem; color: #1e3a8a;">{{ evaluacionActiva()?.resultadoResumen }}</strong>
                </div>
              </div>

            </div>

          </div>

        </div>

        <div class="modal-footer">
          <span *ngIf="errorPdf()" role="alert" class="pdf-error">{{ errorPdf() }}</span>
          <button type="button" class="btn-secondary" [disabled]="generandoPdf()" (click)="descargarPdf()">
            {{ generandoPdf() ? 'Generando PDF...' : 'Descargar PDF de evaluaciones' }}
          </button>
          <button type="button" class="btn-primary" (click)="cerrar()">Cerrar</button>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
      padding: 1.5rem;
    }
    .modal-window {
      background: white;
      border-radius: var(--radius-lg);
      max-width: 950px;
      width: 100%;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: var(--shadow-lg);
    }
    .modal-header {
      padding: 1.5rem 2rem;
      border-bottom: 1px solid var(--color-border);
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .modal-header h2 {
      font-size: 1.35rem;
      font-weight: 800;
    }
    .subtitle {
      font-size: 0.95rem;
      color: var(--color-text-muted);
      margin-top: 0.2rem;
    }
    .btn-close {
      background: transparent;
      border: none;
      font-size: 1.4rem;
      cursor: pointer;
      color: var(--color-text-muted);
    }
    .modal-body {
      padding: 1.5rem 2rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .postulante-meta-card {
      background: #f8fafc;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      padding: 1rem 1.25rem;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 0.75rem;
    }
    .meta-item {
      font-size: 0.88rem;
    }
    .meta-label {
      color: var(--color-text-muted);
      display: block;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .asignar-card { margin: 1rem 0; padding: 1rem; border: 1px solid var(--color-border); border-radius: 8px; }
    .asignar-card p { margin: .75rem 0; }
    .asignar-fila { display: flex; justify-content: space-between; flex-wrap: wrap; gap: .5rem; padding: .5rem 0; }
    .asignar-fila input[type=number] { width: 65px; }
    .meta-val {
      font-weight: 600;
      color: var(--color-text-main);
    }
    .link-code {
      font-family: monospace;
      color: var(--color-primary);
    }
    .evaluaciones-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      border-bottom: 2px solid var(--color-border);
      padding-bottom: 4px;
    }
    .tab-btn {
      padding: 0.65rem 1rem;
      border: 1px solid transparent;
      border-radius: var(--radius-sm) var(--radius-sm) 0 0;
      background: #f1f5f9;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      white-space: normal;
      text-align: left;
      transition: all 0.2s ease;
    }
    .tab-btn.active {
      background: white;
      border-color: var(--color-border) var(--color-border) white;
      color: var(--color-primary);
      box-shadow: 0 -2px 5px rgba(0,0,0,0.03);
    }
    .evaluaciones-navegacion {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin: 0.75rem 0;
      font-size: 0.85rem;
    }
    .evaluaciones-navegacion button:disabled { opacity: 0.45; cursor: not-allowed; }
    .tab-badge {
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 9999px;
      background: #e2e8f0;
      color: #475569;
    }
    .tab-badge.badge-ok {
      background: #dcfce7;
      color: #166534;
    }
    .eval-summary-header {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      background: #fdfaf7;
      padding: 1rem;
      border-radius: var(--radius-sm);
      border: 1px solid #fed7aa;
      margin-bottom: 1.25rem;
    }
    .stat-box {
      flex: 1;
      min-width: 120px;
    }
    .stat-label {
      font-size: 0.75rem;
      color: #9a3412;
      display: block;
      font-weight: 700;
      text-transform: uppercase;
    }
    .stat-val {
      font-size: 0.95rem;
      color: var(--color-text-main);
    }
    .font-bold {
      font-weight: 800;
    }
    .font-sm {
      font-size: 0.8rem;
    }
    .respuestas-content-card {
      background: white;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      padding: 1.5rem;
    }
    .empty-answers {
      text-align: center;
      color: var(--color-text-muted);
      padding: 2rem;
    }
    .wartegg-gallery {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin: 1rem 0 1.5rem;
    }
    .draw-item {
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      padding: 0.5rem;
      text-align: center;
    }
    .draw-num {
      font-size: 0.75rem;
      font-weight: 700;
      display: block;
      margin-bottom: 0.35rem;
    }
    .draw-img-frame {
      width: 160px;
      height: 160px;
      border: 2px solid #1e293b;
      margin: 0 auto 0.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      background: white;
    }
    .draw-img-frame img {
      max-width: 100%;
      max-height: 100%;
    }
    .draw-title {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--color-text-main);
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .wartegg-answers-summary {
      background: #f8fafc;
      padding: 1rem;
      border-radius: var(--radius-sm);
      font-size: 0.88rem;
      line-height: 1.6;
    }
    .disc-summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 0.75rem;
      margin-top: 1rem;
    }
    .disc-item-card {
      border: 1px solid var(--color-border);
      padding: 0.65rem 0.85rem;
      border-radius: var(--radius-sm);
      font-size: 0.85rem;
    }
    .disc-choices {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-top: 4px;
    }
    .choice-mas {
      color: #16a34a;
      font-weight: 600;
    }
    .choice-menos {
      color: #dc2626;
      font-weight: 600;
    }
    .dominos-answers-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 1rem;
    }
    .domino-res-box {
      border: 1px solid var(--color-border);
      border-radius: 4px;
      padding: 4px 8px;
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.85rem;
    }
    .domino-ej-num {
      font-weight: 700;
      color: var(--color-text-muted);
    }
    .domino-mini-ficha {
      width: 20px;
      height: 38px;
      border: 1px solid #1e293b;
      border-radius: 3px;
      display: flex;
      flex-direction: column;
      text-align: center;
      font-weight: 800;
      font-size: 0.75rem;
      line-height: 18px;
    }
    .domino-mini-ficha .sep {
      height: 1px;
      background: #1e293b;
    }
    .text-answers-list {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      margin-top: 1rem;
    }
    .text-answer-item {
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 0.75rem;
    }
    .item-index {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--color-primary);
      display: block;
      margin-bottom: 0.2rem;
    }
    .item-text {
      font-size: 0.92rem;
      line-height: 1.4;
      background: #f8fafc;
      padding: 0.6rem 0.85rem;
      border-radius: 4px;
      border-left: 3px solid #cbd5e1;
    }
    .modal-footer {
      padding: 1rem 2rem;
      border-top: 1px solid var(--color-border);
      display: flex;
      justify-content: flex-end;
    }
    .pdf-error { color: #991b1b; margin-right: auto; }
  `]
})
export class DetallePostulanteModalComponent implements OnInit {
  private readonly reportePdf = inject(ReportePostulantePdfService);
  private readonly catalogo = inject(CatalogoService);
  private readonly rrhh = inject(RRHHService);
  @Input() postulante!: DetallePostulanteDto;
  @Output() onCerrar = new EventEmitter<void>();
  @Output() onAsignadas = new EventEmitter<void>();

  evaluacionActiva = signal<DetalleEvaluacionPostulanteDto | null>(null);
  generandoPdf = signal(false);
  errorPdf = signal<string | null>(null);
  mostrandoAsignacion = signal(false);
  cargandoCatalogo = signal(false);
  asignando = signal(false);
  mensajeAsignacion = signal('');
  pruebasDisponibles: Array<{ codigo: string; titulo: string; minutos: number; seleccionada: boolean }> = [];

  abrirAsignacion(): void {
    if (this.mostrandoAsignacion()) { this.mostrandoAsignacion.set(false); return; }
    this.mostrandoAsignacion.set(true);
    this.mensajeAsignacion.set('');
    this.cargandoCatalogo.set(true);
    this.catalogo.obtenerPruebas().subscribe({
      next: (catalogo: PruebaCatalogoDto[]) => {
        const asignadas = new Set(this.postulante.evaluaciones.map(e => e.codigoPrueba.toUpperCase()));
        this.pruebasDisponibles = catalogo.filter(p => !asignadas.has(p.codigo.toUpperCase())).map(p => ({ codigo: p.codigo, titulo: p.titulo, minutos: p.minutosSugeridos, seleccionada: false }));
        this.cargandoCatalogo.set(false);
      },
      error: () => { this.cargandoCatalogo.set(false); this.mensajeAsignacion.set('No se pudo cargar el catálogo. Cierra esta sección y vuelve a intentarlo.'); }
    });
  }

  haySeleccion(): boolean { return this.pruebasDisponibles.some(p => p.seleccionada); }

  asignarPruebas(): void {
    if (this.asignando()) return;
    const seleccion = this.pruebasDisponibles.filter(p => p.seleccionada);
    if (!seleccion.length || seleccion.some(p => !Number.isInteger(p.minutos) || p.minutos < 1 || p.minutos > 120)) {
      this.mensajeAsignacion.set('Selecciona al menos una prueba y una duración entre 1 y 120 minutos.'); return;
    }
    if (!window.confirm(`¿Asignar ${seleccion.length} prueba(s) a ${this.postulante.nombres} ${this.postulante.apellidos}? No se enviará correo automáticamente.`)) return;
    this.asignando.set(true);
    this.rrhh.asignarPruebas(this.postulante.id, seleccion.map(p => ({ codigoPrueba: p.codigo, minutosDuracion: p.minutos }))).subscribe({
      next: res => { this.asignando.set(false); this.mostrandoAsignacion.set(false); this.pruebasDisponibles = []; this.mensajeAsignacion.set(`${res.asignadas} prueba(s) asignada(s).`); this.onAsignadas.emit(); },
      error: err => { this.asignando.set(false); this.mensajeAsignacion.set(err.error?.mensaje || 'No se pudo confirmar la asignación. Actualiza el expediente antes de reintentar.'); }
    });
  }

  async descargarPdf(): Promise<void> {
    if (this.generandoPdf()) return;
    this.generandoPdf.set(true);
    this.errorPdf.set(null);
    try {
      await this.reportePdf.descargar(this.postulante);
    } catch {
      this.errorPdf.set('No se pudo generar el PDF. Intenta nuevamente.');
    } finally {
      this.generandoPdf.set(false);
    }
  }

  ngOnInit(): void {
    if (this.postulante.evaluaciones && this.postulante.evaluaciones.length > 0) {
      this.evaluacionActiva.set(this.postulante.evaluaciones[0]);
    }
  }

  seleccionarEvaluacion(ev: DetalleEvaluacionPostulanteDto): void {
    this.evaluacionActiva.set(ev);
  }

  indiceEvaluacion(): number {
    return this.postulante.evaluaciones.findIndex(ev => ev.id === this.evaluacionActiva()?.id);
  }

  cambiarEvaluacion(direccion: number): void {
    const siguiente = this.postulante.evaluaciones[this.indiceEvaluacion() + direccion];
    if (siguiente) this.seleccionarEvaluacion(siguiente);
  }

  cerrar(): void {
    this.onCerrar.emit();
  }

  getWarteggData(): any {
    const raw = this.evaluacionActiva()?.respuestasJson;
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  getDiscData(): any {
    const raw = this.evaluacionActiva()?.respuestasJson;
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  getDiscGrupos(): number[] {
    const d = this.getDiscData();
    return Object.keys(d).map(k => parseInt(k, 10)).sort((a, b) => a - b);
  }

  getDominosAnswers(): Array<{ ejercicio: number; superior: number | null; inferior: number | null }> {
    const raw = this.evaluacionActiva()?.respuestasJson;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Object.keys(parsed).map(k => ({
        ejercicio: parseInt(k, 10),
        superior: parsed[k]?.superior,
        inferior: parsed[k]?.inferior
      })).sort((a, b) => a.ejercicio - b.ejercicio);
    } catch {
      return [];
    }
  }

  getTextAnswers(): Array<{ numero: number; respuesta: string }> {
    const raw = this.evaluacionActiva()?.respuestasJson;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Object.keys(parsed).map(k => ({
        numero: parseInt(k, 10),
        respuesta: parsed[k]
      })).sort((a, b) => a.numero - b.numero);
    } catch {
      return [];
    }
  }
}

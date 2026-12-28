import { Component, EventEmitter, OnInit, Output, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SolicitudesService } from '../../core/services/solicitudes.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { HoraPeruPipe } from '../../core/pipes/hora-peru.pipe';
import { SolicitudPostulacionDto } from '../../core/models/models';
import {
  MAX_FILAS_POR_PAGINA,
  inicialesPersona,
  listaPaginas,
  rangoPaginacion,
  tonoAvatar
} from '../../core/utils/listado.utils';

interface PruebaItem {
  codigo: string;
  titulo: string;
  minutos: number;
  seleccionada: boolean;
}

@Component({
  selector: 'app-solicitudes-bandeja',
  standalone: true,
  imports: [CommonModule, FormsModule, HoraPeruPipe],
  template: `
    <div class="sol-wrapper fade-in">
      <div class="filters-bar">
        <div class="search-input-group">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            [ngModel]="busqueda()"
            (ngModelChange)="busqueda.set($event); pagina.set(1)"
            placeholder="Buscar por DNI, nombre, puesto o correo..."
          />
        </div>
        <div class="filter-select-group">
          <label for="sol-estado-filtro">Estado:</label>
          <select id="sol-estado-filtro" [ngModel]="estadoFiltro()" (ngModelChange)="estadoFiltro.set($event); pagina.set(1)">
            <option value="Todos">Todos</option>
            <option value="Pendiente">Pendientes</option>
            <option value="Aprobada">Aprobadas</option>
            <option value="Rechazada">Rechazadas</option>
          </select>
        </div>
        <button type="button" class="btn-secondary" (click)="cargar()">↻ Actualizar</button>
      </div>

      @if (feedback()) {
        <div class="feedback-banner" [class.feedback-error]="feedbackError()">
          <span>{{ feedback() }}</span>
          <button type="button" class="btn-close-banner" (click)="feedback.set(null)">✕</button>
        </div>
      }

      <div class="table-container">
        <div class="list-heading">
          <div>
            <span class="list-eyebrow">POSTULACIÓN EN LÍNEA</span>
            <h2>Bandeja de solicitudes</h2>
            <p>Aprueba para asignar pruebas y enviar acceso, o rechaza indicando el motivo por correo</p>
          </div>
          <div class="list-heading-meta">
            <span class="mini-stat stat-amber">Pendientes: {{ conteo().pendientes }}</span>
            <span class="mini-stat stat-green">Aprobadas: {{ conteo().aprobadas }}</span>
            <span class="mini-stat stat-red">Rechazadas: {{ conteo().rechazadas }}</span>
            <span class="list-count">{{ filtradas().length }} {{ filtradas().length === 1 ? 'solicitud' : 'solicitudes' }}</span>
          </div>
        </div>

        @if (cargando()) {
          <div class="sol-loading">Cargando solicitudes...</div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>DNI</th>
                <th>Postulante</th>
                <th>Área / Puesto</th>
                <th class="text-center">Perfil</th>
                <th class="text-center">Estado</th>
                <th>Fecha solicitud</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (s of paginadas(); track s.id) {
                <tr>
                  <td><span class="user-code-chip">{{ s.dni }}</span></td>
                  <td>
                    <div class="person-cell">
                      <span
                        class="person-avatar"
                        [style.background]="tonoAvatar(s.nombreCompleto).bg"
                        [style.color]="tonoAvatar(s.nombreCompleto).fg"
                        aria-hidden="true"
                      >{{ inicialesPersona(s.nombreCompleto) }}</span>
                      <div class="person-meta">
                        <span class="cand-name">{{ s.nombreCompleto }}</span>
                        <span class="cand-sub">{{ s.email }}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>{{ s.areaTrabajo }}</div>
                    <div class="cand-sub">{{ s.puesto }}</div>
                  </td>
                  <td class="text-center">
                    <span class="badge-perfil">{{ s.tipoPostulante }}</span>
                  </td>
                  <td class="text-center">
                    <span
                      class="badge-status"
                      [class.badge-pendiente]="s.estado === 'Pendiente'"
                      [class.badge-completado]="s.estado === 'Aprobada'"
                      [class.badge-bloqueado]="s.estado === 'Rechazada'"
                    >
                      {{ s.estado }}
                    </span>
                    @if (s.estado === 'Rechazada' && s.rechazosConsecutivos >= 3) {
                      <div class="sol-block-tag">Pausa 7 días</div>
                    }
                  </td>
                  <td>
                    <div>{{ s.fechaSolicitud | horaPeru }}</div>
                    @if (s.revisadoPorNombre) {
                      <div class="cand-sub">Por: {{ s.revisadoPorNombre }}</div>
                    }
                  </td>
                  <td class="text-right">
                    @if (s.estado === 'Pendiente') {
                      <div class="sol-actions">
                        <button type="button" class="btn-aprobar" (click)="abrirAprobar(s)">✓ Aceptar</button>
                        <button type="button" class="btn-rechazar" (click)="abrirRechazar(s)">✕ Rechazar</button>
                      </div>
                    } @else if (s.estado === 'Rechazada') {
                      <span class="motivo-preview" [title]="s.motivoRechazo || ''">
                        {{ s.motivoRechazo || 'Sin motivo' }}
                      </span>
                    } @else if (s.postulanteCreadoId) {
                      <button type="button" class="btn-ver-exp" (click)="abrirExpediente(s)" title="Abrir expediente en el módulo Postulantes">
                        Ver expediente →
                      </button>
                    } @else {
                      <span class="approved-note">Enviado a pruebas</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="empty-cell">No hay solicitudes que coincidan con el filtro seleccionado.</td>
                </tr>
              }
            </tbody>
          </table>

          @if (filtradas().length > 0) {
            <nav class="paginacion-postulantes" aria-label="Páginas de solicitudes">
              <span class="pag-info">Mostrando <strong>{{ rangoPaginacion(filtradas().length, paginaActual()) }}</strong> solicitudes · Máx. {{ maxFilasPorPagina }}/pág.</span>
              <div class="pag-controls">
                <button type="button" class="pag-btn" (click)="pagina.set(paginaActual() - 1)" [disabled]="paginaActual() <= 1">‹ Anterior</button>
                @for (n of listaPaginas(paginaActual(), totalPaginas()); track n) {
                  <button type="button" class="pag-num" [class.active]="n === paginaActual()" (click)="pagina.set(n)">{{ n }}</button>
                }
                <button type="button" class="pag-btn" (click)="pagina.set(paginaActual() + 1)" [disabled]="paginaActual() >= totalPaginas()">Siguiente ›</button>
              </div>
            </nav>
          }
        }
      </div>

      <!-- MODAL APROBAR: AJUSTAR PRUEBAS SEGÚN PERFIL -->
      @if (solicitudAprobar(); as sol) {
        <div class="modal-backdrop">
          <div class="modal-window">
            <div class="modal-header">
              <h2>Aceptar solicitud y asignar pruebas</h2>
              <button type="button" class="btn-close" (click)="solicitudAprobar.set(null)">✕</button>
            </div>
            <div class="sol-summary-box">
              <strong>{{ sol.nombreCompleto }}</strong>
              <span>DNI {{ sol.dni }} · {{ sol.email }}</span>
              <span>{{ sol.areaTrabajo }} — {{ sol.puesto }}</span>
            </div>

            <div class="form-group">
              <label for="aprobar-tipo">Tipo de evaluación</label>
              <select id="aprobar-tipo" [ngModel]="tipoEvaluacion()" (ngModelChange)="cambiarTipoEvaluacion($event)">
                <option value="Administrativo">Administrativo (todas las pruebas)</option>
                <option value="Operativo">Operativo (DISC)</option>
                <option value="Personalizado">Personalizado (elegir manualmente)</option>
              </select>
            </div>

            <div class="pruebas-checklist">
              @for (p of pruebas(); track p.codigo) {
                <div class="prueba-row" [class.checked]="p.seleccionada">
                  <label class="chk-lbl">
                    <input
                      type="checkbox"
                      [(ngModel)]="p.seleccionada"
                      (ngModelChange)="tipoEvaluacion.set('Personalizado')"
                    />
                    <span>{{ p.titulo }}</span>
                  </label>
                  <div class="min-box">
                    <input
                      type="number"
                      min="1"
                      max="180"
                      [(ngModel)]="p.minutos"
                      [disabled]="!p.seleccionada"
                    />
                    <span>min</span>
                  </div>
                </div>
              }
            </div>

            @if (modalError()) {
              <div class="error-banner">{{ modalError() }}</div>
            }

            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="solicitudAprobar.set(null)">Cancelar</button>
              <button type="button" class="btn-primary" (click)="confirmarAprobar()" [disabled]="procesando()">
                {{ procesando() ? 'Aprobando y enviando...' : 'Confirmar y enviar acceso' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL RECHAZAR: MOTIVO OBLIGATORIO -->
      @if (solicitudRechazar(); as sol) {
        <div class="modal-backdrop">
          <div class="modal-window">
            <div class="modal-header">
              <h2>Rechazar solicitud</h2>
              <button type="button" class="btn-close" (click)="solicitudRechazar.set(null)">✕</button>
            </div>
            <div class="sol-summary-box">
              <strong>{{ sol.nombreCompleto }}</strong>
              <span>DNI {{ sol.dni }} · {{ sol.email }}</span>
              <span>{{ sol.areaTrabajo }} — {{ sol.puesto }}</span>
            </div>

            <div class="form-group">
              <label for="rechazo-motivo">Motivo de rechazo (se enviará por correo al postulante) *</label>
              <textarea
                id="rechazo-motivo"
                rows="4"
                maxlength="600"
                [(ngModel)]="motivoRechazo"
                placeholder="Ej. Por el momento no se ajusta a los requisitos del puesto o la vacante ya fue cubierta."
                data-no-uppercase
              ></textarea>
              <small class="hint-neutral">
                Nota: al tercer rechazo consecutivo del mismo DNI, el sistema envía un aviso automático y aplica una pausa temporal de 7 días.
              </small>
            </div>

            @if (modalError()) {
              <div class="error-banner">{{ modalError() }}</div>
            }

            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="solicitudRechazar.set(null)">Cancelar</button>
              <button type="button" class="btn-danger-solid" (click)="confirmarRechazar()" [disabled]="procesando()">
                {{ procesando() ? 'Rechazando...' : 'Confirmar rechazo y notificar' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .sol-wrapper { display: flex; flex-direction: column; gap: 1rem; }
    .filters-bar { display: flex; gap: 1rem; flex-wrap: wrap; align-items: center; background: #fff; padding: 1rem 1.25rem; border-radius: var(--radius-md); border: 1px solid #dce4ed; box-shadow: 0 5px 20px rgba(24,44,75,.045); }
    .search-input-group { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
    .search-icon { position: absolute; left: 10px; opacity: 0.6; }
    .search-input-group input { width: 100%; padding: 0.65rem 0.85rem 0.65rem 2.2rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: #f8fafc; color: #152844; }
    .filter-select-group { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
    .filter-select-group select { padding: 0.6rem 0.8rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: #f8fafc; font-size: 0.9rem; }
    .feedback-banner { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 1rem; border-radius: var(--radius-sm); background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; font-weight: 600; }
    .feedback-banner.feedback-error { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
    .btn-close-banner { background: transparent; border: none; cursor: pointer; font-size: 1rem; color: inherit; }

    .table-container { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md); overflow-x: auto; box-shadow: var(--shadow-sm); }
    .list-heading { min-width: 720px; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.1rem 1.35rem; background: linear-gradient(105deg, #fffaf5, #ffffff 65%); border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; }
    .list-heading h2 { color: #112848; font-size: 1.16rem; margin: .15rem 0; font-weight: 800; }
    .list-heading p { color: #63738b; font-size: .82rem; margin: 0; }
    .list-heading-meta { display: flex; align-items: center; gap: .45rem; flex-wrap: wrap; }
    .list-eyebrow { color: #d96a00; font-size: .66rem; font-weight: 800; letter-spacing: .08em; }
    .mini-stat { display: inline-flex; align-items: center; padding: .28rem .62rem; border-radius: 999px; font-size: .73rem; font-weight: 700; white-space: nowrap; border: 1px solid transparent; }
    .stat-green { background: #ecfdf5; color: #047857; border-color: #a7f3d0; }
    .stat-amber { background: #fffbeb; color: #b45309; border-color: #fde68a; }
    .stat-red { background: #fef2f2; color: #b91c1c; border-color: #fecaca; }
    .list-count { color: #ad5200; background: #fff0de; border: 1px solid #ffd5a8; padding: .36rem .75rem; border-radius: 999px; white-space: nowrap; font-weight: 800; font-size: .76rem; }

    .data-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; min-width: 900px; }
    .data-table th, .data-table td { padding: 0.85rem 1rem; border-bottom: 1px solid var(--color-border); text-align: left; vertical-align: middle; }
    .data-table th { background: #f4f7fb; color: #506886; font-weight: 700; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.055em; }
    .data-table tbody tr:hover { background: #fff9f3; }
    .text-center { text-align: center !important; }
    .text-right { text-align: right !important; }
    .person-cell { display: flex; align-items: center; gap: .7rem; min-width: 0; }
    .person-avatar { width: 34px; height: 34px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: .76rem; font-weight: 800; flex-shrink: 0; }
    .person-meta { display: flex; flex-direction: column; min-width: 0; }
    .cand-name { font-weight: 750; color: #142a49; }
    .cand-sub { font-size: 0.79rem; color: #627794; }
    .user-code-chip { display: inline-flex; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .82rem; font-weight: 700; color: #1e3a5f; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 6px; padding: .22rem .5rem; }
    .badge-perfil { display: inline-flex; padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.76rem; font-weight: 700; background: #eff6ff; color: #1e3a8a; border: 1px solid #bfdbfe; }
    .badge-bloqueado { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
    .sol-block-tag { font-size: 0.7rem; font-weight: 700; color: #9a3412; margin-top: 0.2rem; }
    .sol-actions { display: flex; justify-content: flex-end; gap: 0.45rem; white-space: nowrap; }
    .btn-aprobar { background: #16a34a; color: #fff; border: 0; border-radius: 7px; padding: 0.48rem 0.85rem; font-size: 0.8rem; font-weight: 700; cursor: pointer; }
    .btn-aprobar:hover { background: #15803d; }
    .btn-rechazar { background: #fff; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 7px; padding: 0.46rem 0.85rem; font-size: 0.8rem; font-weight: 700; cursor: pointer; }
    .btn-rechazar:hover { background: #fef2f2; }
    .motivo-preview { display: inline-block; max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 0.8rem; color: #64748b; }
    .approved-note { font-size: 0.8rem; font-weight: 700; color: #15803d; }
    .sol-loading, .empty-cell { text-align: center !important; padding: 2.2rem !important; color: #64748b; }

    .paginacion-postulantes { display: flex; justify-content: space-between; align-items: center; gap: .75rem; flex-wrap: wrap; padding: .8rem 1.25rem; background: #f8fafc; border-top: 1px solid #e2e8f0; color: #52657d; font-size: .82rem; }
    .pag-controls { display: flex; align-items: center; gap: .35rem; flex-wrap: wrap; }
    .pag-btn, .pag-num { height: 32px; min-width: 32px; padding: 0 .65rem; border-radius: 7px; border: 1px solid #d8e2ed; background: #fff; color: #27435f; font-size: .8rem; font-weight: 700; cursor: pointer; }
    .pag-num.active { background: #F58426; border-color: #F58426; color: #fff; }
    .pag-btn:disabled { opacity: .45; cursor: not-allowed; }

    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; z-index: 130; padding: 1rem; }
    .modal-window { background: #fff; border-radius: 14px; width: 100%; max-width: 540px; max-height: 90vh; overflow-y: auto; padding: 1.4rem; box-shadow: 0 20px 45px rgba(15,23,42,0.22); display: flex; flex-direction: column; gap: 0.9rem; }
    .modal-header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.65rem; border-bottom: 1px solid #e2e8f0; }
    .modal-header h2 { font-size: 1.15rem; font-weight: 800; margin: 0; color: #0f172a; }
    .btn-close { background: transparent; border: none; font-size: 1.2rem; cursor: pointer; }
    .sol-summary-box { display: flex; flex-direction: column; gap: 0.15rem; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 0.75rem 0.95rem; font-size: 0.85rem; color: #475569; }
    .sol-summary-box strong { color: #0f172a; font-size: 0.95rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.35rem; }
    .form-group label { font-size: 0.84rem; font-weight: 700; color: #334155; }
    .form-group select, .form-group textarea { padding: 0.6rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font: inherit; font-size: 0.9rem; }
    .hint-neutral { font-size: 0.76rem; color: #64748b; }
    .pruebas-checklist { display: flex; flex-direction: column; gap: 0.45rem; }
    .prueba-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.55rem 0.75rem; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; }
    .prueba-row.checked { background: #fffaf5; border-color: #fdba74; }
    .chk-lbl { display: flex; align-items: center; gap: 0.55rem; font-size: 0.86rem; font-weight: 600; color: #1e293b; cursor: pointer; }
    .min-box { display: flex; align-items: center; gap: 0.3rem; font-size: 0.78rem; color: #64748b; }
    .min-box input { width: 58px; padding: 0.3rem 0.4rem; border: 1px solid #cbd5e1; border-radius: 6px; text-align: center; }
    .error-banner { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.84rem; font-weight: 600; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 0.65rem; flex-wrap: wrap; padding-top: 0.7rem; border-top: 1px solid #e2e8f0; }
    .btn-danger-solid { background: #dc2626; color: #fff; border: 0; border-radius: 6px; padding: 0.7rem 1.25rem; font-weight: 700; cursor: pointer; }
    .btn-danger-solid:hover:not(:disabled) { background: #b91c1c; }
    .btn-danger-solid:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-ver-exp { background: #eff6ff; color: #163b68; border: 1px solid #bfdbfe; border-radius: 999px; padding: 0.34rem 0.78rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; white-space: nowrap; transition: all 0.15s ease; }
    .btn-ver-exp:hover { background: #163b68; color: #fff; border-color: #163b68; }
  `]
})
export class SolicitudesBandejaComponent implements OnInit {
  private solicitudesService = inject(SolicitudesService);
  private catalogoService = inject(CatalogoService);

  @Output() onActualizado = new EventEmitter<number>();
  @Output() verExpediente = new EventEmitter<{ postulanteId: string; dni: string }>();
  @Output() idsWebCargados = new EventEmitter<string[]>();

  readonly maxFilasPorPagina = MAX_FILAS_POR_PAGINA;
  readonly rangoPaginacion = rangoPaginacion;
  readonly listaPaginas = listaPaginas;
  readonly inicialesPersona = inicialesPersona;
  readonly tonoAvatar = tonoAvatar;

  solicitudes = signal<SolicitudPostulacionDto[]>([]);
  cargando = signal(false);
  busqueda = signal('');
  estadoFiltro = signal('Todos');
  pagina = signal(1);
  feedback = signal<string | null>(null);
  feedbackError = signal(false);

  solicitudAprobar = signal<SolicitudPostulacionDto | null>(null);
  solicitudRechazar = signal<SolicitudPostulacionDto | null>(null);
  tipoEvaluacion = signal<'Administrativo' | 'Operativo' | 'Personalizado'>('Administrativo');
  pruebas = signal<PruebaItem[]>([]);
  motivoRechazo = '';
  procesando = signal(false);
  modalError = signal<string | null>(null);

  conteo = computed(() => {
    const list = this.solicitudes();
    return {
      pendientes: list.filter(s => s.estado === 'Pendiente').length,
      aprobadas: list.filter(s => s.estado === 'Aprobada').length,
      rechazadas: list.filter(s => s.estado === 'Rechazada').length
    };
  });

  filtradas = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    const est = this.estadoFiltro();
    return this.solicitudes().filter(s => {
      if (est !== 'Todos' && s.estado !== est) return false;
      if (!q) return true;
      return s.dni.toLowerCase().includes(q)
        || s.nombreCompleto.toLowerCase().includes(q)
        || s.email.toLowerCase().includes(q)
        || s.puesto.toLowerCase().includes(q)
        || s.areaTrabajo.toLowerCase().includes(q);
    });
  });

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtradas().length / MAX_FILAS_POR_PAGINA)));
  paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));
  paginadas = computed(() =>
    this.filtradas().slice((this.paginaActual() - 1) * MAX_FILAS_POR_PAGINA, this.paginaActual() * MAX_FILAS_POR_PAGINA)
  );

  ngOnInit(): void {
    this.cargar();
    this.catalogoService.obtenerPruebas().subscribe({
      next: list => {
        this.pruebas.set(list.map(p => ({
          codigo: p.codigo,
          titulo: p.titulo,
          minutos: p.minutosSugeridos,
          seleccionada: true
        })));
      }
    });
  }

  cargar(): void {
    this.cargando.set(true);
    this.solicitudesService.listar().subscribe({
      next: items => {
        this.solicitudes.set(items);
        this.cargando.set(false);
        this.onActualizado.emit(items.filter(i => i.estado === 'Pendiente').length);
        this.idsWebCargados.emit(items.map(i => i.postulanteCreadoId).filter((id): id is string => Boolean(id)));
      },
      error: err => {
        this.cargando.set(false);
        this.mostrar(err?.error?.mensaje || 'No se pudieron cargar las solicitudes.', true);
      }
    });
  }

  abrirExpediente(s: SolicitudPostulacionDto): void {
    if (!s.postulanteCreadoId) return;
    this.verExpediente.emit({ postulanteId: s.postulanteCreadoId, dni: s.dni });
  }

  abrirAprobar(s: SolicitudPostulacionDto): void {
    this.modalError.set(null);
    const tipo = s.tipoPostulante === 'Operativo' ? 'Operativo' : 'Administrativo';
    this.tipoEvaluacion.set(tipo);
    this.aplicarTipo(tipo);
    this.solicitudAprobar.set(s);
  }

  cambiarTipoEvaluacion(tipo: 'Administrativo' | 'Operativo' | 'Personalizado'): void {
    this.tipoEvaluacion.set(tipo);
    if (tipo !== 'Personalizado') {
      this.aplicarTipo(tipo);
    }
  }

  private aplicarTipo(tipo: 'Administrativo' | 'Operativo'): void {
    this.pruebas.update(list => list.map(p => ({
      ...p,
      seleccionada: tipo === 'Administrativo' || p.codigo === 'DISC-HIALPESA'
    })));
  }

  confirmarAprobar(): void {
    const sol = this.solicitudAprobar();
    if (!sol) return;
    const seleccionadas = this.pruebas()
      .filter(p => p.seleccionada)
      .map(p => ({ codigoPrueba: p.codigo, minutosDuracion: Math.max(1, Number(p.minutos) || 15) }));
    if (seleccionadas.length === 0) {
      this.modalError.set('Selecciona al menos una prueba.');
      return;
    }

    this.procesando.set(true);
    this.modalError.set(null);
    this.solicitudesService.aprobar(sol.id, {
      tipoPostulante: this.tipoEvaluacion(),
      pruebas: seleccionadas
    }).subscribe({
      next: res => {
        this.procesando.set(false);
        this.solicitudAprobar.set(null);
        this.mostrar(res.mensaje, false);
        this.cargar();
      },
      error: err => {
        this.procesando.set(false);
        this.modalError.set(err?.error?.mensaje || err?.error?.error || 'No se pudo aprobar la solicitud.');
      }
    });
  }

  abrirRechazar(s: SolicitudPostulacionDto): void {
    this.modalError.set(null);
    this.motivoRechazo = '';
    this.solicitudRechazar.set(s);
  }

  confirmarRechazar(): void {
    const sol = this.solicitudRechazar();
    if (!sol) return;
    if (this.motivoRechazo.trim().length < 5) {
      this.modalError.set('Ingresa un motivo claro de rechazo (mínimo 5 caracteres).');
      return;
    }

    this.procesando.set(true);
    this.modalError.set(null);
    this.solicitudesService.rechazar(sol.id, { motivo: this.motivoRechazo.trim() }).subscribe({
      next: res => {
        this.procesando.set(false);
        this.solicitudRechazar.set(null);
        this.mostrar(res.mensaje, false);
        this.cargar();
      },
      error: err => {
        this.procesando.set(false);
        this.modalError.set(err?.error?.mensaje || err?.error?.error || 'No se pudo rechazar la solicitud.');
      }
    });
  }

  private mostrar(msg: string, esError: boolean): void {
    this.feedback.set(msg);
    this.feedbackError.set(esError);
  }
}

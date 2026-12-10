import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RRHHService } from '../../core/services/rrhh.service';
import { AuthService } from '../../core/services/auth.service';
import { PostulanteResumenDto, DetallePostulanteDto, ReporteFilaExcelDto } from '../../core/models/models';
import { NuevoPostulanteModalComponent } from './nuevo-postulante-modal.component';
import { DetallePostulanteModalComponent } from './detalle-postulante-modal.component';

@Component({
  selector: 'app-dashboard-rrhh',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NuevoPostulanteModalComponent,
    DetallePostulanteModalComponent
  ],
  template: `
    <div class="rrhh-dashboard-wrapper fade-in">
      
      <!-- Encabezado de RRHH -->
      <div class="rrhh-header-row">
        <div>
          <h1>Gestión de Pruebas de Ingreso</h1>
          <p class="subtitle">Monitoreo y administración de evaluaciones para selección de personal &mdash; HIALPESA</p>
        </div>
        <div class="header-action-btns">
          <button type="button" class="btn-secondary" (click)="exportarExcel()">
            📊 Exportar a Excel
          </button>
          <button type="button" class="btn-primary" (click)="abrirModalNuevo()">
            + Registrar Postulante
          </button>
        </div>
      </div>

      <!-- Tarjetas de Métricas -->
      <div class="metrics-grid">
        <div class="metric-card">
          <span class="metric-num">{{ totalPostulantes() }}</span>
          <span class="metric-title">Postulantes Totales</span>
        </div>
        <div class="metric-card metric-process">
          <span class="metric-num">{{ totalEnProceso() }}</span>
          <span class="metric-title">En Evaluación</span>
        </div>
        <div class="metric-card metric-completed">
          <span class="metric-num">{{ totalCompletados() }}</span>
          <span class="metric-title">Procesos Completados</span>
        </div>
        <div class="metric-card metric-pending">
          <span class="metric-num">{{ totalNoIniciados() }}</span>
          <span class="metric-title">Sin Iniciar</span>
        </div>
      </div>

      <!-- Filtros y Búsqueda (Sección 7 del Requerimiento) -->
      <div class="filter-bar-card">
        <div class="search-input-group">
          <span class="search-icon">🔍</span>
          <input 
            type="text" 
            [(ngModel)]="busqueda" 
            (ngModelChange)="filtrar()"
            placeholder="Buscar por DNI, nombres, puesto o correo..."
          />
        </div>

        <div class="filter-select-group">
          <label>Estado:</label>
          <select [(ngModel)]="estadoFiltro" (ngModelChange)="filtrar()">
            <option value="Todos">Todos los estados</option>
            <option value="No iniciado">No iniciado</option>
            <option value="En proceso">En proceso</option>
            <option value="Completado">Completado</option>
          </select>
        </div>

        <div class="filter-select-group">
          <label>Fuente:</label>
          <select [(ngModel)]="fuenteFiltro" (ngModelChange)="filtrar()">
            <option value="Todas">Todas</option>
            <option *ngFor="let f of fuentesDisponibles()" [value]="f">{{ f }}</option>
          </select>
        </div>

        <div class="filter-select-group">
          <label>Área:</label>
          <select [(ngModel)]="areaFiltro" (ngModelChange)="filtrar()">
            <option value="Todas">Todas</option>
            <option *ngFor="let a of areasDisponibles()" [value]="a">{{ a }}</option>
          </select>
        </div>

        <div class="filter-select-group">
          <label for="fecha-desde">Registro desde:</label>
          <input id="fecha-desde" type="date" [(ngModel)]="fechaDesde" (ngModelChange)="filtrar()" />
        </div>

        <div class="filter-select-group">
          <label for="fecha-hasta">Registro hasta:</label>
          <input id="fecha-hasta" type="date" [(ngModel)]="fechaHasta" (ngModelChange)="filtrar()" />
        </div>

        <button type="button" class="btn-secondary btn-refresh" (click)="cargarPostulantes()" title="Actualizar datos">
          🔄 Actualizar
        </button>
      </div>

      <!-- Notificación flash -->
      <div *ngIf="flashMessage()" class="flash-alert">
        {{ flashMessage() }}
      </div>

      <!-- Tabla de Postulantes -->
      <div class="table-container-card">
        <div *ngIf="loading()" class="table-loading">
          <div class="spinner"></div>
          <p>Cargando lista de postulantes...</p>
        </div>

        <table *ngIf="!loading()" class="postulantes-table">
          <thead>
            <tr>
              <th>DNI</th>
              <th>Postulante</th>
              <th>Puesto / Proceso</th>
              <th>Avance de Pruebas</th>
              <th>Estado General</th>
              <th>Correo y Envío</th>
              <th style="text-align: right;">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of postulantesFiltrados()">
              <td class="td-dni">
                <strong>{{ p.dni }}</strong>
              </td>
              <td class="td-nombre">
                <span class="nombre-text">{{ p.nombreCompleto }}</span>
                <span class="email-subtext">{{ p.email }}</span>
              </td>
              <td>
                <span class="puesto-text">{{ p.puesto }}</span>
                <span class="proceso-tag">{{ p.procesoId }}</span>
              </td>
              <td>
                <div class="progress-cell">
                  <span>{{ p.pruebasCompletadas }} / {{ p.totalPruebas }} listas</span>
                  <div class="mini-progress-track">
                    <div 
                      class="mini-progress-fill" 
                      [style.width.%]="p.totalPruebas > 0 ? (p.pruebasCompletadas / p.totalPruebas) * 100 : 0">
                    </div>
                  </div>
                </div>
              </td>
              <td>
                <span 
                  class="badge-status" 
                  [ngClass]="{
                    'badge-completado': p.estadoGeneral === 'Completado',
                    'badge-en-curso': p.estadoGeneral === 'En proceso',
                    'badge-pendiente': p.estadoGeneral === 'No iniciado'
                  }">
                  {{ p.estadoGeneral }}
                </span>
              </td>
              <td>
                <span class="envio-status" [class.envio-ok]="p.estadoEnvioCorreo === 'Enviado'">
                  {{ p.estadoEnvioCorreo }}
                </span>
                <span class="fecha-envio" *ngIf="p.fechaEnvioCorreo">
                  {{ p.fechaEnvioCorreo | date:'dd/MM HH:mm' }}
                </span>
              </td>
              <td class="td-actions">
                <button 
                  type="button" 
                  class="btn-action btn-reenviar" 
                  (click)="reenviarCorreo(p)"
                  [disabled]="correoEnProceso() === p.id"
                  title="Reenviar enlace de acceso">
                  ✉️ Reenviar
                </button>
                <button 
                  type="button" 
                  class="btn-action btn-reenviar" 
                  (click)="restablecerAcceso(p)"
                  [disabled]="correoEnProceso() === p.id"
                  title="Generar nueva contraseña y restablecer acceso">
                  🔑 Restablecer
                </button>
                <button 
                  type="button" 
                  class="btn-action btn-ver" 
                  (click)="verDetalle(p)"
                  title="Ver expediente y respuestas">
                  📋 Ver Detalle
                </button>
              </td>
            </tr>

            <tr *ngIf="postulantesFiltrados().length === 0">
              <td colspan="7" class="td-empty">
                No se encontraron postulantes que coincidan con la búsqueda o filtro seleccionado.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Modales -->
      <app-nuevo-postulante-modal
        *ngIf="mostrarModalNuevo()"
        (onCreado)="onPostulanteCreado($event)"
        (onCerrar)="mostrarModalNuevo.set(false)">
      </app-nuevo-postulante-modal>

      <app-detalle-postulante-modal
        *ngIf="postulanteDetalleSeleccionado()"
        [postulante]="postulanteDetalleSeleccionado()!"
        (onAsignadas)="actualizarDetalleTrasAsignar()"
        (onCerrar)="postulanteDetalleSeleccionado.set(null)">
      </app-detalle-postulante-modal>

    </div>
  `,
  styles: [`
    .rrhh-dashboard-wrapper {
      width: 100%;
      margin: 1rem 0;
    }
    .rrhh-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
      gap: 1.5rem;
      flex-wrap: wrap;
    }
    .rrhh-header-row h1 {
      font-size: 2rem;
      font-weight: 800;
      color: var(--color-text-main);
      margin-bottom: 0.25rem;
    }
    .subtitle {
      font-size: 1rem;
      color: var(--color-text-muted);
    }
    .header-action-btns {
      display: flex;
      gap: 0.75rem;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 1.25rem;
      margin-bottom: 1.75rem;
    }
    .metric-card {
      background: white;
      padding: 1.5rem;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
    }
    .metric-num {
      font-size: 2.2rem;
      font-weight: 900;
      color: var(--color-text-main);
      line-height: 1;
      margin-bottom: 0.4rem;
    }
    .metric-title {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--color-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .metric-process .metric-num { color: #0284c7; }
    .metric-completed .metric-num { color: #16a34a; }
    .metric-pending .metric-num { color: #f59e0b; }
    .filter-bar-card {
      background: white;
      padding: 1.25rem 1.5rem;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      box-shadow: var(--shadow-sm);
      display: flex;
      gap: 1.25rem;
      align-items: center;
      margin-bottom: 1.5rem;
      flex-wrap: wrap;
    }
    .search-input-group {
      flex: 1;
      min-width: 260px;
      position: relative;
      display: flex;
      align-items: center;
    }
    .search-icon {
      position: absolute;
      left: 12px;
      font-size: 0.95rem;
      opacity: 0.6;
    }
    .search-input-group input {
      width: 100%;
      padding: 0.7rem 0.85rem 0.7rem 2.4rem;
      font-size: 0.95rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      outline: none;
    }
    .search-input-group input:focus {
      border-color: var(--color-primary);
    }
    .filter-select-group {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--color-text-muted);
    }
    .filter-select-group select {
      padding: 0.7rem 1rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      font-size: 0.9rem;
      outline: none;
      background: white;
    }
    .btn-refresh {
      padding: 0.65rem 1rem;
    }
    .flash-alert {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1d4ed8;
      padding: 0.85rem 1.25rem;
      border-radius: var(--radius-sm);
      margin-bottom: 1.25rem;
      font-size: 0.95rem;
      font-weight: 500;
    }
    .table-container-card {
      background: white;
      border-radius: var(--radius-lg);
      border: 1px solid var(--color-border);
      box-shadow: var(--shadow-sm);
      overflow-x: auto;
    }
    .postulantes-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    .postulantes-table th {
      background: #f8fafc;
      padding: 1rem 1.25rem;
      font-size: 0.8rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--color-text-muted);
      border-bottom: 1px solid var(--color-border);
    }
    .postulantes-table td {
      padding: 1.1rem 1.25rem;
      border-bottom: 1px solid #f1f5f9;
      font-size: 0.92rem;
      vertical-align: middle;
    }
    .td-dni {
      font-family: monospace;
      font-size: 1rem;
    }
    .td-nombre {
      display: flex;
      flex-direction: column;
    }
    .nombre-text {
      font-weight: 700;
      color: var(--color-text-main);
    }
    .email-subtext {
      font-size: 0.82rem;
      color: var(--color-text-muted);
    }
    .puesto-text {
      font-weight: 600;
      display: block;
    }
    .proceso-tag {
      font-size: 0.75rem;
      color: var(--color-text-muted);
    }
    .progress-cell {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.82rem;
    }
    .mini-progress-track {
      background: #e2e8f0;
      height: 6px;
      border-radius: 9999px;
      width: 110px;
      overflow: hidden;
    }
    .mini-progress-fill {
      background: var(--color-primary);
      height: 100%;
    }
    .envio-status {
      font-size: 0.85rem;
      font-weight: 600;
      color: #64748b;
      display: block;
    }
    .envio-status.envio-ok {
      color: #16a34a;
    }
    .fecha-envio {
      font-size: 0.75rem;
      color: var(--color-text-muted);
    }
    .td-actions {
      text-align: right;
      white-space: nowrap;
    }
    .btn-action {
      padding: 0.45rem 0.85rem;
      font-size: 0.82rem;
      font-weight: 600;
      border-radius: var(--radius-sm);
      cursor: pointer;
      border: 1px solid var(--color-border);
      background: white;
      transition: all 0.15s ease;
      margin-left: 0.35rem;
    }
    .btn-reenviar:hover {
      background: #eff6ff;
      border-color: #93c5fd;
      color: #1d4ed8;
    }
    .btn-ver {
      background: var(--color-primary);
      color: white;
      border-color: var(--color-primary);
    }
    .btn-ver:hover {
      background: var(--color-primary-hover);
    }
    .td-empty {
      text-align: center;
      padding: 3rem;
      color: var(--color-text-muted);
      font-style: italic;
    }
    .table-loading {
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
  `]
})
export class DashboardRRHHComponent implements OnInit {
  private rrhhService = inject(RRHHService);
  private authService = inject(AuthService);
  private router = inject(Router);

  postulantes = signal<PostulanteResumenDto[]>([]);
  postulantesFiltrados = signal<PostulanteResumenDto[]>([]);
  loading = signal(true);
  flashMessage = signal<string | null>(null);
  correoEnProceso = signal<string | null>(null);

  busqueda = '';
  estadoFiltro = 'Todos';
  fuenteFiltro = 'Todas';
  areaFiltro = 'Todas';
  fechaDesde = '';
  fechaHasta = '';
  fuentesDisponibles = signal<string[]>([]);
  areasDisponibles = signal<string[]>([]);

  mostrarModalNuevo = signal(false);
  postulanteDetalleSeleccionado = signal<DetallePostulanteDto | null>(null);

  totalPostulantes = signal(0);
  totalEnProceso = signal(0);
  totalCompletados = signal(0);
  totalNoIniciados = signal(0);

  ngOnInit(): void {
    if (!this.authService.isAuthenticated() || !this.authService.isRRHH()) {
      // Si no es RRHH, redirigir a login
      this.router.navigate(['/login']);
      return;
    }
    this.cargarPostulantes();
  }

  cargarPostulantes(): void {
    this.loading.set(true);
    this.rrhhService.obtenerPostulantes().subscribe({
      next: (data) => {
        this.postulantes.set(data);
        this.fuentesDisponibles.set([...new Set(data.map(p => p.fuenteReclutamiento).filter((x): x is string => !!x))].sort());
        this.areasDisponibles.set([...new Set(data.map(p => p.areaTrabajo).filter((x): x is string => !!x))].sort());
        this.actualizarMetricas(data);
        this.filtrar();
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  private actualizarMetricas(lista: PostulanteResumenDto[]): void {
    this.totalPostulantes.set(lista.length);
    this.totalEnProceso.set(lista.filter(p => p.estadoGeneral === 'En proceso').length);
    this.totalCompletados.set(lista.filter(p => p.estadoGeneral === 'Completado').length);
    this.totalNoIniciados.set(lista.filter(p => p.estadoGeneral === 'No iniciado').length);
  }

  filtrar(): void {
    let lista = this.postulantes();

    if (this.busqueda.trim()) {
      const q = this.busqueda.toLowerCase().trim();
      lista = lista.filter(p => 
        p.dni.toLowerCase().includes(q) ||
        p.nombreCompleto.toLowerCase().includes(q) ||
        p.puesto.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
      );
    }

    if (this.estadoFiltro !== 'Todos') {
      lista = lista.filter(p => p.estadoGeneral.toLowerCase() === this.estadoFiltro.toLowerCase());
    }

    if (this.fuenteFiltro !== 'Todas') {
      lista = lista.filter(p => (p.fuenteReclutamiento ?? '') === this.fuenteFiltro);
    }

    if (this.areaFiltro !== 'Todas') {
      lista = lista.filter(p => (p.areaTrabajo ?? '') === this.areaFiltro);
    }

    if (this.fechaDesde) {
      lista = lista.filter(p => p.fechaCreacion.slice(0, 10) >= this.fechaDesde);
    }

    if (this.fechaHasta) {
      lista = lista.filter(p => p.fechaCreacion.slice(0, 10) <= this.fechaHasta);
    }

    this.postulantesFiltrados.set(lista);
  }

  abrirModalNuevo(): void {
    this.mostrarModalNuevo.set(true);
  }

  onPostulanteCreado(mensaje: string): void {
    this.mostrarModalNuevo.set(false);
    this.mostrarMensajeFlash(mensaje);
    this.cargarPostulantes();
  }

  verDetalle(p: PostulanteResumenDto): void {
    this.rrhhService.obtenerDetalle(p.id).subscribe({
      next: (detalle) => {
        this.postulanteDetalleSeleccionado.set(detalle);
      }
    });
  }

  actualizarDetalleTrasAsignar(): void {
    const actual = this.postulanteDetalleSeleccionado();
    if (!actual) return;
    this.rrhhService.obtenerDetalle(actual.id).subscribe({
      next: detalle => { this.postulanteDetalleSeleccionado.set(detalle); this.cargarPostulantes(); this.mostrarMensajeFlash('Pruebas asignadas. Si el acceso está bloqueado, restablécelo desde la lista.'); },
      error: () => this.mostrarMensajeFlash('Pruebas asignadas, pero no se pudo actualizar el expediente. Ciérralo y vuelve a abrirlo.')
    });
  }

  reenviarCorreo(p: PostulanteResumenDto): void {
    if (this.correoEnProceso()) return;
    if (!window.confirm(`¿Deseas reenviar el correo de acceso a ${p.nombreCompleto} (${p.email})?`)) return;
    this.correoEnProceso.set(p.id);
    this.rrhhService.reenviarAcceso(p.id).subscribe({
      next: (res) => {
        this.correoEnProceso.set(null);
        this.mostrarMensajeFlash(res.enviado ? `Correo enviado a ${p.email}.` : `No se pudo enviar el correo a ${p.email}.`);
        this.cargarPostulantes();
      },
      error: () => { this.correoEnProceso.set(null); this.mostrarMensajeFlash('No se pudo confirmar el envío. Revisa el estado antes de volver a intentarlo.'); }
    });
  }

  restablecerAcceso(p: PostulanteResumenDto): void {
    if (this.correoEnProceso()) return;
    if (!window.confirm(`¿Deseas restablecer el acceso de ${p.nombreCompleto} y enviar nuevas credenciales a ${p.email}? La clave y el enlace anteriores dejarán de funcionar.`)) return;
    this.correoEnProceso.set(p.id);
    this.rrhhService.restablecerAcceso(p.id).subscribe({
      next: (res) => {
        this.correoEnProceso.set(null);
        this.mostrarMensajeFlash(`Acceso restablecido para ${p.nombreCompleto}. Revisa el estado del envío a ${p.email}.`);
        this.cargarPostulantes();
      },
      error: () => { this.correoEnProceso.set(null); this.mostrarMensajeFlash('No se pudo confirmar el restablecimiento. Revisa el estado antes de volver a intentarlo.'); }
    });
  }

  exportarExcel(): void {
    const postulantes = [...this.postulantesFiltrados()];
    if (!postulantes.length) {
      this.mostrarMensajeFlash('No hay postulantes con los filtros seleccionados para exportar.');
      return;
    }
    this.rrhhService.obtenerReporteExportar().subscribe({
      next: (filas) => {
        void this.generarArchivoExcel(postulantes, filas).catch(() => this.mostrarMensajeFlash('No se pudo generar el archivo Excel.'));
      },
      error: () => this.mostrarMensajeFlash('No se pudo obtener el reporte de evaluaciones.')
    });
  }

  private async generarArchivoExcel(postulantes: PostulanteResumenDto[], filas: ReporteFilaExcelDto[]): Promise<void> {
    const excelMod = await import('exceljs') as unknown as {
      Workbook?: new () => import('exceljs').Workbook;
      default?: { Workbook?: new () => import('exceljs').Workbook };
    };
    const WorkbookCtor = excelMod.Workbook ?? excelMod.default?.Workbook;
    if (!WorkbookCtor) throw new Error('No se pudo inicializar ExcelJS.');
    const libro = new WorkbookCtor();
    libro.creator = 'HIALPESA - Recursos Humanos';
    libro.created = new Date();
    const dnis = new Set(postulantes.map(p => p.dni));
    const filasFiltradas = filas.filter(f => dnis.has(f.dni));
    const filasPorDni = new Map<string, ReporteFilaExcelDto[]>();
    for (const f of filasFiltradas) {
      const arr = filasPorDni.get(f.dni) ?? [];
      arr.push(f);
      filasPorDni.set(f.dni, arr);
    }
    const buscarRes = (dni: string, tipo: string): string =>
      filasPorDni.get(dni)?.find(x => x.tipoPrueba === tipo)?.resultado ?? 'No asignada';

    const calcEdad = (fechaNac?: string | null): string | number => {
      if (!fechaNac) return '';
      const nac = new Date(fechaNac);
      if (Number.isNaN(nac.getTime())) return '';
      const hoy = new Date();
      let edad = hoy.getFullYear() - nac.getFullYear();
      const m = hoy.getMonth() - nac.getMonth();
      if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
      return edad;
    };

    const resumen = libro.addWorksheet('Reporte General', { views: [{ state: 'frozen', ySplit: 1 }] });
    resumen.columns = [
      { header: 'FECHA DE POSTULACIÓN', key: 'fechaPost', width: 22 },
      { header: 'FUENTE DE RECLUTAMIENTO', key: 'fuente', width: 26 },
      { header: 'POSTULANTE', key: 'nombre', width: 32 },
      { header: 'DNI', key: 'dni', width: 14 },
      { header: 'FECHA DE NACIMIENTO', key: 'fechaNac', width: 21 },
      { header: 'EDAD', key: 'edad', width: 10 },
      { header: 'NÚMERO CELULAR', key: 'celular', width: 18 },
      { header: 'PUESTO APLICADO', key: 'puesto', width: 28 },
      { header: 'ÁREA', key: 'area', width: 22 },
      { header: 'STATUS', key: 'status', width: 20 },
      { header: 'COMENTARIOS', key: 'comentarios', width: 46 },
      { header: 'ENCARGADO', key: 'encargado', width: 26 }
    ];
    for (const p of postulantes) {
      const fechaBase = p.fechaInicioEvaluacion || p.fechaCreacion;
      const fechaPostStr = fechaBase ? new Date(fechaBase).toLocaleDateString('es-PE') : '';
      const fechaNacStr = p.fechaNacimiento ? new Date(p.fechaNacimiento).toLocaleDateString('es-PE') : '';
      const statusTexto = p.estadoGeneral === 'Completado'
        ? 'COMPLETÓ EVALUACIÓN'
        : p.estadoGeneral === 'En proceso'
          ? `EN EVALUACIÓN (${p.pruebasCompletadas}/${p.totalPruebas})`
          : 'NO INICIADO';
      const comentarios = p.pruebasCompletadas > 0
        ? `DISC: ${buscarRes(p.dni, 'DISC')} | I.C.: ${buscarRes(p.dni, 'InstruccionesComplejas')}`
        : 'Pendiente de rendir evaluaciones';
      resumen.addRow({
        fechaPost: fechaPostStr,
        fuente: (p.fuenteReclutamiento ?? '-').toUpperCase(),
        nombre: p.nombreCompleto.toUpperCase(),
        dni: p.dni,
        fechaNac: fechaNacStr,
        edad: calcEdad(p.fechaNacimiento),
        celular: p.celular ?? '',
        puesto: (p.puesto ?? '').toUpperCase(),
        area: (p.areaTrabajo ?? '-').toUpperCase(),
        status: statusTexto,
        comentarios,
        encargado: (p.encargado ?? 'ADMINISTRADOR RR. HH.').toUpperCase()
      });
    }
    const evaluaciones = libro.addWorksheet('Evaluaciones', { views: [{ state: 'frozen', ySplit: 1 }] });
    evaluaciones.columns = [
      { header: 'DNI', key: 'dni', width: 16 }, { header: 'Nombres', key: 'nombres', width: 24 },
      { header: 'Apellidos', key: 'apellidos', width: 24 }, { header: 'Puesto', key: 'puesto', width: 28 },
      { header: 'Proceso', key: 'proceso', width: 24 }, { header: 'Prueba', key: 'prueba', width: 38 },
      { header: 'Estado de la prueba', key: 'estado', width: 21 }, { header: 'Fecha inicio', key: 'inicio', width: 22 },
      { header: 'Fecha fin', key: 'fin', width: 22 }, { header: 'Minutos utilizados', key: 'minutos', width: 20 },
      { header: 'Condición de cierre', key: 'cierre', width: 22 }, { header: 'Resultado', key: 'resultado', width: 50 }
    ];
    for (const f of filasFiltradas) evaluaciones.addRow({ dni: f.dni, nombres: f.nombres, apellidos: f.apellidos, puesto: f.puesto, proceso: f.proceso, prueba: f.prueba, estado: f.estadoPrueba, inicio: f.fechaInicio, fin: f.fechaFin, minutos: f.minutosUtilizados, cierre: f.condicionCierre, resultado: f.resultado });

    // Hoja 3: Auditoría de Criterios DISC (trazabilidad completa contra Test_DISC (1).xlsx)
    const hojaDisc = libro.addWorksheet('Criterios DISC', { views: [{ state: 'frozen', ySplit: 1 }] });
    hojaDisc.columns = [
      { header: 'DNI', key: 'dni', width: 14 }, { header: 'Postulante', key: 'postulante', width: 28 },
      { header: 'Estado', key: 'estado', width: 15 }, { header: 'Grupos Completos', key: 'grupos', width: 18 },
      { header: 'D+', key: 'dMas', width: 8 }, { header: 'D-', key: 'dMenos', width: 8 }, { header: 'Dif D', key: 'difD', width: 9 }, { header: 'Seg D', key: 'segD', width: 9 },
      { header: 'I+', key: 'iMas', width: 8 }, { header: 'I-', key: 'iMenos', width: 8 }, { header: 'Dif I', key: 'difI', width: 9 }, { header: 'Seg I', key: 'segI', width: 9 },
      { header: 'S+', key: 'sMas', width: 8 }, { header: 'S-', key: 'sMenos', width: 8 }, { header: 'Dif S', key: 'difS', width: 9 }, { header: 'Seg S', key: 'segS', width: 9 },
      { header: 'C+', key: 'cMas', width: 8 }, { header: 'C-', key: 'cMenos', width: 8 }, { header: 'Dif C', key: 'difC', width: 9 }, { header: 'Seg C', key: 'segC', width: 9 },
      { header: 'N+', key: 'nMas', width: 8 }, { header: 'N-', key: 'nMenos', width: 8 },
      { header: 'Total MÁS', key: 'totalMas', width: 12 }, { header: 'Total MENOS', key: 'totalMenos', width: 13 },
      { header: 'Código Segmento', key: 'codigo', width: 17 }, { header: 'Patrón Clásico', key: 'patron', width: 24 },
      { header: 'Validación Criterios', key: 'validacion', width: 45 }
    ];
    for (const f of filasFiltradas.filter(x => x.tipoPrueba === 'DISC')) {
      const a = f.analisisDisc;
      hojaDisc.addRow({
        dni: f.dni,
        postulante: `${f.nombres} ${f.apellidos}`.trim(),
        estado: f.estadoPrueba,
        grupos: a ? `${a.gruposCompletos}/${a.totalGrupos}` : '0/28',
        dMas: a?.dMas ?? '', dMenos: a?.dMenos ?? '', difD: a?.difD ?? '', segD: a?.validoParaPerfil ? a.segD : '',
        iMas: a?.iMas ?? '', iMenos: a?.iMenos ?? '', difI: a?.difI ?? '', segI: a?.validoParaPerfil ? a.segI : '',
        sMas: a?.sMas ?? '', sMenos: a?.sMenos ?? '', difS: a?.difS ?? '', segS: a?.validoParaPerfil ? a.segS : '',
        cMas: a?.cMas ?? '', cMenos: a?.cMenos ?? '', difC: a?.difC ?? '', segC: a?.validoParaPerfil ? a.segC : '',
        nMas: a?.nMas ?? '', nMenos: a?.nMenos ?? '',
        totalMas: a?.totalMas ?? 0, totalMenos: a?.totalMenos ?? 0,
        codigo: a?.codigoSegmento || '-',
        patron: a ? (a.validoParaPerfil ? a.patronClasico : 'Incompleto') : 'Sin respuestas',
        validacion: a?.mensajeValidacion || 'Sin respuestas registradas'
      });
    }

    // Hoja 4: Auditoría de Criterios Instrucciones Complejas (Dr. Mariano Yela)
    const hojaIc = libro.addWorksheet('Criterios Inst. Complejas', { views: [{ state: 'frozen', ySplit: 1 }] });
    hojaIc.columns = [
      { header: 'DNI', key: 'dni', width: 14 }, { header: 'Postulante', key: 'postulante', width: 28 },
      { header: 'Estado', key: 'estado', width: 15 }, { header: 'Marcas Realizadas', key: 'marcas', width: 18 },
      { header: 'Aciertos (de 20)', key: 'aciertos', width: 16 }, { header: 'Errores', key: 'errores', width: 11 },
      { header: 'Omisiones', key: 'omisiones', width: 12 }, { header: 'Puntaje Bruto (E+O)', key: 'bruto', width: 20 },
      { header: 'Categoría Baremo', key: 'categoria', width: 24 },
      { header: 'P.S. Universitarios', key: 'psUniv', width: 19 }, { header: 'P.S. Escuela Media', key: 'psMedia', width: 19 },
      { header: 'Referencia Baremo', key: 'interp', width: 55 }
    ];
    for (const f of filasFiltradas.filter(x => x.tipoPrueba === 'InstruccionesComplejas')) {
      const a = f.analisisInstrucciones;
      hojaIc.addRow({
        dni: f.dni,
        postulante: `${f.nombres} ${f.apellidos}`.trim(),
        estado: f.estadoPrueba,
        marcas: a?.marcasRealizadas ?? 0,
        aciertos: a ? `${a.aciertos}/${a.totalEsperadas}` : '-',
        errores: a?.errores ?? '',
        omisiones: a?.omisiones ?? '',
        bruto: a?.puntajeBruto ?? '',
        categoria: a?.categoria ?? 'Sin respuestas',
        psUniv: a?.percentilUniversitarios ?? '-',
        psMedia: a?.percentilEscuelaMedia ?? '-',
        interp: a?.interpretacionBaremo ?? 'Sin respuestas registradas'
      });
    }

    // Hoja 5: Auditoría de Criterios Dominós TIG-2
    const hojaDominos = libro.addWorksheet('Criterios Dominós', { views: [{ state: 'frozen', ySplit: 1 }] });
    hojaDominos.columns = [
      { header: 'DNI', key: 'dni', width: 14 }, { header: 'Postulante', key: 'postulante', width: 28 },
      { header: 'Estado', key: 'estado', width: 15 },
      { header: 'Aciertos (de 50)', key: 'aciertos', width: 18 },
      { header: 'Incorrectos', key: 'incorrectos', width: 14 },
      { header: 'Incompletos', key: 'incompletos', width: 14 },
      { header: 'Resultado', key: 'resultado', width: 48 }
    ];
    for (const f of filasFiltradas.filter(x => x.tipoPrueba === 'DominosTIG')) {
      const a = f.analisisDominos;
      hojaDominos.addRow({
        dni: f.dni,
        postulante: `${f.nombres} ${f.apellidos}`.trim(),
        estado: f.estadoPrueba,
        aciertos: a ? `${a.aciertos}/50` : '-',
        incorrectos: a?.incorrectos ?? '',
        incompletos: a?.incompletos ?? '',
        resultado: f.resultado
      });
    }

    // Hoja 6: Auditoría de Criterios WAIS-IV (Semejanzas y Comprensión — Tabla A.1 Edad 45:0-54:11)
    const hojaWais = libro.addWorksheet('Criterios WAIS', { views: [{ state: 'frozen', ySplit: 1 }] });
    hojaWais.columns = [
      { header: 'DNI', key: 'dni', width: 14 }, { header: 'Postulante', key: 'postulante', width: 28 },
      { header: 'Subtest', key: 'subtest', width: 22 }, { header: 'Estado', key: 'estado', width: 15 },
      { header: 'Ítems Respondidos', key: 'respondidos', width: 18 },
      { header: 'Puntaje Directo (de 36)', key: 'pd', width: 22 },
      { header: 'Puntaje Escalar (1-19)', key: 'pe', width: 22 },
      { header: 'Categoría', key: 'categoria', width: 20 },
      { header: 'Baremo', key: 'baremo', width: 28 }
    ];
    for (const f of filasFiltradas.filter(x => x.tipoPrueba === 'AnalogiasWAIS' || x.tipoPrueba === 'ComprensionWAIS')) {
      const a = f.analisisWais;
      hojaWais.addRow({
        dni: f.dni,
        postulante: `${f.nombres} ${f.apellidos}`.trim(),
        subtest: a?.subtest ?? f.prueba,
        estado: f.estadoPrueba,
        respondidos: a ? `${a.itemsRespondidos}/${a.totalItems}` : '0/18',
        pd: a?.puntajeDirecto ?? '',
        pe: a?.puntajeEscalar ?? '',
        categoria: a?.categoria ?? 'Sin respuestas',
        baremo: a?.baremoEdad ?? 'Edad 45:0-54:11 (Tabla A.1)'
      });
    }

    for (const hoja of [resumen, evaluaciones, hojaDisc, hojaIc, hojaDominos, hojaWais]) {
      hoja.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: hoja.columnCount } };
      hoja.getRow(1).height = 26;
      hoja.getRow(1).eachCell(cell => { cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF173858' } }; cell.alignment = { vertical: 'middle', wrapText: true }; });
      hoja.eachRow((row, number) => { if (number > 1) { row.alignment = { vertical: 'middle', wrapText: true }; if (number % 2 === 0) row.eachCell(cell => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; }); } });
    }
    const contenido = await libro.xlsx.writeBuffer();
    const blob = new Blob([contenido], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Reporte_Evaluaciones_HIALPESA_${new Date().toISOString().slice(0, 10)}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  private mostrarMensajeFlash(msg: string): void {
    this.flashMessage.set(msg);
    setTimeout(() => {
      this.flashMessage.set(null);
    }, 4500);
  }
}

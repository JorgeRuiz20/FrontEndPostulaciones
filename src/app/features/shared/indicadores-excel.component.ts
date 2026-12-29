import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAX_FILAS_POR_PAGINA } from '../../core/utils/listado.utils';
import { EspacioIndicador, IndicadoresCacheService } from '../../core/services/indicadores-cache.service';

type TipoMetrica = 'conteo' | 'suma' | 'promedio';
type TipoGrafico = 'barras-h' | 'barras-v' | 'dona';
type PaginaRrhh = 'ejecutivo' | 'rotacion' | 'demografia' | 'datos' | 'libre';
type ColOrdenMatriz = 'area' | 'activos' | 'ceses' | 'rotacion' | 'rotTemprana' | 'antiguedad' | 'edad' | 'pctF';

interface ColumnaInfo {
  nombre: string;
  esNumerica: boolean;
  valoresUnicos: number;
}

interface TarjetaIndicador {
  id: number;
  titulo: string;
  grupoCol: string;
  metrica: TipoMetrica;
  valorCol: string;
  tipoGrafico: TipoGrafico;
  topN: number;
}

interface PuntoIndicador {
  label: string;
  valor: number;
  pct: number;
  pctMax: number;
  color: string;
}

interface FilaRrhh {
  planilla: string;
  codigo: string;
  trabajador: string;
  dni: string;
  estado: 'ACTIVO' | 'CESADO' | 'NO_INICIO' | 'OTRO';
  estadoTexto: string;
  fechaIngreso: Date | null;
  fechaCese: Date | null;
  cargo: string;
  area: string;
  unidadNegocio: string;
  discapacitado: boolean;
  sindicalizado: boolean;
  sexo: 'M' | 'F' | 'OTRO';
  nivelEducativo: string;
  edad: number | null;
  distrito: string;
}

interface PuntoMensual {
  mes: number;
  etiqueta: string;
  ingresos: number;
  ceses: number;
  pctIng: number;
  pctCes: number;
  tasaRot: number;
}

interface FilaMatrizArea {
  area: string;
  activos: number;
  ceses: number;
  rotacion: number;
  rotTemprana: number;
  antiguedad: number;
  edad: number;
  pctF: number;
  pctDisc: number;
  riesgo: 'bajo' | 'medio' | 'alto';
}

interface FilaPiramide {
  rango: string;
  fCount: number;
  mCount: number;
  fPct: number;
  mPct: number;
}

const PALETA = [
  '#163b68', '#F58426', '#0ea5e9', '#10b981', '#6366f1',
  '#f59e0b', '#0d9488', '#e11d48', '#475569', '#8b5cf6'
];

const TREEMAP_PALETA = [
  '#163b68', '#1e4b82', '#265c9d', '#2f6db8', '#3e7cc6',
  '#568dcf', '#d96b12', '#F58426', '#f79c4b', '#64748b'
];

const MESES = [
  { num: 1, label: 'Enero', corto: 'Ene' },
  { num: 2, label: 'Febrero', corto: 'Feb' },
  { num: 3, label: 'Marzo', corto: 'Mar' },
  { num: 4, label: 'Abril', corto: 'Abr' },
  { num: 5, label: 'Mayo', corto: 'May' },
  { num: 6, label: 'Junio', corto: 'Jun' },
  { num: 7, label: 'Julio', corto: 'Jul' },
  { num: 8, label: 'Agosto', corto: 'Ago' },
  { num: 9, label: 'Septiembre', corto: 'Sep' },
  { num: 10, label: 'Octubre', corto: 'Oct' },
  { num: 11, label: 'Noviembre', corto: 'Nov' },
  { num: 12, label: 'Diciembre', corto: 'Dic' }
];

const CATALOGO_INDICADORES_RRHH = [
  { n: 1, grupo: 'A', nombre: 'Dotación de personal', formula: 'Total de trabajadores activos al cierre del periodo.', decision: 'Dimensionar necesidades reales por área, puesto y unidad.', estado: 'disponible' },
  { n: 2, grupo: 'A', nombre: 'Índice de rotación', formula: '(N.º de ceses / Promedio de trabajadores) × 100.', decision: 'Detectar áreas con fuga de talento y activar planes de retención.', estado: 'disponible' },
  { n: 3, grupo: 'A', nombre: 'Índice de cobertura de vacantes', formula: '(Vacantes cubiertas / Vacantes requeridas) × 100.', decision: 'Medir capacidad de respuesta de selección.', estado: 'pendiente' },
  { n: 4, grupo: 'A', nombre: 'Tiempo promedio de cobertura', formula: 'Total de días de cobertura / Vacantes cubiertas.', decision: 'Identificar posiciones críticas y optimizar contratación.', estado: 'pendiente' },
  { n: 5, grupo: 'D', nombre: 'Índice de legajos completos', formula: '(Legajos completos / Total activos) × 100.', decision: 'Reducir riesgos laborales y de auditoría (BASC).', estado: 'pendiente' },
  { n: 6, grupo: 'D', nombre: 'Índice de contratos vigentes', formula: '(Contratos vigentes / Sujetos a modalidad) × 100.', decision: 'Anticipar renovaciones y evitar contingencias.', estado: 'pendiente' },
  { n: 7, grupo: 'E', nombre: 'Tiempo de atención de requerimientos', formula: 'Tiempo total de atención / Solicitudes atendidas.', decision: 'Balancear carga operativa de Administración de Personal.', estado: 'pendiente' },
  { n: 8, grupo: 'F', nombre: 'Cumplimiento de inducción', formula: '(Completaron inducción / Total ingresos) × 100.', decision: 'Asegurar integración temprana del nuevo ingreso.', estado: 'pendiente' },
  { n: 9, grupo: 'F', nombre: 'Índice de inducciones pendientes', formula: '(Inducciones pendientes / Total ingresos) × 100.', decision: 'Priorizar cierres de onboarding pendientes.', estado: 'pendiente' },
  { n: 10, grupo: 'F', nombre: 'Rotación temprana (< 90 días)', formula: '(Ceses antes de 90 días / Total ingresos) × 100.', decision: 'Evaluar calidad de selección e inducción inicial.', estado: 'disponible' }
];

@Component({
  selector: 'app-indicadores-excel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pa-shell fade-in">
      @if (!archivoCargado()) {
        <!-- ESTADO VACÍO: ZONA DE CARGA PROFESIONAL -->
        <div
          class="upload-dropzone"
          [class.dragging]="arrastrando()"
          (dragover)="onDragOver($event)"
          (dragleave)="arrastrando.set(false)"
          (drop)="onDrop($event)"
        >
          <div class="upload-icon-wrap" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M4 17v1a2 2 0 002 2h12a2 2 0 002-2v-1" />
            </svg>
          </div>
          <h2>People Analytics &amp; Indicadores RR. HH.</h2>
          <p class="upload-desc">
            Carga tu archivo <strong>ACTIVOS / CESADOS (.xlsx, .csv, .tsv, .txt)</strong> para abrir el tablero
            ejecutivo multipágina (Resumen Ejecutivo, Rotación y Retención, Demografía &amp; DEI, y Matriz A–F).
            Todo se procesa de forma temporal y privada en tu navegador.
          </p>
          <label class="btn-primary upload-btn">
            <span>Seleccionar archivo Excel / CSV</span>
            <input type="file" accept=".xlsx,.csv,.tsv,.txt" (change)="onFileSelected($event)" hidden />
          </label>
          <div class="upload-formats">
            <span class="fmt-pill">.XLSX</span>
            <span class="fmt-pill">.CSV</span>
            <span class="fmt-pill">.TSV</span>
            <span class="fmt-pill">.TXT</span>
          </div>
          @if (cargando()) { <p class="upload-status">Analizando estructura y fechas...</p> }
          @if (errorMsg()) { <div class="ind-error" role="alert">{{ errorMsg() }}</div> }
        </div>
      } @else {
        <!-- BARRA DE ESPACIOS / PESTAÑAS DE INDICADORES EN CACHÉ -->
        <section class="espacios-strip" aria-label="Indicadores guardados en caché local">
          <div class="espacios-list">
            @for (esp of espacios(); track esp.id) {
              <div class="esp-tab" [class.esp-active]="esp.id === cacheActivoId()" (click)="seleccionarEspacio(esp)">
                <span class="esp-dot" [class.esp-rrhh]="esp.esRrhh"></span>
                <div class="esp-meta">
                  <strong [title]="esp.titulo">{{ esp.titulo }}</strong>
                  <small>{{ esp.totalFilas | number:'1.0-0' }} filas · {{ esp.esRrhh ? 'People Analytics' : 'Libre' }}</small>
                </div>
                <button
                  type="button"
                  class="esp-close"
                  (click)="eliminarEspacio(esp.id, $event)"
                  title="Quitar este indicador de la caché"
                  aria-label="Quitar indicador"
                >✕</button>
              </div>
            }
          </div>
          <div class="espacios-actions">
            <label class="btn-esp-add" title="Cargar otro Excel/CSV en una pestaña nueva sin borrar los anteriores">
              <span>+ Cargar otro Excel</span>
              <input type="file" accept=".xlsx,.csv,.tsv,.txt" (change)="onNuevoArchivoSelected($event)" hidden />
            </label>
            @if (espacios().length > 1) {
              <button type="button" class="btn-esp-clear" (click)="vaciarCache()" title="Borrar todos los archivos guardados en caché">
                Vaciar caché
              </button>
            }
          </div>
        </section>

        <!-- HEADER DE ARCHIVO + ACCIONES -->
        <header class="pa-topbar">
          <div class="pa-file-meta">
            <span class="pa-status-dot"></span>
            <div>
              <div class="pa-file-title">
                <strong>{{ nombreArchivo() }}</strong>
                <span class="pa-chip" [class.pa-chip-blue]="esDatasetRrhh()">
                  {{ esDatasetRrhh() ? 'Hialpesa People Analytics' : 'Dataset libre' }}
                </span>
                <span class="pa-cache-badge" title="Guardado en caché local del navegador (IndexedDB)">Caché local</span>
              </div>
              <small>
                {{ filasRaw().length | number:'1.0-0' }} registros cargados · {{ columnas().length }} columnas
                @if (periodoDetectado(); as per) { · Corte detectado: <strong>{{ per }}</strong> }
              </small>
            </div>
          </div>

          <div class="pa-top-actions">
            @if (hojasDisponibles().length > 1) {
              <select class="pa-mini-select" aria-label="Hoja" [ngModel]="hojaActiva()" (ngModelChange)="cambiarHoja($event)">
                @for (h of hojasDisponibles(); track h) { <option [value]="h">{{ h }}</option> }
              </select>
            }
            <label class="btn-secondary btn-sm file-replace-btn">
              Reemplazar archivo
              <input type="file" accept=".xlsx,.csv,.tsv,.txt" (change)="onFileSelected($event)" hidden />
            </label>
            <button type="button" class="btn-secondary btn-sm" (click)="exportarResumenExcel()">Exportar Excel</button>
            @if (pagina() === 'libre') {
              <button type="button" class="btn-primary btn-sm" (click)="agregarTarjeta()">+ Indicador</button>
            }
            <button type="button" class="btn-clear btn-sm" (click)="limpiarDatos()">Cerrar pestaña</button>
          </div>
        </header>

        <!-- NAVEGACIÓN MULTIPÁGINA (ESTILO POWER BI) -->
        @if (esDatasetRrhh()) {
          <nav class="pa-tabs" role="tablist" aria-label="Páginas del tablero de indicadores">
            <button type="button" role="tab" class="pa-tab" [class.active]="pagina() === 'ejecutivo'" (click)="pagina.set('ejecutivo')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
              <span>Resumen Ejecutivo</span>
            </button>
            <button type="button" role="tab" class="pa-tab" [class.active]="pagina() === 'rotacion'" (click)="pagina.set('rotacion')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>
              <span>Rotación y Retención</span>
            </button>
            <button type="button" role="tab" class="pa-tab" [class.active]="pagina() === 'demografia'" (click)="pagina.set('demografia')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9"/></svg>
              <span>Demografía &amp; DEI</span>
            </button>
            <button type="button" role="tab" class="pa-tab" [class.active]="pagina() === 'datos'" (click)="pagina.set('datos')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 6h16M4 12h16M4 18h10"/></svg>
              <span>Matriz A–F y Datos</span>
            </button>
            <button type="button" role="tab" class="pa-tab" [class.active]="pagina() === 'libre'" (click)="pagina.set('libre')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 5v14M5 12h14"/></svg>
              <span>Constructor Libre</span>
            </button>
          </nav>

          <!-- BARRA GLOBAL DE FILTROS (SLICERS) -->
          @if (pagina() !== 'libre') {
            <section class="pa-slicers" aria-label="Filtros globales">
              <div class="slicer">
                <label for="s-anio">Año</label>
                <select id="s-anio" [ngModel]="filtroAnio()" (ngModelChange)="filtroAnio.set($event); paginaTabla.set(1)">
                  <option value="">Todos</option>
                  @for (a of aniosDisponibles(); track a) { <option [value]="a">{{ a }}</option> }
                </select>
              </div>
              <div class="slicer">
                <label for="s-mes">Mes ({{ filtrosMeses().length > 1 ? filtrosMeses().length + ' sel.' : (filtrosMeses().length === 1 ? '1 sel.' : 'Todos') }})</label>
                <select id="s-mes" [ngModel]="filtroMesSelectValor()" (ngModelChange)="onCambioMesSelect($event)">
                  <option value="">Todos</option>
                  @if (filtrosMeses().length > 1) {
                    <option value="__multi__" disabled>{{ filtrosMeses().length }} meses seleccionados</option>
                  }
                  @for (m of meses; track m.num) { <option [value]="m.num">{{ m.label }}</option> }
                </select>
              </div>
              <div class="slicer">
                <label for="s-area">Área</label>
                <select id="s-area" [ngModel]="filtroArea()" (ngModelChange)="onCambioAreaRrhh($event)">
                  <option value="">Todas las áreas</option>
                  @for (a of areasDisponibles(); track a) { <option [value]="a">{{ a }}</option> }
                </select>
              </div>
              <div class="slicer">
                <label for="s-puesto">Puesto / Cargo</label>
                <select id="s-puesto" [ngModel]="filtroPuesto()" (ngModelChange)="filtroPuesto.set($event); paginaTabla.set(1)">
                  <option value="">Todos los puestos</option>
                  @for (p of puestosDisponibles(); track p) { <option [value]="p">{{ p }}</option> }
                </select>
              </div>
              <div class="slicer">
                <label for="s-planilla">Planilla</label>
                <select id="s-planilla" [ngModel]="filtroPlanilla()" (ngModelChange)="filtroPlanilla.set($event); paginaTabla.set(1)">
                  <option value="">Todas</option>
                  @for (pl of planillasDisponibles(); track pl) { <option [value]="pl">{{ pl }}</option> }
                </select>
              </div>
              <button type="button" class="slicer-reset" (click)="limpiarFiltrosRrhh()" [disabled]="!hayFiltrosActivos()">
                Limpiar filtros
              </button>
            </section>

            @if (hayFiltrosActivos()) {
              <div class="active-chips" role="status">
                <span class="chips-lbl">Filtros activos:</span>
                @if (filtroAnio()) { <button type="button" class="f-chip" (click)="filtroAnio.set('')">Año: {{ filtroAnio() }} ✕</button> }
                @for (mesNum of filtrosMeses(); track mesNum) {
                  <button type="button" class="f-chip" (click)="toggleMes(mesNum)">Mes: {{ nombreMes(mesNum) }} ✕</button>
                }
                @if (filtroArea()) { <button type="button" class="f-chip" (click)="onCambioAreaRrhh('')">Área: {{ filtroArea() }} ✕</button> }
                @if (filtroPuesto()) { <button type="button" class="f-chip" (click)="filtroPuesto.set('')">Puesto: {{ filtroPuesto() }} ✕</button> }
                @if (filtroPlanilla()) { <button type="button" class="f-chip" (click)="filtroPlanilla.set('')">Planilla: {{ filtroPlanilla() }} ✕</button> }
                <span class="chips-tip">Tip: haz clic en cualquier área o mes de los gráficos para filtrar cruzado.</span>
              </div>
            }
          }
        }

        @if (errorMsg()) { <div class="ind-error" role="alert">{{ errorMsg() }}</div> }

        <!-- =============================================================== -->
        <!-- PÁGINA 1: RESUMEN EJECUTIVO (ESTILO POWER BI PEOPLE ANALYTICS)  -->
        <!-- =============================================================== -->
        @if (esDatasetRrhh() && pagina() === 'ejecutivo') {
          @if (kpisRrhh(); as k) {
            <!-- Fila Superior KPI Scorecards con tarjeta pictográfica de Género -->
            <div class="exec-kpi-row">
              <div class="kpi-gender-card">
                <div class="g-pair">
                  <div class="g-col">
                    <svg class="g-ico g-f" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="4"/><path d="M5 21v-1a7 7 0 0 1 14 0v1"/></svg>
                    <strong>{{ k.pctF | number:'1.1-1' }}%</strong>
                    <small>{{ k.fCount }} Muj.</small>
                  </div>
                  <div class="g-sep"></div>
                  <div class="g-col">
                    <svg class="g-ico g-m" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="4"/><path d="M5 21v-1a7 7 0 0 1 14 0v1"/></svg>
                    <strong>{{ k.pctM | number:'1.1-1' }}%</strong>
                    <small>{{ k.mCount }} Hom.</small>
                  </div>
                </div>
                <span class="g-foot">Distribución por género (activos)</span>
              </div>

              <div class="exec-kpi">
                <span class="ek-lbl">Dotación Activa</span>
                <div class="ek-val-row">
                  <strong class="ek-num">{{ k.activos | number:'1.0-0' }}</strong>
                  <span class="ek-pill" [class.pill-pos]="k.neto >= 0" [class.pill-neg]="k.neto < 0">
                    {{ k.neto >= 0 ? '+' : '' }}{{ k.neto }} neto
                  </span>
                </div>
                <small>{{ k.ingresosPeriodo }} ingresos · {{ k.cesesPeriodo }} ceses@if (k.noInicio > 0) { · {{ k.noInicio }} no inició }</small>
              </div>

              <div class="exec-kpi">
                <span class="ek-lbl">Índice de Rotación</span>
                <div class="ek-val-row">
                  <strong class="ek-num">{{ k.indiceRotacion | number:'1.1-1' }}%</strong>
                  <span class="ek-pill" [ngClass]="k.nivelRotacion === 'alta' ? 'pill-neg' : (k.nivelRotacion === 'media' ? 'pill-warn' : 'pill-pos')">
                    {{ k.nivelRotacion === 'alta' ? 'Alta' : (k.nivelRotacion === 'media' ? 'Moderada' : 'Controlada') }}
                  </span>
                </div>
                <small>
                  ({{ k.cesesPeriodo }} / {{ k.promedioTrabajadores | number:'1.0-0' }} prom.) × 100
                  @if (k.mesesPeriodo > 1) { · ~{{ k.rotacionMensualProm | number:'1.1-1' }}%/mes }
                </small>
              </div>

              <div class="exec-kpi">
                <span class="ek-lbl">Antigüedad Promedio</span>
                <div class="ek-val-row">
                  <strong class="ek-num">{{ k.antiguedadPromedio | number:'1.1-1' }}</strong>
                  <span class="ek-unit">años</span>
                </div>
                <small>Permanencia del personal activo</small>
              </div>

              <div class="exec-kpi">
                <span class="ek-lbl">Edad Promedio</span>
                <div class="ek-val-row">
                  <strong class="ek-num">{{ k.edadPromedio > 0 ? (k.edadPromedio | number:'1.1-1') : '—' }}</strong>
                  <span class="ek-unit">años</span>
                </div>
                <small>Rotación temprana: {{ k.rotacionTemprana | number:'1.1-1' }}%</small>
              </div>
            </div>
          }

          <!-- Fila Visual Principal: Combo Mensual + Treemap de Áreas -->
          <div class="exec-mid-grid">
            <section class="pa-card">
              <div class="pa-card-head">
                <div>
                  <h3>Evolución Mensual: Ingresos, Ceses y Tasa de Rotación</h3>
                  <small>Haz clic en uno o varios meses para combinar y filtrar todo el tablero ({{ filtroAnio() || 'Histórico' }})</small>
                </div>
                <div class="legend-inline">
                  <span><i class="dot dot-navy"></i>Ingresos</span>
                  <span><i class="dot dot-orange"></i>Ceses</span>
                </div>
              </div>
              <div class="combo-wrap">
                @for (m of serieMensual(); track m.mes) {
                  <button
                    type="button"
                    class="combo-col"
                    [class.selected]="filtrosMeses().includes(m.mes)"
                    [class.dimmed]="filtrosMeses().length > 0 && !filtrosMeses().includes(m.mes)"
                    (click)="toggleMes(m.mes)"
                    [title]="m.etiqueta + ': ' + m.ingresos + ' ingresos · ' + m.ceses + ' ceses · Rotación ' + m.tasaRot.toFixed(1) + '%'"
                  >
                    <span class="combo-rate">{{ m.tasaRot > 0 ? (m.tasaRot | number:'1.1-1') + '%' : '' }}</span>
                    <div class="combo-tracks">
                      <div class="c-bar c-ing" [style.height.%]="m.pctIng">
                        @if (m.ingresos > 0) { <span>{{ m.ingresos }}</span> }
                      </div>
                      <div class="c-bar c-ces" [style.height.%]="m.pctCes">
                        @if (m.ceses > 0) { <span>{{ m.ceses }}</span> }
                      </div>
                    </div>
                    <span class="combo-lbl">{{ m.etiqueta }}</span>
                  </button>
                }
              </div>
            </section>

            <!-- Treemap proporcional de Áreas (clic para cross-filter) -->
            <section class="pa-card">
              <div class="pa-card-head">
                <div>
                  <h3>Mapa de Dotación por Área (Top 10)</h3>
                  <small>Tamaño proporcional al headcount · clic para filtrar</small>
                </div>
              </div>
              <div class="treemap-grid">
                @for (tile of treemapAreas(); track tile.label) {
                  <button
                    type="button"
                    class="tm-tile"
                    [class.tm-active]="filtroArea() === tile.label"
                    [style.background]="tile.color"
                    [style.gridColumn]="'span ' + tile.span"
                    (click)="toggleArea(tile.label)"
                    [title]="tile.label + ': ' + tile.valor + ' activos (' + tile.pct + '%)'"
                  >
                    <span class="tm-name">{{ tile.label }}</span>
                    <span class="tm-val">{{ tile.valor }} <small>({{ tile.pct }}%)</small></span>
                  </button>
                } @empty {
                  <p class="empty-muted">Sin datos activos para este filtro.</p>
                }
              </div>
            </section>
          </div>

          <!-- Matriz Ejecutiva por Área (inspirada en el Power BI de referencia) -->
          <section class="pa-card">
            <div class="pa-card-head">
              <div>
                <h3>Análisis de Indicadores por Área</h3>
                <small>Haz clic en un encabezado para ordenar · clic en una fila para filtrar esa área</small>
              </div>
              <div class="pa-head-right">
                <input
                  type="text"
                  class="pa-search-inline"
                  [ngModel]="busquedaArea()"
                  (ngModelChange)="busquedaArea.set($event)"
                  placeholder="Buscar área..."
                  data-no-uppercase
                />
                <span class="pa-count-pill">{{ matrizAreasFiltradas().length }} áreas</span>
              </div>
            </div>
            <div class="table-scroll matrix-scroll scroll-slim-h">
              <table class="pa-matrix">
                <thead>
                  <tr>
                    <th (click)="ordenarMatriz('area')" class="sortable">Área {{ iconoOrden('area') }}</th>
                    <th (click)="ordenarMatriz('activos')" class="sortable num">Activos {{ iconoOrden('activos') }}</th>
                    <th (click)="ordenarMatriz('ceses')" class="sortable num">Ceses {{ iconoOrden('ceses') }}</th>
                    <th (click)="ordenarMatriz('rotacion')" class="sortable num">% Rotación {{ iconoOrden('rotacion') }}</th>
                    <th (click)="ordenarMatriz('rotTemprana')" class="sortable num">Rot. &lt;90d {{ iconoOrden('rotTemprana') }}</th>
                    <th (click)="ordenarMatriz('antiguedad')" class="sortable num">Antigüedad {{ iconoOrden('antiguedad') }}</th>
                    <th (click)="ordenarMatriz('edad')" class="sortable num">Edad Prom. {{ iconoOrden('edad') }}</th>
                    <th (click)="ordenarMatriz('pctF')" class="sortable num">% Mujeres {{ iconoOrden('pctF') }}</th>
                    <th class="center-txt">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of matrizAreasFiltradas(); track row.area) {
                    <tr [class.row-selected]="filtroArea() === row.area" (click)="toggleArea(row.area)">
                      <td><strong>{{ row.area }}</strong></td>
                      <td class="num">
                        <div class="cell-bar-wrap">
                          <span class="cell-bar" [style.width.%]="(row.activos / maxActivosMatriz()) * 100"></span>
                          <span class="cell-num">{{ row.activos }}</span>
                        </div>
                      </td>
                      <td class="num">{{ row.ceses }}</td>
                      <td class="num"><strong>{{ row.rotacion | number:'1.1-1' }}%</strong></td>
                      <td class="num">{{ row.rotTemprana | number:'1.1-1' }}%</td>
                      <td class="num">{{ row.antiguedad | number:'1.1-1' }} años</td>
                      <td class="num">{{ row.edad > 0 ? (row.edad | number:'1.0-0') : '—' }}</td>
                      <td class="num">{{ row.pctF | number:'1.0-0' }}%</td>
                      <td class="center-txt">
                        <span class="risk-pill" [ngClass]="'risk-' + row.riesgo">
                          {{ row.riesgo === 'alto' ? 'Atención' : (row.riesgo === 'medio' ? 'Moderado' : 'Estable') }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        <!-- =============================================================== -->
        <!-- PÁGINA 2: ROTACIÓN Y RETENCIÓN                                  -->
        <!-- =============================================================== -->
        @if (esDatasetRrhh() && pagina() === 'rotacion') {
          @if (kpisRrhh(); as k) {
            <div class="sub-kpi-row">
              <div class="sub-kpi accent-red"><span>Ceses del periodo</span><strong>{{ k.cesesPeriodo }}</strong><small>Bajas registradas en el filtro</small></div>
              <div class="sub-kpi accent-orange"><span>Índice de rotación</span><strong>{{ k.indiceRotacion | number:'1.1-1' }}%</strong><small>Fórmula estándar RR. HH.</small></div>
              <div class="sub-kpi accent-navy"><span>Rotación temprana (&lt;90d)</span><strong>{{ k.rotacionTemprana | number:'1.1-1' }}%</strong><small>{{ k.cesesTempranos }} de {{ k.ingresosPeriodo }} ingresos</small></div>
              <div class="sub-kpi accent-slate"><span>No inició R.L.</span><strong>{{ k.noInicio }}</strong><small>Altas que no iniciaron vínculo</small></div>
            </div>
          }

          <div class="rot-grid">
            <section class="pa-card">
              <div class="pa-card-head">
                <div>
                  <h3>Deserción por Antigüedad (Tenure)</h3>
                  <small>¿Se van al inicio (onboarding) o tras años de permanencia?</small>
                </div>
              </div>
              <div class="ind-bars-h">
                @for (pt of distCesesAntiguedad(); track pt.label) {
                  <div class="ind-bar-row">
                    <div class="ind-bar-meta">
                      <span class="ind-bar-lbl">{{ pt.label }}</span>
                      <span class="ind-bar-val">{{ pt.valor }} ceses ({{ pt.pct }}%)</span>
                    </div>
                    <div class="ind-bar-track">
                      <div class="ind-bar-fill" [style.width.%]="pt.pctMax" [style.background]="pt.color"></div>
                    </div>
                  </div>
                }
              </div>
            </section>

            <section class="pa-card">
              <div class="pa-card-head">
                <div>
                  <h3>Principales Puestos con Ceses</h3>
                  <small>Cargos con mayor salida en el periodo</small>
                </div>
              </div>
              <div class="ind-bars-h scroll-slim">
                @for (pt of distCesesPuesto(); track pt.label) {
                  <div class="ind-bar-row">
                    <div class="ind-bar-meta">
                      <span class="ind-bar-lbl" [title]="pt.label">{{ pt.label }}</span>
                      <span class="ind-bar-val">{{ pt.valor }} ({{ pt.pct }}%)</span>
                    </div>
                    <div class="ind-bar-track">
                      <div class="ind-bar-fill" [style.width.%]="pt.pctMax" style="background: #dc2626;"></div>
                    </div>
                  </div>
                } @empty {
                  <p class="empty-muted">Sin ceses con los filtros actuales.</p>
                }
              </div>
            </section>
          </div>

          <!-- Heatmap Área × Mes de Ceses -->
          <section class="pa-card">
            <div class="pa-card-head">
              <div>
                <h3>Mapa de Calor de Ceses (Área × Mes)</h3>
                <small>Top 10 áreas con más bajas · tonos más intensos indican picos de rotación</small>
              </div>
            </div>
            <div class="table-scroll">
              <table class="heatmap-tbl">
                <thead>
                  <tr>
                    <th>Área</th>
                    @for (m of meses; track m.num) { <th class="center-txt">{{ m.corto }}</th> }
                    <th class="center-txt">Total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (hm of heatmapCeses(); track hm.area) {
                    <tr>
                      <td class="hm-area"><strong>{{ hm.area }}</strong></td>
                      @for (val of hm.meses; track $index) {
                        <td
                          class="hm-cell"
                          [style.background]="colorHeatmap(val, maxHeatmap())"
                          [style.color]="val / maxHeatmap() > 0.55 ? '#fff' : '#1e293b'"
                          [title]="hm.area + ' - ' + meses[$index].label + ': ' + val + ' ceses'"
                        >
                          {{ val > 0 ? val : '·' }}
                        </td>
                      }
                      <td class="hm-total">{{ hm.total }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="14" class="empty-muted center-txt">Sin ceses registrados en este periodo.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        <!-- =============================================================== -->
        <!-- PÁGINA 3: DEMOGRAFÍA & DEI                                      -->
        <!-- =============================================================== -->
        @if (esDatasetRrhh() && pagina() === 'demografia') {
          @if (kpisRrhh(); as k) {
            <div class="sub-kpi-row">
              <div class="sub-kpi accent-navy"><span>Edad promedio</span><strong>{{ k.edadPromedio > 0 ? (k.edadPromedio | number:'1.1-1') + ' años' : '—' }}</strong><small>Activos con fecha registrada</small></div>
              <div class="sub-kpi accent-pink"><span>Participación femenina</span><strong>{{ k.pctF | number:'1.1-1' }}%</strong><small>{{ k.fCount }} mujeres activas</small></div>
              <div class="sub-kpi accent-teal"><span>Cuota discapacidad</span><strong>{{ k.pctDiscapacitados | number:'1.2-2' }}%</strong><small>{{ k.discapacitados }} activos (meta legal 3%)</small></div>
              <div class="sub-kpi accent-orange"><span>Personal sindicalizado</span><strong>{{ k.pctSindicalizados | number:'1.1-1' }}%</strong><small>{{ k.sindicalizados }} de {{ k.activos }} activos</small></div>
            </div>
          }

          <div class="dei-grid">
            <!-- Pirámide Edad × Género -->
            <section class="pa-card">
              <div class="pa-card-head">
                <div>
                  <h3>Pirámide de Edad por Género</h3>
                  <small>Comparativo directo Mujer (izquierda) vs Hombre (derecha)</small>
                </div>
                <div class="legend-inline">
                  <span><i class="dot dot-pink"></i>Mujer (F)</span>
                  <span><i class="dot dot-navy"></i>Hombre (M)</span>
                </div>
              </div>
              <div class="pyramid-wrap">
                @for (p of piramideEdadGenero(); track p.rango) {
                  <div class="pyr-row">
                    <div class="pyr-side pyr-left">
                      <span class="pyr-cnt">{{ p.fCount }}</span>
                      <div class="pyr-bar-f" [style.width.%]="p.fPct"></div>
                    </div>
                    <span class="pyr-lbl">{{ p.rango }}</span>
                    <div class="pyr-side pyr-right">
                      <div class="pyr-bar-m" [style.width.%]="p.mPct"></div>
                      <span class="pyr-cnt">{{ p.mCount }}</span>
                    </div>
                  </div>
                }
              </div>
            </section>

            <!-- Unidad de Negocio (Dona) -->
            <section class="pa-card">
              <div class="pa-card-head">
                <div>
                  <h3>Dotación por Unidad de Negocio</h3>
                  <small>Distribución organizacional de activos</small>
                </div>
              </div>
              <div class="ind-donut-wrap">
                <svg viewBox="0 0 140 140" class="ind-donut-svg" aria-label="Unidades de negocio">
                  <circle cx="70" cy="70" r="52" fill="none" stroke="#f1f5f9" stroke-width="20" />
                  @for (seg of calcularDonut(distUnidades()); track seg.label) {
                    <circle cx="70" cy="70" r="52" fill="none" [attr.stroke]="seg.color" stroke-width="20" [attr.stroke-dasharray]="seg.dashArray" [attr.stroke-dashoffset]="seg.dashOffset" transform="rotate(-90 70 70)" />
                  }
                  <text x="70" y="67" text-anchor="middle" class="donut-num">{{ kpisRrhh().activos }}</text>
                  <text x="70" y="83" text-anchor="middle" class="donut-lbl">Activos</text>
                </svg>
                <div class="ind-donut-legend scroll-slim">
                  @for (pt of distUnidades(); track pt.label) {
                    <div class="leg-row">
                      <span class="leg-dot" [style.background]="pt.color"></span>
                      <span class="leg-name" [title]="pt.label">{{ pt.label }}</span>
                      <strong class="leg-val">{{ pt.valor }} ({{ pt.pct }}%)</strong>
                    </div>
                  }
                </div>
              </div>
            </section>

            <!-- Nivel Educativo -->
            <section class="pa-card">
              <div class="pa-card-head">
                <div>
                  <h3>Nivel Educativo</h3>
                  <small>Formación de los trabajadores activos</small>
                </div>
              </div>
              <div class="ind-bars-h scroll-slim">
                @for (pt of distEducacion(); track pt.label) {
                  <div class="ind-bar-row">
                    <div class="ind-bar-meta">
                      <span class="ind-bar-lbl" [title]="pt.label">{{ pt.label }}</span>
                      <span class="ind-bar-val">{{ pt.valor }} ({{ pt.pct }}%)</span>
                    </div>
                    <div class="ind-bar-track">
                      <div class="ind-bar-fill" [style.width.%]="pt.pctMax" style="background: #163b68;"></div>
                    </div>
                  </div>
                }
              </div>
            </section>

            <!-- Planilla / Top 5 Distritos -->
            <section class="pa-card">
              <div class="pa-card-head">
                <div>
                  <h3>{{ tieneDistritos() ? 'Top 5 Distritos' : 'Dotación por Planilla' }}</h3>
                  <small>{{ tieneDistritos() ? 'Residencia de activos' : 'Distribución por régimen de planilla' }}</small>
                </div>
              </div>
              <div class="ind-bars-h scroll-slim">
                @for (pt of (tieneDistritos() ? distDistritos() : distPlanillas()); track pt.label) {
                  <div class="ind-bar-row">
                    <div class="ind-bar-meta">
                      <span class="ind-bar-lbl" [title]="pt.label">{{ pt.label }}</span>
                      <span class="ind-bar-val">{{ pt.valor }} ({{ pt.pct }}%)</span>
                    </div>
                    <div class="ind-bar-track">
                      <div class="ind-bar-fill" [style.width.%]="pt.pctMax" [style.background]="pt.color"></div>
                    </div>
                  </div>
                }
              </div>
              @if (!tieneDistritos()) {
                <p class="dist-note">Para activar <strong>Top 5 Distritos</strong>, agrega la columna <code>DISTRITO</code> en el Excel.</p>
              }
            </section>
          </div>
        }

        <!-- =============================================================== -->
        <!-- PÁGINA 4: MATRIZ A–F, AUTO-ACTIVABLES Y TABLA DE DATOS          -->
        <!-- =============================================================== -->
        @if (esDatasetRrhh() && pagina() === 'datos') {
          <section class="pa-card">
            <div class="pa-card-head">
              <div>
                <h3>Módulos Auto-activables (Preparados para el futuro)</h3>
                <small>Agrega cualquiera de estas columnas en tu Excel/CSV y el sistema activará los KPIs automáticamente sin reprogramar nada</small>
              </div>
              <span class="pa-count-pill">{{ modulosActivosCount() }} de {{ modulosFuturos().length }} activos</span>
            </div>
            <div class="future-grid">
              @for (mod of modulosFuturos(); track mod.titulo) {
                <article class="future-card" [class.future-active]="mod.activo">
                  <div class="future-head">
                    <strong>{{ mod.titulo }}</strong>
                    @if (mod.activo) {
                      <span class="ind-pill-ok">✓ Activo</span>
                    } @else {
                      <span class="ind-pill-wait">Auto-activable</span>
                    }
                  </div>
                  @if (mod.activo) {
                    <div class="future-kpis">
                      @for (m of mod.metricas; track m.label) {
                        <div class="fk-row">
                          <span>{{ m.label }}</span>
                          <strong>{{ m.valor }}</strong>
                        </div>
                      }
                    </div>
                  } @else {
                    <p class="future-desc">{{ mod.descripcion }}</p>
                    <div class="future-cols">
                      @for (col of mod.columnasRequeridas; track col) {
                        <code>{{ col }}</code>
                      }
                    </div>
                  }
                </article>
              }
            </div>
          </section>

          <section class="pa-card">
            <div class="pa-card-head">
              <div>
                <h3>Matriz de Indicadores RR. HH. (A–F)</h3>
                <small>Seguimiento dinámico del requerimiento de Paola Chacaliaza (10 indicadores)</small>
              </div>
              <span class="pa-count-pill">{{ indicadoresAutomatizadosCount() }} / 10 automatizados</span>
            </div>
            <div class="table-scroll">
              <table class="ind-table">
                <thead>
                  <tr><th>N.°</th><th>Grupo</th><th>Indicador</th><th>Fórmula</th><th>Valor actual</th><th>Columna que lo activa</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  @for (ind of catalogoDinamico(); track ind.n) {
                    <tr>
                      <td><strong>{{ ind.n }}</strong></td>
                      <td>{{ ind.grupo }}</td>
                      <td><strong>{{ ind.nombre }}</strong></td>
                      <td class="wrap-cell">{{ ind.formula }}</td>
                      <td><strong>{{ ind.valorActual }}</strong></td>
                      <td><code>{{ ind.columnasClave }}</code></td>
                      <td>
                        @if (ind.activo) {
                          <span class="ind-pill-ok">✓ Automatizado</span>
                        } @else {
                          <span class="ind-pill-wait">Esperando columna</span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="pa-card">
            <div class="pa-card-head">
              <div>
                <h3>Detalle de Personal Filtrado</h3>
                <small>Mostrando {{ rangoTablaTexto() }} de {{ filasFiltradas().length | number:'1.0-0' }} registros</small>
              </div>
              <input
                type="text"
                class="pa-search-inline"
                [ngModel]="busqueda()"
                (ngModelChange)="busqueda.set($event); paginaTabla.set(1)"
                placeholder="Buscar por nombre, DNI, código..."
                data-no-uppercase
              />
            </div>
            <div class="table-scroll">
              <table class="ind-table">
                <thead>
                  <tr>@for (c of columnasVisibles(); track c.nombre) { <th>{{ c.nombre }}</th> }</tr>
                </thead>
                <tbody>
                  @for (row of filasPaginadas(); track $index) {
                    <tr>@for (c of columnasVisibles(); track c.nombre) { <td>{{ row[c.nombre] || '-' }}</td> }</tr>
                  } @empty {
                    <tr><td [attr.colspan]="columnasVisibles().length" class="empty-muted center-txt">Sin registros con estos filtros.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            @if (totalPaginas() > 1) {
              <div class="ind-pag">
                <button type="button" class="btn-secondary btn-sm" (click)="paginaTabla.set(paginaTabla() - 1)" [disabled]="paginaTabla() <= 1">Anterior</button>
                <span>Página {{ paginaTabla() }} de {{ totalPaginas() }}</span>
                <button type="button" class="btn-secondary btn-sm" (click)="paginaTabla.set(paginaTabla() + 1)" [disabled]="paginaTabla() >= totalPaginas()">Siguiente</button>
              </div>
            }
          </section>
        }

        <!-- =============================================================== -->
        <!-- PÁGINA 5: CONSTRUCTOR LIBRE (CUALQUIER EXCEL / CSV)             -->
        <!-- =============================================================== -->
        @if (!esDatasetRrhh() || pagina() === 'libre') {
          <div class="pa-slicers">
            <div class="slicer slicer-wide">
              <label for="ind-buscar">Búsqueda global</label>
              <input id="ind-buscar" type="text" [ngModel]="busqueda()" (ngModelChange)="busqueda.set($event); paginaTabla.set(1)" placeholder="Buscar en cualquier columna..." data-no-uppercase />
            </div>
            <div class="slicer">
              <label for="ind-f1-col">Filtro 1</label>
              <select id="ind-f1-col" [ngModel]="filtro1Col()" (ngModelChange)="cambiarFiltro1Col($event)">
                <option value="">Ninguno</option>
                @for (c of columnas(); track c.nombre) { <option [value]="c.nombre">{{ c.nombre }}</option> }
              </select>
            </div>
            @if (filtro1Col()) {
              <div class="slicer">
                <label for="ind-f1-val">Valor</label>
                <select id="ind-f1-val" [ngModel]="filtro1Val()" (ngModelChange)="filtro1Val.set($event); paginaTabla.set(1)">
                  <option value="">Todos</option>
                  @for (v of valoresFiltro1(); track v) { <option [value]="v">{{ v }}</option> }
                </select>
              </div>
            }
            @if (columnasNumericas().length > 0) {
              <div class="slicer">
                <label for="ind-kpi-col">KPI Numérico</label>
                <select id="ind-kpi-col" [ngModel]="columnaKpiNum()" (ngModelChange)="columnaKpiNum.set($event)">
                  @for (c of columnasNumericas(); track c.nombre) { <option [value]="c.nombre">{{ c.nombre }}</option> }
                </select>
              </div>
            }
          </div>

          <div class="ind-charts-grid">
            @for (card of tarjetas(); track card.id) {
              <section class="pa-card">
                <div class="card-head">
                  <input type="text" class="card-title-input" [ngModel]="card.titulo" (ngModelChange)="actualizarTarjeta(card.id, { titulo: $event })" placeholder="Título" data-no-uppercase />
                  @if (tarjetas().length > 1) {
                    <button type="button" class="card-remove-btn" (click)="eliminarTarjeta(card.id)">✕</button>
                  }
                </div>
                <div class="card-controls">
                  <label>Agrupar<select [ngModel]="card.grupoCol" (ngModelChange)="onCambioGrupo(card, $event)">@for (c of columnas(); track c.nombre) { <option [value]="c.nombre">{{ c.nombre }}</option> }</select></label>
                  <label>Métrica<select [ngModel]="card.metrica" (ngModelChange)="onCambioMetrica(card, $event)"><option value="conteo">Conteo</option>@if (columnasNumericas().length > 0) { <option value="suma">Suma</option><option value="promedio">Promedio</option> }</select></label>
                  <label>Gráfico<select [ngModel]="card.tipoGrafico" (ngModelChange)="actualizarTarjeta(card.id, { tipoGrafico: $event })"><option value="barras-h">Barras H</option><option value="barras-v">Barras V</option><option value="dona">Dona</option></select></label>
                  <label>Top<select [ngModel]="card.topN" (ngModelChange)="actualizarTarjeta(card.id, { topN: +$event })"><option [value]="5">5</option><option [value]="8">8</option><option [value]="12">12</option><option [value]="999">Todos</option></select></label>
                </div>
                @if (calcularPuntos(card); as puntos) {
                  @if (card.tipoGrafico === 'barras-h') {
                    <div class="ind-bars-h scroll-slim">
                      @for (pt of puntos; track pt.label) {
                        <div class="ind-bar-row">
                          <div class="ind-bar-meta"><span class="ind-bar-lbl">{{ pt.label }}</span><span class="ind-bar-val">{{ formatNum(pt.valor) }} ({{ pt.pct }}%)</span></div>
                          <div class="ind-bar-track"><div class="ind-bar-fill" [style.width.%]="pt.pctMax" [style.background]="pt.color"></div></div>
                        </div>
                      }
                    </div>
                  } @else if (card.tipoGrafico === 'barras-v') {
                    <div class="ind-bars-v">
                      @for (pt of puntos; track pt.label) {
                        <div class="col-v">
                          <span class="col-v-val">{{ formatShort(pt.valor) }}</span>
                          <div class="col-v-track"><div class="col-v-fill" [style.height.%]="pt.pctMax" [style.background]="pt.color"></div></div>
                          <span class="col-v-lbl">{{ pt.label }}</span>
                        </div>
                      }
                    </div>
                  } @else {
                    <div class="ind-donut-wrap">
                      <svg viewBox="0 0 140 140" class="ind-donut-svg">
                        <circle cx="70" cy="70" r="52" fill="none" stroke="#f1f5f9" stroke-width="20" />
                        @for (seg of calcularDonut(puntos); track seg.label) {
                          <circle cx="70" cy="70" r="52" fill="none" [attr.stroke]="seg.color" stroke-width="20" [attr.stroke-dasharray]="seg.dashArray" [attr.stroke-dashoffset]="seg.dashOffset" transform="rotate(-90 70 70)" />
                        }
                        <text x="70" y="67" text-anchor="middle" class="donut-num">{{ formatShort(totalPuntos(puntos)) }}</text>
                        <text x="70" y="83" text-anchor="middle" class="donut-lbl">Total</text>
                      </svg>
                      <div class="ind-donut-legend scroll-slim">
                        @for (pt of puntos; track pt.label) {
                          <div class="leg-row"><span class="leg-dot" [style.background]="pt.color"></span><span class="leg-name">{{ pt.label }}</span><strong class="leg-val">{{ formatNum(pt.valor) }} ({{ pt.pct }}%)</strong></div>
                        }
                      </div>
                    </div>
                  }
                }
              </section>
            }
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .pa-shell { display: flex; flex-direction: column; gap: 0.9rem; color: #0f172a; }

    .upload-dropzone { background: #fff; border: 2px dashed #cbd5e1; border-radius: 16px; padding: 3.2rem 1.5rem; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 0.95rem; transition: all 0.18s ease; }
    .upload-dropzone.dragging { border-color: #F58426; background: #fff7ed; }
    .upload-icon-wrap { width: 62px; height: 62px; border-radius: 16px; background: linear-gradient(135deg, #fff7ed, #ffedd5); color: #F58426; display: flex; align-items: center; justify-content: center; }
    .upload-icon-wrap svg { width: 32px; height: 32px; }
    .upload-dropzone h2 { margin: 0; font-size: 1.3rem; font-weight: 800; color: #163b68; }
    .upload-desc { margin: 0; max-width: 590px; color: #475569; font-size: 0.92rem; line-height: 1.55; }
    .upload-btn { cursor: pointer; padding: 0.72rem 1.5rem; font-weight: 700; }
    .upload-formats { display: flex; gap: 0.45rem; }
    .fmt-pill { font-size: 0.72rem; font-weight: 800; padding: 0.22rem 0.6rem; border-radius: 999px; background: #f1f5f9; color: #334155; border: 1px solid #e2e8f0; }
    .upload-status { color: #c2410c; font-weight: 700; margin: 0; }
    .ind-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; border-radius: 10px; padding: 0.7rem 0.95rem; font-size: 0.86rem; font-weight: 600; }

    /* Espacios / Pestañas de indicadores en caché local */
    .espacios-strip { background: #fff; border: 1px solid #dce4ed; border-radius: 12px; padding: 0.65rem 0.85rem; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; box-shadow: 0 2px 6px rgba(15,23,42,0.03); }
    .espacios-list { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; flex: 1; min-width: 0; }
    .esp-tab { display: inline-flex; align-items: center; gap: 0.55rem; padding: 0.45rem 0.7rem; border: 1px solid #dce4ed; border-radius: 10px; background: #f8fafc; cursor: pointer; max-width: 240px; min-width: 0; transition: all 0.14s ease; }
    .esp-tab:hover { border-color: #94a3b8; background: #fff; }
    .esp-tab.esp-active { border-color: #163b68; background: #eff6ff; box-shadow: 0 2px 6px rgba(22,59,104,0.12); }
    .esp-dot { width: 8px; height: 8px; border-radius: 50%; background: #F58426; flex-shrink: 0; }
    .esp-dot.esp-rrhh { background: #10b981; }
    .esp-meta { display: flex; flex-direction: column; min-width: 0; }
    .esp-meta strong { font-size: 0.79rem; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .esp-meta small { font-size: 0.68rem; color: #64748b; white-space: nowrap; }
    .esp-close { border: none; background: transparent; color: #94a3b8; font-size: 0.78rem; width: 20px; height: 20px; border-radius: 50%; cursor: pointer; display: grid; place-items: center; flex-shrink: 0; }
    .esp-close:hover { background: #fee2e2; color: #b91c1c; }
    .espacios-actions { display: flex; align-items: center; gap: 0.45rem; flex-shrink: 0; }
    .btn-esp-add { display: inline-flex; align-items: center; padding: 0.46rem 0.85rem; border-radius: 9px; background: #F58426; color: #fff; font-size: 0.79rem; font-weight: 800; cursor: pointer; white-space: nowrap; transition: background 0.14s ease; }
    .btn-esp-add:hover { background: #DF6E12; }
    .btn-esp-clear { border: 1px solid #fecaca; background: #fff; color: #b91c1c; border-radius: 9px; padding: 0.44rem 0.75rem; font-size: 0.77rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .btn-esp-clear:hover { background: #fef2f2; }
    .pa-cache-badge { font-size: 0.64rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; padding: 0.14rem 0.48rem; border-radius: 999px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }

    /* Topbar */
    .pa-topbar { background: #fff; border: 1px solid #dce4ed; border-radius: 12px; padding: 0.8rem 1.1rem; display: flex; justify-content: space-between; align-items: center; gap: 0.8rem; flex-wrap: wrap; box-shadow: 0 2px 8px rgba(15,23,42,0.035); }
    .pa-file-meta { display: flex; align-items: center; gap: 0.65rem; min-width: 0; }
    .pa-status-dot { width: 10px; height: 10px; border-radius: 50%; background: #10b981; box-shadow: 0 0 0 4px #d1fae5; flex-shrink: 0; }
    .pa-file-title { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .pa-file-title strong { font-size: 0.94rem; color: #0f172a; word-break: break-word; }
    .pa-chip { font-size: 0.66rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; padding: 0.16rem 0.52rem; border-radius: 999px; background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }
    .pa-chip-blue { background: #eff6ff; color: #163b68; border-color: #bfdbfe; }
    .pa-file-meta small { font-size: 0.78rem; color: #64748b; }
    .pa-top-actions { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
    .pa-mini-select { padding: 0.36rem 0.55rem; border: 1px solid #cbd5e1; border-radius: 7px; font-size: 0.8rem; }
    .btn-sm { padding: 0.42rem 0.78rem; font-size: 0.79rem; }
    .file-replace-btn { cursor: pointer; display: inline-flex; align-items: center; }
    .btn-clear { background: #fff; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .btn-clear:hover { background: #fef2f2; }

    /* Power BI multi-page tabs */
    .pa-tabs { display: flex; gap: 0.4rem; flex-wrap: wrap; background: #f1f5f9; padding: 0.35rem; border-radius: 12px; border: 1px solid #e2e8f0; }
    .pa-tab { display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.52rem 0.95rem; border: none; border-radius: 9px; background: transparent; color: #475569; font-size: 0.84rem; font-weight: 700; cursor: pointer; transition: all 0.15s ease; }
    .pa-tab svg { width: 15px; height: 15px; }
    .pa-tab:hover { color: #0f172a; background: rgba(255,255,255,0.65); }
    .pa-tab.active { background: #163b68; color: #fff; box-shadow: 0 2px 6px rgba(22,59,104,0.25); }

    /* Slicers */
    .pa-slicers { background: #fff; border: 1px solid #dce4ed; border-radius: 12px; padding: 0.75rem 1rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 0.65rem; align-items: end; }
    .slicer { display: flex; flex-direction: column; gap: 0.22rem; min-width: 0; }
    .slicer-wide { grid-column: span 2; }
    .slicer label { font-size: 0.7rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
    .slicer select, .slicer input { padding: 0.48rem 0.65rem; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; font-size: 0.83rem; color: #0f172a; min-width: 0; }
    .slicer-reset { height: 36px; border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; color: #334155; font-size: 0.8rem; font-weight: 700; cursor: pointer; }
    .slicer-reset:hover:not(:disabled) { border-color: #F58426; color: #c2410c; background: #fff7ed; }
    .slicer-reset:disabled { opacity: 0.45; cursor: not-allowed; }

    .active-chips { display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; font-size: 0.78rem; }
    .chips-lbl { font-weight: 700; color: #475569; }
    .f-chip { border: 1px solid #fed7aa; background: #fff7ed; color: #c2410c; font-size: 0.75rem; font-weight: 700; padding: 0.2rem 0.6rem; border-radius: 999px; cursor: pointer; }
    .f-chip:hover { background: #ffedd5; }
    .chips-tip { color: #64748b; font-style: italic; margin-left: auto; }

    /* Executive KPI Scorecards */
    .exec-kpi-row { display: grid; grid-template-columns: 1.25fr repeat(4, minmax(0, 1fr)); gap: 0.75rem; }
    .kpi-gender-card { background: linear-gradient(135deg, #fff, #f8fafc); border: 1px solid #dce4ed; border-radius: 14px; padding: 0.8rem 0.9rem; display: flex; flex-direction: column; justify-content: space-between; gap: 0.3rem; }
    .g-pair { display: flex; align-items: center; justify-content: space-around; gap: 0.5rem; }
    .g-col { display: flex; flex-direction: column; align-items: center; gap: 0.1rem; }
    .g-ico { width: 26px; height: 26px; }
    .g-f { color: #db2777; }
    .g-m { color: #163b68; }
    .g-col strong { font-size: 1.15rem; font-weight: 800; color: #0f172a; line-height: 1.1; }
    .g-col small { font-size: 0.7rem; color: #64748b; font-weight: 600; }
    .g-sep { width: 1px; height: 48px; background: #e2e8f0; }
    .g-foot { font-size: 0.69rem; font-weight: 700; color: #64748b; text-align: center; text-transform: uppercase; letter-spacing: 0.04em; }

    .exec-kpi { background: #fff; border: 1px solid #dce4ed; border-radius: 14px; padding: 0.85rem 1rem; display: flex; flex-direction: column; justify-content: space-between; gap: 0.25rem; box-shadow: 0 2px 6px rgba(15,23,42,0.025); }
    .ek-lbl { font-size: 0.71rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.045em; }
    .ek-val-row { display: flex; align-items: baseline; justify-content: space-between; gap: 0.4rem; flex-wrap: wrap; }
    .ek-num { font-size: 1.65rem; font-weight: 800; color: #0f172a; line-height: 1.1; }
    .ek-unit { font-size: 0.85rem; font-weight: 700; color: #64748b; }
    .ek-pill { font-size: 0.7rem; font-weight: 800; padding: 0.16rem 0.5rem; border-radius: 999px; white-space: nowrap; }
    .pill-pos { background: #dcfce7; color: #166534; }
    .pill-warn { background: #fef3c7; color: #92400e; }
    .pill-neg { background: #fee2e2; color: #991b1b; }
    .exec-kpi small { font-size: 0.74rem; color: #64748b; }

    .sub-kpi-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; }
    .sub-kpi { background: #fff; border: 1px solid #dce4ed; border-left: 4px solid #163b68; border-radius: 12px; padding: 0.85rem 1rem; display: flex; flex-direction: column; gap: 0.15rem; }
    .sub-kpi.accent-red { border-left-color: #dc2626; }
    .sub-kpi.accent-orange { border-left-color: #F58426; }
    .sub-kpi.accent-navy { border-left-color: #163b68; }
    .sub-kpi.accent-pink { border-left-color: #db2777; }
    .sub-kpi.accent-teal { border-left-color: #0d9488; }
    .sub-kpi.accent-slate { border-left-color: #64748b; }
    .sub-kpi span { font-size: 0.71rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
    .sub-kpi strong { font-size: 1.5rem; font-weight: 800; color: #0f172a; }
    .sub-kpi small { font-size: 0.74rem; color: #64748b; }

    /* Cards & Grids */
    .exec-mid-grid { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 0.85rem; }
    .rot-grid, .dei-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.85rem; }
    .ind-charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr)); gap: 0.85rem; }

    .pa-card { background: #fff; border: 1px solid #dce4ed; border-radius: 14px; padding: 0.95rem 1.1rem; display: flex; flex-direction: column; gap: 0.75rem; min-width: 0; box-shadow: 0 2px 6px rgba(15,23,42,0.025); }
    .pa-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; flex-wrap: wrap; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.55rem; }
    .pa-card-head h3 { margin: 0; font-size: 0.97rem; font-weight: 800; color: #163b68; }
    .pa-card-head small { color: #64748b; font-size: 0.76rem; }
    .pa-count-pill { font-size: 0.73rem; font-weight: 800; color: #163b68; background: #eff6ff; border: 1px solid #bfdbfe; padding: 0.2rem 0.6rem; border-radius: 999px; }

    .legend-inline { display: flex; gap: 0.8rem; font-size: 0.75rem; font-weight: 700; color: #475569; }
    .legend-inline span { display: inline-flex; align-items: center; gap: 0.3rem; }
    .dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .dot-navy { background: #163b68; }
    .dot-orange { background: #F58426; }
    .dot-pink { background: #db2777; }

    /* Combo Monthly Chart */
    .combo-wrap { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 0.25rem; height: 225px; align-items: stretch; }
    .combo-col { border: 1px solid transparent; background: transparent; border-radius: 8px; padding: 0.2rem 0.1rem; display: flex; flex-direction: column; align-items: center; gap: 0.25rem; cursor: pointer; transition: all 0.15s ease; }
    .combo-col:hover { background: #f8fafc; border-color: #e2e8f0; }
    .combo-col.selected { background: #fff7ed; border-color: #F58426; }
    .combo-col.dimmed { opacity: 0.35; }
    .combo-rate { font-size: 0.62rem; font-weight: 800; color: #dc2626; min-height: 13px; }
    .combo-tracks { flex: 1; width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 3px; }
    .c-bar { width: 40%; min-width: 7px; max-width: 18px; border-radius: 4px 4px 0 0; position: relative; display: flex; justify-content: center; transition: height 0.3s ease; }
    .c-bar span { position: absolute; top: -14px; font-size: 0.6rem; font-weight: 800; color: #334155; }
    .c-ing { background: #163b68; }
    .c-ces { background: #F58426; }
    .combo-lbl { font-size: 0.69rem; font-weight: 700; color: #475569; }

    /* Treemap Tiles (grilla proporcional limpia sin estiramientos) */
    .treemap-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0.42rem; min-height: 225px; align-content: stretch; }
    .tm-tile { border: 2px solid transparent; border-radius: 10px; padding: 0.6rem 0.68rem; color: #fff; text-align: left; display: flex; flex-direction: column; justify-content: space-between; min-height: 70px; min-width: 0; cursor: pointer; transition: transform 0.12s ease, border-color 0.15s ease; }
    .tm-tile:hover { transform: translateY(-1px); opacity: 0.94; }
    .tm-tile.tm-active { border-color: #0f172a; box-shadow: 0 0 0 2px #fff inset; }
    .tm-name { font-size: 0.7rem; font-weight: 800; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
    .tm-val { font-size: 0.98rem; font-weight: 800; white-space: nowrap; }
    .tm-val small { font-size: 0.67rem; font-weight: 600; opacity: 0.88; }

    /* Executive Matrix Table */
    .pa-head-right { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
    .matrix-scroll { max-height: 430px; overflow-y: auto; scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9; }
    .matrix-scroll::-webkit-scrollbar { width: 7px; height: 7px; }
    .matrix-scroll::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 999px; }
    .matrix-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
    .matrix-scroll::-webkit-scrollbar-thumb:hover { background: #F58426; }
    .pa-matrix { width: 100%; border-collapse: collapse; font-size: 0.82rem; min-width: 760px; }
    .pa-matrix th, .pa-matrix td { padding: 0.56rem 0.72rem; border-bottom: 1px solid #e2e8f0; text-align: left; }
    .pa-matrix thead th { position: sticky; top: 0; z-index: 2; background: #f4f7fb; color: #334b69; font-weight: 800; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.03em; user-select: none; box-shadow: 0 1px 0 #dce4ed; }
    .pa-matrix th.sortable { cursor: pointer; }
    .pa-matrix th.sortable:hover { background: #e8eef6; }
    .pa-matrix tbody tr { cursor: pointer; transition: background 0.12s ease; }
    .pa-matrix tbody tr:hover { background: #fff9f3; }
    .pa-matrix tbody tr.row-selected { background: #fff3e7; }
    .num { text-align: right !important; font-variant-numeric: tabular-nums; }
    .cell-bar-wrap { position: relative; display: flex; align-items: center; justify-content: flex-end; min-width: 85px; }
    .cell-bar { position: absolute; left: 0; top: 50%; transform: translateY(-50%); height: 18px; border-radius: 4px; background: rgba(22,59,104,0.14); }
    .cell-num { position: relative; font-weight: 800; color: #163b68; }
    .risk-pill { display: inline-flex; padding: 0.16rem 0.55rem; border-radius: 999px; font-size: 0.71rem; font-weight: 800; }
    .risk-bajo { background: #dcfce7; color: #166534; }
    .risk-medio { background: #fef3c7; color: #92400e; }
    .risk-alto { background: #fee2e2; color: #991b1b; }

    /* Heatmap */
    .heatmap-tbl { width: 100%; border-collapse: separate; border-spacing: 3px; font-size: 0.75rem; min-width: 720px; }
    .heatmap-tbl th { color: #475569; font-weight: 800; font-size: 0.7rem; padding: 0.35rem; }
    .hm-area { font-size: 0.74rem; color: #0f172a; white-space: nowrap; max-width: 210px; overflow: hidden; text-overflow: ellipsis; padding-right: 0.5rem; }
    .hm-cell { text-align: center; font-weight: 700; border-radius: 5px; padding: 0.42rem 0.25rem; min-width: 34px; }
    .hm-total { text-align: center; font-weight: 800; color: #163b68; background: #f1f5f9; border-radius: 5px; padding: 0.42rem; }

    /* Age × Gender Butterfly Pyramid */
    .pyramid-wrap { display: flex; flex-direction: column; gap: 0.55rem; padding: 0.35rem 0; }
    .pyr-row { display: grid; grid-template-columns: 1fr 78px 1fr; align-items: center; gap: 0.45rem; }
    .pyr-side { display: flex; align-items: center; gap: 0.35rem; height: 22px; }
    .pyr-left { justify-content: flex-end; }
    .pyr-right { justify-content: flex-start; }
    .pyr-bar-f { height: 18px; background: #db2777; border-radius: 4px 0 0 4px; transition: width 0.3s ease; }
    .pyr-bar-m { height: 18px; background: #163b68; border-radius: 0 4px 4px 0; transition: width 0.3s ease; }
    .pyr-cnt { font-size: 0.74rem; font-weight: 800; color: #334155; }
    .pyr-lbl { text-align: center; font-size: 0.75rem; font-weight: 800; color: #475569; }

    /* Bars, Donut & Scrollbars */
    .ind-bars-h { display: flex; flex-direction: column; gap: 0.55rem; }
    .scroll-slim { max-height: 225px; overflow-y: auto; padding-right: 0.4rem; scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9; }
    .scroll-slim::-webkit-scrollbar { width: 6px; }
    .scroll-slim::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 999px; }
    .scroll-slim::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
    .scroll-slim::-webkit-scrollbar-thumb:hover { background: #F58426; }
    .ind-bar-row { display: flex; flex-direction: column; gap: 0.18rem; }
    .ind-bar-meta { display: flex; justify-content: space-between; gap: 0.5rem; font-size: 0.8rem; }
    .ind-bar-lbl { font-weight: 600; color: #1e293b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ind-bar-val { font-weight: 700; color: #0f172a; white-space: nowrap; }
    .ind-bar-track { height: 9px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
    .ind-bar-fill { height: 100%; border-radius: 999px; transition: width 0.35s ease; }

    .ind-bars-v { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(42px, 1fr); gap: 0.45rem; align-items: end; height: 220px; overflow-x: auto; padding-top: 0.5rem; }
    .col-v { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; height: 100%; }
    .col-v-val { font-size: 0.72rem; font-weight: 700; color: #334155; }
    .col-v-track { flex: 1; width: 100%; max-width: 34px; background: #f1f5f9; border-radius: 6px 6px 0 0; display: flex; align-items: flex-end; overflow: hidden; }
    .col-v-fill { width: 100%; border-radius: 6px 6px 0 0; }
    .col-v-lbl { font-size: 0.68rem; color: #475569; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .ind-donut-wrap { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; justify-content: center; }
    .ind-donut-svg { width: 138px; height: 138px; flex-shrink: 0; }
    .donut-num { font-size: 20px; font-weight: 800; fill: #0f172a; }
    .donut-lbl { font-size: 11px; font-weight: 600; fill: #64748b; }
    .ind-donut-legend { flex: 1; min-width: 150px; display: flex; flex-direction: column; gap: 0.45rem; }
    .leg-row { display: flex; align-items: center; gap: 0.45rem; font-size: 0.8rem; }
    .leg-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .leg-name { flex: 1; color: #334155; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .leg-val { color: #0f172a; white-space: nowrap; }
    .dist-note { margin: 0.25rem 0 0; font-size: 0.74rem; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 7px; padding: 0.45rem 0.6rem; }

    .card-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
    .card-title-input { flex: 1; border: 1px solid transparent; border-bottom-color: #e2e8f0; padding: 0.25rem; font-size: 0.96rem; font-weight: 800; color: #0f172a; background: transparent; min-width: 0; }
    .card-remove-btn { border: none; background: #f1f5f9; color: #64748b; width: 28px; height: 28px; border-radius: 6px; cursor: pointer; font-weight: 700; }
    .card-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 0.45rem; background: #f8fafc; padding: 0.55rem; border-radius: 8px; border: 1px solid #e2e8f0; }
    .card-controls label { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.68rem; font-weight: 700; color: #475569; text-transform: uppercase; }
    .card-controls select { padding: 0.32rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.78rem; background: #fff; text-transform: none; }

    .pa-search-inline { padding: 0.45rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.82rem; min-width: 220px; background: #f8fafc; }
    .table-scroll { overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 9px; }
    .ind-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
    .ind-table th, .ind-table td { padding: 0.5rem 0.7rem; border-bottom: 1px solid #e2e8f0; text-align: left; white-space: nowrap; }
    .ind-table td.wrap-cell { white-space: normal; min-width: 200px; }
    .ind-table th { background: #f4f7fb; color: #334b69; font-weight: 800; font-size: 0.71rem; text-transform: uppercase; }
    .ind-pill-ok { display: inline-flex; padding: 0.16rem 0.52rem; border-radius: 999px; font-size: 0.71rem; font-weight: 800; background: #dcfce7; color: #166534; }
    .ind-pill-pend { display: inline-flex; padding: 0.16rem 0.52rem; border-radius: 999px; font-size: 0.71rem; font-weight: 700; background: #f1f5f9; color: #475569; }
    .ind-pill-wait { display: inline-flex; padding: 0.16rem 0.52rem; border-radius: 999px; font-size: 0.7rem; font-weight: 700; background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; white-space: nowrap; }

    /* Módulos Auto-activables (Futuro) */
    .future-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 0.75rem; }
    .future-card { border: 1px dashed #cbd5e1; background: #f8fafc; border-radius: 11px; padding: 0.8rem 0.9rem; display: flex; flex-direction: column; gap: 0.5rem; }
    .future-card.future-active { border-style: solid; border-color: #86efac; background: #f0fdf4; }
    .future-head { display: flex; justify-content: space-between; align-items: center; gap: 0.45rem; }
    .future-head strong { font-size: 0.84rem; color: #163b68; }
    .future-desc { margin: 0; font-size: 0.76rem; color: #475569; line-height: 1.4; }
    .future-cols { display: flex; flex-wrap: wrap; gap: 0.3rem; }
    .future-cols code, .ind-table code { font-size: 0.68rem; background: #fff; border: 1px solid #e2e8f0; color: #334155; padding: 0.12rem 0.38rem; border-radius: 5px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .future-kpis { display: flex; flex-direction: column; gap: 0.32rem; }
    .fk-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.79rem; color: #14532d; }
    .fk-row strong { font-size: 0.92rem; font-weight: 800; }
    .ind-pag { display: flex; justify-content: flex-end; align-items: center; gap: 0.65rem; font-size: 0.8rem; color: #475569; }
    .empty-muted { color: #64748b; font-size: 0.84rem; margin: 0.25rem 0; }
    .center-txt { text-align: center !important; }

    @media (max-width: 1200px) {
      .exec-kpi-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .exec-mid-grid { grid-template-columns: minmax(0, 1fr); }
    }
    @media (max-width: 820px) {
      .exec-kpi-row, .sub-kpi-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .rot-grid, .dei-grid { grid-template-columns: minmax(0, 1fr); }
      .combo-wrap { overflow-x: auto; grid-template-columns: repeat(12, minmax(38px, 1fr)); }
      .slicer-wide { grid-column: span 1; }
    }
    @media (max-width: 520px) {
      .exec-kpi-row, .sub-kpi-row { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class IndicadoresExcelComponent implements OnInit {
  private cacheService = inject(IndicadoresCacheService);
  readonly espacios = this.cacheService.espacios;
  readonly cacheActivoId = this.cacheService.activoId;
  readonly meses = MESES;
  readonly catalogoIndicadores = CATALOGO_INDICADORES_RRHH;

  async ngOnInit(): Promise<void> {
    await this.cacheService.inicializar();
    const activeId = this.cacheService.activoId();
    const esp = this.cacheService.espacios().find(e => e.id === activeId) ?? this.cacheService.espacios()[0];
    if (esp) {
      this.aplicarEspacio(esp);
    }
  }

  private workbookSheets = new Map<string, Array<Record<string, string>>>();
  private nextCardId = 1;

  arrastrando = signal(false);
  cargando = signal(false);
  errorMsg = signal<string | null>(null);

  nombreArchivo = signal('');
  hojasDisponibles = signal<string[]>([]);
  hojaActiva = signal('');
  filasRaw = signal<Array<Record<string, string>>>([]);
  columnas = signal<ColumnaInfo[]>([]);
  pagina = signal<PaginaRrhh>('ejecutivo');

  // Filtros globales RR. HH.
  filtroAnio = signal('');
  filtrosMeses = signal<number[]>([]);
  filtroMesSelectValor = computed(() => {
    const ms = this.filtrosMeses();
    if (ms.length === 0) return '';
    if (ms.length === 1) return String(ms[0]);
    return '__multi__';
  });
  filtroArea = signal('');
  filtroPuesto = signal('');
  filtroPlanilla = signal('');

  // Orden y búsqueda matriz ejecutiva
  ordenCol = signal<ColOrdenMatriz>('activos');
  ordenDir = signal<'asc' | 'desc'>('desc');
  busquedaArea = signal('');

  // Constructor libre y búsqueda
  busqueda = signal('');
  filtro1Col = signal('');
  filtro1Val = signal('');
  filtro2Col = signal('');
  filtro2Val = signal('');
  columnaKpiNum = signal('');
  tarjetas = signal<TarjetaIndicador[]>([]);
  paginaTabla = signal(1);

  archivoCargado = computed(() => this.filasRaw().length > 0);
  columnasNumericas = computed(() => this.columnas().filter(c => c.esNumerica));
  columnasVisibles = computed(() => this.columnas().slice(0, 12));
  hayFiltrosActivos = computed(() =>
    Boolean(this.filtroAnio() || this.filtrosMeses().length > 0 || this.filtroArea() || this.filtroPuesto() || this.filtroPlanilla())
  );

  private colMapRrhh = computed(() => {
    const names = this.columnas().map(c => c.nombre);
    const numSet = new Set(this.columnas().filter(c => c.esNumerica).map(c => c.nombre));
    const find = (...aliases: string[]) => names.find(n => {
      const u = this.normalizar(n);
      return aliases.some(a => u === a || u.includes(a));
    }) ?? '';
    const findNum = (...aliases: string[]) => names.find(n => {
      const u = this.normalizar(n);
      return numSet.has(n) && aliases.some(a => u === a || u.includes(a));
    }) ?? '';
    return {
      planilla: find('PLANILLA'),
      codigo: find('CODIGO'),
      trabajador: find('TRABAJADOR', 'NOMBRE'),
      dni: find('DNI'),
      estado: find('ACTIVO', 'ESTADO'),
      fechaIngreso: find('FECHA DE INGRESO', 'FECHA INGRESO', 'INGRESO'),
      fechaCese: find('FECHA DE CESE', 'FECHA CESE', 'CESE'),
      cargo: find('CARGO', 'PUESTO'),
      area: find('AREA'),
      unidadNegocio: find('UNIDAD DE NEGOCIO'),
      discapacitado: find('DISCAPACITAD'),
      sindicalizado: find('SINDICALIZ'),
      sexo: find('SEXO', 'GENERO'),
      nivelEducativo: find('NIVEL EDUCATIVO', 'EDUCACION'),
      edad: find('EDAD'),
      fechaNacimiento: find('FECHA DE NACIMIENTO', 'NACIMIENTO'),
      distrito: find('DISTRITO'),
      // Columnas futuras auto-activables
      vacantesReq: findNum('VACANTES REQUERIDAS', 'VACANTES_REQUERIDAS'),
      vacantesCub: findNum('VACANTES CUBIERTAS', 'VACANTES_CUBIERTAS'),
      diasCobertura: findNum('DIAS DE COBERTURA', 'DIAS COBERTURA', 'DIAS_COBERTURA'),
      tiempoAtencion: findNum('TIEMPO ATENCION', 'DIAS ATENCION', 'TIEMPO_ATENCION'),
      horasAusencia: findNum('HORAS DE AUSENCIA', 'HORAS AUSENCIA', 'HORAS_AUSENCIA'),
      horasProgramadas: findNum('HORAS PROGRAMADAS', 'HORAS LABORABLES', 'HORAS_PROGRAMADAS'),
      tardanzas: findNum('TARDANZAS', 'N TARDANZAS'),
      asistenciasProg: findNum('ASISTENCIAS PROGRAMADAS', 'ASISTENCIAS_PROGRAMADAS'),
      horasExtras: findNum('HORAS EXTRAS', 'HORAS_EXTRAS', 'H EXTRAS'),
      costoLaboral: findNum('COSTO LABORAL', 'SUELDO', 'REMUNERACION', 'COSTO PLANILLA', 'MONTO PLANILLA'),
      legajoCompleto: find('LEGAJO COMPLETO', 'LEGAJO_COMPLETO', 'LEGAJO'),
      contratoVigente: find('CONTRATO VIGENTE', 'CONTRATO_VIGENTE', 'VIGENCIA CONTRATO'),
      induccion: find('INDUCCION COMPLETADA', 'CUMPLIMIENTO INDUCCION', 'INDUCCION')
    };
  });

  esDatasetRrhh = computed(() => {
    const m = this.colMapRrhh();
    return Boolean(m.estado && m.area && m.cargo && m.fechaIngreso);
  });

  filasRrhh = computed<FilaRrhh[]>(() => {
    if (!this.esDatasetRrhh()) return [];
    const m = this.colMapRrhh();
    const hoy = new Date();
    return this.filasRaw().map(r => {
      const estRaw = this.normalizar(r[m.estado] ?? '');
      let estado: FilaRrhh['estado'] = 'OTRO';
      if (estRaw === 'ACTIVO') estado = 'ACTIVO';
      else if (estRaw.includes('CESADO')) estado = 'CESADO';
      else if (estRaw.includes('NO INCIO') || estRaw.includes('NO INICIO')) estado = 'NO_INICIO';

      const sexoRaw = this.normalizar(r[m.sexo] ?? '');
      const sexo: FilaRrhh['sexo'] = sexoRaw.startsWith('F') ? 'F' : (sexoRaw.startsWith('M') ? 'M' : 'OTRO');
      const discRaw = this.normalizar(r[m.discapacitado] ?? '');
      const sindRaw = this.normalizar(r[m.sindicalizado] ?? '');
      const fIng = this.parseFecha(r[m.fechaIngreso]);
      const fCese = this.parseFecha(r[m.fechaCese]);
      let edad = this.parseNumero(r[m.edad]);
      if (edad === null && m.fechaNacimiento) {
        const fNac = this.parseFecha(r[m.fechaNacimiento]);
        if (fNac) {
          edad = hoy.getFullYear() - fNac.getFullYear();
          const dm = hoy.getMonth() - fNac.getMonth();
          if (dm < 0 || (dm === 0 && hoy.getDate() < fNac.getDate())) edad--;
        }
      }

      return {
        planilla: (r[m.planilla] ?? '').trim().toUpperCase(),
        codigo: (r[m.codigo] ?? '').trim().toUpperCase(),
        trabajador: (r[m.trabajador] ?? '').trim(),
        dni: (r[m.dni] ?? '').trim(),
        estado,
        estadoTexto: (r[m.estado] ?? '').trim().toUpperCase(),
        fechaIngreso: fIng,
        fechaCese: fCese,
        cargo: (r[m.cargo] ?? '').trim().toUpperCase(),
        area: (r[m.area] ?? '').trim().toUpperCase(),
        unidadNegocio: (r[m.unidadNegocio] ?? '').trim().toUpperCase() || 'SIN UNIDAD',
        discapacitado: discRaw === 'SI' || discRaw === 'S' || discRaw === '1',
        sindicalizado: sindRaw === 'S' || sindRaw === 'SI' || sindRaw === '1',
        sexo,
        nivelEducativo: (r[m.nivelEducativo] ?? '').trim().toUpperCase() || 'NO REGISTRADO',
        edad: edad !== null && edad >= 14 && edad <= 100 ? edad : null,
        distrito: m.distrito ? (r[m.distrito] ?? '').trim().toUpperCase() : ''
      };
    });
  });

  tieneDistritos = computed(() => Boolean(this.colMapRrhh().distrito) && this.filasRrhh().some(f => f.distrito.length > 0));

  private fechaCorte = computed<Date>(() => {
    const ceses = this.filasRrhh().map(f => f.fechaCese).filter((d): d is Date => !!d);
    if (ceses.length > 0) return new Date(Math.max(...ceses.map(d => d.getTime())));
    return new Date();
  });

  periodoDetectado = computed(() => {
    if (!this.esDatasetRrhh()) return '';
    const d = this.fechaCorte();
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  });

  aniosDisponibles = computed(() => {
    const set = new Set<string>();
    for (const f of this.filasRrhh()) {
      if (f.fechaCese) set.add(String(f.fechaCese.getFullYear()));
      if (f.fechaIngreso && f.fechaIngreso.getFullYear() >= 2020) set.add(String(f.fechaIngreso.getFullYear()));
    }
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  });

  areasDisponibles = computed(() => Array.from(new Set(this.filasRrhh().map(f => f.area).filter(Boolean))).sort());
  puestosDisponibles = computed(() => {
    const area = this.filtroArea();
    return Array.from(new Set(this.filasRrhh().filter(f => !area || f.area === area).map(f => f.cargo).filter(Boolean))).sort();
  });
  planillasDisponibles = computed(() => Array.from(new Set(this.filasRrhh().map(f => f.planilla).filter(Boolean))).sort());

  private rrhhPorDimension = computed(() => {
    const area = this.filtroArea();
    const puesto = this.filtroPuesto();
    const planilla = this.filtroPlanilla();
    return this.filasRrhh().filter(f =>
      (!area || f.area === area) && (!puesto || f.cargo === puesto) && (!planilla || f.planilla === planilla)
    );
  });

  private rangoPeriodo = computed(() => {
    const anio = this.filtroAnio() ? Number(this.filtroAnio()) : null;
    const ms = this.filtrosMeses();
    if (!anio) return { inicio: null as Date | null, fin: null as Date | null };
    if (ms.length > 0) {
      const minMes = Math.min(...ms);
      const maxMes = Math.max(...ms);
      return { inicio: new Date(anio, minMes - 1, 1), fin: new Date(anio, maxMes, 0, 23, 59, 59, 999) };
    }
    return { inicio: new Date(anio, 0, 1), fin: new Date(anio, 11, 31, 23, 59, 59, 999) };
  });

  private activosRrhh = computed(() => {
    const base = this.rrhhPorDimension();
    const { fin } = this.rangoPeriodo();
    // Dotación real al cierre del periodo (point-in-time): incluye a quienes estaban activos en esa fecha aunque hayan cesado después
    return base.filter(f => {
      if (f.estado === 'NO_INICIO') return false;
      if (!fin) return f.estado === 'ACTIVO';
      return (!f.fechaIngreso || f.fechaIngreso <= fin) && (!f.fechaCese || f.fechaCese > fin);
    });
  });

  private cesesPeriodoRrhh = computed(() => {
    const base = this.rrhhPorDimension();
    const { inicio, fin } = this.rangoPeriodo();
    const ms = this.filtrosMeses();
    const anio = this.filtroAnio() ? Number(this.filtroAnio()) : null;
    return base.filter(f => {
      if (f.estado !== 'CESADO' || !f.fechaCese) return false;
      if (anio && f.fechaCese.getFullYear() !== anio) return false;
      if (ms.length > 0) return ms.includes(f.fechaCese.getMonth() + 1);
      if (inicio && fin) return f.fechaCese >= inicio && f.fechaCese <= fin;
      return true;
    });
  });

  private ingresosPeriodoRrhh = computed(() => {
    const base = this.rrhhPorDimension();
    const { inicio, fin } = this.rangoPeriodo();
    const ms = this.filtrosMeses();
    const anio = this.filtroAnio() ? Number(this.filtroAnio()) : null;
    return base.filter(f => {
      if (f.estado === 'NO_INICIO' || !f.fechaIngreso) return false;
      if (anio && f.fechaIngreso.getFullYear() !== anio) return false;
      if (ms.length > 0) return ms.includes(f.fechaIngreso.getMonth() + 1);
      if (inicio && fin) return f.fechaIngreso >= inicio && f.fechaIngreso <= fin;
      return true;
    });
  });

  kpisRrhh = computed(() => {
    const base = this.rrhhPorDimension();
    const activos = this.activosRrhh();
    const ceses = this.cesesPeriodoRrhh();
    const ingresos = this.ingresosPeriodoRrhh();
    const noInicio = base.filter(f => f.estado === 'NO_INICIO').length;
    const { inicio, fin } = this.rangoPeriodo();
    const ms = this.filtrosMeses();
    const esMesUnico = ms.length === 1;

    let promedioTrabajadores = activos.length;
    if (inicio && fin) {
      const activosInicio = base.filter(f =>
        f.estado !== 'NO_INICIO' && (!f.fechaIngreso || f.fechaIngreso < inicio) && (!f.fechaCese || f.fechaCese >= inicio)
      ).length;
      promedioTrabajadores = (activosInicio + activos.length) / 2 || activos.length || 1;
    }
    const indiceRotacion = promedioTrabajadores > 0 ? (ceses.length / promedioTrabajadores) * 100 : 0;

    // Meses cubiertos en el periodo (p. ej. 11 para Ene–Nov 2026 o N si se seleccionan varios meses)
    const corte = this.fechaCorte();
    const mesesPeriodo = ms.length > 0
      ? ms.length
      : (inicio && fin
        ? Math.max(1, Math.min(12, corte.getFullYear() === inicio.getFullYear() ? corte.getMonth() + 1 : 12))
        : 12);
    const rotacionMensualProm = indiceRotacion / mesesPeriodo;

    // Semáforo calibrado según si es mensual (5%) o acumulado anual (>40% / >20%)
    const nivelRotacion = esMesUnico
      ? (indiceRotacion > 5 ? 'alta' : (indiceRotacion > 2.5 ? 'media' : 'baja'))
      : (rotacionMensualProm > 4 ? 'alta' : (rotacionMensualProm > 2 ? 'media' : 'baja'));

    const cesesTempranos = ceses.filter(f => {
      if (!f.fechaIngreso || !f.fechaCese) return false;
      const dias = (f.fechaCese.getTime() - f.fechaIngreso.getTime()) / 86400000;
      return dias >= 0 && dias < 90;
    }).length;
    const rotacionTemprana = ingresos.length > 0 ? (cesesTempranos / ingresos.length) * 100 : 0;

    const ants = activos.map(f => f.fechaIngreso ? Math.max(0, (corte.getTime() - f.fechaIngreso.getTime()) / (86400000 * 365.25)) : null).filter((x): x is number => x !== null);
    const antiguedadPromedio = ants.length > 0 ? ants.reduce((a, b) => a + b, 0) / ants.length : 0;

    const edades = activos.map(f => f.edad).filter((e): e is number => e !== null);
    const edadPromedio = edades.length > 0 ? edades.reduce((a, b) => a + b, 0) / edades.length : 0;

    const fCount = activos.filter(f => f.sexo === 'F').length;
    const mCount = activos.filter(f => f.sexo === 'M').length;
    const totAct = activos.length || 1;
    const discapacitados = activos.filter(f => f.discapacitado).length;
    const sindicalizados = activos.filter(f => f.sindicalizado).length;

    return {
      activos: activos.length,
      cesesPeriodo: ceses.length,
      ingresosPeriodo: ingresos.length,
      neto: ingresos.length - ceses.length,
      noInicio,
      promedioTrabajadores,
      indiceRotacion,
      mesesPeriodo,
      rotacionMensualProm,
      nivelRotacion,
      cesesTempranos,
      rotacionTemprana,
      antiguedadPromedio,
      edadPromedio,
      fCount,
      mCount,
      pctF: (fCount / totAct) * 100,
      pctM: (mCount / totAct) * 100,
      discapacitados,
      pctDiscapacitados: (discapacitados / totAct) * 100,
      sindicalizados,
      pctSindicalizados: (sindicalizados / totAct) * 100
    };
  });

  serieMensual = computed<PuntoMensual[]>(() => {
    const base = this.rrhhPorDimension();
    const anio = this.filtroAnio() ? Number(this.filtroAnio()) : this.fechaCorte().getFullYear();
    const counts = MESES.map(m => ({ mes: m.num, etiqueta: m.corto, ingresos: 0, ceses: 0 }));
    for (const f of base) {
      if (f.estado !== 'NO_INICIO' && f.fechaIngreso && (!this.filtroAnio() || f.fechaIngreso.getFullYear() === anio)) counts[f.fechaIngreso.getMonth()].ingresos++;
      if (f.estado === 'CESADO' && f.fechaCese && (!this.filtroAnio() || f.fechaCese.getFullYear() === anio)) counts[f.fechaCese.getMonth()].ceses++;
    }
    const max = Math.max(1, ...counts.flatMap(c => [c.ingresos, c.ceses]));
    const actPoint = (d: Date) => base.filter(f =>
      f.estado !== 'NO_INICIO' && (!f.fechaIngreso || f.fechaIngreso <= d) && (!f.fechaCese || f.fechaCese > d)
    ).length;

    return counts.map(c => {
      const iniMes = new Date(anio, c.mes - 1, 0, 23, 59, 59, 999);
      const finMes = new Date(anio, c.mes, 0, 23, 59, 59, 999);
      const promMes = (actPoint(iniMes) + actPoint(finMes)) / 2;
      return {
        ...c,
        pctIng: c.ingresos > 0 ? Math.max(6, Math.round((c.ingresos / max) * 82)) : 0,
        pctCes: c.ceses > 0 ? Math.max(6, Math.round((c.ceses / max) * 82)) : 0,
        tasaRot: promMes > 0 ? (c.ceses / promMes) * 100 : 0
      };
    });
  });

  treemapAreas = computed(() => {
    const pts = this.agruparRrhh(this.activosRrhh().map(f => f.area || 'SIN ÁREA'), 10);
    // Patrón balanceado de 6 columnas (3+3, 2+2+2, 2+2+2, 3+3) para leer nombres completos sin truncar
    const spans = [3, 3, 2, 2, 2, 2, 2, 2, 3, 3];
    return pts.map((p, idx) => ({
      ...p,
      color: TREEMAP_PALETA[idx % TREEMAP_PALETA.length],
      span: pts.length <= 3 ? Math.max(2, Math.floor(6 / pts.length)) : (spans[idx] ?? 2)
    }));
  });

  matrizAreas = computed<FilaMatrizArea[]>(() => {
    const activos = this.activosRrhh();
    const ceses = this.cesesPeriodoRrhh();
    const ingresos = this.ingresosPeriodoRrhh();
    const corte = this.fechaCorte();
    const esMesUnico = this.filtrosMeses().length === 1;
    const mesesPeriodo = this.kpisRrhh().mesesPeriodo;
    const areas = Array.from(new Set([...activos.map(f => f.area), ...ceses.map(f => f.area)].filter(Boolean)));

    const rows: FilaMatrizArea[] = areas.map(area => {
      const aList = activos.filter(f => f.area === area);
      const cList = ceses.filter(f => f.area === area);
      const iList = ingresos.filter(f => f.area === area);
      const prom = (aList.length + Math.max(0, aList.length + cList.length - iList.length)) / 2 || aList.length || 1;
      const rot = (cList.length / prom) * 100;
      const rotMes = esMesUnico ? rot : rot / mesesPeriodo;
      const temp = cList.filter(f => f.fechaIngreso && f.fechaCese && (f.fechaCese.getTime() - f.fechaIngreso.getTime()) / 86400000 < 90).length;
      const rotTemprana = iList.length > 0 ? (temp / iList.length) * 100 : 0;
      const ants = aList.map(f => f.fechaIngreso ? Math.max(0, (corte.getTime() - f.fechaIngreso.getTime()) / (86400000 * 365.25)) : null).filter((x): x is number => x !== null);
      const eds = aList.map(f => f.edad).filter((x): x is number => x !== null);
      const fCnt = aList.filter(f => f.sexo === 'F').length;
      const dCnt = aList.filter(f => f.discapacitado).length;

      return {
        area,
        activos: aList.length,
        ceses: cList.length,
        rotacion: rot,
        rotTemprana,
        antiguedad: ants.length ? ants.reduce((a, b) => a + b, 0) / ants.length : 0,
        edad: eds.length ? eds.reduce((a, b) => a + b, 0) / eds.length : 0,
        pctF: aList.length ? (fCnt / aList.length) * 100 : 0,
        pctDisc: aList.length ? (dCnt / aList.length) * 100 : 0,
        riesgo: rotMes >= 4.5 || (cList.length >= 15 && rotMes >= 3.5) ? 'alto' : (rotMes >= 2 ? 'medio' : 'bajo')
      };
    });

    const col = this.ordenCol();
    const dir = this.ordenDir() === 'asc' ? 1 : -1;
    return rows.sort((a, b) => {
      if (col === 'area') return a.area.localeCompare(b.area) * dir;
      return (a[col] - b[col]) * dir;
    });
  });

  matrizAreasFiltradas = computed(() => {
    const q = this.normalizar(this.busquedaArea());
    if (!q) return this.matrizAreas();
    return this.matrizAreas().filter(r => this.normalizar(r.area).includes(q));
  });

  maxActivosMatriz = computed(() => Math.max(1, ...this.matrizAreas().map(r => r.activos)));

  distCesesAntiguedad = computed<PuntoIndicador[]>(() => {
    const bandas = [
      { label: '< 90 días (Prueba)', min: 0, max: 90, color: '#dc2626' },
      { label: '3 – 6 meses', min: 90, max: 180, color: '#F58426' },
      { label: '6 – 12 meses', min: 180, max: 365, color: '#f59e0b' },
      { label: '1 – 3 años', min: 365, max: 1095, color: '#0ea5e9' },
      { label: '3+ años', min: 1095, max: 99999, color: '#163b68' }
    ];
    const ceses = this.cesesPeriodoRrhh().filter(f => f.fechaIngreso && f.fechaCese);
    const total = ceses.length || 1;
    const raw = bandas.map(b => ({
      label: b.label,
      color: b.color,
      valor: ceses.filter(f => {
        const d = (f.fechaCese!.getTime() - f.fechaIngreso!.getTime()) / 86400000;
        return d >= b.min && d < b.max;
      }).length
    }));
    const max = Math.max(1, ...raw.map(x => x.valor));
    return raw.map(x => ({ ...x, pct: Math.round((x.valor / total) * 100), pctMax: x.valor > 0 ? Math.max(3, Math.round((x.valor / max) * 100)) : 0 }));
  });

  distCesesPuesto = computed(() => this.agruparRrhh(this.cesesPeriodoRrhh().map(f => f.cargo || 'SIN PUESTO')));

  heatmapCeses = computed(() => {
    const ceses = this.cesesPeriodoRrhh();
    const mapa = new Map<string, number[]>();
    for (const c of ceses) {
      if (!c.area || !c.fechaCese) continue;
      const arr = mapa.get(c.area) ?? new Array(12).fill(0);
      arr[c.fechaCese.getMonth()] += 1;
      mapa.set(c.area, arr);
    }
    return Array.from(mapa.entries())
      .map(([area, meses]) => ({ area, meses, total: meses.reduce((a, b) => a + b, 0) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  });

  maxHeatmap = computed(() => Math.max(1, ...this.heatmapCeses().flatMap(h => h.meses)));

  piramideEdadGenero = computed<FilaPiramide[]>(() => {
    const rangos = [
      { rango: '56+ años', min: 56, max: 120 },
      { rango: '46–55 años', min: 46, max: 55 },
      { rango: '36–45 años', min: 36, max: 45 },
      { rango: '26–35 años', min: 26, max: 35 },
      { rango: '18–25 años', min: 18, max: 25 }
    ];
    const act = this.activosRrhh().filter(f => f.edad !== null);
    const raw = rangos.map(r => ({
      rango: r.rango,
      fCount: act.filter(f => f.sexo === 'F' && f.edad! >= r.min && f.edad! <= r.max).length,
      mCount: act.filter(f => f.sexo === 'M' && f.edad! >= r.min && f.edad! <= r.max).length
    }));
    const max = Math.max(1, ...raw.flatMap(x => [x.fCount, x.mCount]));
    return raw.map(x => ({
      ...x,
      fPct: x.fCount > 0 ? Math.max(4, Math.round((x.fCount / max) * 78)) : 0,
      mPct: x.mCount > 0 ? Math.max(4, Math.round((x.mCount / max) * 78)) : 0
    }));
  });

  distUnidades = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.unidadNegocio)));
  distEducacion = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.nivelEducativo)));
  distPlanillas = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.planilla || 'OTRA')));
  distDistritos = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.distrito || 'SIN REGISTRAR'), 5));

  // --- Motor Auto-activable para indicadores futuros (Hoja1 y Hoja3) ---
  private filasActivasRaw = computed(() => {
    const m = this.colMapRrhh();
    if (!m.estado) return this.filasRaw();
    return this.filasRaw().filter(r => this.normalizar(r[m.estado] ?? '') === 'ACTIVO');
  });

  private esAfirmativo(raw?: string): boolean {
    const v = this.normalizar(raw ?? '');
    return v === 'SI' || v === 'S' || v === '1' || v === 'TRUE' || v === 'COMPLETO' || v === 'VIGENTE' || v === 'COMPLETADA';
  }

  modulosFuturos = computed(() => {
    const m = this.colMapRrhh();
    const rows = this.filasRaw();
    const activos = this.filasActivasRaw();
    const sumCol = (col: string, list = rows) => col ? list.reduce((a, r) => a + (this.parseNumero(r[col]) ?? 0), 0) : 0;
    const avgCol = (col: string, list = rows) => {
      if (!col) return 0;
      const vals = list.map(r => this.parseNumero(r[col])).filter((x): x is number => x !== null);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    };

    // 1. Selección y Cobertura
    const selAct = Boolean(m.vacantesReq || m.vacantesCub || m.diasCobertura || m.tiempoAtencion);
    const vReq = sumCol(m.vacantesReq), vCub = sumCol(m.vacantesCub);
    const selMetricas: Array<{ label: string; valor: string }> = [];
    if (m.vacantesReq && m.vacantesCub && vReq > 0) selMetricas.push({ label: 'Cobertura de vacantes', valor: `${((vCub / vReq) * 100).toFixed(1)}%` });
    if (m.diasCobertura) selMetricas.push({ label: 'Tiempo prom. cobertura', valor: `${avgCol(m.diasCobertura).toFixed(1)} días` });
    if (m.tiempoAtencion) selMetricas.push({ label: 'Atención de requerimientos', valor: `${avgCol(m.tiempoAtencion).toFixed(1)} días` });

    // 2. Asistencia y Puntualidad
    const asiAct = Boolean(m.horasAusencia || m.horasProgramadas || m.tardanzas || m.horasExtras);
    const hAus = sumCol(m.horasAusencia), hProg = sumCol(m.horasProgramadas);
    const tards = sumCol(m.tardanzas), aProg = sumCol(m.asistenciasProg);
    const asiMetricas: Array<{ label: string; valor: string }> = [];
    if (m.horasAusencia && m.horasProgramadas && hProg > 0) asiMetricas.push({ label: 'Índice de ausentismo', valor: `${((hAus / hProg) * 100).toFixed(2)}%` });
    if (m.tardanzas && m.asistenciasProg && aProg > 0) asiMetricas.push({ label: 'Índice de tardanzas', valor: `${((tards / aProg) * 100).toFixed(2)}%` });
    if (m.horasExtras) asiMetricas.push({ label: 'Total horas extras', valor: `${this.formatNum(sumCol(m.horasExtras))} h` });

    // 3. Costos Laborales
    const cosAct = Boolean(m.costoLaboral);
    const cosTotal = sumCol(m.costoLaboral, activos);
    const cosMetricas: Array<{ label: string; valor: string }> = [];
    if (cosAct) {
      cosMetricas.push({ label: 'Costo planilla activos', valor: `S/ ${this.formatNum(cosTotal)}` });
      cosMetricas.push({ label: 'Costo por trabajador', valor: `S/ ${this.formatNum(activos.length ? cosTotal / activos.length : 0)}` });
    }

    // 4. Documental e Inducción
    const docAct = Boolean(m.legajoCompleto || m.contratoVigente || m.induccion);
    const docMetricas: Array<{ label: string; valor: string }> = [];
    if (m.legajoCompleto && activos.length) {
      const ok = activos.filter(r => this.esAfirmativo(r[m.legajoCompleto])).length;
      docMetricas.push({ label: 'Legajos completos', valor: `${((ok / activos.length) * 100).toFixed(1)}% (${ok}/${activos.length})` });
    }
    if (m.contratoVigente && activos.length) {
      const ok = activos.filter(r => this.esAfirmativo(r[m.contratoVigente])).length;
      docMetricas.push({ label: 'Contratos vigentes', valor: `${((ok / activos.length) * 100).toFixed(1)}% (${ok}/${activos.length})` });
    }
    if (m.induccion) {
      const ingRows = this.ingresosPeriodoRrhh();
      const base = ingRows.length ? rows.filter(r => this.normalizar(r[m.estado] ?? '') !== 'NO INCIO R.L') : rows;
      const ok = base.filter(r => this.esAfirmativo(r[m.induccion])).length;
      const pend = Math.max(0, base.length - ok);
      docMetricas.push({ label: 'Cumplimiento inducción', valor: `${base.length ? ((ok / base.length) * 100).toFixed(1) : '0.0'}%` });
      docMetricas.push({ label: 'Inducciones pendientes', valor: `${pend}` });
    }

    return [
      {
        titulo: 'Selección y Cobertura',
        activo: selAct && selMetricas.length > 0,
        metricas: selMetricas,
        descripcion: 'Se activa automáticamente al agregar columnas de vacantes o requerimientos.',
        columnasRequeridas: ['VACANTES_REQUERIDAS', 'VACANTES_CUBIERTAS', 'DIAS_COBERTURA', 'TIEMPO_ATENCION']
      },
      {
        titulo: 'Asistencia y Puntualidad',
        activo: asiAct && asiMetricas.length > 0,
        metricas: asiMetricas,
        descripcion: 'Se activa automáticamente al agregar columnas de tareo / asistencia.',
        columnasRequeridas: ['HORAS_AUSENCIA', 'HORAS_PROGRAMADAS', 'TARDANZAS', 'ASISTENCIAS_PROGRAMADAS', 'HORAS_EXTRAS']
      },
      {
        titulo: 'Costos Laborales',
        activo: cosAct && cosMetricas.length > 0,
        metricas: cosMetricas,
        descripcion: 'Se activa con una columna numérica de remuneración o planilla (no texto).',
        columnasRequeridas: ['SUELDO', 'REMUNERACION', 'COSTO_LABORAL']
      },
      {
        titulo: 'Documental e Inducción',
        activo: docAct && docMetricas.length > 0,
        metricas: docMetricas,
        descripcion: 'Se activa con valores SI/NO en legajos, contratos o inducción.',
        columnasRequeridas: ['LEGAJO_COMPLETO', 'CONTRATO_VIGENTE', 'INDUCCION']
      }
    ];
  });

  modulosActivosCount = computed(() => this.modulosFuturos().filter(m => m.activo).length);

  catalogoDinamico = computed(() => {
    const k = this.kpisRrhh();
    const m = this.colMapRrhh();
    const mods = this.modulosFuturos();
    const getVal = (modIdx: number, labelPrefix: string) =>
      mods[modIdx]?.metricas.find(x => x.label.toLowerCase().includes(labelPrefix.toLowerCase()))?.valor ?? '';
    const vCob = getVal(0, 'cobertura');
    const vDias = getVal(0, 'prom. cobertura');
    const vAt = getVal(0, 'atención');
    const vLeg = getVal(3, 'legajos');
    const vCon = getVal(3, 'contratos');
    const vInd = getVal(3, 'cumplimiento');
    const vIndP = getVal(3, 'pendientes');

    return [
      { n: 1, grupo: 'A', nombre: 'Dotación de personal', formula: 'Total de trabajadores activos al cierre del periodo.', columnasClave: 'ACTIVO', valorActual: `${this.formatNum(k.activos)} activos`, activo: true },
      { n: 2, grupo: 'A', nombre: 'Índice de rotación', formula: '(N.º de ceses / Promedio de trabajadores) × 100.', columnasClave: 'FECHA DE CESE', valorActual: `${k.indiceRotacion.toFixed(1)}%`, activo: true },
      { n: 3, grupo: 'A', nombre: 'Índice de cobertura de vacantes', formula: '(Vacantes cubiertas / Vacantes requeridas) × 100.', columnasClave: 'VACANTES_REQUERIDAS / CUBIERTAS', valorActual: vCob || '—', activo: Boolean(vCob) },
      { n: 4, grupo: 'A', nombre: 'Tiempo promedio de cobertura', formula: 'Total de días de cobertura / Vacantes cubiertas.', columnasClave: 'DIAS_COBERTURA', valorActual: vDias || '—', activo: Boolean(vDias) },
      { n: 5, grupo: 'D', nombre: 'Índice de legajos completos', formula: '(Legajos completos / Total activos) × 100.', columnasClave: 'LEGAJO_COMPLETO', valorActual: vLeg || '—', activo: Boolean(vLeg) },
      { n: 6, grupo: 'D', nombre: 'Índice de contratos vigentes', formula: '(Contratos vigentes / Sujetos a modalidad) × 100.', columnasClave: 'CONTRATO_VIGENTE', valorActual: vCon || '—', activo: Boolean(vCon) },
      { n: 7, grupo: 'E', nombre: 'Tiempo de atención de requerimientos', formula: 'Tiempo total de atención / Solicitudes atendidas.', columnasClave: 'TIEMPO_ATENCION', valorActual: vAt || '—', activo: Boolean(vAt) },
      { n: 8, grupo: 'F', nombre: 'Cumplimiento de inducción', formula: '(Completaron inducción / Total ingresos) × 100.', columnasClave: 'INDUCCION', valorActual: vInd || '—', activo: Boolean(m.induccion && vInd) },
      { n: 9, grupo: 'F', nombre: 'Índice de inducciones pendientes', formula: '(Inducciones pendientes / Total ingresos) × 100.', columnasClave: 'INDUCCION', valorActual: vIndP || '—', activo: Boolean(m.induccion && vIndP) },
      { n: 10, grupo: 'F', nombre: 'Rotación temprana (< 90 días)', formula: '(Ceses antes de 90 días / Total ingresos) × 100.', columnasClave: 'FECHA DE INGRESO / CESE', valorActual: `${k.rotacionTemprana.toFixed(1)}%`, activo: true }
    ];
  });

  indicadoresAutomatizadosCount = computed(() => this.catalogoDinamico().filter(i => i.activo).length);

  // --- Lógica Constructor Libre + Tabla ---
  valoresFiltro1 = computed(() => this.obtenerValoresUnicos(this.filtro1Col()));
  valoresFiltro2 = computed(() => this.obtenerValoresUnicos(this.filtro2Col()));

  filasFiltradas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (this.esDatasetRrhh() && this.pagina() !== 'libre') {
      const m = this.colMapRrhh();
      const set = new Set([...this.activosRrhh(), ...this.cesesPeriodoRrhh()].map(f => `${f.codigo}|${f.dni}|${f.estadoTexto}`));
      return this.filasRaw().filter(r => {
        const k = `${(r[m.codigo] ?? '').trim().toUpperCase()}|${(r[m.dni] ?? '').trim()}|${(r[m.estado] ?? '').trim().toUpperCase()}`;
        if (!set.has(k)) return false;
        if (q && !Object.values(r).some(v => String(v ?? '').toLowerCase().includes(q))) return false;
        return true;
      });
    }
    const f1c = this.filtro1Col(), f1v = this.filtro1Val(), f2c = this.filtro2Col(), f2v = this.filtro2Val();
    return this.filasRaw().filter(row => {
      if (f1c && f1v && (row[f1c] ?? '') !== f1v) return false;
      if (f2c && f2v && (row[f2c] ?? '') !== f2v) return false;
      if (q && !Object.values(row).some(v => String(v ?? '').toLowerCase().includes(q))) return false;
      return true;
    });
  });

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filasFiltradas().length / MAX_FILAS_POR_PAGINA)));
  filasPaginadas = computed(() => {
    const start = (Math.min(this.paginaTabla(), this.totalPaginas()) - 1) * MAX_FILAS_POR_PAGINA;
    return this.filasFiltradas().slice(start, start + MAX_FILAS_POR_PAGINA);
  });
  rangoTablaTexto = computed(() => {
    const total = this.filasFiltradas().length;
    if (!total) return '0';
    const pag = Math.min(this.paginaTabla(), this.totalPaginas());
    return `${(pag - 1) * MAX_FILAS_POR_PAGINA + 1}–${Math.min(total, pag * MAX_FILAS_POR_PAGINA)}`;
  });

  // Interacciones Cross-Filter
  toggleArea(area: string): void {
    this.filtroArea.set(this.filtroArea() === area ? '' : area);
    this.filtroPuesto.set('');
    this.paginaTabla.set(1);
  }
  toggleMes(mes: number): void {
    this.filtrosMeses.update(list =>
      list.includes(mes)
        ? list.filter(m => m !== mes)
        : [...list, mes].sort((a, b) => a - b)
    );
    this.paginaTabla.set(1);
  }
  onCambioMesSelect(val: string): void {
    if (val === '__multi__') return;
    if (!val) this.filtrosMeses.set([]);
    else this.filtrosMeses.set([Number(val)]);
    this.paginaTabla.set(1);
  }
  onCambioAreaRrhh(area: string): void {
    this.filtroArea.set(area);
    this.filtroPuesto.set('');
    this.paginaTabla.set(1);
  }
  limpiarFiltrosRrhh(): void {
    this.filtroAnio.set('');
    this.filtrosMeses.set([]);
    this.filtroArea.set('');
    this.filtroPuesto.set('');
    this.filtroPlanilla.set('');
    this.busqueda.set('');
    this.busquedaArea.set('');
    this.paginaTabla.set(1);
  }
  ordenarMatriz(col: ColOrdenMatriz): void {
    if (this.ordenCol() === col) this.ordenDir.set(this.ordenDir() === 'asc' ? 'desc' : 'asc');
    else { this.ordenCol.set(col); this.ordenDir.set(col === 'area' ? 'asc' : 'desc'); }
  }
  iconoOrden(col: ColOrdenMatriz): string {
    if (this.ordenCol() !== col) return '↕';
    return this.ordenDir() === 'asc' ? '↑' : '↓';
  }
  nombreMes(num: number): string { return MESES.find(m => m.num === num)?.label ?? ''; }
  colorHeatmap(val: number, max: number): string {
    if (val <= 0) return '#f8fafc';
    const ratio = Math.min(1, val / Math.max(1, max));
    if (ratio < 0.25) return '#ffedd5';
    if (ratio < 0.5) return '#fdba74';
    if (ratio < 0.75) return '#f97316';
    return '#dc2626';
  }

  onDragOver(ev: DragEvent): void { ev.preventDefault(); this.arrastrando.set(true); }
  onDrop(ev: DragEvent): void {
    ev.preventDefault(); this.arrastrando.set(false);
    const f = ev.dataTransfer?.files?.[0]; if (f) void this.procesarArchivo(f, false);
  }
  onFileSelected(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0]; input.value = ''; if (f) void this.procesarArchivo(f, this.espacios().length > 0 && Boolean(this.cacheActivoId()));
  }
  onNuevoArchivoSelected(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0]; input.value = ''; if (f) void this.procesarArchivo(f, false);
  }

  async procesarArchivo(file: File, reemplazarActual = false): Promise<void> {
    this.errorMsg.set(null);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'xls') { this.errorMsg.set('Guarda el archivo .xls como .xlsx o .csv.'); return; }
    if (!['xlsx', 'csv', 'tsv', 'txt'].includes(ext)) { this.errorMsg.set('Formato no soportado. Usa .xlsx, .csv, .tsv o .txt.'); return; }
    this.cargando.set(true);
    try {
      this.workbookSheets.clear();
      if (ext === 'xlsx') await this.cargarExcel(file);
      else {
        const rows = this.parseDelimitedText(await file.text(), ext === 'tsv' ? '\t' : undefined);
        if (!rows.length) throw new Error('El archivo no contiene datos.');
        this.workbookSheets.set('Datos', rows);
      }
      const names = Array.from(this.workbookSheets.keys());
      if (!names.length) throw new Error('No se encontraron hojas con datos.');
      this.nombreArchivo.set(file.name);
      this.hojasDisponibles.set(names);
      this.cambiarHoja(names[0], false);

      // Persistir en caché local (RAM + IndexedDB) como espacio independiente
      const hojasObj: Record<string, Array<Record<string, string>>> = {};
      this.workbookSheets.forEach((v, k) => { hojasObj[k] = v; });
      const actualId = reemplazarActual ? this.cacheActivoId() : null;
      const tituloBase = file.name.replace(/\.(xlsx|csv|tsv|txt)$/i, '').replace(/[_-]+/g, ' ').trim();
      const espacio: EspacioIndicador = {
        id: actualId ?? `esp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        titulo: tituloBase || file.name,
        nombreArchivo: file.name,
        hojaActiva: this.hojaActiva(),
        hojas: hojasObj,
        fechaCarga: new Date().toISOString(),
        esRrhh: this.esDatasetRrhh(),
        totalFilas: this.filasRaw().length,
        totalColumnas: this.columnas().length
      };
      await this.cacheService.guardar(espacio);
    } catch (err: any) {
      this.errorMsg.set(err?.message || 'No se pudo leer el archivo.');
    } finally { this.cargando.set(false); }
  }

  seleccionarEspacio(esp: EspacioIndicador): void {
    this.cacheService.activoId.set(esp.id);
    this.aplicarEspacio(esp);
  }

  private aplicarEspacio(esp: EspacioIndicador): void {
    this.workbookSheets.clear();
    const names = Object.keys(esp.hojas);
    for (const k of names) this.workbookSheets.set(k, esp.hojas[k]);
    this.nombreArchivo.set(esp.nombreArchivo);
    this.hojasDisponibles.set(names);
    const targetSheet = names.includes(esp.hojaActiva) ? esp.hojaActiva : names[0];
    if (targetSheet) this.cambiarHoja(targetSheet, false);
  }

  async eliminarEspacio(id: string, ev: Event): Promise<void> {
    ev.stopPropagation();
    await this.cacheService.eliminar(id);
    const nuevoId = this.cacheService.activoId();
    const nextEsp = this.cacheService.espacios().find(e => e.id === nuevoId);
    if (nextEsp) this.aplicarEspacio(nextEsp);
    else this.resetVistaSinCache();
  }

  async vaciarCache(): Promise<void> {
    await this.cacheService.limpiarTodo();
    this.resetVistaSinCache();
  }

  private async crearWorkbook(): Promise<import('exceljs').Workbook> {
    const mod = await import('exceljs') as unknown as {
      Workbook?: new () => import('exceljs').Workbook;
      default?: { Workbook?: new () => import('exceljs').Workbook };
    };
    const Ctor = mod.Workbook ?? mod.default?.Workbook;
    if (!Ctor) throw new Error('No se pudo inicializar ExcelJS.');
    return new Ctor();
  }

  private async cargarExcel(file: File): Promise<void> {
    const wb = await this.crearWorkbook();
    await wb.xlsx.load(await file.arrayBuffer());
    for (const ws of wb.worksheets) {
      const matrix: string[][] = [];
      const colCount = Math.max(ws.columnCount, ws.actualColumnCount);
      ws.eachRow({ includeEmpty: false }, row => {
        const arr: string[] = [];
        for (let i = 1; i <= colCount; i++) {
          const cell = row.getCell(i);
          if (cell.isMerged && cell.master && cell.master.address !== cell.address) {
            arr.push('');
          } else {
            arr.push(this.extraerTextoCelda(cell.value).trim());
          }
        }
        if (arr.some(c => c.length > 0)) matrix.push(arr);
      });
      const rows = this.construirFilasDesdeMatriz(matrix);
      if (rows.length) this.workbookSheets.set(ws.name, rows);
    }
  }

  private extraerTextoCelda(val: unknown): string {
    if (val === null || val === undefined) return '';
    if (val instanceof Date) return val.toISOString().slice(0, 10);
    if (typeof val === 'object') {
      const o = val as Record<string, unknown>;
      if (o['result'] !== undefined) return this.extraerTextoCelda(o['result']);
      if (o['text'] !== undefined) return String(o['text']);
      if (Array.isArray(o['richText'])) return (o['richText'] as Array<{ text?: string }>).map(t => t.text ?? '').join('');
      return '';
    }
    return String(val);
  }

  private parseDelimitedText(content: string, forcedDelimiter?: string): Array<Record<string, string>> {
    const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) return [];
    const sample = [...lines.slice(0, 10)].sort((a, b) => b.length - a.length)[0];
    const delim = forcedDelimiter ?? ((sample.match(/;/g)?.length ?? 0) > (sample.match(/,/g)?.length ?? 0) ? ';' : ((sample.match(/\t/g)?.length ?? 0) > (sample.match(/,/g)?.length ?? 0) ? '\t' : ','));
    const parseLine = (line: string): string[] => {
      const out: string[] = []; let cur = ''; let q = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
        else if (ch === delim && !q) { out.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      out.push(cur.trim()); return out;
    };
    return this.construirFilasDesdeMatriz(lines.map(parseLine));
  }

  private construirFilasDesdeMatriz(matrix: string[][]): Array<Record<string, string>> {
    if (matrix.length < 2) return [];
    const kws = ['PLANILLA', 'CODIGO', 'TRABAJADOR', 'FECHA DE INGRESO', 'FECHA DE CESE', 'ACTIVO', 'CARGO', 'AREA', 'DNI', 'SEXO', 'EDAD', 'UNIDAD DE NEGOCIO', 'NIVEL EDUCATIVO'];
    let headerIdx = 0, bestScore = -1;
    for (let i = 0; i < Math.min(15, matrix.length); i++) {
      const nonEmpty = matrix[i].map(c => c.trim()).filter(Boolean);
      const uniqueNorm = new Set(nonEmpty.map(c => this.normalizar(c)));
      if (uniqueNorm.size < 2) continue;
      // Contar cada palabra clave solo una vez y priorizar encabezados con valores distintos (ignora títulos combinados)
      const kwMatches = kws.filter(k =>
        Array.from(uniqueNorm).some(u => u === k || (u.length <= 30 && u.includes(k)))
      ).length;
      const score = kwMatches * 10 + uniqueNorm.size;
      if (score > bestScore) { bestScore = score; headerIdx = i; }
    }
    const seen = new Map<string, number>();
    const headers = matrix[headerIdx].map((h, i) => {
      const base = h.trim() || `Columna_${i + 1}`;
      const count = (seen.get(base) ?? 0) + 1;
      seen.set(base, count);
      return count === 1 ? base : `${base}_${count}`;
    });
    const codIdx = headers.findIndex(h => this.normalizar(h) === 'CODIGO');
    const trabIdx = headers.findIndex(h => this.normalizar(h).includes('TRABAJADOR'));
    const estIdx = headers.findIndex(h => { const u = this.normalizar(h); return u === 'ACTIVO' || u === 'ESTADO'; });
    const rows: Array<Record<string, string>> = [];
    for (let i = headerIdx + 1; i < matrix.length; i++) {
      const vals = matrix[i];
      const headUpper = this.normalizar(vals.slice(0, 4).join(' '));
      if (headUpper.includes('RESUMEN ') || headUpper.includes('CUENTA DE CODIGO') || headUpper.includes('TOTAL GENERAL')) {
        if (codIdx >= 0 && estIdx >= 0) break;
        continue;
      }
      if (codIdx >= 0 && trabIdx >= 0 && !(vals[codIdx] ?? '').trim() && !(vals[trabIdx] ?? '').trim()) continue;
      const obj: Record<string, string> = {}; let hasVal = false;
      headers.forEach((h, idx) => { const v = (vals[idx] ?? '').trim(); if (v) hasVal = true; obj[h] = v; });
      if (hasVal) rows.push(obj);
    }
    return rows;
  }

  cambiarHoja(nombreHoja: string, persistir = true): void {
    const rows = this.workbookSheets.get(nombreHoja) ?? [];
    this.hojaActiva.set(nombreHoja);
    this.filasRaw.set(rows);
    this.limpiarFiltrosRrhh();
    if (!rows.length) { this.columnas.set([]); this.tarjetas.set([]); return; }
    const colNames = Object.keys(rows[0]);
    const infos: ColumnaInfo[] = colNames.map(nombre => {
      const nv = rows.map(r => (r[nombre] ?? '').trim()).filter(Boolean);
      const num = nv.filter(v => this.parseNumero(v) !== null).length;
      return { nombre, esNumerica: nv.length > 0 && num / nv.length >= 0.75, valoresUnicos: new Set(nv).size };
    });
    this.columnas.set(infos);
    const nums = infos.filter(c => c.esNumerica);
    this.columnaKpiNum.set(nums[0]?.nombre ?? '');
    if (this.esDatasetRrhh()) {
      this.pagina.set('ejecutivo');
      const anios = this.aniosDisponibles();
      if (anios.length) this.filtroAnio.set(anios[0]);
    } else this.pagina.set('libre');

    if (persistir && this.cacheActivoId()) {
      void this.cacheService.actualizarMeta(this.cacheActivoId()!, {
        hojaActiva: nombreHoja,
        esRrhh: this.esDatasetRrhh(),
        totalFilas: rows.length,
        totalColumnas: infos.length
      });
    }

    const cats = infos.filter(c => !c.esNumerica && c.valoresUnicos >= 2 && c.valoresUnicos <= 60).sort((a, b) => a.valoresUnicos - b.valoresUnicos);
    const c1 = cats[0]?.nombre ?? infos[0].nombre;
    const c2 = cats[1]?.nombre ?? c1;
    // Si es una hoja de tabla resumen (pocas filas únicas por categoría + columnas numéricas), usar SUMA por defecto
    const esTablaResumen = !this.esDatasetRrhh() && rows.length <= 25 && nums.length > 0 && cats.length > 0 && cats[0].valoresUnicos === rows.length;
    if (esTablaResumen) {
      const n1 = nums.find(n => this.normalizar(n.nombre).includes('ACTIVO')) ?? nums[0];
      const n2 = nums.find(n => this.normalizar(n.nombre).includes('CESADO'))
        ?? nums.find(n => this.normalizar(n.nombre).includes('TOTAL'))
        ?? nums[Math.min(1, nums.length - 1)];
      this.tarjetas.set([
        { id: this.nextCardId++, titulo: `Suma de ${n1.nombre} por ${c1}`, grupoCol: c1, metrica: 'suma', valorCol: n1.nombre, tipoGrafico: 'barras-h', topN: 12 },
        { id: this.nextCardId++, titulo: `Suma de ${n2.nombre} por ${c1}`, grupoCol: c1, metrica: 'suma', valorCol: n2.nombre, tipoGrafico: 'dona', topN: 12 }
      ]);
    } else {
      this.tarjetas.set([
        { id: this.nextCardId++, titulo: `Distribución por ${c1}`, grupoCol: c1, metrica: 'conteo', valorCol: nums[0]?.nombre ?? '', tipoGrafico: 'barras-h', topN: 8 },
        { id: this.nextCardId++, titulo: `Participación por ${c2}`, grupoCol: c2, metrica: 'conteo', valorCol: nums[0]?.nombre ?? '', tipoGrafico: 'dona', topN: 8 }
      ]);
    }
  }

  cambiarFiltro1Col(col: string): void { this.filtro1Col.set(col); this.filtro1Val.set(''); this.paginaTabla.set(1); }
  agregarTarjeta(): void {
    const cols = this.columnas(); if (!cols.length) return;
    this.tarjetas.update(l => [...l, { id: this.nextCardId++, titulo: `Indicador por ${cols[0].nombre}`, grupoCol: cols[0].nombre, metrica: 'conteo', valorCol: this.columnasNumericas()[0]?.nombre ?? '', tipoGrafico: 'barras-h', topN: 8 }]);
  }
  eliminarTarjeta(id: number): void { this.tarjetas.update(l => l.filter(t => t.id !== id)); }
  actualizarTarjeta(id: number, patch: Partial<TarjetaIndicador>): void { this.tarjetas.update(l => l.map(t => t.id === id ? { ...t, ...patch } : t)); }
  onCambioGrupo(card: TarjetaIndicador, col: string): void { this.actualizarTarjeta(card.id, { grupoCol: col, titulo: `Indicador por ${col}` }); }
  onCambioMetrica(card: TarjetaIndicador, metrica: TipoMetrica): void { this.actualizarTarjeta(card.id, { metrica, valorCol: card.valorCol || this.columnasNumericas()[0]?.nombre || '' }); }

  calcularPuntos(card: TarjetaIndicador): PuntoIndicador[] {
    const mapa = new Map<string, { sum: number; count: number }>();
    for (const r of this.filasFiltradas()) {
      const k = (r[card.grupoCol] ?? '').trim() || '(Vacío)';
      const e = mapa.get(k) ?? { sum: 0, count: 0 };
      if (card.metrica === 'conteo') { e.sum++; e.count++; }
      else { const n = this.parseNumero(r[card.valorCol]); if (n !== null) { e.sum += n; e.count++; } }
      mapa.set(k, e);
    }
    const raw = Array.from(mapa.entries()).map(([label, v]) => ({ label, valor: card.metrica === 'promedio' ? (v.count ? v.sum / v.count : 0) : v.sum })).sort((a, b) => b.valor - a.valor).slice(0, card.topN);
    const total = raw.reduce((a, b) => a + Math.max(0, b.valor), 0) || 1;
    const max = raw[0]?.valor || 1;
    return raw.map((p, i) => ({ label: p.label, valor: p.valor, pct: Math.round((Math.max(0, p.valor) / total) * 100), pctMax: Math.max(2, Math.round((Math.max(0, p.valor) / max) * 100)), color: PALETA[i % PALETA.length] }));
  }

  calcularDonut(puntos: PuntoIndicador[]) {
    const total = puntos.reduce((a, p) => a + Math.max(0, p.valor), 0) || 1;
    const circ = 2 * Math.PI * 52; let acc = 0;
    return puntos.map(p => {
      const len = (Math.max(0, p.valor) / total) * circ;
      const seg = { label: p.label, color: p.color, dashArray: `${len} ${Math.max(0, circ - len)}`, dashOffset: `${-acc}` };
      acc += len; return seg;
    });
  }

  totalPuntos(puntos: PuntoIndicador[]): number { return puntos.reduce((a, b) => a + b.valor, 0); }

  limpiarDatos(): void {
    const id = this.cacheActivoId();
    if (id) {
      void this.eliminarEspacio(id, new Event('click'));
      return;
    }
    this.resetVistaSinCache();
  }

  private resetVistaSinCache(): void {
    this.workbookSheets.clear(); this.nombreArchivo.set(''); this.hojasDisponibles.set([]);
    this.hojaActiva.set(''); this.filasRaw.set([]); this.columnas.set([]); this.tarjetas.set([]);
    this.limpiarFiltrosRrhh(); this.errorMsg.set(null);
  }

  async exportarResumenExcel(): Promise<void> {
    const wb = await this.crearWorkbook();
    const hdr = (row: import('exceljs').Row) => row.eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF163B68' } }; });
    if (this.esDatasetRrhh()) {
      const k = this.kpisRrhh();
      const wsK = wb.addWorksheet('Resumen_Ejecutivo');
      hdr(wsK.addRow(['Indicador', 'Valor', 'Referencia']));
      wsK.addRow(['Dotación activa', k.activos, `Neto: ${k.neto}`]);
      wsK.addRow(['Índice de rotación (%)', Number(k.indiceRotacion.toFixed(2)), `(${k.cesesPeriodo} / ${k.promedioTrabajadores.toFixed(1)}) × 100`]);
      wsK.addRow(['Rotación temprana <90d (%)', Number(k.rotacionTemprana.toFixed(2)), `${k.cesesTempranos} / ${k.ingresosPeriodo} ingresos`]);
      wsK.addRow(['Antigüedad promedio (años)', Number(k.antiguedadPromedio.toFixed(2)), 'Activos']);
      wsK.addRow(['Edad promedio (años)', Number(k.edadPromedio.toFixed(1)), `Mujeres: ${k.pctF.toFixed(1)}% · Hombres: ${k.pctM.toFixed(1)}%`]);
      wsK.addRow(['Discapacidad (%)', Number(k.pctDiscapacitados.toFixed(2)), `${k.discapacitados} trabajadores (ref. 3%)`]);
      wsK.addRow(['Sindicalizados (%)', Number(k.pctSindicalizados.toFixed(2)), `${k.sindicalizados} trabajadores`]);
      wsK.columns = [{ width: 32 }, { width: 16 }, { width: 34 }];

      const wsM = wb.addWorksheet('Indicadores_por_Area');
      hdr(wsM.addRow(['Área', 'Activos', 'Ceses', '% Rotación', 'Rot. <90d %', 'Antigüedad', 'Edad Prom.', '% Mujeres', 'Riesgo']));
      this.matrizAreas().forEach(r => wsM.addRow([r.area, r.activos, r.ceses, Number(r.rotacion.toFixed(2)), Number(r.rotTemprana.toFixed(2)), Number(r.antiguedad.toFixed(2)), Number(r.edad.toFixed(1)), Number(r.pctF.toFixed(1)), r.riesgo.toUpperCase()]));
      wsM.columns = [{ width: 30 }, { width: 10 }, { width: 10 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }];

      const wsMes = wb.addWorksheet('Ingresos_vs_Ceses');
      hdr(wsMes.addRow(['Mes', 'Ingresos', 'Ceses', 'Rotación %']));
      this.serieMensual().forEach(m => wsMes.addRow([m.etiqueta, m.ingresos, m.ceses, Number(m.tasaRot.toFixed(2))]));
      wsMes.columns = [{ width: 14 }, { width: 12 }, { width: 12 }, { width: 14 }];
    } else {
      this.tarjetas().forEach((card, i) => {
        const ws = wb.addWorksheet(`Ind_${i + 1}`);
        hdr(ws.addRow([card.grupoCol, card.metrica, 'Porcentaje (%)']));
        this.calcularPuntos(card).forEach(p => ws.addRow([p.label, Number(p.valor.toFixed(2)), p.pct]));
      });
    }
    const blob = new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `PeopleAnalytics_HIALPESA_${new Date().toISOString().slice(0, 10)}.xlsx`; a.click(); URL.revokeObjectURL(url);
  }

  formatNum(n: number): string { return Number.isFinite(n) ? (Number.isInteger(n) ? n.toLocaleString('es-PE') : n.toLocaleString('es-PE', { maximumFractionDigits: 2 })) : '0'; }
  formatShort(n: number): string { if (!Number.isFinite(n)) return '0'; if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(1)}M`; if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(1)}k`; return Number.isInteger(n) ? String(n) : n.toFixed(1); }

  private agruparRrhh(valores: string[], topN = 999): PuntoIndicador[] {
    const mapa = new Map<string, number>();
    for (const v of valores) { const k = v.trim() || 'SIN REGISTRAR'; mapa.set(k, (mapa.get(k) ?? 0) + 1); }
    const raw = Array.from(mapa.entries()).map(([label, valor]) => ({ label, valor })).sort((a, b) => b.valor - a.valor).slice(0, topN);
    const total = valores.length || 1; const max = raw[0]?.valor || 1;
    return raw.map((x, idx) => ({ ...x, pct: Math.round((x.valor / total) * 100), pctMax: Math.max(2, Math.round((x.valor / max) * 100)), color: PALETA[idx % PALETA.length] }));
  }

  private obtenerValoresUnicos(col: string): string[] {
    if (!col) return [];
    return Array.from(new Set(this.filasRaw().map(r => (r[col] ?? '').trim()).filter(Boolean))).sort();
  }
  private normalizar(s: string): string { return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase(); }
  private parseFecha(raw?: string): Date | null {
    if (!raw) return null;
    const s = raw.trim();
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (iso) { const d = new Date(+iso[1], +iso[2] - 1, +iso[3]); return Number.isNaN(d.getTime()) ? null : d; }
    const lat = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(s);
    if (lat) { const d = new Date(+lat[3], +lat[2] - 1, +lat[1]); return Number.isNaN(d.getTime()) ? null : d; }
    return null;
  }
  private parseNumero(raw?: string): number | null {
    if (!raw) return null;
    const c = raw.replace(/[S/$,\s%]/gi, '').replace(/,/g, '');
    if (!c || c === '-' || c === '.') return null;
    const n = Number(c); return Number.isFinite(n) ? n : null;
  }
}

import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAX_FILAS_POR_PAGINA } from '../../core/utils/listado.utils';

type TipoMetrica = 'conteo' | 'suma' | 'promedio';
type TipoGrafico = 'barras-h' | 'barras-v' | 'dona';
type ModoTablero = 'rrhh' | 'libre';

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
}

const PALETA = [
  '#F58426', '#2563eb', '#16a34a', '#7c3aed', '#0891b2',
  '#dc2626', '#d97706', '#0d9488', '#db2777', '#4f46e5',
  '#65a30d', '#ea580c'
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
  { n: 1, grupo: 'A', nombre: 'Dotación de personal', formula: 'Total de trabajadores activos al cierre del periodo.', estado: 'disponible' },
  { n: 2, grupo: 'A', nombre: 'Índice de rotación', formula: '(N.º de ceses / Promedio de trabajadores) × 100.', estado: 'disponible' },
  { n: 3, grupo: 'A', nombre: 'Índice de cobertura de vacantes', formula: '(Vacantes cubiertas / Vacantes requeridas) × 100.', estado: 'pendiente' },
  { n: 4, grupo: 'A', nombre: 'Tiempo promedio de cobertura', formula: 'Total de días de cobertura / Vacantes cubiertas.', estado: 'pendiente' },
  { n: 5, grupo: 'D', nombre: 'Índice de legajos completos', formula: '(Legajos completos / Total de trabajadores activos) × 100.', estado: 'pendiente' },
  { n: 6, grupo: 'D', nombre: 'Índice de contratos vigentes', formula: '(Contratos vigentes / Sujetos a modalidad) × 100.', estado: 'pendiente' },
  { n: 7, grupo: 'E', nombre: 'Tiempo de atención de requerimientos', formula: 'Tiempo total de atención / Solicitudes atendidas.', estado: 'pendiente' },
  { n: 8, grupo: 'F', nombre: 'Cumplimiento de inducción', formula: '(Completaron inducción / Total de ingresos) × 100.', estado: 'pendiente' },
  { n: 9, grupo: 'F', nombre: 'Índice de inducciones pendientes', formula: '(Inducciones pendientes / Total de ingresos) × 100.', estado: 'pendiente' },
  { n: 10, grupo: 'F', nombre: 'Rotación temprana (< 90 días)', formula: '(Ceses antes de 90 días / Total de ingresos) × 100.', estado: 'disponible' }
];

@Component({
  selector: 'app-indicadores-excel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="ind-container fade-in">
      <!-- Zona de carga cuando no hay archivo cargado -->
      @if (!archivoCargado()) {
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
          <h2>Carga tu base de personal o cualquier Excel / CSV</h2>
          <p class="upload-desc">
            Arrastra y suelta el reporte <strong>ACTIVOS / CESADOS (.xlsx, .csv, .tsv, .txt)</strong>.
            Detecta automáticamente las columnas de Hialpesa (incluso con títulos arriba o resúmenes al final)
            y genera indicadores dinámicos en memoria.
          </p>

          <label class="btn-primary upload-btn">
            <span>Seleccionar archivo</span>
            <input
              type="file"
              accept=".xlsx,.csv,.tsv,.txt"
              (change)="onFileSelected($event)"
              hidden
            />
          </label>

          <div class="upload-formats">
            <span class="fmt-pill">.XLSX</span>
            <span class="fmt-pill">.CSV</span>
            <span class="fmt-pill">.TSV</span>
            <span class="fmt-pill">.TXT</span>
          </div>

          @if (cargando()) {
            <p class="upload-status">Procesando archivo...</p>
          }
          @if (errorMsg()) {
            <div class="ind-error" role="alert">{{ errorMsg() }}</div>
          }
        </div>
      } @else {
        <!-- Barra superior del archivo activo -->
        <div class="ind-file-bar">
          <div class="file-info">
            <span class="file-badge" [class.badge-rrhh]="esDatasetRrhh()">
              {{ esDatasetRrhh() ? 'BASE RR. HH. DETECTADA' : 'DATA TEMPORAL' }}
            </span>
            <div>
              <strong>{{ nombreArchivo() }}</strong>
              <small>
                {{ (modo() === 'rrhh' && esDatasetRrhh() ? rrhhFiltrado().length : filasFiltradas().length) | number:'1.0-0' }}
                de {{ filasRaw().length | number:'1.0-0' }} registros ·
                {{ columnas().length }} columnas
                @if (periodoDetectado(); as per) {
                  · Corte detectado: {{ per }}
                }
              </small>
            </div>
          </div>

          <div class="file-actions">
            @if (hojasDisponibles().length > 1) {
              <div class="sheet-picker">
                <label for="ind-hoja">Hoja:</label>
                <select id="ind-hoja" [ngModel]="hojaActiva()" (ngModelChange)="cambiarHoja($event)">
                  @for (h of hojasDisponibles(); track h) {
                    <option [value]="h">{{ h }}</option>
                  }
                </select>
              </div>
            }

            <label class="btn-secondary btn-sm file-replace-btn">
              Cambiar archivo
              <input type="file" accept=".xlsx,.csv,.tsv,.txt" (change)="onFileSelected($event)" hidden />
            </label>
            <button type="button" class="btn-secondary btn-sm" (click)="exportarResumenExcel()">
              Exportar Resumen Excel
            </button>
            @if (modo() === 'libre') {
              <button type="button" class="btn-primary btn-sm" (click)="agregarTarjeta()">
                + Agregar indicador
              </button>
            }
            <button type="button" class="btn-clear btn-sm" (click)="limpiarDatos()">
              Limpiar
            </button>
          </div>
        </div>

        @if (esDatasetRrhh()) {
          <div class="mode-switch" role="tablist" aria-label="Vista de indicadores">
            <button
              type="button"
              role="tab"
              class="mode-btn"
              [class.active]="modo() === 'rrhh'"
              (click)="modo.set('rrhh')"
            >
              Tablero RR. HH. (Hialpesa)
            </button>
            <button
              type="button"
              role="tab"
              class="mode-btn"
              [class.active]="modo() === 'libre'"
              (click)="modo.set('libre')"
            >
              Constructor libre
            </button>
          </div>
        }

        @if (errorMsg()) {
          <div class="ind-error" role="alert">{{ errorMsg() }}</div>
        }

        <!-- ======================================================= -->
        <!-- MODO 1: TABLERO AUTOMÁTICO RR. HH. (HIALPESA)           -->
        <!-- ======================================================= -->
        @if (esDatasetRrhh() && modo() === 'rrhh') {
          <!-- Filtros solicitados: Año, Mes, Área, Puesto + Planilla -->
          <div class="ind-filter-bar rrhh-filter-bar">
            <div class="flt-item">
              <label for="rrhh-anio">Año</label>
              <select id="rrhh-anio" [ngModel]="filtroAnio()" (ngModelChange)="filtroAnio.set($event)">
                <option value="">Todos</option>
                @for (a of aniosDisponibles(); track a) {
                  <option [value]="a">{{ a }}</option>
                }
              </select>
            </div>

            <div class="flt-item">
              <label for="rrhh-mes">Mes</label>
              <select id="rrhh-mes" [ngModel]="filtroMes()" (ngModelChange)="filtroMes.set($event)">
                <option value="">Todos</option>
                @for (m of meses; track m.num) {
                  <option [value]="m.num">{{ m.label }}</option>
                }
              </select>
            </div>

            <div class="flt-item">
              <label for="rrhh-area">Área</label>
              <select id="rrhh-area" [ngModel]="filtroArea()" (ngModelChange)="onCambioAreaRrhh($event)">
                <option value="">Todas</option>
                @for (a of areasDisponibles(); track a) {
                  <option [value]="a">{{ a }}</option>
                }
              </select>
            </div>

            <div class="flt-item">
              <label for="rrhh-puesto">Puesto / Cargo</label>
              <select id="rrhh-puesto" [ngModel]="filtroPuesto()" (ngModelChange)="filtroPuesto.set($event)">
                <option value="">Todos</option>
                @for (p of puestosDisponibles(); track p) {
                  <option [value]="p">{{ p }}</option>
                }
              </select>
            </div>

            <div class="flt-item">
              <label for="rrhh-planilla">Planilla</label>
              <select id="rrhh-planilla" [ngModel]="filtroPlanilla()" (ngModelChange)="filtroPlanilla.set($event)">
                <option value="">Todas</option>
                @for (pl of planillasDisponibles(); track pl) {
                  <option [value]="pl">{{ pl }}</option>
                }
              </select>
            </div>

            <div class="flt-item flt-btn-col">
              <button type="button" class="btn-secondary btn-sm btn-reset-flt" (click)="limpiarFiltrosRrhh()">
                Limpiar filtros
              </button>
            </div>
          </div>

          <!-- KPIs principales RR. HH. -->
          @if (kpisRrhh(); as k) {
            <div class="ind-kpi-grid rrhh-kpi-grid">
              <div class="ind-kpi-card accent-orange">
                <span class="kpi-lbl">Dotación activa</span>
                <strong class="kpi-num">{{ k.activos | number:'1.0-0' }}</strong>
                <small>{{ k.cesados }} cesados · {{ k.noInicio }} no inició R.L.</small>
              </div>
              <div class="ind-kpi-card accent-red">
                <span class="kpi-lbl">Índice de rotación</span>
                <strong class="kpi-num">{{ k.indiceRotacion | number:'1.1-1' }}%</strong>
                <small>({{ k.cesesPeriodo }} ceses / {{ k.promedioTrabajadores | number:'1.0-0' }} prom.) × 100</small>
              </div>
              <div class="ind-kpi-card accent-blue">
                <span class="kpi-lbl">Rotación temprana (&lt;90d)</span>
                <strong class="kpi-num">{{ k.rotacionTemprana | number:'1.1-1' }}%</strong>
                <small>{{ k.cesesTempranos }} de {{ k.ingresosPeriodo }} ingresos del periodo</small>
              </div>
              <div class="ind-kpi-card accent-green">
                <span class="kpi-lbl">Edad promedio</span>
                <strong class="kpi-num">{{ k.edadPromedio > 0 ? (k.edadPromedio | number:'1.1-1') + ' años' : '—' }}</strong>
                <small>Mujeres {{ k.pctF | number:'1.0-0' }}% · Hombres {{ k.pctM | number:'1.0-0' }}%</small>
              </div>
              <div class="ind-kpi-card accent-purple">
                <span class="kpi-lbl">Discapacidad (activos)</span>
                <strong class="kpi-num">{{ k.pctDiscapacitados | number:'1.1-1' }}%</strong>
                <small>{{ k.discapacitados }} trabajador(es) · ref. cuota 3%</small>
              </div>
              <div class="ind-kpi-card accent-teal">
                <span class="kpi-lbl">Sindicalizados</span>
                <strong class="kpi-num">{{ k.pctSindicalizados | number:'1.1-1' }}%</strong>
                <small>{{ k.sindicalizados }} de {{ k.activos }} activos</small>
              </div>
            </div>
          }

          <!-- Fila 1: Ingresos vs Ceses mensual + Género + Edades -->
          <div class="rrhh-charts-grid">
            <section class="ind-chart-card span-2">
              <div class="rrhh-card-head">
                <div>
                  <h3>Ingresos vs Ceses por mes</h3>
                  <small>Movimiento del periodo {{ filtroAnio() || 'histórico' }}</small>
                </div>
                <div class="legend-inline">
                  <span><i class="dot dot-ing"></i>Ingresos</span>
                  <span><i class="dot dot-ces"></i>Ceses</span>
                </div>
              </div>
              <div class="dual-bars-wrap">
                @for (m of serieMensual(); track m.mes) {
                  <div class="dual-col" [class.dual-col-dim]="filtroMes() && +filtroMes() !== m.mes">
                    <div class="dual-tracks">
                      <div class="dual-bar bar-ing" [style.height.%]="m.pctIng" [title]="'Ingresos ' + m.etiqueta + ': ' + m.ingresos">
                        @if (m.ingresos > 0) { <span>{{ m.ingresos }}</span> }
                      </div>
                      <div class="dual-bar bar-ces" [style.height.%]="m.pctCes" [title]="'Ceses ' + m.etiqueta + ': ' + m.ceses">
                        @if (m.ceses > 0) { <span>{{ m.ceses }}</span> }
                      </div>
                    </div>
                    <span class="dual-lbl">{{ m.etiqueta }}</span>
                  </div>
                }
              </div>
            </section>

            <section class="ind-chart-card">
              <div class="rrhh-card-head">
                <div>
                  <h3>Porcentaje por género</h3>
                  <small>Sobre trabajadores activos</small>
                </div>
              </div>
              @if (distGenero(); as gen) {
                <div class="ind-donut-wrap">
                  <svg viewBox="0 0 140 140" class="ind-donut-svg" aria-label="Distribución por género">
                    <circle cx="70" cy="70" r="52" fill="none" stroke="#f1f5f9" stroke-width="20" />
                    @for (seg of calcularDonut(gen); track seg.label) {
                      <circle
                        cx="70" cy="70" r="52" fill="none"
                        [attr.stroke]="seg.color"
                        stroke-width="20"
                        [attr.stroke-dasharray]="seg.dashArray"
                        [attr.stroke-dashoffset]="seg.dashOffset"
                        transform="rotate(-90 70 70)"
                      />
                    }
                    <text x="70" y="67" text-anchor="middle" class="donut-num">{{ kpisRrhh().activos }}</text>
                    <text x="70" y="83" text-anchor="middle" class="donut-lbl">Activos</text>
                  </svg>
                  <div class="ind-donut-legend">
                    @for (pt of gen; track pt.label) {
                      <div class="leg-row">
                        <span class="leg-dot" [style.background]="pt.color"></span>
                        <span class="leg-name">{{ pt.label }}</span>
                        <strong class="leg-val">{{ pt.valor }} ({{ pt.pct }}%)</strong>
                      </div>
                    }
                  </div>
                </div>
              }
            </section>
          </div>

          <!-- Fila 2: Dotación por Área + Puesto + Ceses por Área -->
          <div class="rrhh-charts-grid-3">
            <section class="ind-chart-card">
              <div class="rrhh-card-head">
                <div>
                  <h3>Dotación por área</h3>
                  <small>Trabajadores activos ({{ distAreas().length }} áreas)</small>
                </div>
              </div>
              <div class="ind-bars-h scroll-slim">
                @for (pt of distAreas(); track pt.label) {
                  <div class="ind-bar-row">
                    <div class="ind-bar-meta">
                      <span class="ind-bar-lbl" [title]="pt.label">{{ pt.label }}</span>
                      <span class="ind-bar-val">{{ pt.valor }} ({{ pt.pct }}%)</span>
                    </div>
                    <div class="ind-bar-track">
                      <div class="ind-bar-fill" [style.width.%]="pt.pctMax" style="background: #2563eb;"></div>
                    </div>
                  </div>
                } @empty {
                  <p class="empty-muted">Sin activos con estos filtros.</p>
                }
              </div>
            </section>

            <section class="ind-chart-card">
              <div class="rrhh-card-head">
                <div>
                  <h3>Dotación por puesto</h3>
                  <small>Cargos activos ({{ distPuestos().length }} puestos)</small>
                </div>
              </div>
              <div class="ind-bars-h scroll-slim">
                @for (pt of distPuestos(); track pt.label) {
                  <div class="ind-bar-row">
                    <div class="ind-bar-meta">
                      <span class="ind-bar-lbl" [title]="pt.label">{{ pt.label }}</span>
                      <span class="ind-bar-val">{{ pt.valor }} ({{ pt.pct }}%)</span>
                    </div>
                    <div class="ind-bar-track">
                      <div class="ind-bar-fill" [style.width.%]="pt.pctMax" style="background: #16a34a;"></div>
                    </div>
                  </div>
                } @empty {
                  <p class="empty-muted">Sin activos con estos filtros.</p>
                }
              </div>
            </section>

            <section class="ind-chart-card">
              <div class="rrhh-card-head">
                <div>
                  <h3>Ceses por área</h3>
                  <small>Focos de rotación en el periodo</small>
                </div>
              </div>
              <div class="ind-bars-h scroll-slim">
                @for (pt of distCesesArea(); track pt.label) {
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
                  <p class="empty-muted">Sin ceses registrados con estos filtros.</p>
                }
              </div>
            </section>
          </div>

          <!-- Fila 3: Rangos de Edad + Planilla + Nivel Educativo + Top 5 Distritos -->
          <div class="rrhh-charts-grid-3">
            <section class="ind-chart-card">
              <div class="rrhh-card-head">
                <div>
                  <h3>Rangos de edad</h3>
                  <small>Distribución etaria (activos)</small>
                </div>
              </div>
              <div class="ind-bars-h scroll-slim">
                @for (pt of distEdades(); track pt.label) {
                  <div class="ind-bar-row">
                    <div class="ind-bar-meta">
                      <span class="ind-bar-lbl">{{ pt.label }}</span>
                      <span class="ind-bar-val">{{ pt.valor }} ({{ pt.pct }}%)</span>
                    </div>
                    <div class="ind-bar-track">
                      <div class="ind-bar-fill" [style.width.%]="pt.pctMax" [style.background]="pt.color"></div>
                    </div>
                  </div>
                }
              </div>
            </section>

            <section class="ind-chart-card">
              <div class="rrhh-card-head">
                <div>
                  <h3>Nivel educativo</h3>
                  <small>Trabajadores activos</small>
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
                      <div class="ind-bar-fill" [style.width.%]="pt.pctMax" style="background: #7c3aed;"></div>
                    </div>
                  </div>
                } @empty {
                  <p class="empty-muted">Sin datos educativos.</p>
                }
              </div>
            </section>

            <section class="ind-chart-card">
              <div class="rrhh-card-head">
                <div>
                  <h3>{{ tieneDistritos() ? 'Top 5 Distritos' : 'Dotación por planilla' }}</h3>
                  <small>{{ tieneDistritos() ? 'Residencia de activos' : 'Distribución por tipo de planilla' }}</small>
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
                <p class="dist-note">Tip: si agregas la columna <strong>DISTRITO</strong> al Excel, aquí se mostrará el Top 5 automático.</p>
              }
            </section>
          </div>

          <!-- Matriz de indicadores solicitados (A-F) -->
          <details class="matriz-panel">
            <summary>Matriz de indicadores RR. HH. (A–F) · 3 calculados desde este Excel / 7 requieren fuentes adicionales</summary>
            <div class="table-scroll">
              <table class="ind-table">
                <thead>
                  <tr>
                    <th>N.°</th>
                    <th>Grupo</th>
                    <th>Indicador</th>
                    <th>Fórmula</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ind of catalogoIndicadores; track ind.n) {
                    <tr>
                      <td><strong>{{ ind.n }}</strong></td>
                      <td>{{ ind.grupo }}</td>
                      <td><strong>{{ ind.nombre }}</strong></td>
                      <td>{{ ind.formula }}</td>
                      <td>
                        @if (ind.estado === 'disponible') {
                          <span class="ind-pill-ok">✓ Calculado ahora</span>
                        } @else {
                          <span class="ind-pill-pend">Requiere otra fuente</span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </details>
        }

        <!-- ======================================================= -->
        <!-- MODO 2: CONSTRUCTOR LIBRE (CUALQUIER EXCEL / CSV)       -->
        <!-- ======================================================= -->
        @if (!esDatasetRrhh() || modo() === 'libre') {
          <div class="ind-filter-bar">
            <div class="flt-item flt-search">
              <label for="ind-buscar">Búsqueda global</label>
              <input
                id="ind-buscar"
                type="text"
                [ngModel]="busqueda()"
                (ngModelChange)="busqueda.set($event); paginaActual.set(1)"
                placeholder="Buscar en cualquier columna..."
                data-no-uppercase
              />
            </div>

            <div class="flt-item">
              <label for="ind-f1-col">Filtro 1 (Columna)</label>
              <select id="ind-f1-col" [ngModel]="filtro1Col()" (ngModelChange)="cambiarFiltro1Col($event)">
                <option value="">Ninguno</option>
                @for (c of columnas(); track c.nombre) {
                  <option [value]="c.nombre">{{ c.nombre }}</option>
                }
              </select>
            </div>

            @if (filtro1Col()) {
              <div class="flt-item">
                <label for="ind-f1-val">Valor</label>
                <select id="ind-f1-val" [ngModel]="filtro1Val()" (ngModelChange)="filtro1Val.set($event); paginaActual.set(1)">
                  <option value="">Todos</option>
                  @for (v of valoresFiltro1(); track v) {
                    <option [value]="v">{{ v }}</option>
                  }
                </select>
              </div>
            }

            <div class="flt-item">
              <label for="ind-f2-col">Filtro 2 (Columna)</label>
              <select id="ind-f2-col" [ngModel]="filtro2Col()" (ngModelChange)="cambiarFiltro2Col($event)">
                <option value="">Ninguno</option>
                @for (c of columnas(); track c.nombre) {
                  <option [value]="c.nombre">{{ c.nombre }}</option>
                }
              </select>
            </div>

            @if (filtro2Col()) {
              <div class="flt-item">
                <label for="ind-f2-val">Valor</label>
                <select id="ind-f2-val" [ngModel]="filtro2Val()" (ngModelChange)="filtro2Val.set($event); paginaActual.set(1)">
                  <option value="">Todos</option>
                  @for (v of valoresFiltro2(); track v) {
                    <option [value]="v">{{ v }}</option>
                  }
                </select>
              </div>
            }

            @if (columnasNumericas().length > 0) {
              <div class="flt-item">
                <label for="ind-kpi-col">KPI Numérico</label>
                <select id="ind-kpi-col" [ngModel]="columnaKpiNum()" (ngModelChange)="columnaKpiNum.set($event)">
                  @for (c of columnasNumericas(); track c.nombre) {
                    <option [value]="c.nombre">{{ c.nombre }}</option>
                  }
                </select>
              </div>
            }
          </div>

          <div class="ind-kpi-grid">
            <div class="ind-kpi-card accent-orange">
              <span class="kpi-lbl">Registros Activos</span>
              <strong class="kpi-num">{{ filasFiltradas().length | number:'1.0-0' }}</strong>
              <small>De {{ filasRaw().length | number:'1.0-0' }} en el archivo</small>
            </div>
            <div class="ind-kpi-card">
              <span class="kpi-lbl">Columnas</span>
              <strong class="kpi-num">{{ columnas().length }}</strong>
              <small>{{ columnasNumericas().length }} numéricas · {{ columnas().length - columnasNumericas().length }} texto</small>
            </div>
            @if (kpiNumericoStats(); as kpi) {
              <div class="ind-kpi-card accent-blue">
                <span class="kpi-lbl">Suma · {{ columnaKpiNum() }}</span>
                <strong class="kpi-num">{{ formatNum(kpi.suma) }}</strong>
                <small>{{ kpi.validos }} valor(es) numérico(s)</small>
              </div>
              <div class="ind-kpi-card accent-green">
                <span class="kpi-lbl">Promedio · {{ columnaKpiNum() }}</span>
                <strong class="kpi-num">{{ formatNum(kpi.promedio) }}</strong>
                <small>Mín {{ formatNum(kpi.min) }} · Máx {{ formatNum(kpi.max) }}</small>
              </div>
            }
          </div>

          <div class="ind-charts-grid">
            @for (card of tarjetas(); track card.id) {
              <section class="ind-chart-card">
                <div class="card-head">
                  <input
                    type="text"
                    class="card-title-input"
                    [ngModel]="card.titulo"
                    (ngModelChange)="actualizarTarjeta(card.id, { titulo: $event })"
                    placeholder="Título del indicador"
                    data-no-uppercase
                  />
                  @if (tarjetas().length > 1) {
                    <button type="button" class="card-remove-btn" (click)="eliminarTarjeta(card.id)" title="Eliminar indicador">✕</button>
                  }
                </div>

                <div class="card-controls">
                  <label>
                    Agrupar por
                    <select [ngModel]="card.grupoCol" (ngModelChange)="onCambioGrupo(card, $event)">
                      @for (c of columnas(); track c.nombre) {
                        <option [value]="c.nombre">{{ c.nombre }}</option>
                      }
                    </select>
                  </label>

                  <label>
                    Métrica
                    <select [ngModel]="card.metrica" (ngModelChange)="onCambioMetrica(card, $event)">
                      <option value="conteo">Conteo</option>
                      @if (columnasNumericas().length > 0) {
                        <option value="suma">Suma</option>
                        <option value="promedio">Promedio</option>
                      }
                    </select>
                  </label>

                  @if (card.metrica !== 'conteo' && columnasNumericas().length > 0) {
                    <label>
                      Valor
                      <select [ngModel]="card.valorCol" (ngModelChange)="actualizarTarjeta(card.id, { valorCol: $event })">
                        @for (c of columnasNumericas(); track c.nombre) {
                          <option [value]="c.nombre">{{ c.nombre }}</option>
                        }
                      </select>
                    </label>
                  }

                  <label>
                    Gráfico
                    <select [ngModel]="card.tipoGrafico" (ngModelChange)="actualizarTarjeta(card.id, { tipoGrafico: $event })">
                      <option value="barras-h">Barras horizontales</option>
                      <option value="barras-v">Barras verticales</option>
                      <option value="dona">Dona</option>
                    </select>
                  </label>

                  <label>
                    Mostrar
                    <select [ngModel]="card.topN" (ngModelChange)="actualizarTarjeta(card.id, { topN: +$event })">
                      <option [value]="5">Top 5</option>
                      <option [value]="8">Top 8</option>
                      <option [value]="12">Top 12</option>
                      <option [value]="999">Todos</option>
                    </select>
                  </label>
                </div>

                @if (calcularPuntos(card); as puntos) {
                  @if (puntos.length === 0) {
                    <p class="empty-muted">No hay datos para mostrar con los filtros actuales.</p>
                  } @else if (card.tipoGrafico === 'barras-h') {
                    <div class="ind-bars-h scroll-slim">
                      @for (pt of puntos; track pt.label) {
                        <div class="ind-bar-row">
                          <div class="ind-bar-meta">
                            <span class="ind-bar-lbl" [title]="pt.label">{{ pt.label }}</span>
                            <span class="ind-bar-val">{{ formatNum(pt.valor) }} ({{ pt.pct }}%)</span>
                          </div>
                          <div class="ind-bar-track">
                            <div class="ind-bar-fill" [style.width.%]="pt.pctMax" [style.background]="pt.color"></div>
                          </div>
                        </div>
                      }
                    </div>
                  } @else if (card.tipoGrafico === 'barras-v') {
                    <div class="ind-bars-v">
                      @for (pt of puntos; track pt.label) {
                        <div class="col-v" [title]="pt.label + ': ' + formatNum(pt.valor) + ' (' + pt.pct + '%)'">
                          <span class="col-v-val">{{ formatShort(pt.valor) }}</span>
                          <div class="col-v-track">
                            <div class="col-v-fill" [style.height.%]="pt.pctMax" [style.background]="pt.color"></div>
                          </div>
                          <span class="col-v-lbl">{{ pt.label }}</span>
                        </div>
                      }
                    </div>
                  } @else {
                    <div class="ind-donut-wrap">
                      <svg viewBox="0 0 140 140" class="ind-donut-svg" aria-label="Gráfico de dona">
                        <circle cx="70" cy="70" r="52" fill="none" stroke="#f1f5f9" stroke-width="20" />
                        @for (seg of calcularDonut(puntos); track seg.label) {
                          <circle
                            cx="70" cy="70" r="52" fill="none"
                            [attr.stroke]="seg.color"
                            stroke-width="20"
                            [attr.stroke-dasharray]="seg.dashArray"
                            [attr.stroke-dashoffset]="seg.dashOffset"
                            transform="rotate(-90 70 70)"
                          />
                        }
                        <text x="70" y="67" text-anchor="middle" class="donut-num">{{ formatShort(totalPuntos(puntos)) }}</text>
                        <text x="70" y="83" text-anchor="middle" class="donut-lbl">Total</text>
                      </svg>
                      <div class="ind-donut-legend scroll-slim">
                        @for (pt of puntos; track pt.label) {
                          <div class="leg-row">
                            <span class="leg-dot" [style.background]="pt.color"></span>
                            <span class="leg-name" [title]="pt.label">{{ pt.label }}</span>
                            <strong class="leg-val">{{ formatNum(pt.valor) }} ({{ pt.pct }}%)</strong>
                          </div>
                        }
                      </div>
                    </div>
                  }
                }
              </section>
            }
          </div>
        }

        <!-- Vista previa tabular paginada (siempre disponible abajo) -->
        <section class="ind-table-card">
          <div class="table-head">
            <h3>Detalle de registros filtrados</h3>
            <span class="tbl-count">
              Mostrando {{ rangoTablaTexto() }} de {{ filasFiltradas().length | number:'1.0-0' }}
            </span>
          </div>
          <div class="table-scroll">
            <table class="ind-table">
              <thead>
                <tr>
                  @for (c of columnasVisibles(); track c.nombre) {
                    <th>{{ c.nombre }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of filasPaginadas(); track $index) {
                  <tr>
                    @for (c of columnasVisibles(); track c.nombre) {
                      <td>{{ row[c.nombre] || '-' }}</td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="columnasVisibles().length" class="empty-muted center-txt">
                      Sin registros que coincidan con el filtro.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (totalPaginas() > 1) {
            <div class="ind-pag">
              <button type="button" class="btn-secondary btn-sm" (click)="paginaActual.set(paginaActual() - 1)" [disabled]="paginaActual() <= 1">Anterior</button>
              <span>Página {{ paginaActual() }} de {{ totalPaginas() }}</span>
              <button type="button" class="btn-secondary btn-sm" (click)="paginaActual.set(paginaActual() + 1)" [disabled]="paginaActual() >= totalPaginas()">Siguiente</button>
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: [`
    .ind-container { display: flex; flex-direction: column; gap: 1rem; }

    .upload-dropzone {
      background: #fff;
      border: 2px dashed #cbd5e1;
      border-radius: 14px;
      padding: 3rem 1.5rem;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.9rem;
      transition: border-color 0.18s ease, background 0.18s ease;
    }
    .upload-dropzone.dragging { border-color: #F58426; background: #fff7ed; }
    .upload-icon-wrap { width: 58px; height: 58px; border-radius: 16px; background: #fff7ed; color: #F58426; display: flex; align-items: center; justify-content: center; }
    .upload-icon-wrap svg { width: 30px; height: 30px; }
    .upload-dropzone h2 { margin: 0; font-size: 1.25rem; font-weight: 800; color: #0f172a; }
    .upload-desc { margin: 0; max-width: 560px; color: #475569; font-size: 0.92rem; line-height: 1.5; }
    .upload-btn { cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0.72rem 1.5rem; font-weight: 700; }
    .upload-formats { display: flex; gap: 0.45rem; flex-wrap: wrap; justify-content: center; }
    .fmt-pill { font-size: 0.72rem; font-weight: 800; padding: 0.22rem 0.6rem; border-radius: 999px; background: #f1f5f9; color: #334155; border: 1px solid #e2e8f0; }
    .upload-status { color: #c2410c; font-weight: 600; margin: 0; }
    .ind-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; border-radius: 8px; padding: 0.7rem 0.95rem; font-size: 0.88rem; font-weight: 600; }

    .ind-file-bar {
      background: #fff;
      border: 1px solid #dce4ed;
      border-radius: 12px;
      padding: 0.9rem 1.15rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.85rem;
      flex-wrap: wrap;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
    }
    .file-info { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
    .file-badge { background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; font-size: 0.68rem; font-weight: 800; padding: 0.25rem 0.6rem; border-radius: 999px; white-space: nowrap; }
    .file-badge.badge-rrhh { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
    .file-info strong { display: block; color: #0f172a; font-size: 0.95rem; word-break: break-word; }
    .file-info small { color: #64748b; font-size: 0.8rem; }
    .file-actions { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .sheet-picker { display: flex; align-items: center; gap: 0.35rem; font-size: 0.82rem; font-weight: 600; }
    .sheet-picker select { padding: 0.35rem 0.55rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.82rem; }
    .btn-sm { padding: 0.44rem 0.8rem; font-size: 0.8rem; }
    .file-replace-btn { cursor: pointer; display: inline-flex; align-items: center; }
    .btn-clear { background: #fff; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .btn-clear:hover { background: #fef2f2; }

    .mode-switch { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .mode-btn { padding: 0.5rem 1rem; border-radius: 9px; border: 1px solid #d8e2ed; background: #fff; color: #334155; font-size: 0.86rem; font-weight: 700; cursor: pointer; }
    .mode-btn.active { background: #163b68; border-color: #163b68; color: #fff; }

    .ind-filter-bar {
      background: #fff;
      border: 1px solid #dce4ed;
      border-radius: 12px;
      padding: 0.85rem 1.05rem;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 0.7rem;
      align-items: end;
    }
    .rrhh-filter-bar { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
    .flt-item { display: flex; flex-direction: column; gap: 0.25rem; }
    .flt-item label { font-size: 0.74rem; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.04em; }
    .flt-item input, .flt-item select { padding: 0.5rem 0.65rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.85rem; background: #f8fafc; min-width: 0; }
    .flt-btn-col { justify-content: flex-end; }
    .btn-reset-flt { width: 100%; height: 37px; }

    .ind-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0.75rem; }
    .rrhh-kpi-grid { grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); }
    .ind-kpi-card {
      background: #fff;
      border: 1px solid #dce4ed;
      border-left: 4px solid #64748b;
      border-radius: 12px;
      padding: 0.85rem 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }
    .ind-kpi-card.accent-orange { border-left-color: #F58426; }
    .ind-kpi-card.accent-blue { border-left-color: #2563eb; }
    .ind-kpi-card.accent-green { border-left-color: #16a34a; }
    .ind-kpi-card.accent-red { border-left-color: #dc2626; }
    .ind-kpi-card.accent-purple { border-left-color: #7c3aed; }
    .ind-kpi-card.accent-teal { border-left-color: #0d9488; }
    .kpi-lbl { font-size: 0.72rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-num { font-size: 1.45rem; font-weight: 800; color: #0f172a; line-height: 1.15; }
    .ind-kpi-card small { font-size: 0.75rem; color: #64748b; }

    .rrhh-charts-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 0.9rem; }
    .rrhh-charts-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.9rem; }
    .ind-charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 0.9rem; }

    .ind-chart-card {
      background: #fff;
      border: 1px solid #dce4ed;
      border-radius: 12px;
      padding: 0.95rem 1.05rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      min-width: 0;
    }
    .rrhh-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; flex-wrap: wrap; border-bottom: 1px solid #f1f5f9; padding-bottom: 0.55rem; }
    .rrhh-card-head h3 { margin: 0; font-size: 0.98rem; font-weight: 800; color: #0f172a; }
    .rrhh-card-head small { color: #64748b; font-size: 0.76rem; }
    .legend-inline { display: flex; gap: 0.85rem; font-size: 0.76rem; font-weight: 700; color: #475569; }
    .legend-inline span { display: inline-flex; align-items: center; gap: 0.35rem; }
    .dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .dot-ing { background: #2563eb; }
    .dot-ces { background: #F58426; }

    .dual-bars-wrap { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 0.35rem; height: 210px; align-items: end; padding-top: 0.5rem; }
    .dual-col { display: flex; flex-direction: column; align-items: center; gap: 0.3rem; height: 100%; min-width: 0; transition: opacity 0.15s ease; }
    .dual-col-dim { opacity: 0.32; }
    .dual-tracks { flex: 1; width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 3px; }
    .dual-bar { width: 42%; min-width: 8px; max-width: 20px; border-radius: 5px 5px 0 0; position: relative; display: flex; justify-content: center; transition: height 0.3s ease; }
    .dual-bar span { position: absolute; top: -15px; font-size: 0.65rem; font-weight: 800; color: #334155; }
    .bar-ing { background: #2563eb; }
    .bar-ces { background: #F58426; }
    .dual-lbl { font-size: 0.68rem; font-weight: 700; color: #64748b; }

    .card-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
    .card-title-input { flex: 1; border: 1px solid transparent; border-bottom-color: #e2e8f0; padding: 0.3rem 0.25rem; font-size: 1rem; font-weight: 800; color: #0f172a; background: transparent; min-width: 0; }
    .card-title-input:focus { outline: none; border-bottom-color: #F58426; }
    .card-remove-btn { border: none; background: #f1f5f9; color: #64748b; width: 28px; height: 28px; border-radius: 6px; cursor: pointer; font-weight: 700; }
    .card-remove-btn:hover { background: #fee2e2; color: #b91c1c; }
    .card-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(115px, 1fr)); gap: 0.5rem; background: #f8fafc; padding: 0.6rem; border-radius: 8px; border: 1px solid #e2e8f0; }
    .card-controls label { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.7rem; font-weight: 700; color: #475569; text-transform: uppercase; }
    .card-controls select { padding: 0.35rem 0.45rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.79rem; background: #fff; text-transform: none; }

    .ind-bars-h { display: flex; flex-direction: column; gap: 0.58rem; }
    .scroll-slim { max-height: 225px; overflow-y: auto; padding-right: 0.4rem; scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9; }
    .scroll-slim::-webkit-scrollbar { width: 6px; }
    .scroll-slim::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 999px; }
    .scroll-slim::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
    .scroll-slim::-webkit-scrollbar-thumb:hover { background: #F58426; }

    .ind-bar-row { display: flex; flex-direction: column; gap: 0.2rem; }
    .ind-bar-meta { display: flex; justify-content: space-between; gap: 0.5rem; font-size: 0.8rem; }
    .ind-bar-lbl { font-weight: 600; color: #1e293b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ind-bar-val { font-weight: 700; color: #0f172a; white-space: nowrap; }
    .ind-bar-track { height: 9px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
    .ind-bar-fill { height: 100%; border-radius: 999px; transition: width 0.35s ease; }

    .ind-bars-v { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(42px, 1fr); gap: 0.45rem; align-items: end; height: 220px; overflow-x: auto; padding-top: 0.5rem; }
    .col-v { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; height: 100%; min-width: 0; }
    .col-v-val { font-size: 0.72rem; font-weight: 700; color: #334155; }
    .col-v-track { flex: 1; width: 100%; max-width: 34px; background: #f1f5f9; border-radius: 6px 6px 0 0; display: flex; align-items: flex-end; overflow: hidden; }
    .col-v-fill { width: 100%; border-radius: 6px 6px 0 0; transition: height 0.35s ease; }
    .col-v-lbl { font-size: 0.68rem; color: #475569; text-align: center; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .ind-donut-wrap { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; justify-content: center; }
    .ind-donut-svg { width: 132px; height: 132px; flex-shrink: 0; }
    .donut-num { font-size: 20px; font-weight: 800; fill: #0f172a; }
    .donut-lbl { font-size: 11px; font-weight: 600; fill: #64748b; }
    .ind-donut-legend { flex: 1; min-width: 145px; display: flex; flex-direction: column; gap: 0.45rem; }
    .leg-row { display: flex; align-items: center; gap: 0.45rem; font-size: 0.8rem; }
    .leg-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .leg-name { flex: 1; color: #334155; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .leg-val { color: #0f172a; white-space: nowrap; }
    .dist-note { margin: 0.25rem 0 0; font-size: 0.74rem; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 7px; padding: 0.45rem 0.6rem; }

    .matriz-panel { background: #fff; border: 1px solid #dce4ed; border-radius: 12px; padding: 0.8rem 1rem; }
    .matriz-panel summary { font-size: 0.88rem; font-weight: 800; color: #163b68; cursor: pointer; }
    .matriz-panel .table-scroll { margin-top: 0.7rem; }
    .ind-pill-ok { display: inline-flex; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.72rem; font-weight: 700; background: #dcfce7; color: #166534; }
    .ind-pill-pend { display: inline-flex; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.72rem; font-weight: 700; background: #f1f5f9; color: #475569; }

    .ind-table-card { background: #fff; border: 1px solid #dce4ed; border-radius: 12px; padding: 0.95rem 1.05rem; display: flex; flex-direction: column; gap: 0.75rem; }
    .table-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .table-head h3 { margin: 0; font-size: 1rem; font-weight: 800; color: #0f172a; }
    .tbl-count { font-size: 0.8rem; font-weight: 600; color: #64748b; }
    .table-scroll { overflow-x: auto; border: 1px solid #e2e8f0; border-radius: 8px; }
    .ind-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    .ind-table th, .ind-table td { padding: 0.52rem 0.72rem; border-bottom: 1px solid #e2e8f0; text-align: left; white-space: nowrap; }
    .ind-table th { background: #f8fafc; color: #475569; font-weight: 700; font-size: 0.73rem; text-transform: uppercase; letter-spacing: 0.03em; }
    .ind-table tbody tr:hover { background: #fff9f3; }
    .ind-pag { display: flex; justify-content: flex-end; align-items: center; gap: 0.65rem; font-size: 0.82rem; color: #475569; }
    .empty-muted { color: #64748b; font-size: 0.85rem; margin: 0.25rem 0; }
    .center-txt { text-align: center !important; padding: 1.25rem !important; }

    @media (max-width: 1150px) {
      .rrhh-charts-grid, .rrhh-charts-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 720px) {
      .rrhh-charts-grid, .rrhh-charts-grid-3, .ind-charts-grid { grid-template-columns: minmax(0, 1fr); }
      .dual-bars-wrap { overflow-x: auto; grid-template-columns: repeat(12, minmax(36px, 1fr)); }
      .ind-file-bar { padding: 0.85rem; }
      .file-actions { width: 100%; }
      .file-actions > * { flex: 1 1 auto; justify-content: center; text-align: center; }
    }
  `]
})
export class IndicadoresExcelComponent {
  readonly meses = MESES;
  readonly catalogoIndicadores = CATALOGO_INDICADORES_RRHH;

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
  modo = signal<ModoTablero>('rrhh');

  // Filtros RR. HH. (Hialpesa)
  filtroAnio = signal('');
  filtroMes = signal('');
  filtroArea = signal('');
  filtroPuesto = signal('');
  filtroPlanilla = signal('');

  // Filtros modo libre
  busqueda = signal('');
  filtro1Col = signal('');
  filtro1Val = signal('');
  filtro2Col = signal('');
  filtro2Val = signal('');
  columnaKpiNum = signal('');
  tarjetas = signal<TarjetaIndicador[]>([]);
  paginaActual = signal(1);

  archivoCargado = computed(() => this.filasRaw().length > 0);
  columnasNumericas = computed(() => this.columnas().filter(c => c.esNumerica));
  columnasVisibles = computed(() => this.columnas().slice(0, 12));

  // Detección automática del formato RR. HH. Hialpesa
  private colMapRrhh = computed(() => {
    const names = this.columnas().map(c => c.nombre);
    const find = (...aliases: string[]) => names.find(n => {
      const u = this.normalizar(n);
      return aliases.some(a => u === a || u.includes(a));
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
      distrito: find('DISTRITO')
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
        unidadNegocio: (r[m.unidadNegocio] ?? '').trim().toUpperCase(),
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

  periodoDetectado = computed(() => {
    const ceses = this.filasRrhh().map(f => f.fechaCese).filter((d): d is Date => !!d);
    if (ceses.length === 0) return '';
    const max = new Date(Math.max(...ceses.map(d => d.getTime())));
    return `${String(max.getDate()).padStart(2, '0')}/${String(max.getMonth() + 1).padStart(2, '0')}/${max.getFullYear()}`;
  });

  aniosDisponibles = computed(() => {
    const set = new Set<string>();
    for (const f of this.filasRrhh()) {
      if (f.fechaCese) set.add(String(f.fechaCese.getFullYear()));
      if (f.fechaIngreso && f.fechaIngreso.getFullYear() >= 2020) set.add(String(f.fechaIngreso.getFullYear()));
    }
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  });

  areasDisponibles = computed(() => {
    const set = new Set<string>();
    for (const f of this.filasRrhh()) if (f.area) set.add(f.area);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  puestosDisponibles = computed(() => {
    const area = this.filtroArea();
    const set = new Set<string>();
    for (const f of this.filasRrhh()) {
      if (area && f.area !== area) continue;
      if (f.cargo) set.add(f.cargo);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  planillasDisponibles = computed(() => {
    const set = new Set<string>();
    for (const f of this.filasRrhh()) if (f.planilla) set.add(f.planilla);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  // Base filtrada por dimensión organizacional (Área, Puesto, Planilla)
  private rrhhPorDimension = computed(() => {
    const area = this.filtroArea();
    const puesto = this.filtroPuesto();
    const planilla = this.filtroPlanilla();
    return this.filasRrhh().filter(f => {
      if (area && f.area !== area) return false;
      if (puesto && f.cargo !== puesto) return false;
      if (planilla && f.planilla !== planilla) return false;
      return true;
    });
  });

  private rangoPeriodo = computed(() => {
    const anio = this.filtroAnio() ? Number(this.filtroAnio()) : null;
    const mes = this.filtroMes() ? Number(this.filtroMes()) : null;
    if (!anio) return { inicio: null as Date | null, fin: null as Date | null };
    if (mes) {
      const inicio = new Date(anio, mes - 1, 1);
      const fin = new Date(anio, mes, 0, 23, 59, 59, 999);
      return { inicio, fin };
    }
    return {
      inicio: new Date(anio, 0, 1),
      fin: new Date(anio, 11, 31, 23, 59, 59, 999)
    };
  });

  rrhhFiltrado = computed(() => {
    const base = this.rrhhPorDimension();
    const { inicio, fin } = this.rangoPeriodo();
    const mes = this.filtroMes() ? Number(this.filtroMes()) : null;
    return base.filter(f => {
      if (inicio && fin) {
        const ingresoAntesFin = !f.fechaIngreso || f.fechaIngreso <= fin;
        const ceseEnRango = f.fechaCese && f.fechaCese >= inicio && f.fechaCese <= fin;
        const activoEnCierre = f.estado === 'ACTIVO' && ingresoAntesFin;
        return activoEnCierre || Boolean(ceseEnRango);
      }
      if (mes) {
        const ingMes = f.fechaIngreso && f.fechaIngreso.getMonth() + 1 === mes;
        const cesMes = f.fechaCese && f.fechaCese.getMonth() + 1 === mes;
        return f.estado === 'ACTIVO' || Boolean(ingMes || cesMes);
      }
      return true;
    });
  });

  private activosRrhh = computed(() => this.rrhhFiltrado().filter(f => f.estado === 'ACTIVO'));
  private cesesPeriodoRrhh = computed(() => {
    const base = this.rrhhPorDimension();
    const { inicio, fin } = this.rangoPeriodo();
    const mes = this.filtroMes() ? Number(this.filtroMes()) : null;
    return base.filter(f => {
      if (f.estado !== 'CESADO' || !f.fechaCese) return false;
      if (inicio && fin) return f.fechaCese >= inicio && f.fechaCese <= fin;
      if (mes) return f.fechaCese.getMonth() + 1 === mes;
      return true;
    });
  });
  private ingresosPeriodoRrhh = computed(() => {
    const base = this.rrhhPorDimension();
    const { inicio, fin } = this.rangoPeriodo();
    const mes = this.filtroMes() ? Number(this.filtroMes()) : null;
    return base.filter(f => {
      if (!f.fechaIngreso) return false;
      if (inicio && fin) return f.fechaIngreso >= inicio && f.fechaIngreso <= fin;
      if (mes) return f.fechaIngreso.getMonth() + 1 === mes;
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
    let promedioTrabajadores = activos.length;
    if (inicio && fin) {
      const activosInicio = base.filter(f =>
        f.estado !== 'NO_INICIO' &&
        (!f.fechaIngreso || f.fechaIngreso < inicio) &&
        (!f.fechaCese || f.fechaCese >= inicio)
      ).length;
      promedioTrabajadores = (activosInicio + activos.length) / 2 || activos.length || 1;
    }
    const indiceRotacion = promedioTrabajadores > 0 ? (ceses.length / promedioTrabajadores) * 100 : 0;

    const cesesTempranos = ceses.filter(f => {
      if (!f.fechaIngreso || !f.fechaCese) return false;
      const dias = (f.fechaCese.getTime() - f.fechaIngreso.getTime()) / (1000 * 60 * 60 * 24);
      return dias >= 0 && dias < 90;
    }).length;
    const rotacionTemprana = ingresos.length > 0 ? (cesesTempranos / ingresos.length) * 100 : 0;

    const edades = activos.map(f => f.edad).filter((e): e is number => e !== null);
    const edadPromedio = edades.length > 0 ? edades.reduce((a, b) => a + b, 0) / edades.length : 0;

    const fCount = activos.filter(f => f.sexo === 'F').length;
    const mCount = activos.filter(f => f.sexo === 'M').length;
    const totAct = activos.length || 1;

    const discapacitados = activos.filter(f => f.discapacitado).length;
    const sindicalizados = activos.filter(f => f.sindicalizado).length;

    return {
      activos: activos.length,
      cesados: ceses.length,
      noInicio,
      cesesPeriodo: ceses.length,
      ingresosPeriodo: ingresos.length,
      promedioTrabajadores,
      indiceRotacion,
      cesesTempranos,
      rotacionTemprana,
      edadPromedio,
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
    const anio = this.filtroAnio() ? Number(this.filtroAnio()) : null;
    const counts = MESES.map(m => ({ mes: m.num, etiqueta: m.corto, ingresos: 0, ceses: 0 }));
    for (const f of base) {
      if (f.fechaIngreso && (!anio || f.fechaIngreso.getFullYear() === anio)) {
        counts[f.fechaIngreso.getMonth()].ingresos += 1;
      }
      if (f.estado === 'CESADO' && f.fechaCese && (!anio || f.fechaCese.getFullYear() === anio)) {
        counts[f.fechaCese.getMonth()].ceses += 1;
      }
    }
    const max = Math.max(1, ...counts.flatMap(c => [c.ingresos, c.ceses]));
    return counts.map(c => ({
      ...c,
      pctIng: c.ingresos > 0 ? Math.max(6, Math.round((c.ingresos / max) * 84)) : 0,
      pctCes: c.ceses > 0 ? Math.max(6, Math.round((c.ceses / max) * 84)) : 0
    }));
  });

  distGenero = computed<PuntoIndicador[]>(() => {
    const act = this.activosRrhh();
    const total = act.length || 1;
    const m = act.filter(f => f.sexo === 'M').length;
    const fe = act.filter(f => f.sexo === 'F').length;
    const ot = act.length - m - fe;
    const raw = [
      { label: 'Mujer (F)', valor: fe, color: '#db2777' },
      { label: 'Hombre (M)', valor: m, color: '#2563eb' },
      ...(ot > 0 ? [{ label: 'Sin registrar', valor: ot, color: '#94a3b8' }] : [])
    ];
    const max = Math.max(1, ...raw.map(x => x.valor));
    return raw.map(x => ({
      ...x,
      pct: Math.round((x.valor / total) * 100),
      pctMax: Math.round((x.valor / max) * 100)
    }));
  });

  distAreas = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.area || 'SIN ÁREA')));
  distPuestos = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.cargo || 'SIN PUESTO')));
  distCesesArea = computed(() => this.agruparRrhh(this.cesesPeriodoRrhh().map(f => f.area || 'SIN ÁREA')));
  distEducacion = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.nivelEducativo)));
  distPlanillas = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.planilla || 'OTRA')));
  distDistritos = computed(() => this.agruparRrhh(this.activosRrhh().map(f => f.distrito || 'SIN REGISTRAR'), 5));

  distEdades = computed<PuntoIndicador[]>(() => {
    const rangos = [
      { label: '18 – 25 años', min: 18, max: 25, color: '#0891b2' },
      { label: '26 – 35 años', min: 26, max: 35, color: '#2563eb' },
      { label: '36 – 45 años', min: 36, max: 45, color: '#F58426' },
      { label: '46 – 55 años', min: 46, max: 55, color: '#16a34a' },
      { label: '56+ años', min: 56, max: 120, color: '#7c3aed' }
    ];
    const edades = this.activosRrhh().map(f => f.edad).filter((e): e is number => e !== null);
    const total = edades.length || 1;
    const raw = rangos.map(r => ({
      label: r.label,
      valor: edades.filter(e => e >= r.min && e <= r.max).length,
      color: r.color
    }));
    const max = Math.max(1, ...raw.map(x => x.valor));
    return raw.map(x => ({
      ...x,
      pct: Math.round((x.valor / total) * 100),
      pctMax: x.valor > 0 ? Math.max(3, Math.round((x.valor / max) * 100)) : 0
    }));
  });

  // --- Lógica de modo libre (conservada intacta) ---
  valoresFiltro1 = computed(() => this.obtenerValoresUnicos(this.filtro1Col()));
  valoresFiltro2 = computed(() => this.obtenerValoresUnicos(this.filtro2Col()));

  filasFiltradas = computed(() => {
    if (this.esDatasetRrhh() && this.modo() === 'rrhh') {
      const cods = new Set(this.rrhhFiltrado().map(f => `${f.codigo}|${f.dni}|${f.estadoTexto}`));
      return this.filasRaw().filter(r => {
        const m = this.colMapRrhh();
        const k = `${(r[m.codigo] ?? '').trim().toUpperCase()}|${(r[m.dni] ?? '').trim()}|${(r[m.estado] ?? '').trim().toUpperCase()}`;
        return cods.has(k);
      });
    }
    const q = this.busqueda().trim().toLowerCase();
    const f1c = this.filtro1Col();
    const f1v = this.filtro1Val();
    const f2c = this.filtro2Col();
    const f2v = this.filtro2Val();

    return this.filasRaw().filter(row => {
      if (f1c && f1v && (row[f1c] ?? '') !== f1v) return false;
      if (f2c && f2v && (row[f2c] ?? '') !== f2v) return false;
      if (q) {
        const hit = Object.values(row).some(val => String(val ?? '').toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  });

  kpiNumericoStats = computed(() => {
    const col = this.columnaKpiNum();
    if (!col) return null;
    const nums = this.filasFiltradas()
      .map(r => this.parseNumero(r[col]))
      .filter((n): n is number => n !== null);
    if (nums.length === 0) return null;
    const suma = nums.reduce((a, b) => a + b, 0);
    return { suma, promedio: suma / nums.length, min: Math.min(...nums), max: Math.max(...nums), validos: nums.length };
  });

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filasFiltradas().length / MAX_FILAS_POR_PAGINA)));
  filasPaginadas = computed(() => {
    const start = (Math.min(this.paginaActual(), this.totalPaginas()) - 1) * MAX_FILAS_POR_PAGINA;
    return this.filasFiltradas().slice(start, start + MAX_FILAS_POR_PAGINA);
  });
  rangoTablaTexto = computed(() => {
    const total = this.filasFiltradas().length;
    if (total === 0) return '0';
    const pag = Math.min(this.paginaActual(), this.totalPaginas());
    const start = (pag - 1) * MAX_FILAS_POR_PAGINA + 1;
    const end = Math.min(total, pag * MAX_FILAS_POR_PAGINA);
    return `${start}–${end}`;
  });

  onCambioAreaRrhh(area: string): void {
    this.filtroArea.set(area);
    this.filtroPuesto.set('');
    this.paginaActual.set(1);
  }

  limpiarFiltrosRrhh(): void {
    this.filtroAnio.set('');
    this.filtroMes.set('');
    this.filtroArea.set('');
    this.filtroPuesto.set('');
    this.filtroPlanilla.set('');
    this.paginaActual.set(1);
  }

  onDragOver(ev: DragEvent): void { ev.preventDefault(); this.arrastrando.set(true); }

  onDrop(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando.set(false);
    const file = ev.dataTransfer?.files?.[0];
    if (file) void this.procesarArchivo(file);
  }

  onFileSelected(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) void this.procesarArchivo(file);
  }

  async procesarArchivo(file: File): Promise<void> {
    this.errorMsg.set(null);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'xls') {
      this.errorMsg.set('El formato binario antiguo .xls no es compatible en navegador. Guarda el archivo como .xlsx o .csv.');
      return;
    }
    if (!['xlsx', 'csv', 'tsv', 'txt'].includes(ext)) {
      this.errorMsg.set('Formato no soportado. Usa archivos .xlsx, .csv, .tsv o .txt.');
      return;
    }

    this.cargando.set(true);
    try {
      this.workbookSheets.clear();
      if (ext === 'xlsx') {
        await this.cargarExcel(file);
      } else {
        const text = await file.text();
        const rows = this.parseDelimitedText(text, ext === 'tsv' ? '\t' : undefined);
        if (rows.length === 0) throw new Error('El archivo no contiene filas con datos.');
        this.workbookSheets.set('Datos', rows);
      }

      const sheetNames = Array.from(this.workbookSheets.keys());
      if (sheetNames.length === 0) throw new Error('No se encontraron hojas con datos en el archivo.');

      this.nombreArchivo.set(file.name);
      this.hojasDisponibles.set(sheetNames);
      this.cambiarHoja(sheetNames[0]);
    } catch (err: any) {
      this.errorMsg.set(err?.message || 'No se pudo leer el archivo seleccionado.');
    } finally {
      this.cargando.set(false);
    }
  }

  private async crearWorkbook(): Promise<import('exceljs').Workbook> {
    const excelMod = await import('exceljs') as unknown as {
      Workbook?: new () => import('exceljs').Workbook;
      default?: { Workbook?: new () => import('exceljs').Workbook };
    };
    const WorkbookCtor = excelMod.Workbook ?? excelMod.default?.Workbook;
    if (!WorkbookCtor) throw new Error('No se pudo inicializar ExcelJS.');
    return new WorkbookCtor();
  }

  private async cargarExcel(file: File): Promise<void> {
    const wb = await this.crearWorkbook();
    await wb.xlsx.load(await file.arrayBuffer());

    for (const ws of wb.worksheets) {
      const matrix: string[][] = [];
      ws.eachRow({ includeEmpty: false }, row => {
        const values = row.values as unknown[];
        const arr: string[] = [];
        for (let i = 1; i < values.length; i++) {
          arr.push(this.extraerTextoCelda(values[i]).trim());
        }
        matrix.push(arr);
      });
      const rows = this.construirFilasDesdeMatriz(matrix);
      if (rows.length > 0) this.workbookSheets.set(ws.name, rows);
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
    const clean = content.replace(/^\uFEFF/, '');
    const lines = clean.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) return [];

    // Detectar delimitador mirando las primeras 10 líneas con más contenido
    const sampleLine = [...lines.slice(0, 10)].sort((a, b) => b.length - a.length)[0];
    const delimiter = forcedDelimiter ?? (
      (sampleLine.match(/;/g)?.length ?? 0) > (sampleLine.match(/,/g)?.length ?? 0)
        ? ';'
        : ((sampleLine.match(/\t/g)?.length ?? 0) > (sampleLine.match(/,/g)?.length ?? 0) ? '\t' : ',')
    );

    const parseLine = (line: string): string[] => {
      const out: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
          else { inQuotes = !inQuotes; }
        } else if (ch === delimiter && !inQuotes) {
          out.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    };

    return this.construirFilasDesdeMatriz(lines.map(parseLine));
  }

  private construirFilasDesdeMatriz(matrix: string[][]): Array<Record<string, string>> {
    if (matrix.length < 2) return [];
    const keywords = ['PLANILLA', 'CODIGO', 'TRABAJADOR', 'FECHA DE INGRESO', 'ACTIVO', 'CARGO', 'AREA', 'DNI', 'SEXO', 'EDAD'];
    let headerIdx = 0;
    let bestScore = -1;
    const scanLimit = Math.min(15, matrix.length);
    for (let i = 0; i < scanLimit; i++) {
      const row = matrix[i];
      const nonEmpty = row.filter(c => c.trim().length > 0);
      const kwHits = nonEmpty.filter(c => keywords.some(k => this.normalizar(c).includes(k))).length;
      const score = kwHits * 10 + nonEmpty.length;
      if (score > bestScore && nonEmpty.length >= 2) {
        bestScore = score;
        headerIdx = i;
      }
    }

    const headers = matrix[headerIdx].map((h, i) => h.trim() || `Columna_${i + 1}`);
    const codIdx = headers.findIndex(h => this.normalizar(h) === 'CODIGO');
    const trabIdx = headers.findIndex(h => this.normalizar(h).includes('TRABAJADOR'));
    const estIdx = headers.findIndex(h => {
      const u = this.normalizar(h);
      return u === 'ACTIVO' || u === 'ESTADO';
    });

    const rows: Array<Record<string, string>> = [];
    for (let i = headerIdx + 1; i < matrix.length; i++) {
      const vals = matrix[i];
      const joinUpper = this.normalizar(vals.slice(0, 4).join(' '));
      // Detener o saltar filas de resumen/pie de página
      if (joinUpper.includes('RESUMEN ') || joinUpper.includes('CUENTA DE CODIGO') || joinUpper.includes('TOTAL GENERAL')) {
        if (codIdx >= 0 && estIdx >= 0) break;
        continue;
      }
      // Si es formato RR. HH., exigir código o trabajador no vacío
      if (codIdx >= 0 && trabIdx >= 0 && !(vals[codIdx] ?? '').trim() && !(vals[trabIdx] ?? '').trim()) {
        continue;
      }
      const obj: Record<string, string> = {};
      let tieneDato = false;
      headers.forEach((h, idx) => {
        const v = (vals[idx] ?? '').trim();
        if (v) tieneDato = true;
        obj[h] = v;
      });
      if (tieneDato) rows.push(obj);
    }
    return rows;
  }

  cambiarHoja(nombreHoja: string): void {
    const rows = this.workbookSheets.get(nombreHoja) ?? [];
    this.hojaActiva.set(nombreHoja);
    this.filasRaw.set(rows);
    this.busqueda.set('');
    this.filtro1Col.set('');
    this.filtro1Val.set('');
    this.filtro2Col.set('');
    this.filtro2Val.set('');
    this.limpiarFiltrosRrhh();

    if (rows.length === 0) {
      this.columnas.set([]);
      this.tarjetas.set([]);
      return;
    }

    const colNames = Object.keys(rows[0]);
    const infos: ColumnaInfo[] = colNames.map(nombre => {
      const noVacios = rows.map(r => (r[nombre] ?? '').trim()).filter(Boolean);
      const numericos = noVacios.filter(v => this.parseNumero(v) !== null).length;
      const esNumerica = noVacios.length > 0 && numericos / noVacios.length >= 0.75;
      const unicos = new Set(noVacios).size;
      return { nombre, esNumerica, valoresUnicos: unicos };
    });

    this.columnas.set(infos);
    const nums = infos.filter(c => c.esNumerica);
    this.columnaKpiNum.set(nums[0]?.nombre ?? '');

    if (this.esDatasetRrhh()) {
      this.modo.set('rrhh');
      const anios = this.aniosDisponibles();
      if (anios.length > 0) this.filtroAnio.set(anios[0]);
    } else {
      this.modo.set('libre');
    }

    const categoricas = infos
      .filter(c => !c.esNumerica && c.valoresUnicos >= 2 && c.valoresUnicos <= 60)
      .sort((a, b) => a.valoresUnicos - b.valoresUnicos);
    const col1 = categoricas[0]?.nombre ?? infos[0].nombre;
    const col2 = categoricas[1]?.nombre ?? infos[Math.min(1, infos.length - 1)].nombre;

    this.tarjetas.set([
      { id: this.nextCardId++, titulo: `Distribución por ${col1}`, grupoCol: col1, metrica: 'conteo', valorCol: nums[0]?.nombre ?? '', tipoGrafico: 'barras-h', topN: 8 },
      { id: this.nextCardId++, titulo: nums[0] ? `${nums[0].nombre} por ${col2}` : `Participación por ${col2}`, grupoCol: col2, metrica: nums[0] ? 'suma' : 'conteo', valorCol: nums[0]?.nombre ?? '', tipoGrafico: categoricas[1] && categoricas[1].valoresUnicos <= 6 ? 'dona' : 'barras-v', topN: 8 }
    ]);
  }

  cambiarFiltro1Col(col: string): void { this.filtro1Col.set(col); this.filtro1Val.set(''); this.paginaActual.set(1); }
  cambiarFiltro2Col(col: string): void { this.filtro2Col.set(col); this.filtro2Val.set(''); this.paginaActual.set(1); }

  agregarTarjeta(): void {
    const cols = this.columnas();
    if (cols.length === 0) return;
    const nums = this.columnasNumericas();
    const col = cols[0].nombre;
    this.tarjetas.update(list => [
      ...list,
      { id: this.nextCardId++, titulo: `Indicador por ${col}`, grupoCol: col, metrica: 'conteo', valorCol: nums[0]?.nombre ?? '', tipoGrafico: 'barras-h', topN: 8 }
    ]);
  }

  eliminarTarjeta(id: number): void { this.tarjetas.update(list => list.filter(t => t.id !== id)); }
  actualizarTarjeta(id: number, patch: Partial<TarjetaIndicador>): void {
    this.tarjetas.update(list => list.map(t => t.id === id ? { ...t, ...patch } : t));
  }

  onCambioGrupo(card: TarjetaIndicador, nuevaCol: string): void {
    const titulo = card.metrica === 'conteo'
      ? `Distribución por ${nuevaCol}`
      : `${card.metrica === 'suma' ? 'Suma' : 'Promedio'} de ${card.valorCol} por ${nuevaCol}`;
    this.actualizarTarjeta(card.id, { grupoCol: nuevaCol, titulo });
  }

  onCambioMetrica(card: TarjetaIndicador, metrica: TipoMetrica): void {
    const valorCol = card.valorCol || this.columnasNumericas()[0]?.nombre || '';
    const titulo = metrica === 'conteo'
      ? `Distribución por ${card.grupoCol}`
      : `${metrica === 'suma' ? 'Suma' : 'Promedio'} de ${valorCol} por ${card.grupoCol}`;
    this.actualizarTarjeta(card.id, { metrica, valorCol, titulo });
  }

  calcularPuntos(card: TarjetaIndicador): PuntoIndicador[] {
    const rows = this.filasFiltradas();
    const mapa = new Map<string, { sum: number; count: number }>();
    for (const row of rows) {
      const key = (row[card.grupoCol] ?? '').trim() || '(Vacío)';
      const entry = mapa.get(key) ?? { sum: 0, count: 0 };
      if (card.metrica === 'conteo') {
        entry.sum += 1; entry.count += 1;
      } else {
        const n = this.parseNumero(row[card.valorCol]);
        if (n !== null) { entry.sum += n; entry.count += 1; }
      }
      mapa.set(key, entry);
    }
    const raw = Array.from(mapa.entries())
      .map(([label, v]) => ({ label, valor: card.metrica === 'promedio' ? (v.count > 0 ? v.sum / v.count : 0) : v.sum }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, card.topN);
    const total = raw.reduce((acc, p) => acc + Math.max(0, p.valor), 0) || 1;
    const max = raw[0]?.valor || 1;
    return raw.map((p, idx) => ({
      label: p.label,
      valor: p.valor,
      pct: Math.round((Math.max(0, p.valor) / total) * 100),
      pctMax: Math.max(2, Math.round((Math.max(0, p.valor) / max) * 100)),
      color: PALETA[idx % PALETA.length]
    }));
  }

  calcularDonut(puntos: PuntoIndicador[]): Array<{ label: string; color: string; dashArray: string; dashOffset: string }> {
    const total = puntos.reduce((acc, p) => acc + Math.max(0, p.valor), 0) || 1;
    const circ = 2 * Math.PI * 52;
    let acc = 0;
    return puntos.map(p => {
      const len = (Math.max(0, p.valor) / total) * circ;
      const seg = { label: p.label, color: p.color, dashArray: `${len} ${Math.max(0, circ - len)}`, dashOffset: `${-acc}` };
      acc += len;
      return seg;
    });
  }

  totalPuntos(puntos: PuntoIndicador[]): number { return puntos.reduce((acc, p) => acc + p.valor, 0); }

  limpiarDatos(): void {
    this.workbookSheets.clear();
    this.nombreArchivo.set('');
    this.hojasDisponibles.set([]);
    this.hojaActiva.set('');
    this.filasRaw.set([]);
    this.columnas.set([]);
    this.tarjetas.set([]);
    this.busqueda.set('');
    this.filtro1Col.set('');
    this.filtro1Val.set('');
    this.filtro2Col.set('');
    this.filtro2Val.set('');
    this.columnaKpiNum.set('');
    this.limpiarFiltrosRrhh();
    this.errorMsg.set(null);
  }

  async exportarResumenExcel(): Promise<void> {
    const wb = await this.crearWorkbook();
    const estiloHeader = (row: import('exceljs').Row) => {
      row.eachCell(cell => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF58426' } };
      });
    };

    if (this.esDatasetRrhh() && this.modo() === 'rrhh') {
      const k = this.kpisRrhh();
      const wsKpi = wb.addWorksheet('KPIs_RRHH');
      estiloHeader(wsKpi.addRow(['Indicador', 'Valor', 'Detalle']));
      wsKpi.addRow(['Dotación activa', k.activos, `Cesados: ${k.cesados} | No inició R.L.: ${k.noInicio}`]);
      wsKpi.addRow(['Índice de rotación (%)', Number(k.indiceRotacion.toFixed(2)), `(${k.cesesPeriodo} / ${k.promedioTrabajadores.toFixed(1)}) × 100`]);
      wsKpi.addRow(['Rotación temprana <90d (%)', Number(k.rotacionTemprana.toFixed(2)), `${k.cesesTempranos} de ${k.ingresosPeriodo} ingresos`]);
      wsKpi.addRow(['Edad promedio', Number(k.edadPromedio.toFixed(1)), `Mujeres: ${k.pctF.toFixed(1)}% | Hombres: ${k.pctM.toFixed(1)}%`]);
      wsKpi.addRow(['Discapacidad (%)', Number(k.pctDiscapacitados.toFixed(2)), `${k.discapacitados} trabajadores`]);
      wsKpi.addRow(['Sindicalizados (%)', Number(k.pctSindicalizados.toFixed(2)), `${k.sindicalizados} trabajadores`]);
      wsKpi.columns = [{ width: 30 }, { width: 16 }, { width: 36 }];

      const addSheet = (name: string, colTitle: string, pts: PuntoIndicador[]) => {
        const ws = wb.addWorksheet(name);
        estiloHeader(ws.addRow([colTitle, 'Cantidad', 'Porcentaje (%)']));
        pts.forEach(p => ws.addRow([p.label, p.valor, p.pct]));
        ws.columns = [{ width: 36 }, { width: 14 }, { width: 16 }];
      };
      addSheet('Areas_Activos', 'Área', this.distAreas());
      addSheet('Puestos_Activos', 'Puesto / Cargo', this.distPuestos());
      addSheet('Ceses_por_Area', 'Área', this.distCesesArea());
      addSheet('Planillas', 'Planilla', this.distPlanillas());
      addSheet('Edades', 'Rango', this.distEdades());
      addSheet('Nivel_Educativo', 'Nivel', this.distEducacion());

      const wsMes = wb.addWorksheet('Ingresos_vs_Ceses');
      estiloHeader(wsMes.addRow(['Mes', 'Ingresos', 'Ceses']));
      this.serieMensual().forEach(m => wsMes.addRow([m.etiqueta, m.ingresos, m.ceses]));
      wsMes.columns = [{ width: 16 }, { width: 14 }, { width: 14 }];
    } else {
      for (let i = 0; i < this.tarjetas().length; i++) {
        const card = this.tarjetas()[i];
        const safeName = (card.titulo || `Indicador_${i + 1}`).replace(/[\\/?*[\]:]/g, '').slice(0, 28) || `Indicador_${i + 1}`;
        const ws = wb.addWorksheet(`${i + 1}_${safeName}`.slice(0, 31));
        estiloHeader(ws.addRow([card.grupoCol, card.metrica === 'conteo' ? 'Cantidad' : `${card.metrica.toUpperCase()} (${card.valorCol})`, 'Porcentaje (%)']));
        for (const p of this.calcularPuntos(card)) ws.addRow([p.label, Number(p.valor.toFixed(2)), p.pct]);
        ws.columns = [{ width: 32 }, { width: 20 }, { width: 16 }];
      }
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Indicadores_RRHH_HIALPESA_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  formatNum(n: number): string {
    if (!Number.isFinite(n)) return '0';
    return Number.isInteger(n)
      ? n.toLocaleString('es-PE')
      : n.toLocaleString('es-PE', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  }

  formatShort(n: number): string {
    if (!Number.isFinite(n)) return '0';
    if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  private agruparRrhh(valores: string[], topN = 999): PuntoIndicador[] {
    const mapa = new Map<string, number>();
    for (const v of valores) {
      const k = v.trim() || 'SIN REGISTRAR';
      mapa.set(k, (mapa.get(k) ?? 0) + 1);
    }
    const raw = Array.from(mapa.entries())
      .map(([label, valor]) => ({ label, valor }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, topN);
    const total = valores.length || 1;
    const max = raw[0]?.valor || 1;
    return raw.map((x, idx) => ({
      ...x,
      pct: Math.round((x.valor / total) * 100),
      pctMax: Math.max(2, Math.round((x.valor / max) * 100)),
      color: PALETA[idx % PALETA.length]
    }));
  }

  private obtenerValoresUnicos(col: string): string[] {
    if (!col) return [];
    const set = new Set<string>();
    for (const r of this.filasRaw()) {
      const v = (r[col] ?? '').trim();
      if (v) set.add(v);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  private normalizar(s: string): string {
    return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
  }

  private parseFecha(raw?: string): Date | null {
    if (!raw) return null;
    const s = raw.trim();
    if (!s) return null;
    // yyyy-MM-dd
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (iso) {
      const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
      return Number.isNaN(d.getTime()) ? null : d;
    }
    // dd/MM/yyyy
    const lat = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(s);
    if (lat) {
      const d = new Date(Number(lat[3]), Number(lat[2]) - 1, Number(lat[1]));
      return Number.isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  private parseNumero(raw?: string): number | null {
    if (!raw) return null;
    const cleaned = raw.replace(/[S/$,\s%]/gi, '').replace(/,/g, '');
    if (!cleaned || cleaned === '-' || cleaned === '.') return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }
}

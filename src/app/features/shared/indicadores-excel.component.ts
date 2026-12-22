import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAX_FILAS_POR_PAGINA } from '../../core/utils/listado.utils';

type TipoMetrica = 'conteo' | 'suma' | 'promedio';
type TipoGrafico = 'barras-h' | 'barras-v' | 'dona';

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

const PALETA = [
  '#F58426', '#2563eb', '#16a34a', '#7c3aed', '#0891b2',
  '#dc2626', '#d97706', '#0d9488', '#db2777', '#4f46e5',
  '#65a30d', '#ea580c'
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
          <h2>Carga tu archivo de datos para generar indicadores</h2>
          <p class="upload-desc">
            Arrastra y suelta un archivo <strong>Excel (.xlsx)</strong>, <strong>CSV (.csv)</strong>,
            <strong>TSV (.tsv)</strong> o <strong>TXT</strong>. Los datos se procesan únicamente en memoria
            de forma temporal para crear dashboards dinámicos al instante.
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
            <span class="file-badge">DATA TEMPORAL</span>
            <div>
              <strong>{{ nombreArchivo() }}</strong>
              <small>
                {{ filasFiltradas().length }} de {{ filasRaw().length }} registros ·
                {{ columnas().length }} columnas ({{ columnasNumericas().length }} numéricas)
              </small>
            </div>
          </div>

          <div class="file-actions">
            @if (hojasDisponibles().length > 1) {
              <div class="sheet-picker">
                <label for="ind-hoja">Hoja:</label>
                <select
                  id="ind-hoja"
                  [ngModel]="hojaActiva()"
                  (ngModelChange)="cambiarHoja($event)"
                >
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
            <button type="button" class="btn-primary btn-sm" (click)="agregarTarjeta()">
              + Agregar indicador
            </button>
            <button type="button" class="btn-clear btn-sm" (click)="limpiarDatos()">
              Limpiar
            </button>
          </div>
        </div>

        @if (errorMsg()) {
          <div class="ind-error" role="alert">{{ errorMsg() }}</div>
        }

        <!-- Barra de filtros dinámicos -->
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

        <!-- KPIs dinámicos -->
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

        <!-- Tarjetas de Gráficos / Indicadores -->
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
                  <button
                    type="button"
                    class="card-remove-btn"
                    (click)="eliminarTarjeta(card.id)"
                    title="Eliminar indicador"
                  >
                    ✕
                  </button>
                }
              </div>

              <!-- Controles de configuración del gráfico -->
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

              <!-- Render del gráfico -->
              @if (calcularPuntos(card); as puntos) {
                @if (puntos.length === 0) {
                  <p class="empty-muted">No hay datos para mostrar con los filtros actuales.</p>
                } @else if (card.tipoGrafico === 'barras-h') {
                  <div class="ind-bars-h">
                    @for (pt of puntos; track pt.label) {
                      <div class="bar-h-row">
                        <div class="bar-h-meta">
                          <span class="bar-h-lbl" [title]="pt.label">{{ pt.label }}</span>
                          <strong class="bar-h-val">{{ formatNum(pt.valor) }} ({{ pt.pct }}%)</strong>
                        </div>
                        <div class="bar-h-track">
                          <div class="bar-h-fill" [style.width.%]="pt.pctMax" [style.background]="pt.color"></div>
                        </div>
                      </div>
                    }
                  </div>
                } @else if (card.tipoGrafico === 'barras-v') {
                  <div class="ind-bars-v-wrap">
                    <div class="ind-bars-v">
                      @for (pt of puntos; track pt.label) {
                        <div class="bar-v-col" [title]="pt.label + ': ' + formatNum(pt.valor) + ' (' + pt.pct + '%)'">
                          <span class="bar-v-num">{{ formatShort(pt.valor) }}</span>
                          <div class="bar-v-track">
                            <div class="bar-v-fill" [style.height.%]="pt.pctMax" [style.background]="pt.color"></div>
                          </div>
                          <span class="bar-v-lbl">{{ pt.label }}</span>
                        </div>
                      }
                    </div>
                  </div>
                } @else {
                  <div class="ind-donut-layout">
                    <svg viewBox="0 0 140 140" class="ind-donut-svg">
                      <circle cx="70" cy="70" r="52" fill="none" stroke="#f1f5f9" stroke-width="18" />
                      @for (seg of calcularDonut(puntos); track seg.label) {
                        <circle
                          cx="70"
                          cy="70"
                          r="52"
                          fill="none"
                          [attr.stroke]="seg.color"
                          stroke-width="18"
                          [attr.stroke-dasharray]="seg.dashArray"
                          [attr.stroke-dashoffset]="seg.dashOffset"
                          transform="rotate(-90 70 70)"
                        />
                      }
                      <text x="70" y="67" text-anchor="middle" class="donut-num">{{ formatShort(totalPuntos(puntos)) }}</text>
                      <text x="70" y="83" text-anchor="middle" class="donut-lbl">Total</text>
                    </svg>
                    <div class="ind-donut-legend">
                      @for (pt of puntos; track pt.label) {
                        <div class="legend-row">
                          <span class="legend-dot" [style.background]="pt.color"></span>
                          <span class="legend-name" [title]="pt.label">{{ pt.label }}</span>
                          <strong class="legend-val">{{ formatNum(pt.valor) }} ({{ pt.pct }}%)</strong>
                        </div>
                      }
                    </div>
                  </div>
                }
              }
            </section>
          }
        </div>

        <!-- Vista previa de datos cargados -->
        <section class="ind-preview-card">
          <div class="preview-head">
            <div>
              <h3>Vista previa de datos cargados</h3>
              <span class="preview-sub">Mostrando página {{ paginaSegura() }} de {{ totalPaginas() }} ({{ filasFiltradas().length }} registros)</span>
            </div>
            <div class="preview-controls">
              <label>
                Filas:
                <select [ngModel]="tamanoPagina()" (ngModelChange)="tamanoPagina.set(+$event); paginaActual.set(1)">
                  <option [value]="10">10</option>
                  <option [value]="25">25</option>
                  <option [value]="50">50</option>
                </select>
              </label>
            </div>
          </div>

          <div class="table-scroll">
            <table class="ind-table">
              <thead>
                <tr>
                  <th>#</th>
                  @for (c of columnas(); track c.nombre) {
                    <th>{{ c.nombre }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (fila of filasPaginadas(); track $index) {
                  <tr>
                    <td class="col-idx">{{ (paginaSegura() - 1) * tamanoPagina() + $index + 1 }}</td>
                    @for (c of columnas(); track c.nombre) {
                      <td>{{ fila[c.nombre] || '-' }}</td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td [attr.colspan]="columnas().length + 1" class="empty-cell">
                      No hay registros que coincidan con los filtros aplicados.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (totalPaginas() > 1) {
            <div class="ind-pagination">
              <button type="button" class="btn-secondary btn-sm" (click)="paginaActual.set(paginaSegura() - 1)" [disabled]="paginaSegura() <= 1">
                ← Anterior
              </button>
              <span>Página {{ paginaSegura() }} de {{ totalPaginas() }}</span>
              <button type="button" class="btn-secondary btn-sm" (click)="paginaActual.set(paginaSegura() + 1)" [disabled]="paginaSegura() >= totalPaginas()">
                Siguiente →
              </button>
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: [`
    .ind-container { display: flex; flex-direction: column; gap: 1.15rem; }
    .upload-dropzone { background: linear-gradient(145deg,#fffaf5,#ffffff) !important; border-color:#ffc489 !important; box-shadow: 0 8px 28px rgba(29,48,76,.06); }
    .upload-icon-wrap { background:#fff1e1 !important; color:#ef7900 !important; }
    .upload-dropzone {
      background: #ffffff;
      border: 2px dashed #cbd5e1;
      border-radius: 16px;
      padding: 3.25rem 2rem;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.9rem;
      transition: all 0.2s ease;
    }
    .upload-dropzone.dragging {
      border-color: var(--color-primary);
      background: #FFF6EE;
    }
    .upload-icon-wrap {
      width: 60px;
      height: 60px;
      border-radius: 16px;
      background: #FFF6EE;
      color: var(--color-primary);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .upload-icon-wrap svg { width: 32px; height: 32px; }
    .upload-dropzone h2 { font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0; }
    .upload-desc { max-width: 560px; font-size: 0.92rem; color: #64748b; line-height: 1.55; margin: 0; }
    .upload-btn { cursor: pointer; display: inline-flex; align-items: center; padding: 0.78rem 1.5rem; margin-top: 0.35rem; }
    .upload-formats { display: flex; gap: 0.45rem; flex-wrap: wrap; justify-content: center; margin-top: 0.25rem; }
    .fmt-pill { font-size: 0.72rem; font-weight: 800; color: #475569; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 999px; padding: 0.2rem 0.6rem; }
    .upload-status { font-size: 0.9rem; font-weight: 600; color: var(--color-primary); margin: 0; }
    .ind-error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 0.75rem 1rem; border-radius: 10px; font-size: 0.88rem; font-weight: 600; }

    .ind-file-bar {
      background: #ffffff;
      border: 1px solid var(--color-border);
      border-radius: 12px;
      padding: 0.95rem 1.15rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 0.85rem;
      box-shadow: var(--shadow-sm);
    }
    .file-info { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
    .file-info strong { display: block; font-size: 0.95rem; color: #0f172a; }
    .file-info small { display: block; font-size: 0.8rem; color: #64748b; }
    .file-badge {
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #C85E0A;
      background: #FFF6EE;
      border: 1px solid #FDE2C8;
      padding: 0.25rem 0.6rem;
      border-radius: 999px;
      white-space: nowrap;
    }
    .file-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 0.5rem; }
    .sheet-picker { display: flex; align-items: center; gap: 0.4rem; font-size: 0.84rem; font-weight: 600; color: #475569; }
    .sheet-picker select { padding: 0.4rem 0.6rem; border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; font-size: 0.84rem; }
    .file-replace-btn { cursor: pointer; display: inline-flex; align-items: center; }
    .btn-sm { padding: 0.48rem 0.85rem; font-size: 0.82rem; border-radius: 8px; }
    .btn-clear {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-clear:hover { background: #fee2e2; }

    .ind-filter-bar {
      background: #ffffff;
      border: 1px solid var(--color-border);
      border-radius: 12px;
      padding: 0.9rem 1.1rem;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 0.75rem;
      box-shadow: var(--shadow-sm);
    }
    .flt-item { display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
    .flt-item label { font-size: 0.74rem; font-weight: 700; text-transform: uppercase; color: #64748b; }
    .flt-item input, .flt-item select {
      width: 100%;
      padding: 0.52rem 0.65rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.86rem;
      background: #f8fafc;
    }
    .flt-item input:focus, .flt-item select:focus { outline: none; border-color: var(--color-primary); background: #fff; }

    .ind-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 0.9rem;
    }
    .ind-kpi-card {
      background: #ffffff;
      border: 1px solid var(--color-border);
      border-left: 4px solid #64748b;
      border-radius: 12px;
      padding: 1rem 1.15rem;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .ind-kpi-card.accent-orange { border-left-color: #F58426; }
    .ind-kpi-card.accent-blue { border-left-color: #2563eb; }
    .ind-kpi-card.accent-green { border-left-color: #16a34a; }
    .kpi-lbl { font-size: 0.74rem; font-weight: 700; text-transform: uppercase; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kpi-num { font-size: 1.75rem; font-weight: 800; color: #0f172a; line-height: 1.15; }
    .ind-kpi-card small { font-size: 0.78rem; color: #64748b; }

    .ind-charts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
      gap: 1.1rem;
    }
    .ind-chart-card {
      background: #ffffff;
      border: 1px solid var(--color-border);
      border-radius: 14px;
      padding: 1.15rem;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      min-width: 0;
    }
    .card-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
    .card-title-input {
      flex: 1;
      border: none;
      border-bottom: 1px dashed transparent;
      font-size: 1.02rem;
      font-weight: 800;
      color: #0f172a;
      padding: 0.2rem 0.1rem;
      background: transparent;
      min-width: 0;
    }
    .card-title-input:focus, .card-title-input:hover { outline: none; border-bottom-color: #cbd5e1; }
    .card-remove-btn {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      border: 1px solid #fecaca;
      background: #fef2f2;
      color: #dc2626;
      font-weight: 800;
      cursor: pointer;
      flex-shrink: 0;
    }
    .card-controls {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(115px, 1fr));
      gap: 0.5rem;
      background: #f8fafc;
      border: 1px solid #f1f5f9;
      border-radius: 10px;
      padding: 0.65rem;
    }
    .card-controls label { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.7rem; font-weight: 700; color: #64748b; text-transform: uppercase; min-width: 0; }
    .card-controls select { padding: 0.35rem 0.45rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.8rem; background: #fff; color: #0f172a; }

    .ind-bars-h { display: flex; flex-direction: column; gap: 0.65rem; }
    .bar-h-row { display: flex; flex-direction: column; gap: 0.22rem; }
    .bar-h-meta { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; font-size: 0.82rem; }
    .bar-h-lbl { font-weight: 600; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bar-h-val { font-weight: 800; color: #0f172a; white-space: nowrap; }
    .bar-h-track { height: 10px; border-radius: 999px; background: #f1f5f9; overflow: hidden; }
    .bar-h-fill { height: 100%; border-radius: 999px; transition: width 0.3s ease; }

    .ind-bars-v-wrap { overflow-x: auto; padding-bottom: 0.25rem; }
    .ind-bars-v { display: flex; align-items: flex-end; gap: 0.65rem; min-height: 200px; padding-top: 0.75rem; }
    .bar-v-col { flex: 1; min-width: 52px; display: flex; flex-direction: column; align-items: center; gap: 0.3rem; }
    .bar-v-num { font-size: 0.72rem; font-weight: 800; color: #0f172a; }
    .bar-v-track { width: 100%; max-width: 42px; height: 140px; background: #f1f5f9; border-radius: 8px 8px 4px 4px; display: flex; align-items: flex-end; overflow: hidden; }
    .bar-v-fill { width: 100%; border-radius: 6px 6px 0 0; transition: height 0.3s ease; }
    .bar-v-lbl { font-size: 0.7rem; font-weight: 600; color: #475569; text-align: center; max-width: 72px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .ind-donut-layout { display: flex; align-items: center; gap: 1.25rem; flex-wrap: wrap; }
    .ind-donut-svg { width: 145px; height: 145px; flex-shrink: 0; }
    .donut-num { font-size: 18px; font-weight: 800; fill: #0f172a; }
    .donut-lbl { font-size: 10px; font-weight: 600; fill: #64748b; }
    .ind-donut-legend { flex: 1; min-width: 170px; display: flex; flex-direction: column; gap: 0.45rem; }
    .legend-row { display: flex; align-items: center; gap: 0.45rem; font-size: 0.82rem; }
    .legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .legend-name { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #334155; font-weight: 600; }
    .legend-val { font-weight: 800; color: #0f172a; white-space: nowrap; }

    .ind-preview-card {
      background: #ffffff;
      border: 1px solid var(--color-border);
      border-radius: 14px;
      padding: 1.15rem;
      box-shadow: var(--shadow-sm);
    }
    .preview-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.85rem; }
    .preview-head h3 { font-size: 1.02rem; font-weight: 800; margin: 0 0 0.15rem; }
    .preview-sub { font-size: 0.8rem; color: #64748b; }
    .preview-controls label { font-size: 0.82rem; font-weight: 600; color: #475569; display: flex; align-items: center; gap: 0.4rem; }
    .preview-controls select { padding: 0.35rem 0.55rem; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; }
    .table-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; border: 1px solid #e2e8f0; border-radius: 10px; }
    .ind-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    .ind-table th, .ind-table td { padding: 0.6rem 0.8rem; border-bottom: 1px solid #f1f5f9; text-align: left; white-space: nowrap; }
    .ind-table th { background: #f8fafc; font-weight: 700; font-size: 0.76rem; text-transform: uppercase; color: #475569; position: sticky; top: 0; }
    .col-idx { color: #94a3b8; font-weight: 700; }
    .empty-cell { text-align: center; color: #64748b; padding: 1.5rem !important; }
    .empty-muted { color: #64748b; font-size: 0.86rem; text-align: center; padding: 1.25rem 0; margin: 0; }
    .ind-pagination { display: flex; justify-content: flex-end; align-items: center; gap: 0.75rem; margin-top: 0.85rem; font-size: 0.84rem; font-weight: 600; color: #475569; }

    @media (max-width: 640px) {
      .upload-dropzone { padding: 2rem 1rem; }
      .ind-file-bar { padding: 0.85rem; }
      .file-actions { width: 100%; }
      .file-actions button, .file-actions label { flex: 1; justify-content: center; text-align: center; }
      .ind-donut-layout { flex-direction: column; align-items: flex-start; }
      .ind-pagination { justify-content: center; }
    }
  `]
})
export class IndicadoresExcelComponent {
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

  busqueda = signal('');
  filtro1Col = signal('');
  filtro1Val = signal('');
  filtro2Col = signal('');
  filtro2Val = signal('');
  columnaKpiNum = signal('');
  tarjetas = signal<TarjetaIndicador[]>([]);

  paginaActual = signal(1);
  tamanoPagina = signal(MAX_FILAS_POR_PAGINA);

  archivoCargado = computed(() => this.filasRaw().length > 0 && this.columnas().length > 0);
  columnasNumericas = computed(() => this.columnas().filter(c => c.esNumerica));

  valoresFiltro1 = computed(() => this.obtenerValoresUnicos(this.filtro1Col()));
  valoresFiltro2 = computed(() => this.obtenerValoresUnicos(this.filtro2Col()));

  filasFiltradas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const f1c = this.filtro1Col();
    const f1v = this.filtro1Val();
    const f2c = this.filtro2Col();
    const f2v = this.filtro2Val();
    return this.filasRaw().filter(row => {
      if (f1c && f1v && (row[f1c] ?? '') !== f1v) return false;
      if (f2c && f2v && (row[f2c] ?? '') !== f2v) return false;
      if (q) {
        const hit = Object.values(row).some(v => (v ?? '').toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  });

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filasFiltradas().length / this.tamanoPagina())));
  paginaSegura = computed(() => Math.min(this.paginaActual(), this.totalPaginas()));
  filasPaginadas = computed(() => {
    const start = (this.paginaSegura() - 1) * this.tamanoPagina();
    return this.filasFiltradas().slice(start, start + this.tamanoPagina());
  });

  kpiNumericoStats = computed(() => {
    const col = this.columnaKpiNum();
    if (!col) return null;
    const nums: number[] = [];
    for (const row of this.filasFiltradas()) {
      const n = this.parseNumero(row[col]);
      if (n !== null) nums.push(n);
    }
    if (nums.length === 0) return null;
    const suma = nums.reduce((a, b) => a + b, 0);
    return {
      validos: nums.length,
      suma,
      promedio: suma / nums.length,
      min: Math.min(...nums),
      max: Math.max(...nums)
    };
  });

  onDragOver(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando.set(true);
  }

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
        if (rows.length === 0) {
          throw new Error('El archivo no contiene filas con datos.');
        }
        this.workbookSheets.set('Datos', rows);
      }

      const sheetNames = Array.from(this.workbookSheets.keys());
      if (sheetNames.length === 0) {
        throw new Error('No se encontraron hojas con datos en el archivo.');
      }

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
    if (!WorkbookCtor) {
      throw new Error('No se pudo inicializar ExcelJS.');
    }
    return new WorkbookCtor();
  }

  private async cargarExcel(file: File): Promise<void> {
    const wb = await this.crearWorkbook();
    const buffer = await file.arrayBuffer();
    await wb.xlsx.load(buffer);

    for (const ws of wb.worksheets) {
      const headers: string[] = [];
      const rows: Array<Record<string, string>> = [];
      ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        const values = row.values as unknown[];
        if (rowNumber === 1) {
          for (let i = 1; i < values.length; i++) {
            const raw = this.extraerTextoCelda(values[i]).trim();
            headers[i] = raw || `Columna_${i}`;
          }
          return;
        }
        if (headers.length <= 1) return;
        const obj: Record<string, string> = {};
        let tieneDato = false;
        for (let i = 1; i < headers.length; i++) {
          const val = this.extraerTextoCelda(values[i]).trim();
          if (val) tieneDato = true;
          obj[headers[i]] = val;
        }
        if (tieneDato) rows.push(obj);
      });
      if (rows.length > 0) {
        this.workbookSheets.set(ws.name, rows);
      }
    }
  }

  private extraerTextoCelda(val: unknown): string {
    if (val === null || val === undefined) return '';
    if (val instanceof Date) {
      return val.toISOString().slice(0, 10);
    }
    if (typeof val === 'object') {
      const o = val as Record<string, unknown>;
      if (o['result'] !== undefined) return this.extraerTextoCelda(o['result']);
      if (o['text'] !== undefined) return String(o['text']);
      if (Array.isArray(o['richText'])) {
        return (o['richText'] as Array<{ text?: string }>).map(t => t.text ?? '').join('');
      }
      return '';
    }
    return String(val);
  }

  private parseDelimitedText(content: string, forcedDelimiter?: string): Array<Record<string, string>> {
    const clean = content.replace(/^\uFEFF/, '');
    const lines = clean.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) return [];

    const first = lines[0];
    const delimiter = forcedDelimiter ?? (
      (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0)
        ? ';'
        : ((first.match(/\t/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? '\t' : ',')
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

    const headers = parseLine(lines[0]).map((h, i) => h || `Columna_${i + 1}`);
    const rows: Array<Record<string, string>> = [];
    for (let i = 1; i < lines.length; i++) {
      const vals = parseLine(lines[i]);
      const obj: Record<string, string> = {};
      let tieneDato = false;
      headers.forEach((h, idx) => {
        const v = vals[idx] ?? '';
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
    this.paginaActual.set(1);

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

    // Crear 2 indicadores automáticos inteligentes al cargar
    const categoricas = infos
      .filter(c => !c.esNumerica && c.valoresUnicos >= 2 && c.valoresUnicos <= 60)
      .sort((a, b) => a.valoresUnicos - b.valoresUnicos);
    const col1 = categoricas[0]?.nombre ?? infos[0].nombre;
    const col2 = categoricas[1]?.nombre ?? infos[Math.min(1, infos.length - 1)].nombre;

    this.tarjetas.set([
      {
        id: this.nextCardId++,
        titulo: `Distribución por ${col1}`,
        grupoCol: col1,
        metrica: 'conteo',
        valorCol: nums[0]?.nombre ?? '',
        tipoGrafico: 'barras-h',
        topN: 8
      },
      {
        id: this.nextCardId++,
        titulo: nums[0] ? `${nums[0].nombre} por ${col2}` : `Participación por ${col2}`,
        grupoCol: col2,
        metrica: nums[0] ? 'suma' : 'conteo',
        valorCol: nums[0]?.nombre ?? '',
        tipoGrafico: categoricas[1] && categoricas[1].valoresUnicos <= 6 ? 'dona' : 'barras-v',
        topN: 8
      }
    ]);
  }

  cambiarFiltro1Col(col: string): void {
    this.filtro1Col.set(col);
    this.filtro1Val.set('');
    this.paginaActual.set(1);
  }

  cambiarFiltro2Col(col: string): void {
    this.filtro2Col.set(col);
    this.filtro2Val.set('');
    this.paginaActual.set(1);
  }

  agregarTarjeta(): void {
    const cols = this.columnas();
    if (cols.length === 0) return;
    const nums = this.columnasNumericas();
    const col = cols[0].nombre;
    this.tarjetas.update(list => [
      ...list,
      {
        id: this.nextCardId++,
        titulo: `Indicador por ${col}`,
        grupoCol: col,
        metrica: 'conteo',
        valorCol: nums[0]?.nombre ?? '',
        tipoGrafico: 'barras-h',
        topN: 8
      }
    ]);
  }

  eliminarTarjeta(id: number): void {
    this.tarjetas.update(list => list.filter(t => t.id !== id));
  }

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
        entry.sum += 1;
        entry.count += 1;
      } else {
        const n = this.parseNumero(row[card.valorCol]);
        if (n !== null) {
          entry.sum += n;
          entry.count += 1;
        }
      }
      mapa.set(key, entry);
    }

    const raw = Array.from(mapa.entries())
      .map(([label, v]) => ({
        label,
        valor: card.metrica === 'promedio' ? (v.count > 0 ? v.sum / v.count : 0) : v.sum
      }))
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
      const seg = {
        label: p.label,
        color: p.color,
        dashArray: `${len} ${Math.max(0, circ - len)}`,
        dashOffset: `${-acc}`
      };
      acc += len;
      return seg;
    });
  }

  totalPuntos(puntos: PuntoIndicador[]): number {
    return puntos.reduce((acc, p) => acc + p.valor, 0);
  }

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
    this.errorMsg.set(null);
  }

  async exportarResumenExcel(): Promise<void> {
    const wb = await this.crearWorkbook();
    for (let i = 0; i < this.tarjetas().length; i++) {
      const card = this.tarjetas()[i];
      const safeName = (card.titulo || `Indicador_${i + 1}`).replace(/[\\/?*[\]:]/g, '').slice(0, 28) || `Indicador_${i + 1}`;
      const ws = wb.addWorksheet(`${i + 1}_${safeName}`.slice(0, 31), {
        views: [{ state: 'frozen', ySplit: 1, showGridLines: true }]
      });
      const puntos = this.calcularPuntos(card);
      const header = ws.addRow([card.grupoCol, card.metrica === 'conteo' ? 'Cantidad' : `${card.metrica.toUpperCase()} (${card.valorCol})`, 'Porcentaje (%)']);
      header.eachCell(cell => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF58426' } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD96E12' } },
          bottom: { style: 'thin', color: { argb: 'FFD96E12' } },
          left: { style: 'thin', color: { argb: 'FFD96E12' } },
          right: { style: 'thin', color: { argb: 'FFD96E12' } }
        };
      });
      for (const p of puntos) {
        const r = ws.addRow([p.label, Number(p.valor.toFixed(2)), p.pct]);
        r.eachCell({ includeEmpty: true }, cell => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
            right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
          };
        });
      }
      ws.columns = [{ width: 32 }, { width: 20 }, { width: 16 }];
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Indicadores_HIALPESA_${new Date().toISOString().slice(0, 10)}.xlsx`;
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

  private obtenerValoresUnicos(col: string): string[] {
    if (!col) return [];
    const set = new Set<string>();
    for (const r of this.filasRaw()) {
      const v = (r[col] ?? '').trim();
      if (v) set.add(v);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  private parseNumero(raw?: string): number | null {
    if (!raw) return null;
    const cleaned = raw.replace(/[S/$,\s%]/gi, '').replace(/,/g, '');
    if (!cleaned || cleaned === '-' || cleaned === '.') return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }
}

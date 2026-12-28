import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RRHHService } from '../../core/services/rrhh.service';
import { resumenFuentes } from '../../core/utils/fuentes-reclutamiento';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { HoraPeruPipe } from '../../core/pipes/hora-peru.pipe';
import { PostulanteResumenDto, DetallePostulanteDto, ReporteFilaExcelDto } from '../../core/models/models';
import { NuevoPostulanteModalComponent } from './nuevo-postulante-modal.component';
import { DetallePostulanteModalComponent } from './detalle-postulante-modal.component';
import { IndicadoresExcelComponent } from '../shared/indicadores-excel.component';
import { SolicitudesBandejaComponent } from '../shared/solicitudes-bandeja.component';
import { AreasPuestosManagerComponent } from '../shared/areas-puestos-manager.component';
import { SolicitudesService } from '../../core/services/solicitudes.service';
import {
  MAX_FILAS_POR_PAGINA,
  ordenarPorFechaDesc,
  rangoPaginacion,
  listaPaginas,
  inicialesPersona,
  tonoAvatar
} from '../../core/utils/listado.utils';

@Component({
  selector: 'app-dashboard-rrhh',
  standalone: true,
  imports: [
    CommonModule,
    HoraPeruPipe,
    FormsModule,
    NuevoPostulanteModalComponent,
    DetallePostulanteModalComponent,
    IndicadoresExcelComponent,
    SolicitudesBandejaComponent,
    AreasPuestosManagerComponent
  ],
  template: `
    <div class="rrhh-dashboard-wrapper fade-in">
      <div class="rrhh-shell">
        <aside class="rrhh-sidebar" [class.collapsed]="!sidebarAbierto()">
          <div class="sidebar-top">
            <button
              type="button"
              class="hamburger-btn"
              (click)="sidebarAbierto.set(!sidebarAbierto())"
              [title]="sidebarAbierto() ? 'Contraer menú' : 'Expandir menú'"
              aria-label="Alternar menú lateral"
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
            @if (sidebarAbierto()) {
              <span class="sidebar-title">MÓDULOS</span>
            }
          </div>

          <nav class="sidebar-nav">
            <!-- Grupo: Analítica -->
            <div class="nav-group">
              @if (sidebarAbierto()) {
                <button
                  type="button"
                  class="nav-group-header"
                  [class.has-active]="tabActiva() === 'resumen' || tabActiva() === 'indicadores'"
                  (click)="alternarGrupo('analitica')"
                  [attr.aria-expanded]="gruposAbiertos().analitica"
                >
                  <span>Analítica</span>
                  <svg class="group-chevron" [class.collapsed]="!gruposAbiertos().analitica" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                </button>
              }
              <div class="nav-group-items" [class.hidden-desktop]="sidebarAbierto() && !gruposAbiertos().analitica">
                <button
                  type="button"
                  class="sidebar-item sidebar-subitem"
                  [class.active]="tabActiva() === 'resumen'"
                  (click)="tabActiva.set('resumen')"
                  title="Dashboard y Métricas"
                >
                  <span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10h4v10H4Zm6 0V4h4v16h-4Zm6 0v-7h4v7h-4Z"/></svg></span>
                  @if (sidebarAbierto()) {
                    <span class="nav-label">Dashboard y Métricas</span>
                  }
                </button>
                <button
                  type="button"
                  class="sidebar-item sidebar-subitem"
                  [class.active]="tabActiva() === 'indicadores'"
                  (click)="tabActiva.set('indicadores')"
                  title="Indicadores"
                >
                  <span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16 M5 16l5-5 3 3 6-7 M15 7h4v4"/></svg></span>
                  @if (sidebarAbierto()) {
                    <span class="nav-label">Indicadores</span>
                  }
                </button>
              </div>
            </div>

            <!-- Grupo: Reclutamiento -->
            <div class="nav-group">
              @if (sidebarAbierto()) {
                <button
                  type="button"
                  class="nav-group-header"
                  [class.has-active]="tabActiva() === 'solicitudes' || tabActiva() === 'postulantes' || tabActiva() === 'cambio-puesto'"
                  (click)="alternarGrupo('reclutamiento')"
                  [attr.aria-expanded]="gruposAbiertos().reclutamiento"
                >
                  <span>Reclutamiento</span>
                  <svg class="group-chevron" [class.collapsed]="!gruposAbiertos().reclutamiento" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                </button>
              } @else {
                <div class="nav-group-divider"></div>
              }
              <div class="nav-group-items" [class.hidden-desktop]="sidebarAbierto() && !gruposAbiertos().reclutamiento">
                <button
                  type="button"
                  class="sidebar-item sidebar-subitem"
                  [class.active]="tabActiva() === 'solicitudes'"
                  (click)="tabActiva.set('solicitudes')"
                  title="Solicitudes"
                >
                  <span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16v12H4z M4 7l8 6 8-6"/></svg></span>
                  @if (sidebarAbierto()) {
                    <span class="nav-label">Solicitudes</span>
                    @if (solicitudesPendientes() > 0) {
                      <span class="nav-badge">{{ solicitudesPendientes() }}</span>
                    }
                  }
                </button>
                <button
                  type="button"
                  class="sidebar-item sidebar-subitem"
                  [class.active]="tabActiva() === 'postulantes'"
                  (click)="tabActiva.set('postulantes'); paginaListado.set(1)"
                  title="Postulantes"
                >
                  <span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 21v-1a7 7 0 0 1 14 0v1"/></svg></span>
                  @if (sidebarAbierto()) {
                    <span class="nav-label">Postulantes</span>
                  }
                </button>
                <button
                  type="button"
                  class="sidebar-item sidebar-subitem"
                  [class.active]="tabActiva() === 'cambio-puesto'"
                  (click)="tabActiva.set('cambio-puesto'); paginaListado.set(1)"
                  title="Trabajadores"
                >
                  <span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h16 M6 14v-2a6 6 0 0 1 12 0v2 M12 6V3 M8 17a4 4 0 0 0 8 0"/></svg></span>
                  @if (sidebarAbierto()) {
                    <span class="nav-label">Trabajadores</span>
                  }
                </button>
              </div>
            </div>

            <!-- Grupo: Configuración -->
            <div class="nav-group">
              @if (sidebarAbierto()) {
                <button
                  type="button"
                  class="nav-group-header"
                  [class.has-active]="tabActiva() === 'areas-puestos'"
                  (click)="alternarGrupo('configuracion')"
                  [attr.aria-expanded]="gruposAbiertos().configuracion"
                >
                  <span>Configuración</span>
                  <svg class="group-chevron" [class.collapsed]="!gruposAbiertos().configuracion" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                </button>
              } @else {
                <div class="nav-group-divider"></div>
              }
              <div class="nav-group-items" [class.hidden-desktop]="sidebarAbierto() && !gruposAbiertos().configuracion">
                <button
                  type="button"
                  class="sidebar-item sidebar-subitem"
                  [class.active]="tabActiva() === 'areas-puestos'"
                  (click)="tabActiva.set('areas-puestos')"
                  title="Áreas y Puestos"
                >
                  <span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18 M5 21V7l7-4 7 4v14 M9 9h1 M14 9h1 M9 13h1 M14 13h1 M10 21v-4h4v4"/></svg></span>
                  @if (sidebarAbierto()) {
                    <span class="nav-label">Áreas y Puestos</span>
                  }
                </button>
              </div>
            </div>
          </nav>
        </aside>

        <main class="rrhh-main">
          <!-- Encabezado de RRHH -->
          <div class="rrhh-header-row">
            @if (tabActiva() === 'resumen') {
              <div>
                <h1>Dashboard y Métricas</h1>
                <p class="subtitle">Indicadores generales de postulantes en proceso de selección &mdash; HIALPESA</p>
              </div>
            } @else if (tabActiva() === 'cambio-puesto') {
              <div>
                <h1>Trabajadores</h1>
                <p class="subtitle">Evaluaciones internas por cambio de puesto, cambio de área u otros motivos &mdash; HIALPESA</p>
              </div>
              <div class="header-action-btns">
                <button type="button" class="btn-secondary btn-excel" (click)="exportarExcel('CambioPuesto')">
                  <svg class="excel-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#107C41" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/>
                    <path fill="#21A366" d="M14 2v6h6l-6-6Z"/>
                    <path fill="#fff" d="M8.7 17.5 11.1 14l-2.2-3.5h1.8l1.3 2.3 1.3-2.3h1.7L12.8 14l2.4 3.5h-1.8L12 15.1l-1.5 2.4H8.7Z"/>
                  </svg>
                  <span>Exportar a Excel</span>
                </button>
                <button type="button" class="btn-primary" (click)="abrirModalNuevo('CambioPuesto')">
                  + Nuevo Cambio
                </button>
              </div>
            } @else if (tabActiva() === 'solicitudes') {
              <div>
                <h1>Solicitudes de Postulación</h1>
                <p class="subtitle">Revisa postulaciones en línea, aprueba con pruebas personalizadas o rechaza con motivo &mdash; HIALPESA</p>
              </div>
            } @else if (tabActiva() === 'areas-puestos') {
              <div>
                <h1>Áreas y Puestos</h1>
                <p class="subtitle">Gestiona las vacantes publicadas en la pantalla de inicio y el catálogo general de áreas y puestos &mdash; HIALPESA</p>
              </div>
            } @else if (tabActiva() === 'indicadores') {
              <div>
                <h1>Indicadores</h1>
                <p class="subtitle">Carga temporal de archivos Excel / CSV para generar dashboards e indicadores dinámicos &mdash; HIALPESA</p>
              </div>
            } @else {
              <div>
                <h1>Gestión de Pruebas de Ingreso</h1>
                <p class="subtitle">Monitoreo y administración de evaluaciones para selección de personal &mdash; HIALPESA</p>
              </div>
              <div class="header-action-btns">
                <button type="button" class="btn-secondary btn-excel" (click)="exportarExcel('Postulante')">
                  <svg class="excel-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#107C41" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/>
                    <path fill="#21A366" d="M14 2v6h6l-6-6Z"/>
                    <path fill="#fff" d="M8.7 17.5 11.1 14l-2.2-3.5h1.8l1.3 2.3 1.3-2.3h1.7L12.8 14l2.4 3.5h-1.8L12 15.1l-1.5 2.4H8.7Z"/>
                  </svg>
                  <span>Exportar a Excel</span>
                </button>
                <button type="button" class="btn-primary" (click)="abrirModalNuevo('Postulante')">
                  + Registrar Postulante
                </button>
              </div>
            }
          </div>

          <!-- Notificación flash -->
          <div *ngIf="flashMessage()" class="flash-alert">
            {{ flashMessage() }}
          </div>

          <!-- MÓDULO DASHBOARD Y MÉTRICAS -->
          @if (tabActiva() === 'resumen') {
            <div class="metrics-scope-bar">
              <div class="section-ribbon">
                Resumen ejecutivo — {{ alcanceMetricas() === 'CambioPuesto' ? 'Trabajadores (Cambio de puesto)' : 'Postulantes (Externos)' }}
              </div>
              <div class="scope-tabs" role="tablist" aria-label="Alcance de métricas">
                <button type="button" role="tab" class="scope-tab" [class.active]="alcanceMetricas() === 'Postulante'" (click)="alcanceMetricas.set('Postulante')">
                  Postulantes <span>{{ countPostulantesExternos() }}</span>
                </button>
                <button type="button" role="tab" class="scope-tab" [class.active]="alcanceMetricas() === 'CambioPuesto'" (click)="alcanceMetricas.set('CambioPuesto')">
                  Trabajadores <span>{{ countTrabajadoresInternos() }}</span>
                </button>
              </div>
            </div>
            <div class="metrics-grid">
              <div class="metric-card">
                <span class="metric-num">{{ totalPostulantes() }}</span>
                <span class="metric-title">{{ alcanceMetricas() === 'CambioPuesto' ? 'Trabajadores Evaluados' : 'Postulantes Totales' }}</span>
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
              <div class="metric-card metric-blocked">
                <span class="metric-num">{{ totalBloqueados() }}</span>
                <span class="metric-title">Bloqueados</span>
              </div>
              <div class="metric-card">
                <span class="metric-num">{{ edadPromedio().texto }}</span>
                <span class="metric-title">Edad Promedio</span>
              </div>
            </div>

            <div class="charts-grid">
              <!-- Donut Chart: Distribución por Estado -->
              <div class="chart-card">
                <div class="chart-header">
                  <h3>Distribución por Estado</h3>
                  <span class="chart-sub">Estado actual de postulantes</span>
                </div>
                <div class="donut-layout">
                  <svg viewBox="0 0 140 140" class="donut-svg">
                    <circle cx="70" cy="70" r="52" fill="none" stroke="#f1f5f9" stroke-width="18" />
                    @for (seg of donutSegmentos(); track seg.label) {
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
                    <text x="70" y="66" text-anchor="middle" class="donut-total-num">{{ baseMetricas().length }}</text>
                    <text x="70" y="83" text-anchor="middle" class="donut-total-lbl">Total</text>
                  </svg>
                  <div class="donut-legend">
                    @for (seg of donutSegmentos(); track seg.label) {
                      <div class="legend-row">
                        <span class="legend-dot" [style.background]="seg.color"></span>
                        <span class="legend-name">{{ seg.label }}</span>
                        <strong class="legend-val">{{ seg.count }} ({{ seg.pct }}%)</strong>
                      </div>
                    } @empty {
                      <p class="empty-muted">Sin postulantes registrados aún.</p>
                    }
                  </div>
                </div>
              </div>

              <!-- Distribución por Género -->
              <div class="chart-card">
                <div class="chart-header">
                  <h3>Porcentaje por Género</h3>
                  <span class="chart-sub">Distribución Hombre / Mujer</span>
                </div>
                <div class="bars-list">
                  @for (item of distribucionGenero(); track item.label) {
                    <div class="bar-row">
                      <div class="bar-meta">
                        <span class="bar-label">{{ item.label }}</span>
                        <strong class="bar-count">{{ item.count }} ({{ item.pct }}%)</strong>
                      </div>
                      <div class="bar-track">
                        <div class="bar-fill" [style.background]="item.color" [style.width.%]="item.pct"></div>
                      </div>
                    </div>
                  } @empty {
                    <p class="empty-muted">Sin datos de género registrados aún.</p>
                  }
                </div>
              </div>

              <!-- Top Áreas -->
              <div class="chart-card">
                <div class="chart-header">
                  <h3>Postulantes por Área</h3>
                  <span class="chart-sub">Áreas con mayor demanda</span>
                </div>
                <div class="bars-list">
                  @for (item of topAreas(); track item.label) {
                    <div class="bar-row">
                      <div class="bar-meta">
                        <span class="bar-label" [title]="item.label">{{ item.label }}</span>
                        <strong class="bar-count">{{ item.count }}</strong>
                      </div>
                      <div class="bar-track">
                        <div class="bar-fill fill-blue" [style.width.%]="item.pctMax"></div>
                      </div>
                    </div>
                  } @empty {
                    <p class="empty-muted">Sin datos de áreas.</p>
                  }
                </div>
              </div>

              <!-- Top Puestos -->
              <div class="chart-card">
                <div class="chart-header">
                  <h3>Postulantes por Puesto</h3>
                  <span class="chart-sub">Cargos más solicitados</span>
                </div>
                <div class="bars-list">
                  @for (item of topPuestos(); track item.label) {
                    <div class="bar-row">
                      <div class="bar-meta">
                        <span class="bar-label" [title]="item.label">{{ item.label }}</span>
                        <strong class="bar-count">{{ item.count }}</strong>
                      </div>
                      <div class="bar-track">
                        <div class="bar-fill fill-green" [style.width.%]="item.pctMax"></div>
                      </div>
                    </div>
                  } @empty {
                    <p class="empty-muted">Sin datos de puestos.</p>
                  }
                </div>
              </div>

              <!-- Fuentes de Reclutamiento -->
              <div class="chart-card">
                <div class="chart-header">
                  <h3>Fuentes de Reclutamiento</h3>
                  <span class="chart-sub">Postulantes registrados; las solicitudes se incluyen al aprobarse</span>
                </div>
                <div class="bars-list">
                  @for (item of topFuentes(); track item.label) {
                    <div class="bar-row">
                      <div class="bar-meta">
                        <span class="bar-label">{{ item.label }}</span>
                        <strong class="bar-count">{{ item.count }} ({{ item.pct }}%)</strong>
                      </div>
                      <div class="bar-track">
                        <div class="bar-fill fill-orange" [style.width.%]="item.pctMax"></div>
                      </div>
                    </div>
                  } @empty {
                    <p class="empty-muted">Sin datos de fuentes.</p>
                  }
                </div>
              </div>

              <!-- Rendimiento por Prueba -->
              <div class="chart-card">
                <div class="chart-header">
                  <h3>Avance por Prueba Psicolaboral</h3>
                  <span class="chart-sub">Tasa de término y tiempo promedio</span>
                </div>
                <div class="bars-list">
                  @for (pr of metricasPruebas(); track pr.nombre) {
                    <div class="bar-row">
                      <div class="bar-meta">
                        <span class="bar-label" [title]="pr.nombre">{{ pr.nombre }}</span>
                        <strong class="bar-count">{{ pr.completadas }}/{{ pr.total }} · {{ pr.avgMin }} min</strong>
                      </div>
                      <div class="bar-track">
                        <div class="bar-fill fill-green" [style.width.%]="pr.pct"></div>
                      </div>
                    </div>
                  } @empty {
                    <p class="empty-muted">Sin evaluaciones asignadas aún.</p>
                  }
                </div>
              </div>
            </div>

            <div class="bottom-grid">
              <!-- Alertas / Atención Requerida -->
              <div class="chart-card">
                <div class="chart-header">
                  <h3>Atención Requerida</h3>
                  <span class="chart-sub">Accesos bloqueados o correos pendientes</span>
                </div>
                <div class="alert-list">
                  @for (p of postulantesAlerta(); track p.id) {
                    <div class="alert-item">
                      <div>
                        <strong>{{ p.nombreCompleto }}</strong>
                        <div class="cand-sub">DNI {{ p.dni }} · {{ p.estadoGeneral }} · Correo: {{ p.estadoEnvioCorreo }}</div>
                      </div>
                      <div class="actions-group">
                        @if (p.estadoGeneral === 'Bloqueado' || p.estadoGeneral === 'Abandono') {
                          <button type="button" class="btn-action" (click)="restablecerAcceso(p)" [disabled]="correoEnProceso() === p.id">🔑 Restablecer</button>
                        } @else {
                          <button type="button" class="btn-action" (click)="reenviarCorreo(p)" [disabled]="correoEnProceso() === p.id">📧 Reenviar</button>
                        }
                      </div>
                    </div>
                  } @empty {
                    <p class="empty-muted">Todo en orden: no hay postulantes bloqueados ni correos con error.</p>
                  }
                </div>
              </div>

              <!-- Actividad por Encargado -->
              <div class="chart-card">
                <div class="chart-header">
                  <h3>Gestión por Encargado (RR. HH.)</h3>
                  <span class="chart-sub">Postulantes registrados y completados</span>
                </div>
                <div class="alert-list">
                  @for (enc of actividadEncargados(); track enc.nombre) {
                    <div class="alert-item">
                      <div>
                        <strong>{{ enc.nombre }}</strong>
                        <div class="cand-sub">{{ enc.completados }} completados de {{ enc.total }} registrados</div>
                      </div>
                      <span class="badge-rol">{{ enc.total }} reg.</span>
                    </div>
                  } @empty {
                    <p class="empty-muted">Sin actividad registrada.</p>
                  }
                </div>
              </div>
            </div>
          }

          <!-- MÓDULO POSTULANTES / CAMBIO DE PUESTO -->
          @if (tabActiva() === 'postulantes' || tabActiva() === 'cambio-puesto') {
            <!-- Filtros y Búsqueda (Sección 7 del Requerimiento) -->
            <div class="filter-bar-card">
              <div class="search-input-group">
                <span class="search-icon">🔍</span>
                <input 
                  type="text" 
                  [(ngModel)]="busqueda" 
                  (ngModelChange)="filtrar()"
                  [placeholder]="tabActiva() === 'cambio-puesto' ? 'Buscar por código, DNI, nombres, cargo o correo...' : 'Buscar por DNI, nombres, puesto o correo...'"
                />
              </div>

              <div class="filter-select-group">
                <label>Estado:</label>
                <select [(ngModel)]="estadoFiltro" (ngModelChange)="filtrar()">
                  <option value="Todos">Todos los estados</option>
                  <option value="No iniciado">No iniciado</option>
                  <option value="En proceso">En proceso</option>
                  <option value="Completado">Completado</option>
                  <option value="Bloqueado">Bloqueado</option>
                  <option value="Abandono">Abandono</option>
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
            </div>

            <!-- Tabla de Postulantes -->
            <div class="table-container-card">
              <div class="list-heading">
                <div>
                  <span class="list-eyebrow">GESTIÓN DE PERSONAS</span>
                  <h2>{{ tabActiva() === 'cambio-puesto' ? 'Evaluaciones de trabajadores' : 'Directorio de postulantes' }}</h2>
                  <p>Ordenado del más reciente al más antiguo por fecha y hora</p>
                </div>
                <div class="list-heading-meta">
                  <span class="mini-stat stat-green">Completados: {{ resumenListado().completados }}</span>
                  <span class="mini-stat stat-blue">En proceso: {{ resumenListado().enProceso }}</span>
                  <span class="mini-stat stat-amber">No iniciados: {{ resumenListado().noIniciados }}</span>
                  <span class="mini-stat stat-red" *ngIf="resumenListado().alerta > 0">Alerta: {{ resumenListado().alerta }}</span>
                  <span class="list-count">{{ registrosListado().length }} {{ registrosListado().length === 1 ? 'registro' : 'registros' }}</span>
                </div>
              </div>
              <div *ngIf="loading()" class="table-loading">
                <div class="spinner"></div>
                <p>Cargando lista de postulantes...</p>
              </div>

              <table *ngIf="!loading()" class="postulantes-table">
                <thead>
                  <tr>
                    <th>{{ tabActiva() === 'cambio-puesto' ? 'Código / DNI' : 'DNI' }}</th>
                    <th>{{ tabActiva() === 'cambio-puesto' ? 'Trabajador' : 'Postulante' }}</th>
                    <th>{{ tabActiva() === 'cambio-puesto' ? 'Área / Cargo Actual' : 'Puesto / Proceso' }}</th>
                    <th *ngIf="tabActiva() === 'cambio-puesto'">Nueva Área / Puesto</th>
                    <th>Avance de Pruebas</th>
                    <th class="text-center">Estado General</th>
                    <th>Correo y Envío</th>
                    <th style="text-align: right;">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let p of registrosPaginados()">
                    <td class="td-dni">
                      <ng-container *ngIf="tabActiva() === 'cambio-puesto'; else soloDni">
                        <strong>{{ p.codigoTrabajador || '-' }}</strong>
                        <div class="email-subtext">DNI {{ p.dni }} · {{ p.motivoCambio || 'Cambio de Puesto' }}</div>
                      </ng-container>
                      <ng-template #soloDni>
                        <strong>{{ p.dni }}</strong>
                      </ng-template>
                    </td>
                    <td class="td-nombre">
                      <div class="person-cell">
                        <span
                          class="person-avatar"
                          [style.background]="tonoAvatar(p.nombreCompleto).bg"
                          [style.color]="tonoAvatar(p.nombreCompleto).fg"
                          aria-hidden="true"
                        >{{ inicialesPersona(p.nombreCompleto) }}</span>
                        <div class="person-meta">
                          <span class="nombre-text">
                            {{ p.nombreCompleto }}
                            @if (postulantesWebIds().has(p.id)) {
                              <span class="web-origin-badge" title="Ingresó mediante solicitud en línea aprobada por RR. HH.">Web</span>
                            }
                          </span>
                          <span class="email-subtext">{{ p.email }}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <ng-container *ngIf="tabActiva() === 'cambio-puesto'; else puestoProceso">
                        <span class="puesto-text">{{ p.areaTrabajo || '-' }}</span>
                        <span class="proceso-tag">{{ p.puesto }}</span>
                      </ng-container>
                      <ng-template #puestoProceso>
                        <span class="puesto-text">{{ p.puesto }}</span>
                        <span class="proceso-tag">{{ p.procesoId }}</span>
                      </ng-template>
                    </td>
                    <td *ngIf="tabActiva() === 'cambio-puesto'">
                      <span class="puesto-text">{{ p.areaDestino || '-' }}</span>
                      <span class="proceso-tag">{{ p.puestoDestino || '-' }}</span>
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
                    <td class="text-center">
                      <span 
                        class="badge-status" 
                        [ngClass]="{
                          'badge-completado': p.estadoGeneral === 'Completado',
                          'badge-en-curso': p.estadoGeneral === 'En proceso',
                          'badge-pendiente': p.estadoGeneral === 'No iniciado',
                          'badge-bloqueado': p.estadoGeneral === 'Bloqueado' || p.estadoGeneral === 'Abandono'
                        }">
                        {{ p.estadoGeneral }}
                      </span>
                    </td>
                    <td [title]="'Registrado: ' + (p.fechaCreacion | horaPeru)">
                      <span class="envio-status" [class.envio-ok]="p.estadoEnvioCorreo === 'Enviado'">
                        {{ p.estadoEnvioCorreo }}
                      </span>
                      <span class="fecha-envio">
                        {{ (p.fechaEnvioCorreo || p.fechaCreacion) | horaPeru }}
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

                  <tr *ngIf="(tabActiva() === 'cambio-puesto' ? cambiosPuestoFiltrados() : postulantesFiltrados()).length === 0">
                    <td [attr.colspan]="tabActiva() === 'cambio-puesto' ? 8 : 7" class="td-empty">
                      No se encontraron registros que coincidan con la búsqueda o filtro seleccionado.
                    </td>
                  </tr>
                </tbody>
              </table>
              <nav class="paginacion-listado" aria-label="Páginas de registros" *ngIf="!loading() && registrosListado().length > 0">
                <span class="pag-info">Mostrando <strong>{{ rangoPaginacion(registrosListado().length, paginaListadoActual()) }}</strong> registros · Máx. {{ maxFilasPorPagina }}/pág.</span>
                <div class="pag-controls">
                  <button type="button" class="pag-btn" (click)="paginaListado.set(paginaListadoActual() - 1)" [disabled]="paginaListadoActual() <= 1">‹ Anterior</button>
                  <button
                    type="button"
                    class="pag-num"
                    *ngFor="let n of listaPaginas(paginaListadoActual(), paginasListado())"
                    [class.active]="n === paginaListadoActual()"
                    (click)="paginaListado.set(n)"
                  >{{ n }}</button>
                  <button type="button" class="pag-btn" (click)="paginaListado.set(paginaListadoActual() + 1)" [disabled]="paginaListadoActual() >= paginasListado()">Siguiente ›</button>
                </div>
              </nav>
            </div>
          }

          @if (tabActiva() === 'solicitudes') {
            <app-solicitudes-bandeja
              (onActualizado)="solicitudesPendientes.set($event); cargarPostulantes()"
              (idsWebCargados)="actualizarIdsWeb($event)"
              (verExpediente)="irAExpedienteDesdeSolicitud($event)"
            ></app-solicitudes-bandeja>
          }

          @if (tabActiva() === 'areas-puestos') {
            <app-areas-puestos-manager></app-areas-puestos-manager>
          }

          @if (tabActiva() === 'indicadores') {
            <app-indicadores-excel></app-indicadores-excel>
          }

          <!-- Modales -->
          <app-nuevo-postulante-modal
            *ngIf="mostrarModalNuevo()"
            [modalidad]="modalidadNuevoRegistro()"
            (onCreado)="onPostulanteCreado($event)"
            (onCerrar)="mostrarModalNuevo.set(false)">
          </app-nuevo-postulante-modal>

          <app-detalle-postulante-modal
            *ngIf="postulanteDetalleSeleccionado()"
            [postulante]="postulanteDetalleSeleccionado()!"
            (onAsignadas)="actualizarDetalleTrasAsignar()"
            (onCerrar)="postulanteDetalleSeleccionado.set(null)">
          </app-detalle-postulante-modal>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .sidebar-item .nav-icon { width:2.1rem; height:2.1rem; display:grid; place-items:center; border-radius:9px; color:#31557f; background:#eef4fa; }
    .sidebar-item .nav-icon svg { width:1.22rem; height:1.22rem; }
    .sidebar-item.active .nav-icon { color:#d56b00; background:#ffead1; }
    .sidebar-item { border-radius:10px; }

    .list-heading { min-width:720px; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1.1rem 1.35rem; background:linear-gradient(105deg,#fffaf5,#ffffff 65%); border-bottom:1px solid #e2e8f0; flex-wrap:wrap; }
    .list-heading h2 { color:#112848; font-size:1.16rem; margin:.15rem 0; font-weight:800; }
    .list-heading p { color:#63738b; font-size:.82rem; margin:0; }
    .list-heading-meta { display:flex; align-items:center; gap:.45rem; flex-wrap:wrap; }
    .mini-stat { display:inline-flex; align-items:center; padding:.28rem .62rem; border-radius:999px; font-size:.73rem; font-weight:700; white-space:nowrap; border:1px solid transparent; }
    .stat-green { background:#ecfdf5; color:#047857; border-color:#a7f3d0; }
    .stat-blue { background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; }
    .stat-amber { background:#fffbeb; color:#b45309; border-color:#fde68a; }
    .stat-red { background:#fef2f2; color:#b91c1c; border-color:#fecaca; }
    .list-eyebrow { color:#d96a00; font-size:.66rem; font-weight:800; letter-spacing:.08em; }
    .list-count { color:#ad5200; background:#fff0de; border:1px solid #ffd5a8; padding:.36rem .75rem; border-radius:999px; white-space:nowrap; font-weight:800; font-size:.76rem; }
    .person-cell { display:flex; align-items:center; gap:.7rem; min-width:0; }
    .person-avatar { width:34px; height:34px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:.76rem; font-weight:800; flex-shrink:0; border:1px solid rgba(15,23,42,.06); }
    .person-meta { display:flex; flex-direction:column; min-width:0; }
    .sidebar-item.active { box-shadow:inset 3px 0 #f58216; }

    .section-ribbon { display: table; color: #fff; background: linear-gradient(110deg,#ff921e,#ed6c00); padding: .4rem 1.2rem; border-radius: 10px 10px 10px 0; font-weight: 800; margin: .25rem 0 .6rem; }
    .metric-card, .dash-kpi { background: linear-gradient(#fff,#f7f8fa) !important; border-color: #d9dde3 !important; }
    .chart-card { border-color: #d9dde3 !important; box-shadow: 0 2px 4px #172d4512; }
    .filters-bar, .table-container, .rrhh-sidebar { border-color: #dce2e9; box-shadow: 0 2px 5px #142f4a0b; }
    .data-table th { background: #f3f6fa; color: #334b69; }
    .data-table tbody tr:hover { background: #fff8f1; }
    .sidebar-item.active { background: #fff3e7; border-color: #ffc88d; }

    .chart-card { border-radius: 12px !important; overflow: hidden; }
    .chart-header h3 { display: table; color: #fff; background: linear-gradient(110deg, #ff921e, #ed6c00); border-radius: 8px 8px 8px 0; padding: .45rem .8rem; }
    .metric-card, .dash-kpi { border-radius: 12px !important; }
    .text-center { text-align: center !important; }
    .btn-excel { border-color: #b7dfc6 !important; color: #0f5f32 !important; background: #f3fbf6 !important; font-weight: 700 !important; gap: 0.48rem !important; }
    .btn-excel:hover { background: #e6f6ec !important; border-color: #107c41 !important; color: #0b4a26 !important; }
    .excel-icon { width: 18px; height: 18px; flex-shrink: 0; display: block; }
    .paginacion-listado {
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:.75rem;
      flex-wrap:wrap;
      padding:.8rem 1.25rem;
      background:#f8fafc;
      border-top:1px solid #e2e8f0;
      color:#52657d;
      font-size:.82rem;
    }
    .pag-info strong { color:#112848; }
    .pag-controls { display:flex; align-items:center; gap:.35rem; flex-wrap:wrap; }
    .pag-btn, .pag-num {
      height:32px;
      min-width:32px;
      padding:0 .65rem;
      border-radius:7px;
      border:1px solid #d8e2ed;
      background:#fff;
      color:#27435f;
      font-size:.8rem;
      font-weight:700;
      cursor:pointer;
      transition:background .15s ease, border-color .15s ease, color .15s ease;
    }
    .pag-btn:hover:not(:disabled), .pag-num:hover:not(.active) { background:#fff7ef; border-color:#f2a65d; color:#c2410c; }
    .pag-btn:disabled { opacity:.45; cursor:not-allowed; }
    .pag-num.active { background:#F58426; border-color:#F58426; color:#fff; }
    .rrhh-dashboard-wrapper {
      width: 100%;
      max-width: none;
      margin: 0;
    }
    :host { display: block; width: 100%; max-width: 100%; overflow-x: hidden; }
    .rrhh-shell {
      display: flex;
      gap: 1.5rem;
      align-items: flex-start;
      width: 100%;
      max-width: 100%;
    }
    .rrhh-sidebar {
      width: 235px;
      flex-shrink: 0;
      background: #fff;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      padding: 0.85rem 0.65rem;
      box-shadow: var(--shadow-sm);
      position: sticky;
      top: 1.25rem;
      transition: width 0.2s ease;
    }
    .rrhh-sidebar.collapsed {
      width: 64px;
      padding: 0.85rem 0.45rem;
    }
    .sidebar-top {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.25rem 0.35rem 0.85rem;
      border-bottom: 1px solid var(--color-border);
      margin-bottom: 0.75rem;
    }
    .rrhh-sidebar.collapsed .sidebar-top {
      justify-content: center;
      padding-left: 0;
      padding-right: 0;
    }
    .hamburger-btn {
      width: 34px;
      height: 34px;
      border: 1px solid var(--color-border);
      background: #f8fafc;
      border-radius: var(--radius-sm);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 4px;
      cursor: pointer;
      flex-shrink: 0;
    }
    .hamburger-btn:hover {
      background: #fff7ed;
      border-color: #fed7aa;
    }
    .hamburger-btn span {
      display: block;
      width: 16px;
      height: 2px;
      background: var(--color-text-main);
      border-radius: 2px;
    }
    .sidebar-title {
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: var(--color-text-muted);
    }
    .sidebar-nav {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .nav-group { display: flex; flex-direction: column; gap: 0.25rem; }
    .nav-group-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      background: transparent;
      border: none;
      padding: 0.35rem 0.5rem 0.2rem;
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #64748b;
      cursor: pointer;
      border-radius: 6px;
      transition: color 0.15s ease, background 0.15s ease;
    }
    .nav-group-header:hover { color: #1e293b; background: #f1f5f9; }
    .nav-group-header.has-active { color: #c2410c; }
    .group-chevron { width: 14px; height: 14px; transition: transform 0.18s ease; }
    .group-chevron.collapsed { transform: rotate(-90deg); }
    .nav-group-items { display: flex; flex-direction: column; gap: 0.25rem; padding-left: 0.25rem; border-left: 2px solid #e2e8f0; margin-left: 0.45rem; }
    .rrhh-sidebar.collapsed .nav-group-items { padding-left: 0; border-left: none; margin-left: 0; }
    .nav-group-items.hidden-desktop { display: none; }
    .nav-group-divider { height: 1px; background: #e2e8f0; margin: 0.25rem 0.4rem; }
    .sidebar-item {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      width: 100%;
      padding: 0.7rem 0.75rem;
      border: 1px solid transparent;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--color-text-muted);
      font-weight: 700;
      font-size: 0.9rem;
      cursor: pointer;
      text-align: left;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .rrhh-sidebar.collapsed .sidebar-item {
      justify-content: center;
      padding: 0.7rem 0;
    }
    .sidebar-item:hover {
      background: #f8fafc;
      color: var(--color-text-main);
    }
    .sidebar-item.active {
      background: #fff7ed;
      color: #c2410c;
      border-color: #fed7aa;
    }
    .nav-icon {
      font-size: 1.05rem;
      flex-shrink: 0;
    }
    .nav-label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 1;
    }
    .nav-badge { background: #F58426; color: #fff; font-size: 0.7rem; font-weight: 800; padding: 0.12rem 0.48rem; border-radius: 999px; flex-shrink: 0; }
    .rrhh-main {
      flex: 1;
      min-width: 0;
    }
    @media (max-width: 860px) {
      :host { display: block; width: 100%; max-width: 100%; overflow-x: hidden; }
    .rrhh-shell {
        flex-direction: column;
        align-items: stretch;
        gap: 0.85rem;
        width: 100%;
        max-width: 100%;
      }
      .rrhh-main {
        width: 100%;
        max-width: 100%;
        min-width: 0;
        overflow-x: hidden;
      }
      .rrhh-sidebar, .rrhh-sidebar.collapsed {
        width: 100%;
        max-width: 100%;
        position: static;
        padding: 0.65rem;
      }
      .sidebar-top {
        display: none;
      }
      .sidebar-nav, .rrhh-sidebar.collapsed .sidebar-nav {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.45rem;
      }
      .nav-group, .nav-group-items, .nav-group-items.hidden-desktop { display: contents; }
      .nav-group-header, .nav-group-divider { display: none; }
      .sidebar-item, .rrhh-sidebar.collapsed .sidebar-item {
        justify-content: flex-start;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        padding: 0.55rem 0.65rem;
        font-size: 0.8rem;
      }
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
    .badge-bloqueado {
      background: #fee2e2;
      color: #991b1b;
      border: 1px solid #fecaca;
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
    .metric-blocked .metric-num { color: #b91c1c; }
    .dash-kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem; margin-bottom: 1.25rem; }
    .dash-kpi { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 1.1rem 1.25rem; box-shadow: var(--shadow-sm); display: flex; flex-direction: column; gap: 0.35rem; }
    .dash-kpi-lbl { font-size: 0.8rem; font-weight: 700; text-transform: uppercase; color: var(--color-text-muted); }
    .dash-kpi-val { font-size: 1.85rem; font-weight: 800; color: var(--color-text-main); }
    .text-blue { color: #1d4ed8; }
    .text-orange { color: #c2410c; }
    .dash-progress-track { height: 7px; background: #f1f5f9; border-radius: 999px; overflow: hidden; margin: 0.15rem 0; }
    .dash-progress-fill { height: 100%; border-radius: 999px; transition: width 0.4s ease; }
    .charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); gap: 1.15rem; margin-bottom: 1.15rem; }
    .bottom-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); gap: 1.15rem; }
    .chart-card { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 1.25rem; box-shadow: var(--shadow-sm); }
    .chart-header { margin-bottom: 1rem; }
    .chart-header h3 { font-size: 1.05rem; font-weight: 800; margin: 0 0 0.15rem; }
    .chart-sub { font-size: 0.82rem; color: var(--color-text-muted); }
    .donut-layout { display: flex; align-items: center; gap: 1.5rem; flex-wrap: wrap; }
    .donut-svg { width: 140px; height: 140px; flex-shrink: 0; }
    .donut-total-num { font-size: 22px; font-weight: 800; fill: #0f172a; }
    .donut-total-lbl { font-size: 11px; font-weight: 600; fill: #64748b; }
    .donut-legend { flex: 1; min-width: 170px; display: flex; flex-direction: column; gap: 0.6rem; }
    .legend-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.88rem; }
    .legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .legend-name { flex: 1; color: var(--color-text-main); }
    .legend-val { font-weight: 700; color: var(--color-text-main); }
    .bars-list { display: flex; flex-direction: column; gap: 0.7rem; max-height: 225px; overflow-y: auto; padding-right: 0.45rem; scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9; }
    .bars-list::-webkit-scrollbar { width: 6px; }
    .bars-list::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 999px; }
    .bars-list::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
    .bars-list::-webkit-scrollbar-thumb:hover { background: #F58426; }
    .bar-row { display: flex; flex-direction: column; gap: 0.25rem; }
    .bar-meta { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; font-size: 0.84rem; }
    .bar-label { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 65%; }
    .bar-count { font-weight: 700; color: var(--color-text-main); white-space: nowrap; }
    .bar-track { height: 9px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; transition: width 0.4s ease; }
    .fill-blue { background: #2563eb; }
    .fill-orange { background: #F58426; }
    .fill-green { background: #16a34a; }
    .alert-list { display: flex; flex-direction: column; gap: 0.65rem; max-height: 240px; overflow-y: auto; padding-right: 0.35rem; scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9; }
    .alert-list::-webkit-scrollbar { width: 6px; }
    .alert-list::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 999px; }
    .alert-list::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
    .alert-list::-webkit-scrollbar-thumb:hover { background: #F58426; }
    .alert-item { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding: 0.65rem 0.8rem; border: 1px solid #f1f5f9; background: #f8fafc; border-radius: var(--radius-sm); }
    .cand-sub { font-size: 0.8rem; color: var(--color-text-muted); }
    .actions-group { display: flex; justify-content: flex-end; gap: 0.4rem; flex-wrap: nowrap; white-space: nowrap; }
    .badge-rol { display: inline-flex; align-items: center; white-space: nowrap; padding: 0.25rem 0.7rem; border-radius: 999px; font-size: 0.78rem; font-weight: 700; background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }
    .empty-muted { color: var(--color-text-muted); font-size: 0.86rem; margin: 0.5rem 0; }
    @media (max-width: 640px) {
      .rrhh-header-row { flex-direction: column; align-items: stretch; gap: 0.75rem; margin-bottom: 1rem; }
      .rrhh-header-row h1 { font-size: 1.35rem; }
      .header-action-btns { width: 100%; flex-direction: column; }
      .header-action-btns button { width: 100%; justify-content: center; text-align: center; }
      .metrics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.65rem; }
      .metric-card { padding: 0.85rem; min-width: 0; }
      .metric-num { font-size: 1.45rem; }
      .metric-title { font-size: 0.76rem; overflow-wrap: anywhere; }
      .dash-kpi-strip { grid-template-columns: minmax(0, 1fr); }
      .charts-grid, .bottom-grid { grid-template-columns: minmax(0, 1fr); }
      .chart-card { padding: 0.95rem; min-width: 0; }
      .donut-layout { flex-direction: column; align-items: flex-start; gap: 1rem; }
      .alert-item { flex-wrap: wrap; }
      .filter-bar-card { flex-direction: column; align-items: stretch; padding: 0.85rem; gap: 0.7rem; width: 100%; }
      .search-input-group { width: 100%; min-width: 0; }
      .filter-select-group { width: 100%; min-width: 0; justify-content: space-between; }
      .filter-select-group select, .filter-select-group input[type="date"] { flex: 1; min-width: 0; max-width: 100%; }
      .table-container-card { width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
      .postulantes-table { min-width: 660px; }
      .postulantes-table th, .postulantes-table td { padding: 0.65rem 0.75rem; font-size: 0.82rem; }
    }
    .metrics-scope-bar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    .metrics-scope-bar .section-ribbon { margin-bottom: 0; }
    .scope-tabs { display: inline-flex; background: #eef2f7; border: 1px solid #d7e0eb; border-radius: 10px; padding: 0.22rem; gap: 0.22rem; }
    .scope-tab { border: none; background: transparent; color: #475569; font-size: 0.8rem; font-weight: 700; padding: 0.42rem 0.85rem; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 0.42rem; transition: all 0.15s ease; }
    .scope-tab span { background: rgba(15, 23, 42, 0.08); color: #334155; font-size: 0.72rem; font-weight: 800; padding: 0.08rem 0.42rem; border-radius: 999px; }
    .scope-tab.active { background: #163b68; color: #fff; box-shadow: 0 2px 6px rgba(22, 59, 104, 0.22); }
    .scope-tab.active span { background: rgba(255, 255, 255, 0.22); color: #fff; }
    .web-origin-badge { display: inline-flex; align-items: center; margin-left: 0.38rem; padding: 0.08rem 0.42rem; border-radius: 999px; font-size: 0.64rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; background: #eff6ff; color: #163b68; border: 1px solid #bfdbfe; vertical-align: middle; }
  `]
})
export class DashboardRRHHComponent implements OnInit {
  private rrhhService = inject(RRHHService);
  private solicitudesService = inject(SolicitudesService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private confirmDialog = inject(ConfirmDialogService);

  sidebarAbierto = signal(true);
  gruposAbiertos = signal<{ analitica: boolean; reclutamiento: boolean; configuracion: boolean }>({
    analitica: true,
    reclutamiento: true,
    configuracion: true
  });
  alternarGrupo(grupo: 'analitica' | 'reclutamiento' | 'configuracion'): void {
    this.gruposAbiertos.update(g => ({ ...g, [grupo]: !g[grupo] }));
  }
  tabActiva = signal<'resumen' | 'postulantes' | 'cambio-puesto' | 'solicitudes' | 'areas-puestos' | 'indicadores'>('resumen');
  solicitudesPendientes = signal(0);
  modalidadNuevoRegistro = signal<'Postulante' | 'CambioPuesto'>('Postulante');
  postulantes = signal<PostulanteResumenDto[]>([]);
  reporteFilas = signal<ReporteFilaExcelDto[]>([]);
  postulantesFiltrados = signal<PostulanteResumenDto[]>([]);
  cambiosPuestoFiltrados = signal<PostulanteResumenDto[]>([]);
  readonly maxFilasPorPagina = MAX_FILAS_POR_PAGINA;
  readonly rangoPaginacion = rangoPaginacion;
  readonly listaPaginas = listaPaginas;
  readonly inicialesPersona = inicialesPersona;
  readonly tonoAvatar = tonoAvatar;
  paginaListado = signal(1);
  registrosListado = computed(() => ordenarPorFechaDesc(this.tabActiva() === 'cambio-puesto' ? this.cambiosPuestoFiltrados() : this.postulantesFiltrados()));
  resumenListado = computed(() => {
    const lista = this.registrosListado();
    return {
      completados: lista.filter(p => p.estadoGeneral === 'Completado').length,
      enProceso: lista.filter(p => p.estadoGeneral === 'En proceso').length,
      noIniciados: lista.filter(p => p.estadoGeneral === 'No iniciado').length,
      alerta: lista.filter(p => p.estadoGeneral === 'Bloqueado' || p.estadoGeneral === 'Abandono').length
    };
  });
  paginasListado = computed(() => Math.max(1, Math.ceil(this.registrosListado().length / MAX_FILAS_POR_PAGINA)));
  paginaListadoActual = computed(() => Math.min(this.paginaListado(), this.paginasListado()));
  registrosPaginados = computed(() => this.registrosListado().slice((this.paginaListadoActual() - 1) * MAX_FILAS_POR_PAGINA, this.paginaListadoActual() * MAX_FILAS_POR_PAGINA));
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

  alcanceMetricas = signal<'Postulante' | 'CambioPuesto'>('Postulante');
  postulantesWebIds = signal<Set<string>>(new Set());
  countPostulantesExternos = computed(() => this.postulantes().filter(p => (p.modalidad ?? 'Postulante') !== 'CambioPuesto').length);
  countTrabajadoresInternos = computed(() => this.postulantes().filter(p => p.modalidad === 'CambioPuesto').length);
  baseMetricas = computed(() =>
    this.alcanceMetricas() === 'CambioPuesto'
      ? this.postulantes().filter(p => p.modalidad === 'CambioPuesto')
      : this.postulantes().filter(p => (p.modalidad ?? 'Postulante') !== 'CambioPuesto')
  );
  private reporteFilasMetricas = computed(() => {
    const ids = new Set(this.baseMetricas().map(p => p.dni));
    return this.reporteFilas().filter(r => ids.has(r.dni));
  });

  totalPostulantes = computed(() => this.baseMetricas().length);
  totalEnProceso = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'En proceso').length);
  totalCompletados = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'Completado').length);
  totalNoIniciados = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'No iniciado').length);
  totalBloqueados = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'Bloqueado').length);
  totalAbandono = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'Abandono').length);

  tasaFinalizacion = computed(() => {
    const total = this.baseMetricas().length;
    return total > 0 ? Math.round((this.totalCompletados() / total) * 100) : 0;
  });

  tiempoPromedioGlobal = computed(() => {
    const fin = this.reporteFilasMetricas().filter(r => r.estadoPrueba === 'Completado' && r.minutosUtilizados > 0);
    if (fin.length === 0) return '0.0';
    const sum = fin.reduce((acc, r) => acc + r.minutosUtilizados, 0);
    return (sum / fin.length).toFixed(1);
  });

  donutSegmentos = computed(() => {
    const total = this.baseMetricas().length;
    if (total === 0) return [];
    const circunferencia = 2 * Math.PI * 52;
    const defs = [
      { label: 'Completado', count: this.totalCompletados(), color: '#16a34a' },
      { label: 'En proceso', count: this.totalEnProceso(), color: '#2563eb' },
      { label: 'No iniciado', count: this.totalNoIniciados(), color: '#d97706' },
      { label: 'Bloqueado', count: this.totalBloqueados(), color: '#dc2626' },
      { label: 'Abandono', count: this.totalAbandono(), color: '#8b5cf6' }
    ];
    let acumulado = 0;
    return defs.map(d => {
      const len = (d.count / total) * circunferencia;
      const seg = {
        label: d.label,
        count: d.count,
        pct: Math.round((d.count / total) * 100),
        color: d.color,
        dashArray: `${len} ${circunferencia - len}`,
        dashOffset: `${-acumulado}`
      };
      acumulado += len;
      return seg;
    });
  });

  edadPromedio = computed(() => {
    const hoy = new Date();
    const edades: number[] = [];
    for (const p of this.baseMetricas()) {
      if (!p.fechaNacimiento) continue;
      const fn = new Date(p.fechaNacimiento);
      if (isNaN(fn.getTime())) continue;
      let edad = hoy.getFullYear() - fn.getFullYear();
      const m = hoy.getMonth() - fn.getMonth();
      if (m < 0 || (m === 0 && hoy.getDate() < fn.getDate())) edad--;
      if (edad >= 16 && edad <= 100) edades.push(edad);
    }
    if (edades.length === 0) return { texto: '-', sub: 'Sin fechas de nacimiento' };
    const prom = (edades.reduce((a, b) => a + b, 0) / edades.length).toFixed(1);
    return { texto: `${prom} años`, sub: `Basado en ${edades.length} registro(s)` };
  });

  distribucionGenero = computed(() => {
    const lista = this.baseMetricas();
    if (lista.length === 0) return [];
    let hombres = 0;
    let mujeres = 0;
    let sinDato = 0;
    for (const p of lista) {
      const g = (p.genero || '').trim().toUpperCase();
      if (g === 'MASCULINO' || g === 'HOMBRE' || g === 'M') hombres++;
      else if (g === 'FEMENINO' || g === 'MUJER' || g === 'F') mujeres++;
      else sinDato++;
    }
    const total = lista.length;
    const rows = [
      { label: 'Hombre (Masculino)', count: hombres, pct: Math.round((hombres / total) * 100), color: '#2563eb' },
      { label: 'Mujer (Femenino)', count: mujeres, pct: Math.round((mujeres / total) * 100), color: '#ec4899' }
    ];
    if (sinDato > 0) {
      rows.push({ label: 'Sin registrar', count: sinDato, pct: Math.round((sinDato / total) * 100), color: '#94a3b8' });
    }
    return rows;
  });

  topPuestos = computed(() => {
    const mapa = new Map<string, number>();
    for (const p of this.baseMetricas()) {
      const puesto = p.puesto?.trim() || 'Sin puesto';
      mapa.set(puesto, (mapa.get(puesto) ?? 0) + 1);
    }
    const sorted = Array.from(mapa.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    const max = sorted[0]?.count || 1;
    return sorted.map(s => ({ ...s, pctMax: Math.round((s.count / max) * 100) }));
  });

  topAreas = computed(() => {
    const mapa = new Map<string, number>();
    for (const p of this.baseMetricas()) {
      const area = p.areaTrabajo?.trim() || 'Sin área';
      mapa.set(area, (mapa.get(area) ?? 0) + 1);
    }
    const sorted = Array.from(mapa.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    const max = sorted[0]?.count || 1;
    return sorted.map(s => ({ ...s, pctMax: Math.round((s.count / max) * 100) }));
  });

  topFuentes = computed(() => resumenFuentes(this.baseMetricas()));

  metricasPruebas = computed(() => {
    const mapa = new Map<string, { total: number; completadas: number; sumMin: number }>();
    for (const r of this.reporteFilasMetricas()) {
      const nombre = r.prueba || 'Prueba';
      const entry = mapa.get(nombre) ?? { total: 0, completadas: 0, sumMin: 0 };
      entry.total += 1;
      if (r.estadoPrueba === 'Completado') {
        entry.completadas += 1;
        entry.sumMin += r.minutosUtilizados || 0;
      }
      mapa.set(nombre, entry);
    }
    return Array.from(mapa.entries()).map(([nombre, v]) => ({
      nombre,
      total: v.total,
      completadas: v.completadas,
      pct: v.total > 0 ? Math.round((v.completadas / v.total) * 100) : 0,
      avgMin: v.completadas > 0 ? (v.sumMin / v.completadas).toFixed(1) : '0.0'
    }));
  });

  postulantesAlerta = computed(() =>
    this.baseMetricas()
      .filter(p => p.estadoGeneral === 'Bloqueado' || p.estadoGeneral === 'Abandono' || p.estadoEnvioCorreo !== 'Enviado')
      .slice(0, 8)
  );

  actividadEncargados = computed(() => {
    const mapa = new Map<string, { total: number; completados: number }>();
    for (const p of this.baseMetricas()) {
      const nombre = p.encargado?.trim() || 'Administrador RR. HH.';
      const entry = mapa.get(nombre) ?? { total: 0, completados: 0 };
      entry.total += 1;
      if (p.estadoGeneral === 'Completado') entry.completados += 1;
      mapa.set(nombre, entry);
    }
    return Array.from(mapa.entries())
      .map(([nombre, v]) => ({ nombre, ...v }))
      .sort((a, b) => b.total - a.total);
  });

  ngOnInit(): void {
    if (!this.authService.isAuthenticated() || !this.authService.isRRHH()) {
      // Si no es RRHH, redirigir a login
      this.router.navigate(['/login']);
      return;
    }
    this.cargarPostulantes();
    this.cargarSolicitudesInfo();
  }

  private cargarSolicitudesInfo(): void {
    this.solicitudesService.listar().subscribe({
      next: (list) => {
        this.solicitudesPendientes.set(list.filter(i => i.estado === 'Pendiente').length);
        this.actualizarIdsWeb(list.map(i => i.postulanteCreadoId).filter((id): id is string => Boolean(id)));
      },
      error: () => {
        this.solicitudesService.contarPendientes().subscribe({
          next: (r) => this.solicitudesPendientes.set(r.pendientes),
          error: () => {}
        });
      }
    });
  }

  actualizarIdsWeb(ids: string[]): void {
    this.postulantesWebIds.set(new Set(ids));
  }

  irAExpedienteDesdeSolicitud(ev: { postulanteId: string; dni: string }): void {
    this.tabActiva.set('postulantes');
    this.estadoFiltro = 'Todos';
    this.busqueda = ev.dni;
    this.filtrar();
    this.rrhhService.obtenerDetalle(ev.postulanteId).subscribe({
      next: (det) => this.postulanteDetalleSeleccionado.set(det),
      error: () => this.mostrarMensajeFlash(`Se filtró el postulante DNI ${ev.dni}, pero no se pudo abrir su expediente.`)
    });
  }

  cargarPostulantes(): void {
    this.loading.set(true);
    this.rrhhService.obtenerPostulantes().subscribe({
      next: (data) => {
        this.postulantes.set(data);
        this.fuentesDisponibles.set([...new Set(data.map(p => p.fuenteReclutamiento).filter((x): x is string => !!x))].sort());
        this.areasDisponibles.set([...new Set(data.map(p => p.areaTrabajo).filter((x): x is string => !!x))].sort());
        this.filtrar();
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
    this.rrhhService.obtenerReporteExportar().subscribe({
      next: (filas) => this.reporteFilas.set(filas)
    });
    this.cargarSolicitudesInfo();
  }

  private actualizarMetricas(_lista: PostulanteResumenDto[]): void {
    // Las métricas ahora se calculan reactivamente desde baseMetricas() según Postulantes / Trabajadores.
  }

  filtrar(): void {
    this.paginaListado.set(1);
    let lista = this.postulantes();

    if (this.busqueda.trim()) {
      const q = this.busqueda.toLowerCase().trim();
      lista = lista.filter(p => 
        (p.codigoTrabajador ?? '').toLowerCase().includes(q) ||
        p.dni.toLowerCase().includes(q) ||
        p.nombreCompleto.toLowerCase().includes(q) ||
        p.puesto.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
      );
    }

    if (this.estadoFiltro !== 'Todos') {
      lista = lista.filter(p => p.estadoGeneral.toLowerCase() === this.estadoFiltro.toLowerCase());
    }

    if (this.fechaDesde) {
      lista = lista.filter(p => p.fechaCreacion.slice(0, 10) >= this.fechaDesde);
    }

    if (this.fechaHasta) {
      lista = lista.filter(p => p.fechaCreacion.slice(0, 10) <= this.fechaHasta);
    }

    this.postulantesFiltrados.set(lista.filter(p => (p.modalidad ?? 'Postulante') !== 'CambioPuesto'));
    this.cambiosPuestoFiltrados.set(lista.filter(p => p.modalidad === 'CambioPuesto'));
  }

  abrirModalNuevo(modalidad: 'Postulante' | 'CambioPuesto' = 'Postulante'): void {
    this.modalidadNuevoRegistro.set(modalidad);
    this.mostrarModalNuevo.set(true);
  }

  onPostulanteCreado(mensaje: string): void {
    this.mostrarModalNuevo.set(false);
    this.mostrarMensajeFlash(mensaje);
    this.cargarPostulantes();
    this.solicitudesService.contarPendientes().subscribe({
      next: (r) => this.solicitudesPendientes.set(r.pendientes),
      error: () => {}
    });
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

  async reenviarCorreo(p: PostulanteResumenDto): Promise<void> {
    if (this.correoEnProceso()) return;
    const ok = await this.confirmDialog.confirm({
      title: '¿Reenviar correo de acceso?',
      message: `¿Deseas reenviar las credenciales de acceso a ${p.nombreCompleto}?`,
      detail: `Correo destino: ${p.email}. Se generará una nueva contraseña y la anterior dejará de funcionar para ingresar.`,
      confirmText: 'Sí, reenviar correo',
      variant: 'primary'
    });
    if (!ok) return;
    this.correoEnProceso.set(p.id);
    this.rrhhService.reenviarAcceso(p.id).subscribe({
      next: (res) => {
        this.correoEnProceso.set(null);
        this.mostrarMensajeFlash(res.enviado ? `Correo enviado a ${p.email}.` : `No se pudo enviar el correo a ${p.email}.`);
        this.cargarPostulantes();
    this.solicitudesService.contarPendientes().subscribe({
      next: (r) => this.solicitudesPendientes.set(r.pendientes),
      error: () => {}
    });
      },
      error: () => { this.correoEnProceso.set(null); this.mostrarMensajeFlash('No se pudo confirmar el envío. Revisa el estado antes de volver a intentarlo.'); }
    });
  }

  async restablecerAcceso(p: PostulanteResumenDto): Promise<void> {
    if (this.correoEnProceso()) return;
    const ok = await this.confirmDialog.confirm({
      title: '¿Restablecer acceso por 24 horas?',
      message: `¿Deseas restablecer el acceso de ${p.nombreCompleto} y enviar nuevas credenciales a ${p.email}?`,
      detail: 'La clave y el enlace anteriores dejarán de funcionar.',
      confirmText: 'Sí, restablecer acceso',
      variant: 'warning'
    });
    if (!ok) return;
    this.correoEnProceso.set(p.id);
    this.rrhhService.restablecerAcceso(p.id).subscribe({
      next: (res) => {
        this.correoEnProceso.set(null);
        this.mostrarMensajeFlash(`Acceso restablecido para ${p.nombreCompleto}. Revisa el estado del envío a ${p.email}.`);
        this.cargarPostulantes();
    this.solicitudesService.contarPendientes().subscribe({
      next: (r) => this.solicitudesPendientes.set(r.pendientes),
      error: () => {}
    });
      },
      error: () => { this.correoEnProceso.set(null); this.mostrarMensajeFlash('No se pudo confirmar el restablecimiento. Revisa el estado antes de volver a intentarlo.'); }
    });
  }

  exportarExcel(modalidad: 'Postulante' | 'CambioPuesto' = 'Postulante'): void {
    const postulantes = modalidad === 'CambioPuesto'
      ? [...this.cambiosPuestoFiltrados()]
      : [...this.postulantesFiltrados()];
    if (!postulantes.length) {
      this.mostrarMensajeFlash(`No hay ${modalidad === 'CambioPuesto' ? 'trabajadores' : 'postulantes'} con los filtros seleccionados para exportar.`);
      return;
    }
    this.rrhhService.obtenerReporteExportar().subscribe({
      next: (filas) => {
        void this.generarArchivoExcel(postulantes, filas, modalidad).catch(() => this.mostrarMensajeFlash('No se pudo generar el archivo Excel.'));
      },
      error: () => this.mostrarMensajeFlash('No se pudo obtener el reporte de evaluaciones.')
    });
  }

  private async generarArchivoExcel(postulantes: PostulanteResumenDto[], filas: ReporteFilaExcelDto[], modalidad: 'Postulante' | 'CambioPuesto' = 'Postulante'): Promise<void> {
    const excelMod = await import('exceljs') as unknown as {
      Workbook?: new () => import('exceljs').Workbook;
      default?: { Workbook?: new () => import('exceljs').Workbook };
    };
    const WorkbookCtor = excelMod.Workbook ?? excelMod.default?.Workbook;
    if (!WorkbookCtor) throw new Error('No se pudo inicializar ExcelJS.');
    const libro = new WorkbookCtor();
    libro.creator = 'HIALPESA - Recursos Humanos';
    libro.created = new Date();
    const ids = new Set(postulantes.map(p => p.id));
    const dnis = new Set(postulantes.map(p => p.dni));
    const filasFiltradas = filas.filter(f => (f.postulanteId ? ids.has(f.postulanteId) : dnis.has(f.dni)));
    const filasPorId = new Map<string, ReporteFilaExcelDto[]>();
    for (const f of filasFiltradas) {
      const key = f.postulanteId || f.dni;
      const arr = filasPorId.get(key) ?? [];
      arr.push(f);
      filasPorId.set(key, arr);
    }
    const buscarRes = (id: string, dni: string, tipo: string): string =>
      (filasPorId.get(id) ?? filasPorId.get(dni))?.find(x => x.tipoPrueba === tipo)?.resultado ?? 'No asignada';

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

    const resumen = libro.addWorksheet(modalidad === 'CambioPuesto' ? 'Reporte Trabajadores' : 'Reporte General', { views: [{ state: 'frozen', ySplit: 1, showGridLines: true }] });
    if (modalidad === 'CambioPuesto') {
      resumen.columns = [
        { header: 'FECHA DE REGISTRO', key: 'fechaPost', width: 22 },
        { header: 'CÓDIGO TRABAJADOR', key: 'codigo', width: 22 },
        { header: 'MOTIVO', key: 'motivo', width: 24 },
        { header: 'TRABAJADOR', key: 'nombre', width: 34 },
        { header: 'DNI', key: 'dni', width: 16 },
        { header: 'FECHA DE NACIMIENTO', key: 'fechaNac', width: 24 },
        { header: 'EDAD', key: 'edad', width: 12 },
        { header: 'NÚMERO CELULAR', key: 'celular', width: 22 },
        { header: 'ÁREA ACTUAL', key: 'area', width: 24 },
        { header: 'CARGO ACTUAL', key: 'puesto', width: 28 },
        { header: 'NUEVA ÁREA', key: 'areaDest', width: 24 },
        { header: 'NUEVO PUESTO', key: 'puestoDest', width: 28 },
        { header: 'STATUS', key: 'status', width: 24 },
        { header: 'COMENTARIOS', key: 'comentarios', width: 48 },
        { header: 'ENCARGADO', key: 'encargado', width: 30 }
      ];
    } else {
      resumen.columns = [
        { header: 'FECHA DE POSTULACIÓN', key: 'fechaPost', width: 24 },
        { header: 'FUENTE DE RECLUTAMIENTO', key: 'fuente', width: 32 },
        { header: 'POSTULANTE', key: 'nombre', width: 34 },
        { header: 'DNI', key: 'dni', width: 16 },
        { header: 'FECHA DE NACIMIENTO', key: 'fechaNac', width: 24 },
        { header: 'EDAD', key: 'edad', width: 12 },
        { header: 'NÚMERO CELULAR', key: 'celular', width: 22 },
        { header: 'PUESTO APLICADO', key: 'puesto', width: 30 },
        { header: 'ÁREA', key: 'area', width: 24 },
        { header: 'STATUS', key: 'status', width: 24 },
        { header: 'COMENTARIOS', key: 'comentarios', width: 48 },
        { header: 'ENCARGADO', key: 'encargado', width: 30 }
      ];
    }
    for (const p of postulantes) {
      const fechaBase = p.fechaInicioEvaluacion || p.fechaCreacion;
      const fechaPostStr = fechaBase ? new Date(fechaBase).toLocaleDateString('es-PE') : '';
      const fechaNacStr = p.fechaNacimiento ? new Date(p.fechaNacimiento).toLocaleDateString('es-PE') : '';
      const statusTexto = p.estadoGeneral === 'Completado'
        ? 'COMPLETÓ EVALUACIÓN'
        : p.estadoGeneral === 'Abandono'
          ? `ABANDONO (${p.pruebasCompletadas}/${p.totalPruebas})`
        : p.estadoGeneral === 'Bloqueado'
          ? `BLOQUEADO (${p.pruebasCompletadas}/${p.totalPruebas})`
          : p.estadoGeneral === 'En proceso'
            ? `EN EVALUACIÓN (${p.pruebasCompletadas}/${p.totalPruebas})`
            : 'NO INICIADO';
      const comentarios = p.pruebasCompletadas > 0
        ? `DISC: ${buscarRes(p.id, p.dni, 'DISC')} | I.C.: ${buscarRes(p.id, p.dni, 'InstruccionesComplejas')}`
        : 'Pendiente de rendir evaluaciones';
      if (modalidad === 'CambioPuesto') {
        resumen.addRow({
          fechaPost: fechaPostStr,
          codigo: (p.codigoTrabajador ?? '-').toUpperCase(),
          motivo: (p.motivoCambio ?? 'CAMBIO DE PUESTO').toUpperCase(),
          nombre: p.nombreCompleto.toUpperCase(),
          dni: p.dni,
          fechaNac: fechaNacStr,
          edad: calcEdad(p.fechaNacimiento),
          celular: p.celular ?? '',
          area: (p.areaTrabajo ?? '-').toUpperCase(),
          puesto: (p.puesto ?? '').toUpperCase(),
          areaDest: (p.areaDestino ?? '-').toUpperCase(),
          puestoDest: (p.puestoDestino ?? '-').toUpperCase(),
          status: statusTexto,
          comentarios,
          encargado: (p.encargado ?? 'ADMINISTRADOR RR. HH.').toUpperCase()
        });
      } else {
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
    }

    const bordeCelda = {
      top: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } }
    };
    const bordeCabecera = {
      top: { style: 'thin' as const, color: { argb: 'FF335C81' } },
      left: { style: 'thin' as const, color: { argb: 'FF335C81' } },
      bottom: { style: 'thin' as const, color: { argb: 'FF335C81' } },
      right: { style: 'thin' as const, color: { argb: 'FF335C81' } }
    };
    resumen.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: resumen.columnCount } };
    resumen.getRow(1).height = 32;
    resumen.getRow(1).eachCell(cell => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF173858' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = bordeCabecera;
    });
    const colComentarios = modalidad === 'CambioPuesto' ? 14 : 11;
    resumen.eachRow((row, number) => {
      if (number > 1) {
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.alignment = { vertical: 'middle', horizontal: colNumber === colComentarios ? 'left' : 'center', wrapText: true };
          cell.border = bordeCelda;
          if (number % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        });
      }
    });
    const contenido = await libro.xlsx.writeBuffer();
    const blob = new Blob([contenido], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const prefijo = modalidad === 'CambioPuesto' ? 'Reporte_Trabajadores_HIALPESA' : 'Reporte_Evaluaciones_HIALPESA';
    link.setAttribute('download', `${prefijo}_${new Date().toISOString().slice(0, 10)}.xlsx`);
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

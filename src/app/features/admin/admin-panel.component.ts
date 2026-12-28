import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { resumenFuentes } from '../../core/utils/fuentes-reclutamiento';
import { catalogoGeneral, catalogoParaPerfil, EntradaPerfilPuesto, normalizarCatalogo } from '../../core/models/catalogo-perfiles';
import { AreaConPuestosDto } from '../../core/models/models';
import { RRHHService } from '../../core/services/rrhh.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { HoraPeruPipe } from '../../core/pipes/hora-peru.pipe';
import {
  UsuarioInternoDto,
  PostulanteResumenDto,
  DetallePostulanteDto,
  ReporteFilaExcelDto,
  CrearUsuarioInternoRequest,
  ActualizarUsuarioInternoRequest,
  ActualizarPostulanteAdminRequest
} from '../../core/models/models';
import { NuevoPostulanteModalComponent } from '../rrhh/nuevo-postulante-modal.component';
import { DetallePostulanteModalComponent } from '../rrhh/detalle-postulante-modal.component';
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
  selector: 'app-admin-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, NuevoPostulanteModalComponent, DetallePostulanteModalComponent, IndicadoresExcelComponent, SolicitudesBandejaComponent, AreasPuestosManagerComponent, HoraPeruPipe],
  template: `
    <div class="admin-wrapper fade-in">
      <div class="admin-shell">
        <aside class="admin-sidebar" [class.collapsed]="!sidebarAbierto()">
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
                  [class.has-active]="tabActiva() === 'dashboard' || tabActiva() === 'indicadores'"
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
                  [class.active]="tabActiva() === 'dashboard'"
                  (click)="tabActiva.set('dashboard')"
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
                  (click)="tabActiva.set('postulantes')"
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
                  (click)="tabActiva.set('cambio-puesto')"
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
                  [class.has-active]="tabActiva() === 'areas-puestos' || tabActiva() === 'usuarios'"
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
                <button
                  type="button"
                  class="sidebar-item sidebar-subitem"
                  [class.active]="tabActiva() === 'usuarios'"
                  (click)="tabActiva.set('usuarios')"
                  title="Usuarios Internos"
                >
                  <span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8"/></svg></span>
                  @if (sidebarAbierto()) {
                    <span class="nav-label">Usuarios Internos</span>
                  }
                </button>
              </div>
            </div>
          </nav>
        </aside>

        <main class="admin-main">
          <div class="top-header">
            @if (tabActiva() === 'dashboard') {
              <div>
                <h1>Dashboard de Evaluaciones</h1>
                <p class="subtitle">Gestión del proceso de evaluación de postulantes</p>
              </div>
            } @else if (tabActiva() === 'usuarios') {
              <div>
                <h1>Usuarios Internos</h1>
                <p class="subtitle">Gestión de cuentas de Recursos Humanos y Administradores</p>
              </div>
              <div class="header-actions">
                <button type="button" class="btn-primary" (click)="abrirModalNuevoUsuario()">
                  + Nuevo Usuario RR. HH. / Admin
                </button>
              </div>
            } @else if (tabActiva() === 'cambio-puesto') {
              <div>
                <h1>Trabajadores</h1>
                <p class="subtitle">Evaluaciones internas por cambio de puesto, cambio de área u otros motivos</p>
              </div>
              <div class="header-actions">
                <button type="button" class="btn-primary" (click)="abrirNuevoRegistro('CambioPuesto')">
                  + Nuevo Cambio
                </button>
              </div>
            } @else if (tabActiva() === 'solicitudes') {
              <div>
                <h1>Solicitudes de Postulación</h1>
                <p class="subtitle">Revisa postulaciones en línea, aprueba con pruebas personalizadas o rechaza con motivo</p>
              </div>
            } @else if (tabActiva() === 'areas-puestos') {
              <div>
                <h1>Áreas y Puestos</h1>
                <p class="subtitle">Gestiona las vacantes publicadas en la pantalla de inicio y el catálogo general de áreas y puestos</p>
              </div>
            } @else if (tabActiva() === 'indicadores') {
              <div>
                <h1>Indicadores</h1>
                <p class="subtitle">Carga temporal de archivos Excel / CSV para generar dashboards e indicadores dinámicos</p>
              </div>
            } @else {
              <div>
                <h1>Postulantes</h1>
                <p class="subtitle">Registro de candidatos, seguimiento de pruebas, credenciales y reportes</p>
              </div>
              <div class="header-actions">
                <button type="button" class="btn-primary" (click)="abrirNuevoRegistro('Postulante')">
                  + Nuevo Postulante
                </button>
              </div>
            }
          </div>

          <!-- Mensaje de operación -->
          @if (mensajeFeedback()) {
            <div class="feedback-banner" [class.feedback-error]="esErrorFeedback()">
              <span>{{ mensajeFeedback() }}</span>
              <button type="button" class="btn-close-banner" (click)="mensajeFeedback.set(null)">✕</button>
            </div>
          }

          <!-- TAB 0: DASHBOARD Y MÉTRICAS -->
          @if (tabActiva() === 'dashboard') {
            <div class="dashboard-layout">
            <div class="metrics-scope-bar">
              <div class="dashboard-section-title resumen-title">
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
            <!-- Tarjetas resumen de postulantes y demografía -->
            <div class="metrics-grid">
              <div class="metric-card">
                <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                <span class="metric-num">{{ baseMetricas().length }}</span>
                <span class="metric-title">{{ alcanceMetricas() === 'CambioPuesto' ? 'Trabajadores Evaluados' : 'Postulantes Totales' }}</span>
              </div>
              <div class="metric-card accent-blue">
                <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9 M12 7v5l3 2 M17 3v4h4"/></svg>
                <span class="metric-num">{{ totalEnProceso() }}</span>
                <span class="metric-title">En Evaluación</span>
              </div>
              <div class="metric-card">
                <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                <span class="metric-num">{{ totalCompletados() }}</span>
                <span class="metric-title">Completados</span>
              </div>
              <div class="metric-card accent-red">
                <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11h14v10H5z M8 11V7a4 4 0 1 1 8 0v4 M12 15v2"/></svg>
                <span class="metric-num">{{ totalBloqueados() }}</span>
                <span class="metric-title">Bloqueados</span>
              </div>
              <div class="metric-card accent-orange">
                <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3 M16 3v3 M4 8h16 M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1 M8 12h2 M14 12h2 M8 16h2"/></svg>
                <span class="metric-num">{{ edadPromedio().texto }}</span>
                <span class="metric-title">Edad Promedio</span>
              </div>
              <div class="metric-card accent-orange">
                <svg class="metric-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8v5l3 2 M9 2h6 M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16"/></svg>
                <span class="metric-num">{{ tiempoPromedioGlobal() }} min</span>
                <span class="metric-title">Tiempo promedio por prueba</span>
              </div>
            </div>

        <div class="charts-grid">
          <div class="chart-card funnel-card">
            <div class="chart-header"><h3>Embudo del proceso de evaluación</h3><span class="chart-sub">Avance de los postulantes registrados</span></div>
            <div class="funnel-row"><div class="funnel-shape funnel-total">{{ baseMetricas().length }}</div><span><strong>Postulantes registrados</strong><small>Total del proceso</small></span></div>
            <div class="funnel-row"><div class="funnel-shape funnel-start">{{ postulantesIniciados() }}</div><span><strong>Evaluaciones iniciadas</strong><small>Al menos una prueba iniciada</small></span></div>
            <div class="funnel-row"><div class="funnel-shape funnel-done">{{ totalCompletados() }}</div><span><strong>Evaluaciones finalizadas</strong><small>Completaron todas las pruebas</small></span></div>
          </div>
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
                      <button type="button" class="btn-action" (click)="restablecerPostulante(p)">🔑 Restablecer</button>
                    } @else {
                      <button type="button" class="btn-action" (click)="reenviarPostulante(p)">📧 Reenviar</button>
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
            </div>
      }

      <!-- TAB 1: USUARIOS INTERNOS -->
      @if (tabActiva() === 'usuarios') {
        <div class="filters-bar">
          <div class="search-input-group">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [ngModel]="busquedaUsuario()"
              (ngModelChange)="busquedaUsuario.set($event); paginaUsuarios.set(1)"
              placeholder="Buscar por usuario, nombre o correo..."
            />
          </div>
          <div class="filter-select-group">
            <label>Rol:</label>
            <select [ngModel]="rolFiltro()" (ngModelChange)="rolFiltro.set($event); paginaUsuarios.set(1)">
              <option value="Todos">Todos</option>
              <option value="Administrador">Administrador</option>
              <option value="RecursosHumanos">Recursos Humanos</option>
            </select>
          </div>
        </div>

        <div class="table-container">
          <div class="list-heading">
            <div>
              <span class="list-eyebrow">GESTIÓN DE PERSONAS</span>
              <h2>Usuarios registrados</h2>
              <p>Administra los accesos y permisos del equipo interno</p>
            </div>
            <div class="list-heading-meta">
              <span class="mini-stat stat-green">Activos: {{ resumenUsuarios().activos }}</span>
              <span class="mini-stat stat-blue">Admin: {{ resumenUsuarios().admins }}</span>
              <span class="mini-stat stat-orange">RR. HH.: {{ resumenUsuarios().rrhh }}</span>
              <span class="list-count">{{ usuariosFiltrados().length }} {{ usuariosFiltrados().length === 1 ? 'registro' : 'registros' }}</span>
            </div>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre Completo</th>
                <th class="text-center">Correo</th>
                <th class="text-center">Rol</th>
                <th class="text-center">Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (u of usuariosPaginados(); track u.id) {
                <tr>
                  <td>
                    <span class="user-code-chip">{{ u.username }}</span>
                  </td>
                  <td>
                    <div class="person-cell">
                      <span
                        class="person-avatar"
                        [style.background]="tonoAvatar(u.nombres || u.username).bg"
                        [style.color]="tonoAvatar(u.nombres || u.username).fg"
                        aria-hidden="true"
                      >{{ inicialesPersona(u.nombres || u.username) }}</span>
                      <div class="person-meta">
                        <span class="cand-name">{{ u.nombres }}</span>
                        <span class="cand-sub">Acceso interno</span>
                      </div>
                    </div>
                  </td>
                  <td class="text-center">
                    <span class="cell-email">{{ u.email || 'Sin correo' }}</span>
                  </td>
                  <td class="text-center">
                    <span class="badge-rol" [class.rol-admin]="u.rol === 'Administrador' || u.rol === 'SuperAdmin'">
                      {{ u.rol === 'SuperAdmin' ? 'Super Admin' : (u.rol === 'Administrador' ? 'Administrador' : 'Recursos Humanos') }}
                    </span>
                  </td>
                  <td class="text-center">
                    <span class="badge-estado" [class.inactivo]="!u.activo">
                      <span class="status-dot" aria-hidden="true"></span>
                      {{ u.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="text-right">
                    <div class="record-actions">
                      <button type="button" class="record-primary" [disabled]="!puedeGestionarUsuario(u)"
                        (click)="abrirEditarUsuario(u)"
                        [title]="puedeGestionarUsuario(u) ? 'Editar usuario' : 'Solo el Super Administrador puede editar administradores'">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4"/></svg>
                        Editar usuario
                      </button>
                      <details class="record-more">
                        <summary>Más acciones <span aria-hidden="true">⌄</span></summary>
                        <div class="record-more-list">
                          <button type="button" [disabled]="!puedeGestionarUsuario(u)" (click)="restablecerUsuario(u)"
                            [title]="puedeGestionarUsuario(u) ? 'Generar nueva contraseña y enviar por correo' : 'Solo el Super Administrador puede restablecer administradores'">Restablecer / enviar</button>
                          <button type="button" class="record-delete" [disabled]="!puedeGestionarUsuario(u)" (click)="eliminarUsuario(u)"
                            [title]="puedeGestionarUsuario(u) ? 'Eliminar usuario' : 'Solo el Super Administrador puede eliminar administradores'">Eliminar usuario</button>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-cell">No hay usuarios internos que coincidan con el filtro.</td>
                </tr>
              }
            </tbody>
          </table>
          @if (usuariosFiltrados().length > 0) {
            <nav class="paginacion-postulantes" aria-label="Páginas de usuarios">
              <span class="pag-info">Mostrando <strong>{{ rangoPaginacion(usuariosFiltrados().length, paginaUsuariosActual()) }}</strong> usuarios · Máx. {{ maxFilasPorPagina }}/pág.</span>
              <div class="pag-controls">
                <button type="button" class="pag-btn" (click)="paginaUsuarios.set(paginaUsuariosActual() - 1)" [disabled]="paginaUsuariosActual() <= 1">‹ Anterior</button>
                @for (n of listaPaginas(paginaUsuariosActual(), paginasUsuarios()); track n) {
                  <button type="button" class="pag-num" [class.active]="n === paginaUsuariosActual()" (click)="paginaUsuarios.set(n)">{{ n }}</button>
                }
                <button type="button" class="pag-btn" (click)="paginaUsuarios.set(paginaUsuariosActual() + 1)" [disabled]="paginaUsuariosActual() >= paginasUsuarios()">Siguiente ›</button>
              </div>
            </nav>
          }
        </div>
      }

      <!-- TAB 2: POSTULANTES -->
      @if (tabActiva() === 'postulantes') {
        <div class="filters-bar">
          <div class="search-input-group">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [ngModel]="busquedaPostulante()"
              (ngModelChange)="busquedaPostulante.set($event); paginaPostulantes.set(1)"
              placeholder="Buscar por DNI, nombre, puesto o correo..."
            />
          </div>
          <div class="filter-select-group">
            <label>Estado:</label>
            <select [ngModel]="estadoPostulanteFiltro()" (ngModelChange)="estadoPostulanteFiltro.set($event); paginaPostulantes.set(1)">
              <option value="Todos">Todos</option>
              <option value="No iniciado">No iniciado</option>
              <option value="En proceso">En proceso</option>
              <option value="Completado">Completado</option>
              <option value="Bloqueado">Bloqueado</option>
              <option value="Abandono">Abandono</option>
            </select>
          </div>
          <div class="filter-select-group">
            <label for="admin-fecha-desde">Registro desde:</label>
            <input
              id="admin-fecha-desde"
              type="date"
              [ngModel]="fechaDesdePostulante()"
              (ngModelChange)="fechaDesdePostulante.set($event); paginaPostulantes.set(1)"
            />
          </div>
          <div class="filter-select-group">
            <label for="admin-fecha-hasta">Registro hasta:</label>
            <input
              id="admin-fecha-hasta"
              type="date"
              [ngModel]="fechaHastaPostulante()"
              (ngModelChange)="fechaHastaPostulante.set($event); paginaPostulantes.set(1)"
            />
          </div>
          <button type="button" class="btn-secondary btn-excel" (click)="exportarExcelAdmin()" title="Descargar Reporte General en Excel">
            <svg class="excel-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#107C41" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/>
              <path fill="#21A366" d="M14 2v6h6l-6-6Z"/>
              <path fill="#fff" d="M8.7 17.5 11.1 14l-2.2-3.5h1.8l1.3 2.3 1.3-2.3h1.7L12.8 14l2.4 3.5h-1.8L12 15.1l-1.5 2.4H8.7Z"/>
            </svg>
            <span>Exportar Reporte Excel</span>
          </button>
        </div>

        <div class="table-container">
          <div class="list-heading">
            <div>
              <span class="list-eyebrow">GESTIÓN DE PERSONAS</span>
              <h2>Directorio de postulantes</h2>
              <p>Ordenado del más reciente al más antiguo por fecha y hora</p>
            </div>
            <div class="list-heading-meta">
              <span class="mini-stat stat-green">Completados: {{ resumenPostulantesLista().completados }}</span>
              <span class="mini-stat stat-blue">En proceso: {{ resumenPostulantesLista().enProceso }}</span>
              <span class="mini-stat stat-amber">No iniciados: {{ resumenPostulantesLista().noIniciados }}</span>
              <span class="mini-stat stat-red" *ngIf="resumenPostulantesLista().alerta > 0">Alerta: {{ resumenPostulantesLista().alerta }}</span>
              <span class="list-count">{{ postulantesFiltrados().length }} {{ postulantesFiltrados().length === 1 ? 'registro' : 'registros' }}</span>
            </div>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>DNI</th>
                <th>Postulante</th>
                <th>Área / Puesto</th>
                <th class="text-center">Estado</th>
                <th>Correo / Envío</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (p of postulantesPaginados(); track p.id) {
                <tr>
                  <td><span class="user-code-chip">{{ p.dni }}</span></td>
                  <td>
                    <div class="person-cell">
                      <span
                        class="person-avatar"
                        [style.background]="tonoAvatar(p.nombreCompleto).bg"
                        [style.color]="tonoAvatar(p.nombreCompleto).fg"
                        aria-hidden="true"
                      >{{ inicialesPersona(p.nombreCompleto) }}</span>
                      <div class="person-meta">
                        <span class="cand-name">
                          {{ p.nombreCompleto }}
                          @if (postulantesWebIds().has(p.id)) {
                            <span class="web-origin-badge" title="Ingresó mediante solicitud en línea aprobada por RR. HH.">Web</span>
                          }
                        </span>
                        <span class="cand-sub">{{ p.email }}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>{{ p.areaTrabajo || '-' }}</div>
                    <div class="cand-sub">{{ p.puesto }}</div>
                  </td>
                  <td class="text-center">
                    <span
                      class="badge-status"
                      [class.badge-completado]="p.estadoGeneral === 'Completado'"
                      [class.badge-en-curso]="p.estadoGeneral === 'En proceso'"
                      [class.badge-pendiente]="p.estadoGeneral === 'No iniciado'"
                      [class.badge-bloqueado]="p.estadoGeneral === 'Bloqueado' || p.estadoGeneral === 'Abandono'"
                    >
                      {{ p.estadoGeneral }}
                    </span>
                  </td>
                  <td [title]="'Registrado: ' + (p.fechaCreacion | horaPeru)">
                    <div>{{ p.estadoEnvioCorreo }}</div>
                    <div class="cand-sub">{{ (p.fechaEnvioCorreo || p.fechaCreacion) | horaPeru }}</div>
                  </td>
                  <td class="text-right">
                    <div class="record-actions">
                      <button type="button" class="record-primary" (click)="abrirExpediente(p)" title="Ver resultados, Excel individual y PDF">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 3h7l4 4v14H7z M14 3v5h4 M10 12h5 M10 16h5"/></svg>
                        Ver expediente
                      </button>
                      <details class="record-more">
                        <summary>Más acciones <span aria-hidden="true">⌄</span></summary>
                        <div class="record-more-list">
                          <button type="button" (click)="abrirEditarPostulante(p)">Editar datos</button>
                          <button type="button" (click)="reenviarPostulante(p)">Reenviar credenciales</button>
                          <button type="button" (click)="restablecerPostulante(p)">Restablecer acceso</button>
                          <button type="button" class="record-delete" (click)="eliminarPostulante(p)">Eliminar registro</button>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-cell">No hay postulantes que coincidan con el filtro.</td>
                </tr>
              }
            </tbody>
          </table>
          @if (postulantesFiltrados().length > 0) {
            <nav class="paginacion-postulantes" aria-label="Páginas de postulantes">
              <span class="pag-info">Mostrando <strong>{{ rangoPaginacion(postulantesFiltrados().length, paginaActual()) }}</strong> postulantes · Máx. {{ maxFilasPorPagina }}/pág.</span>
              <div class="pag-controls">
                <button type="button" class="pag-btn" (click)="paginaPostulantes.set(paginaActual() - 1)" [disabled]="paginaActual() <= 1">‹ Anterior</button>
                @for (n of listaPaginas(paginaActual(), totalPaginas()); track n) {
                  <button type="button" class="pag-num" [class.active]="n === paginaActual()" (click)="paginaPostulantes.set(n)">{{ n }}</button>
                }
                <button type="button" class="pag-btn" (click)="paginaPostulantes.set(paginaActual() + 1)" [disabled]="paginaActual() >= totalPaginas()">Siguiente ›</button>
              </div>
            </nav>
          }
        </div>
      }

      <!-- TAB 3: CAMBIO DE PUESTO -->
      @if (tabActiva() === 'cambio-puesto') {
        <div class="filters-bar">
          <div class="search-input-group">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [ngModel]="busquedaPostulante()"
              (ngModelChange)="busquedaPostulante.set($event); paginaTrabajadores.set(1)"
              placeholder="Buscar por código, DNI, nombre, cargo o correo..."
            />
          </div>
          <div class="filter-select-group">
            <label>Estado:</label>
            <select [ngModel]="estadoPostulanteFiltro()" (ngModelChange)="estadoPostulanteFiltro.set($event); paginaTrabajadores.set(1)">
              <option value="Todos">Todos</option>
              <option value="No iniciado">No iniciado</option>
              <option value="En proceso">En proceso</option>
              <option value="Completado">Completado</option>
              <option value="Bloqueado">Bloqueado</option>
              <option value="Abandono">Abandono</option>
            </select>
          </div>
          <div class="filter-select-group">
            <label for="admin-cp-fecha-desde">Registro desde:</label>
            <input
              id="admin-cp-fecha-desde"
              type="date"
              [ngModel]="fechaDesdePostulante()"
              (ngModelChange)="fechaDesdePostulante.set($event); paginaTrabajadores.set(1)"
            />
          </div>
          <div class="filter-select-group">
            <label for="admin-cp-fecha-hasta">Registro hasta:</label>
            <input
              id="admin-cp-fecha-hasta"
              type="date"
              [ngModel]="fechaHastaPostulante()"
              (ngModelChange)="fechaHastaPostulante.set($event); paginaTrabajadores.set(1)"
            />
          </div>
          <button type="button" class="btn-secondary btn-excel" (click)="exportarExcelAdmin('CambioPuesto')" title="Descargar Reporte de Cambio de Puesto en Excel">
            <svg class="excel-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#107C41" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/>
              <path fill="#21A366" d="M14 2v6h6l-6-6Z"/>
              <path fill="#fff" d="M8.7 17.5 11.1 14l-2.2-3.5h1.8l1.3 2.3 1.3-2.3h1.7L12.8 14l2.4 3.5h-1.8L12 15.1l-1.5 2.4H8.7Z"/>
            </svg>
            <span>Exportar Reporte Excel</span>
          </button>
        </div>

        <div class="table-container">
          <div class="list-heading">
            <div>
              <span class="list-eyebrow">GESTIÓN DE PERSONAS</span>
              <h2>Evaluaciones de trabajadores</h2>
              <p>Ordenado del más reciente al más antiguo por fecha y hora</p>
            </div>
            <div class="list-heading-meta">
              <span class="mini-stat stat-green">Completados: {{ resumenTrabajadoresLista().completados }}</span>
              <span class="mini-stat stat-blue">En proceso: {{ resumenTrabajadoresLista().enProceso }}</span>
              <span class="mini-stat stat-amber">No iniciados: {{ resumenTrabajadoresLista().noIniciados }}</span>
              <span class="mini-stat stat-red" *ngIf="resumenTrabajadoresLista().alerta > 0">Alerta: {{ resumenTrabajadoresLista().alerta }}</span>
              <span class="list-count">{{ cambiosPuestoFiltrados().length }} {{ cambiosPuestoFiltrados().length === 1 ? 'registro' : 'registros' }}</span>
            </div>
          </div>
          <table class="data-table">
            <thead>
              <tr>
                <th>Código / DNI</th>
                <th>Trabajador</th>
                <th>Área / Cargo Actual</th>
                <th>Nueva Área / Puesto</th>
                <th class="text-center">Estado</th>
                <th>Correo / Envío</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (p of trabajadoresPaginados(); track p.id) {
                <tr>
                  <td>
                    <span class="user-code-chip">{{ p.codigoTrabajador || '-' }}</span>
                    <div class="cand-sub">DNI {{ p.dni }} · {{ p.motivoCambio || 'Cambio de Puesto' }}</div>
                  </td>
                  <td>
                    <div class="person-cell">
                      <span
                        class="person-avatar"
                        [style.background]="tonoAvatar(p.nombreCompleto).bg"
                        [style.color]="tonoAvatar(p.nombreCompleto).fg"
                        aria-hidden="true"
                      >{{ inicialesPersona(p.nombreCompleto) }}</span>
                      <div class="person-meta">
                        <span class="cand-name">
                          {{ p.nombreCompleto }}
                          @if (postulantesWebIds().has(p.id)) {
                            <span class="web-origin-badge" title="Ingresó mediante solicitud en línea aprobada por RR. HH.">Web</span>
                          }
                        </span>
                        <span class="cand-sub">{{ p.email }}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>{{ p.areaTrabajo || '-' }}</div>
                    <div class="cand-sub">{{ p.puesto }}</div>
                  </td>
                  <td>
                    <div>{{ p.areaDestino || '-' }}</div>
                    <div class="cand-sub">{{ p.puestoDestino || '-' }}</div>
                  </td>
                  <td class="text-center">
                    <span
                      class="badge-status"
                      [class.badge-completado]="p.estadoGeneral === 'Completado'"
                      [class.badge-en-curso]="p.estadoGeneral === 'En proceso'"
                      [class.badge-pendiente]="p.estadoGeneral === 'No iniciado'"
                      [class.badge-bloqueado]="p.estadoGeneral === 'Bloqueado' || p.estadoGeneral === 'Abandono'"
                    >
                      {{ p.estadoGeneral }}
                    </span>
                  </td>
                  <td [title]="'Registrado: ' + (p.fechaCreacion | horaPeru)">
                    <div>{{ p.estadoEnvioCorreo }}</div>
                    <div class="cand-sub">{{ (p.fechaEnvioCorreo || p.fechaCreacion) | horaPeru }}</div>
                  </td>
                  <td class="text-right">
                    <div class="record-actions">
                      <button type="button" class="record-primary" (click)="abrirExpediente(p)" title="Ver resultados, Excel individual y PDF">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 3h7l4 4v14H7z M14 3v5h4 M10 12h5 M10 16h5"/></svg>
                        Ver expediente
                      </button>
                      <details class="record-more">
                        <summary>Más acciones <span aria-hidden="true">⌄</span></summary>
                        <div class="record-more-list">
                          <button type="button" (click)="abrirEditarPostulante(p)">Editar datos</button>
                          <button type="button" (click)="reenviarPostulante(p)">Reenviar credenciales</button>
                          <button type="button" (click)="restablecerPostulante(p)">Restablecer acceso</button>
                          <button type="button" class="record-delete" (click)="eliminarPostulante(p)">Eliminar registro</button>
                        </div>
                      </details>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="empty-cell">No hay trabajadores en Cambio de Puesto que coincidan con el filtro.</td>
                </tr>
              }
            </tbody>
          </table>
          @if (cambiosPuestoFiltrados().length > 0) {
            <nav class="paginacion-postulantes" aria-label="Páginas de trabajadores">
              <span class="pag-info">Mostrando <strong>{{ rangoPaginacion(cambiosPuestoFiltrados().length, paginaTrabajadoresActual()) }}</strong> trabajadores · Máx. {{ maxFilasPorPagina }}/pág.</span>
              <div class="pag-controls">
                <button type="button" class="pag-btn" (click)="paginaTrabajadores.set(paginaTrabajadoresActual() - 1)" [disabled]="paginaTrabajadoresActual() <= 1">‹ Anterior</button>
                @for (n of listaPaginas(paginaTrabajadoresActual(), paginasTrabajadores()); track n) {
                  <button type="button" class="pag-num" [class.active]="n === paginaTrabajadoresActual()" (click)="paginaTrabajadores.set(n)">{{ n }}</button>
                }
                <button type="button" class="pag-btn" (click)="paginaTrabajadores.set(paginaTrabajadoresActual() + 1)" [disabled]="paginaTrabajadoresActual() >= paginasTrabajadores()">Siguiente ›</button>
              </div>
            </nav>
          }
        </div>
      }

      <!-- MODAL: CREAR / EDITAR USUARIO INTERNO -->
      @if (modalUsuarioAbierto()) {
        <div class="modal-backdrop">
          <div class="modal-window">
            <div class="modal-header">
              <h2>{{ editandoUsuarioId() ? 'Editar Usuario Interno' : 'Crear Usuario RR. HH. / Administrador' }}</h2>
              <button type="button" class="btn-close" (click)="modalUsuarioAbierto.set(false)">✕</button>
            </div>
            <form (ngSubmit)="guardarUsuario()" class="modal-form">
              @if (!editandoUsuarioId()) {
                <div class="form-group">
                  <label>Usuario (sin espacios) *</label>
                  <input type="text" [(ngModel)]="formUsuario.username" name="uUsername" required maxlength="60" placeholder="Ej. maria.rrhh" />
                </div>
              }
              <div class="form-group">
                <label>Nombre Completo *</label>
                <input type="text" [(ngModel)]="formUsuario.nombres" name="uNombres" required maxlength="150" placeholder="Ej. María Pérez" />
              </div>
              <div class="form-group">
                <label>Correo Electrónico (para envío de credenciales)</label>
                <input type="email" [(ngModel)]="formUsuario.email" name="uEmail" maxlength="180" placeholder="usuario@hialpesa.com" />
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Rol *</label>
                  <select [(ngModel)]="formUsuario.rol" name="uRol" required>
                    <option value="RecursosHumanos">Recursos Humanos</option>
                    @if (esSuperAdmin()) {
                      <option value="Administrador">Administrador</option>
                    }
                  </select>
                </div>
                @if (editandoUsuarioId()) {
                  <div class="form-group">
                    <label>Estado</label>
                    <select [(ngModel)]="formUsuario.activo" name="uActivo">
                      <option [ngValue]="true">Activo</option>
                      <option [ngValue]="false">Inactivo</option>
                    </select>
                  </div>
                }
              </div>
              <div class="form-group">
                <label>{{ editandoUsuarioId() ? 'Nueva contraseña (dejar vacío para mantener)' : 'Contraseña (dejar vacío para generar automática)' }}</label>
                <input type="text" [(ngModel)]="formUsuario.password" name="uPassword" maxlength="80" placeholder="Mínimo 6 caracteres" />
              </div>
              @if (!editandoUsuarioId()) {
                <label class="chk-row">
                  <input type="checkbox" [(ngModel)]="formUsuario.enviarCorreoInmediato" name="uEnviarCorreo" />
                  <span>Enviar credenciales por correo inmediatamente (si tiene correo)</span>
                </label>
              }
              @if (errorModal()) {
                <div class="error-banner">{{ errorModal() }}</div>
              }
              <div class="modal-footer">
                <button type="button" class="btn-secondary" (click)="modalUsuarioAbierto.set(false)">Cancelar</button>
                <button type="submit" class="btn-primary" [disabled]="guardandoModal()">
                  {{ guardandoModal() ? 'Guardando...' : 'Guardar' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- MODAL: EDITAR POSTULANTE -->
      @if (editandoPostulanteId()) {
        <div class="modal-backdrop">
          <div class="modal-window">
            <div class="modal-header">
              <h2>Editar Postulante</h2>
              <button type="button" class="btn-close" (click)="editandoPostulanteId.set(null)">✕</button>
            </div>
            <form (ngSubmit)="guardarPostulanteEditado()" class="modal-form">
              @if (editandoEsCambioPuesto()) {
                <div class="form-row">
                  <div class="form-group">
                    <label>Código del Trabajador *</label>
                    <input type="text" [(ngModel)]="formPostulante.codigoTrabajador" name="pCodigo" required maxlength="40" />
                  </div>
                  <div class="form-group">
                    <label>Motivo *</label>
                    <input type="text" [(ngModel)]="formPostulante.motivoCambio" name="pMotivo" required maxlength="100" />
                  </div>
                </div>
              }
              <div class="form-row">
                <div class="form-group">
                  <label>DNI (8 dígitos) *</label>
                  <input type="text" [ngModel]="formPostulante.dni" (ngModelChange)="formPostulante.dni = ($event || '').replace(/\D/g, '').slice(0, 8)" name="pDni" maxlength="8" required />
                </div>
                <div class="form-group">
                  <label>Correo *</label>
                  <input type="email" [(ngModel)]="formPostulante.email" name="pEmail" required maxlength="180" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Nombres *</label>
                  <input type="text" [(ngModel)]="formPostulante.nombres" name="pNombres" required maxlength="120" />
                </div>
                <div class="form-group">
                  <label>Apellidos *</label>
                  <input type="text" [(ngModel)]="formPostulante.apellidos" name="pApellidos" required maxlength="120" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Género</label>
                  <select [(ngModel)]="formPostulante.genero" name="pGenero">
                    <option value="">Sin especificar</option>
                    <option value="MASCULINO">MASCULINO</option>
                    <option value="FEMENINO">FEMENINO</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Tipo de postulante</label>
                  <select [(ngModel)]="formPostulante.tipoPostulante" name="pTipo">
                    <option value="Administrativo">Administrativo</option>
                    <option value="Operativo">Operativo</option>
                  </select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>{{ editandoEsCambioPuesto() ? 'Área actual *' : 'Área de trabajo *' }}</label>
                  <input type="text" [(ngModel)]="formPostulante.areaTrabajo" name="pArea" list="areas-edicion" required maxlength="150" />
                  <datalist id="areas-edicion">@for (area of catalogoEdicion(); track area.nombre) { <option [value]="area.nombre"></option> }</datalist>
                </div>
                <div class="form-group">
                  <label>{{ editandoEsCambioPuesto() ? 'Cargo / Puesto actual *' : 'Puesto *' }}</label>
                  <input type="text" [(ngModel)]="formPostulante.puesto" name="pPuesto" list="puestos-edicion" required maxlength="150" />
                  <datalist id="puestos-edicion">@for (puesto of puestosEdicion(formPostulante.areaTrabajo); track puesto) { <option [value]="puesto"></option> }</datalist>
                </div>
              </div>
              @if (editandoEsCambioPuesto()) {
                <div class="form-row">
                  <div class="form-group">
                    <label>Nueva área a la que postula *</label>
                    <input type="text" [(ngModel)]="formPostulante.areaDestino" name="pAreaDestino" list="areas-edicion" required maxlength="150" />
                  </div>
                  <div class="form-group">
                    <label>Nuevo puesto al que postula *</label>
                    <input type="text" [(ngModel)]="formPostulante.puestoDestino" name="pPuestoDestino" list="puestos-destino-edicion" required maxlength="150" />
                    <datalist id="puestos-destino-edicion">@for (puesto of puestosEdicion(formPostulante.areaDestino); track puesto) { <option [value]="puesto"></option> }</datalist>
                  </div>
                </div>
              }
              @if (errorModal()) {
                <div class="error-banner">{{ errorModal() }}</div>
              }
              <div class="modal-footer">
                <button type="button" class="btn-secondary" (click)="editandoPostulanteId.set(null)">Cancelar</button>
                <button type="submit" class="btn-primary" [disabled]="guardandoModal()">
                  {{ guardandoModal() ? 'Guardando...' : 'Guardar Cambios' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- MODAL: NUEVO POSTULANTE / CAMBIO DE PUESTO (Reutilizado) -->
      @if (mostrarModalNuevoPostulante()) {
        <app-nuevo-postulante-modal
          [modalidad]="modalidadNuevoRegistro()"
          (onCerrar)="mostrarModalNuevoPostulante.set(false)"
          (onCreado)="onPostulanteCreado($event)"
        ></app-nuevo-postulante-modal>
      }

      <!-- MODAL: EXPEDIENTE / REPORTES INDIVIDUALES -->
      @if (postulanteExpedienteDetalle()) {
        <app-detalle-postulante-modal
          [postulante]="postulanteExpedienteDetalle()!"
          (onCerrar)="postulanteExpedienteDetalle.set(null)"
          (onAsignadas)="recargarExpediente()"
        ></app-detalle-postulante-modal>
      }
          <!-- TAB 4: INDICADORES (Excel / CSV temporal) -->
          @if (tabActiva() === 'solicitudes') {
        <app-solicitudes-bandeja
          (onActualizado)="solicitudesPendientes.set($event); cargarTodo()"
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

        </main>
      </div>
    </div>
  `,
  styles: [`
    .sidebar-item .nav-icon { width:2.1rem; height:2.1rem; display:grid; place-items:center; border-radius:9px; color:#31557f; background:#eef4fa; }
    .sidebar-item .nav-icon svg { width:1.22rem; height:1.22rem; }
    .sidebar-item.active .nav-icon { color:#d56b00; background:#ffead1; }
    .sidebar-item { border-radius:10px; }

    .dashboard-layout { display: flex; flex-direction: column; }
    .resumen-title { order: 0; } .metrics-grid { order: 1; }
    .charts-grid { order: 2; } .bottom-grid { order: 3; }
    .dashboard-section-title { display: table; color: #fff; background: linear-gradient(110deg, #ff921e, #ed6c00); padding: .45rem 1.1rem; border-radius: 10px 10px 10px 0; font-size: .95rem; font-weight: 800; margin: .25rem 0 .55rem; }
    .funnel-card { min-width: 0; }
    .funnel-row { display: flex; align-items: center; gap: .7rem; margin: .3rem 0; }
    .funnel-row > span { display: grid; gap: .15rem; font-size: .8rem; color: #142a48; }
    .funnel-row small { color: #61738c; }
    .funnel-shape { flex: 0 0 35%; text-align: center; color: #fff; font-weight: 800; padding: .65rem .3rem; clip-path: polygon(0 0,100% 0,88% 100%,12% 100%); }
    .funnel-total { background: #173d73; } .funnel-start { background: #237db8; } .funnel-done { background: #159d50; }
    .metrics-grid { gap: .6rem !important; margin-bottom: 1.15rem !important; }
    .metric-card { position: relative; min-height: 88px; display: flex; flex-direction: column; justify-content: center; padding-left: 3.8rem !important; border-radius: 12px !important; background: linear-gradient(#fff, #f7f8fa) !important; }
    .metric-card::before { display: none; position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); font-size: 1.8rem; color: #f58216; }
    .metric-card:nth-child(1)::before { content: '●'; } .metric-card:nth-child(2)::before { content: '◷'; color: #287ed5; }
    .metric-card:nth-child(3)::before { content: '✓'; color: #159d50; } .metric-card:nth-child(4)::before { content: '●'; color: #d62929; } .metric-card:nth-child(5)::before { content: '◉'; }
    .metric-num { font-size: 1.8rem !important; line-height: 1.05; }
    .dash-kpi-strip { gap: .6rem !important; }
    .dash-kpi { border-radius: 12px !important; background: linear-gradient(#fff, #f7f8fa) !important; }
    .charts-grid, .bottom-grid { gap: .75rem !important; }
    .chart-card { padding: 0 1rem 1rem !important; border-radius: 12px !important; overflow: hidden; }
    .chart-header { margin: 0 -1rem .85rem !important; padding: 0 1rem; }
    .chart-header h3 { display: table; color: #fff !important; background: linear-gradient(110deg, #ff921e, #ed6c00); border-radius: 0 0 10px 0; padding: .45rem .85rem; margin: 0 0 .45rem -1rem; font-size: .98rem !important; }
    .chart-sub { display: block; }
    .bar-track, .dash-progress-track { border-radius: 999px; }
    @media (min-width: 1200px) { .charts-grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } .charts-grid > .chart-card:last-child { grid-column: span 2; } }
    @media (min-width: 1200px) {
      .dashboard-layout { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .7rem; }
      .resumen-title, .metrics-grid { grid-column: 1 / -1; margin-bottom: 0 !important; }
      .charts-grid, .bottom-grid { display: contents !important; }
      .charts-grid > .chart-card, .bottom-grid > .chart-card { grid-column: span 2; min-width: 0; }
      .charts-grid > .chart-card:nth-child(-n+3) { order: 2; }
      .charts-grid > .chart-card:nth-child(n+4) { order: 3; }
      .bottom-grid > .chart-card { order: 4; grid-column: span 3; }
    }

    /* Presentación compartida del panel, sin alterar las acciones ni sus datos. */
    .dashboard-section-title { width: fit-content; display: inline-block; padding: .4rem 1.2rem; }
    .metrics-grid { grid-template-columns: repeat(6, minmax(0, 1fr)) !important; }
    .metric-card { padding: .85rem .75rem .85rem 4.35rem !important; min-width: 0; min-height: 94px; border-left-width: 1px !important; }
    .metric-icon { position: absolute; width: 2.35rem; height: 2.35rem; left: 1rem; top: 50%; transform: translateY(-50%); color: #ef7900; }
    .metric-card:nth-child(2) .metric-icon { color: #247cc1; }
    .metric-card:nth-child(3) .metric-icon { color: #159b46; }
    .metric-card:nth-child(4) .metric-icon { color: #c91925; }
    .metric-card:nth-child(5) .metric-icon { color: #397bc6; }
    .metric-num { font-size: clamp(1.15rem, 1.45vw, 1.8rem) !important; white-space: nowrap; }
    .metric-title { color: #1b2940; line-height: 1.2; font-size: .8rem; }
    .chart-card { border-color: #d9dde3; box-shadow: 0 2px 4px #172d4512; }
    .chart-header h3 { padding: .38rem 1rem; font-size: 1rem !important; }
    .dash-kpi { border-color: #d9dde3; padding: 1rem; }
    .filters-bar, .table-container, .admin-sidebar { border-color: #dce2e9; box-shadow: 0 2px 5px #142f4a0b; }
    .data-table th { background: #f3f6fa; color: #334b69; }
    .data-table tbody tr:hover { background: #fff8f1; }
    .sidebar-item.active { background: #fff3e7; border-color: #ffc88d; }
    @media (max-width: 1350px) { .metrics-grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } }
    @media (max-width: 640px) { .metrics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } .metric-card { padding-left: 3.55rem !important; } .metric-icon { width: 1.85rem; height: 1.85rem; left: .8rem; } }

    /* Espaciado y jerarquía comunes en los módulos de gestión. */
    .top-header { margin-bottom: 1.15rem; }
    .filters-bar { gap: .75rem; padding: .85rem 1rem; border-radius: 12px; }
    .search-input-group input, .filter-select-group select, .filter-select-group input[type="date"] { min-height: 42px; border-radius: 8px; }
    .table-container { border-radius: 12px; }
    .data-table th { letter-spacing: .025em; }
    .data-table td { vertical-align: middle; }
    .btn-action { min-height: 34px; border-radius: 7px; }
    .dashboard-layout { row-gap: .8rem; }
    .chart-card { padding-bottom: 1.15rem !important; }
    .chart-sub { line-height: 1.4; }

    .top-header > div:first-child { border-left: 4px solid #f58216; padding-left: 1rem; }
    .filters-bar { background: #fff; border: 1px solid #dce4ed; box-shadow: 0 5px 20px rgba(24,44,75,.045); }
    .search-input-group input, .filter-select-group select, .filter-select-group input { background: #f8fafc; color: #152844; }
    .list-heading { min-width: 720px; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1.1rem 1.35rem; background:linear-gradient(105deg,#fffaf5,#ffffff 65%); border-bottom:1px solid #e2e8f0; flex-wrap:wrap; }
    .list-heading h2 { color:#112848; font-size:1.16rem; margin:.15rem 0; font-weight:800; }
    .list-heading p { color:#63738b; font-size:.82rem; margin:0; }
    .list-heading-meta { display:flex; align-items:center; gap:.45rem; flex-wrap:wrap; }
    .mini-stat { display:inline-flex; align-items:center; padding:.28rem .62rem; border-radius:999px; font-size:.73rem; font-weight:700; white-space:nowrap; border:1px solid transparent; }
    .stat-green { background:#ecfdf5; color:#047857; border-color:#a7f3d0; }
    .stat-blue { background:#eff6ff; color:#1d4ed8; border-color:#bfdbfe; }
    .stat-orange { background:#fff7ed; color:#c2410c; border-color:#fed7aa; }
    .stat-amber { background:#fffbeb; color:#b45309; border-color:#fde68a; }
    .stat-red { background:#fef2f2; color:#b91c1c; border-color:#fecaca; }
    .list-eyebrow { color:#d96a00; font-size:.66rem; font-weight:800; letter-spacing:.08em; }
    .list-count { color:#ad5200; background:#fff0de; border:1px solid #ffd5a8; padding:.36rem .75rem; border-radius:999px; white-space:nowrap; font-weight:800; font-size:.76rem; }
    .data-table th { background:#f4f7fb; color:#506886; font-size:.72rem; letter-spacing:.055em; padding:.78rem 1rem; }
    .data-table td { padding:.9rem 1rem; color:#1a304d; }
    .data-table tbody tr:last-child td { border-bottom:0; }
    .data-table tbody tr:hover { background:#fff9f3; }
    .person-cell { display:flex; align-items:center; gap:.75rem; min-width:0; }
    .person-avatar { width:36px; height:36px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:.78rem; font-weight:800; flex-shrink:0; letter-spacing:.02em; border:1px solid rgba(15,23,42,.06); }
    .person-meta { display:flex; flex-direction:column; min-width:0; }
    .user-code-chip { display:inline-flex; align-items:center; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:.82rem; font-weight:700; color:#1e3a5f; background:#f1f5f9; border:1px solid #e2e8f0; border-radius:6px; padding:.22rem .5rem; white-space:nowrap; }
    .cell-email { color:#475569; font-size:.86rem; }
    .status-dot { width:6px; height:6px; border-radius:50%; background:#16a34a; display:inline-block; margin-right:.32rem; }
    .badge-estado.inactivo .status-dot { background:#94a3b8; }
    .btn-action { background:#fff; border-color:#d9e3ed; color:#203854; transition:background .15s,border-color .15s; }
    .btn-action:hover:not(:disabled) { border-color:#f2a65d; background:#fff7ef; }

    .table-container .data-table { min-width: 980px; }
    .table-container .data-table th { white-space: normal; line-height: 1.25; }
    .table-container .data-table td { vertical-align: middle; line-height: 1.45; }
    .table-container .data-table tbody tr { transition: background .15s ease; }
    .table-container .cand-name { color:#142a49; font-weight:750; }
    .table-container .cand-sub { margin-top:.2rem; color:#627794; }
    .record-actions { display:flex; align-items:flex-start; justify-content:flex-end; flex-wrap:wrap; gap:.5rem; min-width:250px; }
    .record-primary, .record-more summary { min-height:38px; display:inline-flex; align-items:center; justify-content:center; gap:.45rem; padding:.55rem .8rem; border-radius:8px; font:inherit; font-size:.78rem; font-weight:700; cursor:pointer; }
    .record-primary { border:1px solid #174574; color:#fff; background:#163b68; }
    .record-primary:hover:not(:disabled) { background:#23568b; }
    .record-primary:disabled, .record-more-list button:disabled { opacity:.45; cursor:not-allowed; }
    .record-primary svg { width:17px; height:17px; flex-shrink:0; }
    .record-more { min-width:115px; text-align:left; }
    .record-more summary { width:100%; color:#27435f; background:#fff; border:1px solid #d8e2ed; list-style:none; }
    .record-more summary::-webkit-details-marker { display:none; }
    .record-more[open] summary { border-color:#e9a663; background:#fff7ee; }
    .record-more-list { display:flex; flex-direction:column; padding:.3rem; margin-top:.3rem; border:1px solid #e0e7ef; border-radius:9px; background:#fff; box-shadow:0 5px 16px #16304b12; }
    .record-more-list button { border:0; padding:.55rem .65rem; border-radius:6px; background:transparent; color:#263e5c; text-align:left; white-space:nowrap; cursor:pointer; font-size:.78rem; }
    .record-more-list button:hover:not(:disabled) { background:#fff4e9; }
    .record-more-list .record-delete { color:#b42318; border-top:1px solid #edf1f5; border-radius:0 0 6px 6px; }
    .record-more summary:focus-visible, .record-more-list button:focus-visible { outline:3px solid #f7a452; outline-offset:2px; }
    .paginacion-postulantes {
      display:flex;
      justify-content:space-between;
      align-items:center;
      gap:.75rem;
      flex-wrap:wrap;
      padding:.8rem 1.25rem;
      margin:0;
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
    .sidebar-item.active { box-shadow:inset 3px 0 #f58216; }
    @media (max-width:640px) { .top-header > div:first-child { padding-left:.7rem; } .list-heading { min-width:650px; } .paginacion-postulantes { justify-content:center; } }
    :host { display: block; width: 100%; max-width: 100%; overflow-x: hidden; }
    .admin-wrapper { max-width: 100%; margin: 0; width: 100%; }
    .admin-shell { display: flex; gap: 1.5rem; align-items: flex-start; width: 100%; max-width: 100%; }
    .admin-sidebar {
      width: 245px;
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
    .admin-sidebar.collapsed { width: 64px; padding: 0.85rem 0.45rem; }
    .sidebar-top { display: flex; align-items: center; gap: 0.75rem; padding: 0.25rem 0.35rem 0.85rem; border-bottom: 1px solid var(--color-border); margin-bottom: 0.75rem; }
    .admin-sidebar.collapsed .sidebar-top { justify-content: center; padding-left: 0; padding-right: 0; }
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
    .hamburger-btn:hover { background: #fff7ed; border-color: #fed7aa; }
    .hamburger-btn span { display: block; width: 16px; height: 2px; background: var(--color-text-main); border-radius: 2px; }
    .sidebar-title { font-size: 0.75rem; font-weight: 800; letter-spacing: 0.06em; color: var(--color-text-muted); }
    .sidebar-nav { display: flex; flex-direction: column; gap: 0.45rem; }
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
    .admin-sidebar.collapsed .nav-group-items { padding-left: 0; border-left: none; margin-left: 0; }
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
    .admin-sidebar.collapsed .sidebar-item { justify-content: center; padding: 0.7rem 0; }
    .sidebar-item:hover { background: #f8fafc; color: var(--color-text-main); }
    .sidebar-item.active { background: #fff7ed; color: #c2410c; border-color: #fed7aa; }
    .nav-icon { font-size: 1.05rem; flex-shrink: 0; }
    .nav-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; }
    .nav-badge { background: #F58426; color: #fff; font-size: 0.7rem; font-weight: 800; padding: 0.12rem 0.48rem; border-radius: 999px; flex-shrink: 0; }
    .admin-main { flex: 1; min-width: 0; }
    @media (max-width: 860px) {
      .admin-shell { flex-direction: column; align-items: stretch; gap: 0.85rem; width: 100%; max-width: 100%; }
      .admin-main { width: 100%; max-width: 100%; min-width: 0; overflow-x: hidden; }
      .admin-sidebar, .admin-sidebar.collapsed { width: 100%; max-width: 100%; position: static; padding: 0.65rem; }
      .sidebar-top { display: none; }
      .sidebar-nav, .admin-sidebar.collapsed .sidebar-nav {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.45rem;
      }
      .nav-group, .nav-group-items, .nav-group-items.hidden-desktop { display: contents; }
      .nav-group-header, .nav-group-divider { display: none; }
      .sidebar-item, .admin-sidebar.collapsed .sidebar-item {
        justify-content: flex-start;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        padding: 0.55rem 0.65rem;
        font-size: 0.8rem;
      }
    }
    .top-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.5rem; }
    .top-header h1 { font-size: 1.9rem; font-weight: 800; margin-bottom: 0.25rem; }
    .subtitle { color: var(--color-text-muted); font-size: 0.95rem; }
    .header-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
    .metric-card { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 1rem 1.25rem; display: flex; flex-direction: column; box-shadow: var(--shadow-sm); }
    .metric-card.accent-blue { border-left: 4px solid #1e3a8a; }
    .metric-card.accent-orange { border-left: 4px solid var(--color-primary); }
    .metric-card.accent-red { border-left: 4px solid #b91c1c; }
    .metric-num { font-size: 1.75rem; font-weight: 800; color: var(--color-text-main); }
    .metric-title { font-size: 0.85rem; color: var(--color-text-muted); font-weight: 600; }
    .feedback-banner { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 1rem; border-radius: var(--radius-sm); background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; margin-bottom: 1.25rem; font-weight: 600; }
    .feedback-banner.feedback-error { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
    .btn-close-banner { background: transparent; border: none; cursor: pointer; font-size: 1rem; color: inherit; }
    .filters-bar { display: flex; gap: 1rem; flex-wrap: wrap; align-items: center; background: #fff; padding: 1rem 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--color-border); margin-bottom: 1.25rem; }
    .search-input-group { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
    .search-icon { position: absolute; left: 10px; opacity: 0.6; }
    .search-input-group input { width: 100%; padding: 0.65rem 0.85rem 0.65rem 2.2rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); }
    .filter-select-group { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
    .filter-select-group select, .filter-select-group input[type="date"] { padding: 0.6rem 0.8rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: #fff; font-size: 0.9rem; }
    .table-container { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md); overflow-x: auto; box-shadow: var(--shadow-sm); }
    .data-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .data-table th, .data-table td { padding: 0.85rem 1rem; border-bottom: 1px solid var(--color-border); text-align: left; }
    .data-table th { background: #f8fafc; font-weight: 700; font-size: 0.82rem; text-transform: uppercase; color: var(--color-text-muted); }
    .text-right { text-align: right !important; }
    .text-center { text-align: center !important; }
    .btn-excel { border-color: #b7dfc6 !important; color: #0f5f32 !important; background: #f3fbf6 !important; padding: 0.58rem 0.95rem !important; font-weight: 700 !important; gap: 0.48rem !important; }
    .btn-excel:hover { background: #e6f6ec !important; border-color: #107c41 !important; color: #0b4a26 !important; }
    .excel-icon { width: 18px; height: 18px; flex-shrink: 0; display: block; }
    .cand-name { font-weight: 700; }
    .cand-sub { font-size: 0.8rem; color: var(--color-text-muted); }
    .badge-rol { display: inline-flex; align-items: center; white-space: nowrap; padding: 0.25rem 0.7rem; border-radius: 999px; font-size: 0.78rem; font-weight: 700; background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }
    .badge-rol.rol-admin { background: #eff6ff; color: #1e3a8a; border-color: #bfdbfe; }
    .badge-estado { display: inline-flex; align-items: center; white-space: nowrap; padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.76rem; font-weight: 700; background: #dcfce7; color: #166534; }
    .badge-estado.inactivo { background: #f1f5f9; color: #475569; }
    .badge-status { display: inline-flex; align-items: center; white-space: nowrap; }
    .badge-bloqueado { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
    .actions-group { display: flex; justify-content: flex-end; gap: 0.4rem; flex-wrap: nowrap; white-space: nowrap; }
    .btn-action { padding: 0.35rem 0.65rem; font-size: 0.78rem; font-weight: 600; border: 1px solid var(--color-border); background: #fff; border-radius: 6px; cursor: pointer; }
    .btn-action:hover:not(:disabled) { background: #f8fafc; }
    .btn-action.btn-danger { color: #b91c1c; border-color: #fecaca; }
    .btn-action.btn-danger:hover:not(:disabled) { background: #fef2f2; }
    .btn-action:disabled { opacity: 0.42; cursor: not-allowed; background: #f1f5f9; color: #94a3b8; border-color: #e2e8f0; }
    .empty-cell { text-align: center !important; padding: 2rem !important; color: var(--color-text-muted); }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; z-index: 120; padding: 1rem; }
    .modal-window { background: #fff; border-radius: var(--radius-md); width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; padding: 1.5rem; box-shadow: 0 20px 45px rgba(15,23,42,0.2); }
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--color-border); }
    .modal-header h2 { font-size: 1.2rem; font-weight: 800; margin: 0; }
    .btn-close { background: transparent; border: none; font-size: 1.2rem; cursor: pointer; }
    .modal-form { display: flex; flex-direction: column; gap: 0.9rem; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; }
    .form-group label { display: block; font-size: 0.83rem; font-weight: 700; margin-bottom: 0.3rem; }
    .form-group input, .form-group select { width: 100%; padding: 0.6rem 0.75rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); }
    .chk-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.88rem; cursor: pointer; }
    .error-banner { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 0.7rem; border-radius: var(--radius-sm); font-size: 0.88rem; }
    .modal-footer { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--color-border); }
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
    .empty-muted { color: var(--color-text-muted); font-size: 0.86rem; margin: 0.5rem 0; }
    @media (max-width: 640px) {
      .top-header { flex-direction: column; align-items: stretch; gap: 0.75rem; margin-bottom: 1rem; }
      .top-header h1 { font-size: 1.35rem; }
      .subtitle { font-size: 0.85rem; }
      .header-actions { width: 100%; }
      .header-actions button { width: 100%; justify-content: center; text-align: center; }
      .metrics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.65rem; }
      .metric-card { padding: 0.85rem; min-width: 0; }
      .metric-num { font-size: 1.45rem; }
      .metric-title { font-size: 0.76rem; overflow-wrap: anywhere; }
      .dash-kpi-strip { grid-template-columns: minmax(0, 1fr); }
      .charts-grid, .bottom-grid { grid-template-columns: minmax(0, 1fr); }
      .chart-card { padding: 0.95rem; min-width: 0; }
      .donut-layout { flex-direction: column; align-items: flex-start; gap: 1rem; }
      .alert-item { flex-wrap: wrap; }
      .filters-bar { flex-direction: column; align-items: stretch; padding: 0.85rem; gap: 0.7rem; width: 100%; }
      .search-input-group { width: 100%; min-width: 0; }
      .filter-select-group { width: 100%; min-width: 0; justify-content: space-between; }
      .filter-select-group select, .filter-select-group input[type="date"] { flex: 1; min-width: 0; max-width: 100%; }
      .filters-bar .btn-secondary { width: 100%; }
      .table-container { width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
      .data-table { min-width: 660px; }
      .data-table th, .data-table td { padding: 0.65rem 0.7rem; font-size: 0.82rem; }
      .form-row { grid-template-columns: 1fr; }
      .modal-backdrop { padding: 0.5rem; }
      .modal-window { padding: 1.05rem; max-height: 94vh; }
      .modal-footer { flex-direction: column-reverse; align-items: stretch; gap: 0.5rem; }
      .modal-footer button { width: 100%; justify-content: center; }
    }
    .metrics-scope-bar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    .metrics-scope-bar .resumen-title { margin-bottom: 0; }
    .scope-tabs { display: inline-flex; background: #eef2f7; border: 1px solid #d7e0eb; border-radius: 10px; padding: 0.22rem; gap: 0.22rem; }
    .scope-tab { border: none; background: transparent; color: #475569; font-size: 0.8rem; font-weight: 700; padding: 0.42rem 0.85rem; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; gap: 0.42rem; transition: all 0.15s ease; }
    .scope-tab span { background: rgba(15, 23, 42, 0.08); color: #334155; font-size: 0.72rem; font-weight: 800; padding: 0.08rem 0.42rem; border-radius: 999px; }
    .scope-tab.active { background: #163b68; color: #fff; box-shadow: 0 2px 6px rgba(22, 59, 104, 0.22); }
    .scope-tab.active span { background: rgba(255, 255, 255, 0.22); color: #fff; }
    .web-origin-badge { display: inline-flex; align-items: center; margin-left: 0.38rem; padding: 0.08rem 0.42rem; border-radius: 999px; font-size: 0.64rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; background: #eff6ff; color: #163b68; border: 1px solid #bfdbfe; vertical-align: middle; }
  `]
})
export class AdminPanelComponent implements OnInit {
  private adminService = inject(AdminService);
  private solicitudesService = inject(SolicitudesService);
  private catalogoService = inject(CatalogoService);
  private perfilesCatalogo = signal<EntradaPerfilPuesto[]>([]);
  private catalogoHistorico = signal<AreaConPuestosDto[]>([]);
  catalogoEdicion(): AreaConPuestosDto[] {
    const entradas = this.perfilesCatalogo();
    if (!entradas.length) return this.catalogoHistorico();
    if (this.editandoEsCambioPuesto() || !['Administrativo', 'Operativo'].includes(this.formPostulante.tipoPostulante)) return catalogoGeneral(entradas, this.catalogoHistorico());
    return catalogoParaPerfil(entradas, this.catalogoHistorico(), this.formPostulante.tipoPostulante as 'Administrativo' | 'Operativo', true);
  }
  puestosEdicion(area: string): string[] {
    return this.catalogoEdicion().find(a => normalizarCatalogo(a.nombre) === normalizarCatalogo(area))?.puestos ?? [];
  }
  private rrhhService = inject(RRHHService);
  private authService = inject(AuthService);
  private confirmDialog = inject(ConfirmDialogService);

  esSuperAdmin = this.authService.isSuperAdmin;
  private feedbackTimer: ReturnType<typeof setTimeout> | null = null;

  sidebarAbierto = signal(true);
  gruposAbiertos = signal<{ analitica: boolean; reclutamiento: boolean; configuracion: boolean }>({
    analitica: true,
    reclutamiento: true,
    configuracion: true
  });
  alternarGrupo(grupo: 'analitica' | 'reclutamiento' | 'configuracion'): void {
    this.gruposAbiertos.update(g => ({ ...g, [grupo]: !g[grupo] }));
  }
  tabActiva = signal<'dashboard' | 'usuarios' | 'postulantes' | 'cambio-puesto' | 'solicitudes' | 'areas-puestos' | 'indicadores'>('dashboard');
  solicitudesPendientes = signal(0);
  modalidadNuevoRegistro = signal<'Postulante' | 'CambioPuesto'>('Postulante');
  editandoEsCambioPuesto = signal(false);
  usuarios = signal<UsuarioInternoDto[]>([]);
  postulantes = signal<PostulanteResumenDto[]>([]);
  reporteFilas = signal<ReporteFilaExcelDto[]>([]);

  busquedaUsuario = signal('');
  rolFiltro = signal('Todos');
  busquedaPostulante = signal('');
  estadoPostulanteFiltro = signal('Todos');
  fechaDesdePostulante = signal('');
  fechaHastaPostulante = signal('');

  mensajeFeedback = signal<string | null>(null);
  esErrorFeedback = signal(false);

  modalUsuarioAbierto = signal(false);
  editandoUsuarioId = signal<string | null>(null);
  editandoPostulanteId = signal<string | null>(null);
  postulanteExpedienteDetalle = signal<DetallePostulanteDto | null>(null);
  mostrarModalNuevoPostulante = signal(false);
  guardandoModal = signal(false);
  errorModal = signal<string | null>(null);

  formUsuario = {
    username: '',
    nombres: '',
    email: '',
    rol: 'RecursosHumanos' as 'RecursosHumanos' | 'Administrador',
    activo: true,
    password: '',
    enviarCorreoInmediato: true
  };

  formPostulante = {
    dni: '',
    nombres: '',
    apellidos: '',
    email: '',
    puesto: '',
    areaTrabajo: '',
    tipoPostulante: 'Administrativo',
    fuenteReclutamiento: '',
    genero: '',
    codigoTrabajador: '',
    motivoCambio: '',
    areaDestino: '',
    puestoDestino: ''
  };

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

  totalBloqueados = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'Bloqueado').length);
  totalAbandono = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'Abandono').length);
  porcentajeAbandono = computed(() => this.baseMetricas().length ? Math.round(this.totalAbandono() * 100 / this.baseMetricas().length) : 0);
  totalCompletados = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'Completado').length);
  totalEnProceso = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'En proceso').length);
  totalNoIniciados = computed(() => this.baseMetricas().filter(p => p.estadoGeneral === 'No iniciado').length);
  pruebasAsignadas = computed(() => this.baseMetricas().reduce((total, p) => total + p.totalPruebas, 0));
  pruebasCompletadas = computed(() => this.baseMetricas().reduce((total, p) => total + p.pruebasCompletadas, 0));
  porcentajeBloqueados = computed(() => this.baseMetricas().length ? Math.round(this.totalBloqueados() * 100 / this.baseMetricas().length) : 0);
  postulantesIniciados = computed(() => this.baseMetricas().filter(p => !!p.fechaInicioEvaluacion || p.pruebasCompletadas > 0 || p.pruebasEnCurso > 0).length);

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

  usuariosFiltrados = computed(() => {
    const q = this.busquedaUsuario().toLowerCase().trim();
    const rol = this.rolFiltro();
    return this.usuarios().filter(u => {
      if (rol !== 'Todos' && u.rol !== rol) return false;
      if (!q) return true;
      return u.username.toLowerCase().includes(q) ||
        u.nombres.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q);
    });
  });

  readonly maxFilasPorPagina = MAX_FILAS_POR_PAGINA;
  readonly rangoPaginacion = rangoPaginacion;
  readonly listaPaginas = listaPaginas;
  readonly inicialesPersona = inicialesPersona;
  readonly tonoAvatar = tonoAvatar;

  resumenUsuarios = computed(() => {
    const lista = this.usuariosFiltrados();
    return {
      activos: lista.filter(u => u.activo).length,
      admins: lista.filter(u => u.rol === 'Administrador' || u.rol === 'SuperAdmin').length,
      rrhh: lista.filter(u => u.rol === 'RecursosHumanos').length
    };
  });

  resumenPostulantesLista = computed(() => {
    const lista = this.postulantesFiltrados();
    return {
      completados: lista.filter(p => p.estadoGeneral === 'Completado').length,
      enProceso: lista.filter(p => p.estadoGeneral === 'En proceso').length,
      noIniciados: lista.filter(p => p.estadoGeneral === 'No iniciado').length,
      alerta: lista.filter(p => p.estadoGeneral === 'Bloqueado' || p.estadoGeneral === 'Abandono').length
    };
  });

  resumenTrabajadoresLista = computed(() => {
    const lista = this.cambiosPuestoFiltrados();
    return {
      completados: lista.filter(p => p.estadoGeneral === 'Completado').length,
      enProceso: lista.filter(p => p.estadoGeneral === 'En proceso').length,
      noIniciados: lista.filter(p => p.estadoGeneral === 'No iniciado').length,
      alerta: lista.filter(p => p.estadoGeneral === 'Bloqueado' || p.estadoGeneral === 'Abandono').length
    };
  });

  paginaUsuarios = signal(1);
  paginasUsuarios = computed(() => Math.max(1, Math.ceil(this.usuariosFiltrados().length / MAX_FILAS_POR_PAGINA)));
  paginaUsuariosActual = computed(() => Math.min(this.paginaUsuarios(), this.paginasUsuarios()));
  usuariosPaginados = computed(() => this.usuariosFiltrados().slice((this.paginaUsuariosActual() - 1) * MAX_FILAS_POR_PAGINA, this.paginaUsuariosActual() * MAX_FILAS_POR_PAGINA));

  postulantesFiltrados = computed(() => {
    const q = this.busquedaPostulante().toLowerCase().trim();
    const est = this.estadoPostulanteFiltro();
    const desde = this.fechaDesdePostulante();
    const hasta = this.fechaHastaPostulante();
    return ordenarPorFechaDesc(this.postulantes().filter(p => {
      if ((p.modalidad ?? 'Postulante') === 'CambioPuesto') return false;
      if (est !== 'Todos' && p.estadoGeneral !== est) return false;
      const fechaReg = (p.fechaCreacion ?? '').slice(0, 10);
      if (desde && (!fechaReg || fechaReg < desde)) return false;
      if (hasta && (!fechaReg || fechaReg > hasta)) return false;
      if (!q) return true;
      return p.dni.toLowerCase().includes(q) ||
        p.nombreCompleto.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.puesto.toLowerCase().includes(q);
    }));
  });

  paginaPostulantes = signal(1);
  totalPaginas = computed(() => Math.max(1, Math.ceil(this.postulantesFiltrados().length / MAX_FILAS_POR_PAGINA)));
  paginaActual = computed(() => Math.min(this.paginaPostulantes(), this.totalPaginas()));
  postulantesPaginados = computed(() => this.postulantesFiltrados().slice((this.paginaActual() - 1) * MAX_FILAS_POR_PAGINA, this.paginaActual() * MAX_FILAS_POR_PAGINA));

  cambiosPuestoFiltrados = computed(() => {
    const q = this.busquedaPostulante().toLowerCase().trim();
    const est = this.estadoPostulanteFiltro();
    const desde = this.fechaDesdePostulante();
    const hasta = this.fechaHastaPostulante();
    return ordenarPorFechaDesc(this.postulantes().filter(p => {
      if (p.modalidad !== 'CambioPuesto') return false;
      if (est !== 'Todos' && p.estadoGeneral !== est) return false;
      const fechaReg = (p.fechaCreacion ?? '').slice(0, 10);
      if (desde && (!fechaReg || fechaReg < desde)) return false;
      if (hasta && (!fechaReg || fechaReg > hasta)) return false;
      if (!q) return true;
      return (p.codigoTrabajador ?? '').toLowerCase().includes(q) ||
        p.dni.toLowerCase().includes(q) ||
        p.nombreCompleto.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.puesto.toLowerCase().includes(q);
    }));
  });

  paginaTrabajadores = signal(1);
  paginasTrabajadores = computed(() => Math.max(1, Math.ceil(this.cambiosPuestoFiltrados().length / MAX_FILAS_POR_PAGINA)));
  paginaTrabajadoresActual = computed(() => Math.min(this.paginaTrabajadores(), this.paginasTrabajadores()));
  trabajadoresPaginados = computed(() => this.cambiosPuestoFiltrados().slice((this.paginaTrabajadoresActual() - 1) * MAX_FILAS_POR_PAGINA, this.paginaTrabajadoresActual() * MAX_FILAS_POR_PAGINA));

  ngOnInit(): void {
    this.catalogoService.obtenerPerfilesPuestos().subscribe({ next: data => this.perfilesCatalogo.set(data) });
    this.catalogoService.obtenerAreasYPuestos().subscribe({ next: data => this.catalogoHistorico.set(data.areas ?? []) });
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.adminService.obtenerUsuarios().subscribe({
      next: (u) => this.usuarios.set(u),
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo cargar usuarios internos.', true)
    });
    this.adminService.obtenerPostulantes().subscribe({
      next: (p) => this.postulantes.set(p),
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo cargar postulantes.', true)
    });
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
    this.rrhhService.obtenerReporteExportar().subscribe({
      next: (r) => this.reporteFilas.set(r),
      error: () => {}
    });
  }

  actualizarIdsWeb(ids: string[]): void {
    this.postulantesWebIds.set(new Set(ids));
  }

  irAExpedienteDesdeSolicitud(ev: { postulanteId: string; dni: string }): void {
    this.tabActiva.set('postulantes');
    this.estadoPostulanteFiltro.set('Todos');
    this.busquedaPostulante.set(ev.dni);
    this.paginaPostulantes.set(1);
    this.rrhhService.obtenerDetalle(ev.postulanteId).subscribe({
      next: (det) => this.postulanteExpedienteDetalle.set(det),
      error: () => this.mostrarMensaje(`Se filtró el postulante DNI ${ev.dni}, pero no se pudo abrir su expediente.`, true)
    });
  }

  private mostrarMensaje(msg: string, esError = false): void {
    if (this.feedbackTimer) clearTimeout(this.feedbackTimer);
    this.mensajeFeedback.set(msg);
    this.esErrorFeedback.set(esError);
    this.feedbackTimer = setTimeout(() => {
      this.mensajeFeedback.set(null);
    }, 5000);
  }

  puedeGestionarUsuario(u: UsuarioInternoDto): boolean {
    if (this.esSuperAdmin()) return true;
    return u.rol === 'RecursosHumanos';
  }

  abrirModalNuevoUsuario(): void {
    this.editandoUsuarioId.set(null);
    this.formUsuario = {
      username: '',
      nombres: '',
      email: '',
      rol: 'RecursosHumanos',
      activo: true,
      password: '',
      enviarCorreoInmediato: true
    };
    this.errorModal.set(null);
    this.modalUsuarioAbierto.set(true);
  }

  abrirEditarUsuario(u: UsuarioInternoDto): void {
    this.editandoUsuarioId.set(u.id);
    this.formUsuario = {
      username: u.username,
      nombres: u.nombres,
      email: u.email ?? '',
      rol: u.rol === 'Administrador' ? 'Administrador' : 'RecursosHumanos',
      activo: u.activo,
      password: '',
      enviarCorreoInmediato: false
    };
    this.errorModal.set(null);
    this.modalUsuarioAbierto.set(true);
  }

  async guardarUsuario(): Promise<void> {
    if (this.guardandoModal()) return;
    this.errorModal.set(null);
    const id = this.editandoUsuarioId();

    const ok = await this.confirmDialog.confirm(
      !id
        ? {
            title: 'Confirmar registro de usuario interno',
            message: `¿Crear la cuenta ${this.formUsuario.username.trim().toUpperCase()} con rol ${this.formUsuario.rol}?`,
            detail: this.formUsuario.enviarCorreoInmediato && this.formUsuario.email.trim()
              ? `Se enviarán sus credenciales de acceso a ${this.formUsuario.email.trim()}.`
              : 'Se generará la contraseña sin envío automático de correo.',
            confirmText: 'Sí, crear usuario',
            variant: 'primary'
          }
        : {
            title: 'Confirmar actualización de usuario',
            message: `¿Guardar los cambios de ${this.formUsuario.username.trim().toUpperCase()}?`,
            detail: !this.formUsuario.activo
              ? 'ATENCIÓN: Estás desactivando esta cuenta. El usuario perderá acceso inmediatamente.'
              : `Rol asignado: ${this.formUsuario.rol}.`,
            confirmText: 'Sí, guardar cambios',
            variant: !this.formUsuario.activo ? 'danger' : 'warning'
          }
    );
    if (!ok) return;

    this.guardandoModal.set(true);

    if (!id) {
      const req: CrearUsuarioInternoRequest = {
        username: this.formUsuario.username.trim(),
        nombres: this.formUsuario.nombres.trim(),
        email: this.formUsuario.email.trim() || null,
        rol: this.formUsuario.rol,
        password: this.formUsuario.password.trim() || null,
        enviarCorreoInmediato: this.formUsuario.enviarCorreoInmediato
      };
      this.adminService.crearUsuario(req).subscribe({
        next: (res) => {
          this.guardandoModal.set(false);
          this.modalUsuarioAbierto.set(false);
          this.cargarTodo();
          const correoTxt = res.correoEnviado ? ' Credenciales enviadas por correo.' : '';
          this.mostrarMensaje(`Usuario ${res.usuario.username} (${res.usuario.rol}) creado. Contraseña: ${res.claveGenerada}.${correoTxt}`);
        },
        error: (err) => {
          this.guardandoModal.set(false);
          this.errorModal.set(err?.error?.mensaje || 'No se pudo crear el usuario.');
        }
      });
    } else {
      const req: ActualizarUsuarioInternoRequest = {
        nombres: this.formUsuario.nombres.trim(),
        email: this.formUsuario.email.trim() || null,
        rol: this.formUsuario.rol,
        activo: this.formUsuario.activo,
        password: this.formUsuario.password.trim() || null
      };
      this.adminService.actualizarUsuario(id, req).subscribe({
        next: (res) => {
          this.guardandoModal.set(false);
          this.modalUsuarioAbierto.set(false);
          this.cargarTodo();
          this.mostrarMensaje(`Usuario ${res.username} actualizado.`);
        },
        error: (err) => {
          this.guardandoModal.set(false);
          this.errorModal.set(err?.error?.mensaje || 'No se pudo actualizar el usuario.');
        }
      });
    }
  }

  async restablecerUsuario(u: UsuarioInternoDto): Promise<void> {
    const ok = await this.confirmDialog.confirm({
      title: '¿Restablecer contraseña?',
      message: u.email
        ? `Se generará una nueva contraseña para ${u.username} y se enviará a ${u.email}.`
        : `El usuario ${u.username} no tiene correo registrado. Se generará una nueva contraseña para copiar.`,
      detail: 'La contraseña anterior dejará de funcionar.',
      confirmText: 'Sí, restablecer',
      variant: 'warning'
    });
    if (!ok) return;
    this.adminService.restablecerUsuario(u.id, !!u.email).subscribe({
      next: (res) => {
        const extra = res.correoEnviado ? ` Correo enviado a ${u.email}.` : '';
        this.mostrarMensaje(`Nueva clave para ${u.username}: ${res.nuevaPassword}.${extra}`);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'Error al restablecer credenciales.', true)
    });
  }

  async eliminarUsuario(u: UsuarioInternoDto): Promise<void> {
    const ok = await this.confirmDialog.confirm({
      title: '¿Eliminar usuario interno?',
      message: `¿Estás seguro de eliminar al usuario ${u.username} (${u.rol})?`,
      detail: 'Esta acción es irreversible y revocará su acceso de inmediato.',
      confirmText: 'Sí, eliminar',
      variant: 'danger'
    });
    if (!ok) return;
    this.adminService.eliminarUsuario(u.id).subscribe({
      next: () => {
        this.cargarTodo();
        this.mostrarMensaje(`Usuario ${u.username} eliminado.`);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo eliminar el usuario.', true)
    });
  }

  abrirNuevoRegistro(modalidad: 'Postulante' | 'CambioPuesto'): void {
    this.modalidadNuevoRegistro.set(modalidad);
    this.mostrarModalNuevoPostulante.set(true);
  }

  abrirEditarPostulante(p: PostulanteResumenDto): void {
    const partes = p.nombreCompleto.trim().split(/\s+/);
    const nombres = partes.length > 1 ? partes.slice(0, Math.ceil(partes.length / 2)).join(' ') : p.nombreCompleto;
    const apellidos = partes.length > 1 ? partes.slice(Math.ceil(partes.length / 2)).join(' ') : '';
    this.editandoPostulanteId.set(p.id);
    this.editandoEsCambioPuesto.set(p.modalidad === 'CambioPuesto');
    this.formPostulante = {
      dni: p.dni,
      nombres,
      apellidos,
      email: p.email,
      puesto: p.puesto,
      areaTrabajo: p.areaTrabajo ?? '',
      tipoPostulante: p.tipoPostulante ?? 'Administrativo',
      fuenteReclutamiento: p.fuenteReclutamiento ?? '',
      genero: p.genero ?? '',
      codigoTrabajador: p.codigoTrabajador ?? '',
      motivoCambio: p.motivoCambio ?? 'Cambio de Puesto',
      areaDestino: p.areaDestino ?? '',
      puestoDestino: p.puestoDestino ?? ''
    };
    this.errorModal.set(null);
  }

  async guardarPostulanteEditado(): Promise<void> {
    const id = this.editandoPostulanteId();
    if (!id || this.guardandoModal()) return;
    const ok = await this.confirmDialog.confirm({
      title: 'Confirmar edición de expediente',
      message: `¿Guardar los cambios realizados para ${this.formPostulante.nombres.trim()} ${this.formPostulante.apellidos.trim()} (DNI ${this.formPostulante.dni.trim()})?`,
      confirmText: 'Sí, guardar cambios',
      variant: 'warning'
    });
    if (!ok) return;
    this.guardandoModal.set(true);
    this.errorModal.set(null);

    const req: ActualizarPostulanteAdminRequest = {
      dni: this.formPostulante.dni.trim(),
      nombres: this.formPostulante.nombres.trim(),
      apellidos: this.formPostulante.apellidos.trim(),
      email: this.formPostulante.email.trim(),
      puesto: this.formPostulante.puesto.trim(),
      areaTrabajo: this.formPostulante.areaTrabajo.trim() || null,
      tipoPostulante: this.formPostulante.tipoPostulante || null,
      fuenteReclutamiento: this.formPostulante.fuenteReclutamiento.trim() || null,
      genero: this.formPostulante.genero || null,
      codigoTrabajador: this.editandoEsCambioPuesto() ? (this.formPostulante.codigoTrabajador.trim().toUpperCase() || null) : undefined,
      motivoCambio: this.editandoEsCambioPuesto() ? (this.formPostulante.motivoCambio.trim() || null) : undefined,
      areaDestino: this.editandoEsCambioPuesto() ? (this.formPostulante.areaDestino.trim() || null) : undefined,
      puestoDestino: this.editandoEsCambioPuesto() ? (this.formPostulante.puestoDestino.trim() || null) : undefined
    };

    this.adminService.actualizarPostulante(id, req).subscribe({
      next: () => {
        this.guardandoModal.set(false);
        this.editandoPostulanteId.set(null);
        this.cargarTodo();
        this.mostrarMensaje('Postulante actualizado correctamente.');
      },
      error: (err) => {
        this.guardandoModal.set(false);
        this.errorModal.set(err?.error?.mensaje || 'No se pudo actualizar el postulante.');
      }
    });
  }

  async reenviarPostulante(p: PostulanteResumenDto): Promise<void> {
    const ok = await this.confirmDialog.confirm({
      title: '¿Reenviar correo de acceso?',
      message: `¿Deseas reenviar las credenciales de acceso a ${p.nombreCompleto}?`,
      detail: `Correo destino: ${p.email}. Se generará una nueva contraseña y la anterior dejará de funcionar para ingresar.`,
      confirmText: 'Sí, reenviar correo',
      variant: 'primary'
    });
    if (!ok) return;
    this.adminService.reenviarAccesoPostulante(p.id).subscribe({
      next: (res) => {
        this.cargarTodo();
        this.mostrarMensaje(res.mensaje, !res.enviado);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo reenviar el correo.', true)
    });
  }

  async restablecerPostulante(p: PostulanteResumenDto): Promise<void> {
    const ok = await this.confirmDialog.confirm({
      title: '¿Restablecer acceso por 24 horas?',
      message: `¿Restablecer el acceso de ${p.nombreCompleto} (DNI ${p.dni}) y enviar nuevas credenciales?`,
      detail: `La contraseña y el enlace anteriores dejarán de funcionar. Correo destino: ${p.email}`,
      confirmText: 'Sí, restablecer acceso',
      variant: 'warning'
    });
    if (!ok) return;
    this.adminService.restablecerAccesoPostulante(p.id).subscribe({
      next: (res) => {
        this.cargarTodo();
        this.mostrarMensaje(`Acceso restablecido para ${p.dni}. Nueva clave: ${res.nuevaPassword}`);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo restablecer acceso.', true)
    });
  }

  async eliminarPostulante(p: PostulanteResumenDto): Promise<void> {
    const ok = await this.confirmDialog.confirm({
      title: '¿Eliminar registro?',
      message: `¿Estás seguro de eliminar a ${p.nombreCompleto} (DNI ${p.dni})?`,
      detail: 'Se ocultará el expediente y se revocará su acceso al portal.',
      confirmText: 'Sí, eliminar',
      variant: 'danger'
    });
    if (!ok) return;
    this.adminService.eliminarPostulante(p.id).subscribe({
      next: () => {
        this.cargarTodo();
        this.mostrarMensaje(`Postulante ${p.dni} eliminado.`);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo eliminar el postulante.', true)
    });
  }

  onPostulanteCreado(mensaje: string): void {
    this.mostrarModalNuevoPostulante.set(false);
    this.cargarTodo();
    this.mostrarMensaje(mensaje);
  }

  abrirExpediente(p: PostulanteResumenDto): void {
    this.rrhhService.obtenerDetalle(p.id).subscribe({
      next: (det) => this.postulanteExpedienteDetalle.set(det),
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo cargar el expediente del postulante.', true)
    });
  }

  recargarExpediente(): void {
    this.cargarTodo();
    const actual = this.postulanteExpedienteDetalle();
    if (!actual) return;
    this.rrhhService.obtenerDetalle(actual.id).subscribe({
      next: (det) => this.postulanteExpedienteDetalle.set(det)
    });
  }

  async exportarExcelAdmin(modalidad: 'Postulante' | 'CambioPuesto' = 'Postulante'): Promise<void> {
    const postulantes = modalidad === 'CambioPuesto' ? this.cambiosPuestoFiltrados() : this.postulantesFiltrados();
    if (postulantes.length === 0) {
      this.mostrarMensaje(`No hay ${modalidad === 'CambioPuesto' ? 'trabajadores' : 'postulantes'} en el filtro actual para exportar.`, true);
      return;
    }

    const filas = this.reporteFilas();
    const calcEdad = (fecha?: string | null) => {
      if (!fecha) return '';
      const nac = new Date(fecha);
      if (isNaN(nac.getTime())) return '';
      const hoy = new Date();
      let edad = hoy.getFullYear() - nac.getFullYear();
      const m = hoy.getMonth() - nac.getMonth();
      if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
      return edad;
    };
    const buscarRes = (postulanteId: string, dni: string, tipo: string) => {
      const f = filas.find(x => (x.postulanteId ? x.postulanteId === postulanteId : x.dni === dni) && x.tipoPrueba === tipo && x.estadoPrueba === 'Completado');
      return f ? f.resultado : 'Pendiente';
    };

    try {
      const excelMod: any = await import('exceljs');
      const WorkbookCtor = excelMod.Workbook ?? excelMod.default?.Workbook;
      if (!WorkbookCtor) {
        throw new Error('ExcelJS Workbook constructor no disponible');
      }
      const libro = new WorkbookCtor();
      const resumen = libro.addWorksheet(modalidad === 'CambioPuesto' ? 'Reporte Trabajadores' : 'Reporte General', {
        views: [{ state: 'frozen', ySplit: 1, showGridLines: true }]
      });
      if (modalidad === 'CambioPuesto') {
        resumen.columns = [
          { header: 'FECHA DE REGISTRO', key: 'fechaPost', width: 20 },
          { header: 'CÓDIGO TRABAJADOR', key: 'codigo', width: 20 },
          { header: 'MOTIVO', key: 'motivo', width: 24 },
          { header: 'TRABAJADOR', key: 'nombre', width: 34 },
          { header: 'DNI', key: 'dni', width: 14 },
          { header: 'FECHA DE NACIMIENTO', key: 'fechaNac', width: 20 },
          { header: 'EDAD', key: 'edad', width: 10 },
          { header: 'NÚMERO CELULAR', key: 'celular', width: 18 },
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
          { header: 'FECHA DE POSTULACIÓN', key: 'fechaPost', width: 20 },
          { header: 'FUENTE DE RECLUTAMIENTO', key: 'fuente', width: 24 },
          { header: 'POSTULANTE', key: 'nombre', width: 34 },
          { header: 'DNI', key: 'dni', width: 14 },
          { header: 'FECHA DE NACIMIENTO', key: 'fechaNac', width: 20 },
          { header: 'EDAD', key: 'edad', width: 10 },
          { header: 'NÚMERO CELULAR', key: 'celular', width: 18 },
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
      resumen.getRow(1).eachCell((cell: any) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF173858' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = bordeCabecera;
      });
      const colComentarios = modalidad === 'CambioPuesto' ? 14 : 11;
      resumen.eachRow((row: any, number: number) => {
        if (number > 1) {
          row.eachCell({ includeEmpty: true }, (cell: any, colNumber: number) => {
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
      this.mostrarMensaje('Reporte general en Excel descargado.');
    } catch (err) {
      console.error('Error al exportar Excel en Admin:', err);
      this.mostrarMensaje('No se pudo generar el reporte general en Excel.', true);
    }
  }
}

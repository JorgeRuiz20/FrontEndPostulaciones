import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogoVacantesService } from '../../core/services/catalogo-vacantes.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import {
  GuardarPublicacionPortadaRequest,
  GuardarVacanteRequest,
  PerfilVacante,
  VacanteItemDto,
  VacantePublicacionDto
} from '../../core/models/models';
import {
  MAX_FILAS_POR_PAGINA,
  listaPaginas,
  rangoPaginacion
} from '../../core/utils/listado.utils';

interface FilaImportacion {
  area: string;
  puesto: string;
  perfil: PerfilVacante;
  visibleEnPortada: boolean;
  valida: boolean;
}

interface SeccionForm {
  titulo: string;
  lineasTexto: string;
}

@Component({
  selector: 'app-areas-puestos-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="vac-wrapper fade-in">
      <!-- Navegación en 2 submódulos claros -->
      <div class="subtabs-bar" role="tablist" aria-label="Submódulos de Áreas y Puestos">
        <button
          type="button"
          role="tab"
          class="subtab-btn"
          [class.active]="subTab() === 'publicaciones'"
          (click)="subTab.set('publicaciones')"
        >
          <span>Publicaciones de Inicio</span>
          <span class="subtab-pill">{{ resumenPub().activas }} activas</span>
        </button>
        <button
          type="button"
          role="tab"
          class="subtab-btn"
          [class.active]="subTab() === 'catalogo'"
          (click)="subTab.set('catalogo')"
        >
          <span>Catálogo General (Uso interno)</span>
          <span class="subtab-pill">{{ items().length }}</span>
        </button>
      </div>

      @if (feedback()) {
        <div class="feedback-banner" [class.feedback-error]="feedbackError()">
          <span>{{ feedback() }}</span>
          <button type="button" class="btn-close-banner" (click)="feedback.set(null)">✕</button>
        </div>
      }

      <!-- SUBMÓDULO 1: PUBLICACIONES DE INICIO (CON DETALLE / SECCIONES) -->
      @if (subTab() === 'publicaciones') {
        <div class="filters-bar">
          <div class="search-input-group">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [ngModel]="busquedaPub()"
              (ngModelChange)="busquedaPub.set($event)"
              placeholder="Buscar publicación por área o puesto..."
            />
          </div>
          <div class="filter-select-group">
            <label for="pub-perfil">Perfil:</label>
            <select id="pub-perfil" [ngModel]="perfilPubFiltro()" (ngModelChange)="perfilPubFiltro.set($event)">
              <option value="Todos">Todos</option>
              <option value="Administrativo">Administrativo</option>
              <option value="Operativo">Operativo</option>
              <option value="Practicante">Practicante</option>
            </select>
          </div>
          <button type="button" class="btn-primary" (click)="abrirNuevaPublicacion()">+ Nueva publicación</button>
        </div>

        <div class="table-container">
          <div class="list-heading">
            <div>
              <span class="list-eyebrow">PANTALLA DE INICIO · CON DETALLE</span>
              <h2>Publicaciones visibles en el portal</h2>
              <p>Solo estas vacantes activas (con sus requisitos, funciones y beneficios) se muestran al postulante en el inicio.</p>
            </div>
            <div class="list-heading-meta">
              <span class="mini-stat stat-green">Visibles: {{ resumenPub().activas }}</span>
              @if (resumenPub().ocultas > 0) {
                <span class="mini-stat stat-slate" title="Encuéntralas y reactívalas en Catálogo General">{{ resumenPub().ocultas }} desactivada(s) en Catálogo</span>
              }
              <span class="list-count">{{ publicacionesFiltradas().length }} {{ publicacionesFiltradas().length === 1 ? 'vacante' : 'vacantes' }}</span>
            </div>
          </div>

          @if (cargandoPub()) {
            <div class="sol-loading">Cargando publicaciones...</div>
          } @else {
            <table class="data-table">
              <thead>
                <tr>
                  <th>Área</th>
                  <th>Puesto publicado</th>
                  <th class="text-center">Perfil</th>
                  <th class="text-center">Detalle</th>
                  <th class="text-center">Estado en inicio</th>
                  <th class="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (pub of publicacionesFiltradas(); track pub.id) {
                  <tr>
                    <td><strong>{{ pub.area }}</strong></td>
                    <td>{{ pub.puesto }}</td>
                    <td class="text-center">
                      <span class="badge-perfil" [class.perfil-op]="pub.perfil === 'Operativo'" [class.perfil-pr]="pub.perfil === 'Practicante'">
                        {{ pub.perfil }}
                      </span>
                    </td>
                    <td class="text-center">
                      <span class="mini-stat stat-blue">{{ pub.secciones.length }} {{ pub.secciones.length === 1 ? 'sección' : 'secciones' }}</span>
                    </td>
                    <td class="text-center">
                      <button
                        type="button"
                        class="toggle-vis-btn"
                        [class.on]="pub.activa"
                        (click)="alternarActivaPub(pub)"
                        [title]="pub.activa ? 'Ocultar de la portada' : 'Publicar en la portada'"
                      >
                        <span class="toggle-dot"></span>
                        <span>{{ pub.activa ? 'Visible' : 'Desactivado' }}</span>
                      </button>
                    </td>
                    <td class="text-right">
                      <div class="row-actions">
                        <button type="button" class="btn-row" (click)="abrirEditarPublicacion(pub)">Editar detalle</button>
                        <button type="button" class="btn-row btn-row-del" (click)="eliminarPublicacion(pub)">Eliminar</button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="empty-cell">No hay publicaciones que coincidan con el filtro.</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      <!-- SUBMÓDULO 2: CATÁLOGO GENERAL (USO INTERNO) -->
      @if (subTab() === 'catalogo') {
        <div class="filters-bar">
          <div class="search-input-group">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [ngModel]="busqueda()"
              (ngModelChange)="busqueda.set($event); pagina.set(1)"
              placeholder="Buscar en el catálogo general..."
            />
          </div>
          <div class="filter-select-group">
            <label for="vac-perfil">Perfil:</label>
            <select id="vac-perfil" [ngModel]="perfilFiltro()" (ngModelChange)="perfilFiltro.set($event); pagina.set(1)">
              <option value="Todos">Todos</option>
              <option value="Administrativo">Administrativo</option>
              <option value="Operativo">Operativo</option>
              <option value="Practicante">Practicante</option>
            </select>
          </div>
          <div class="filter-select-group">
            <label for="vac-est-portada">Estado:</label>
            <select id="vac-est-portada" [ngModel]="estadoPortadaFiltro()" (ngModelChange)="estadoPortadaFiltro.set($event); pagina.set(1)">
              <option value="Todos">Todos</option>
              <option value="Visible">Visible</option>
              <option value="Desactivado">Desactivado</option>
              <option value="SinPublicacion">Sin publicación</option>
            </select>
          </div>
          <button type="button" class="btn-secondary btn-excel" (click)="abrirImportar()">
            <svg class="excel-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#107C41" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/>
              <path fill="#21A366" d="M14 2v6h6l-6-6Z"/>
              <path fill="#fff" d="M8.7 17.5 11.1 14l-2.2-3.5h1.8l1.3 2.3 1.3-2.3h1.7L12.8 14l2.4 3.5h-1.8L12 15.1l-1.5 2.4H8.7Z"/>
            </svg>
            <span>Importar Excel / CSV</span>
          </button>
          <button type="button" class="btn-primary" (click)="abrirNuevo()">+ Nuevo Puesto / Área</button>
        </div>

        <div class="table-container">
          <div class="list-heading">
            <div>
              <span class="list-eyebrow">CATÁLOGO INTERNO · POSTULANTES Y TRABAJADORES</span>
              <h2>Áreas y puestos generales</h2>
              <p>Se usa en los formularios internos y como fuente para jalar datos al crear publicaciones de inicio. <strong>No altera la portada.</strong></p>
            </div>
            <div class="list-heading-meta">
              <span class="list-count">{{ filtrados().length }} {{ filtrados().length === 1 ? 'registro' : 'registros' }}</span>
            </div>
          </div>

          @if (cargando()) {
            <div class="sol-loading">Cargando catálogo general...</div>
          } @else {
            <table class="data-table">
              <thead>
                <tr>
                  <th>Área</th>
                  <th>Puesto</th>
                  <th class="text-center">Perfil</th>
                  <th class="text-center">Estado en inicio</th>
                  <th class="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (item of paginados(); track item.id) {
                  <tr>
                    <td><strong>{{ item.area }}</strong></td>
                    <td>{{ item.puesto }}</td>
                    <td class="text-center">
                      <span class="badge-perfil" [class.perfil-op]="item.perfil === 'Operativo'" [class.perfil-pr]="item.perfil === 'Practicante'">
                        {{ item.perfil }}
                      </span>
                    </td>
                    <td class="text-center">
                      @if (item.estadoPortada === 'Visible') {
                        <span class="mini-stat stat-green">● Visible</span>
                      } @else if (item.estadoPortada === 'Desactivado') {
                        <span class="mini-stat stat-slate">○ Desactivado</span>
                      } @else {
                        <span class="mini-stat stat-plain">Sin publicación</span>
                      }
                    </td>
                    <td class="text-right">
                      <div class="row-actions">
                        @if (item.estadoPortada === 'Visible') {
                          <button type="button" class="btn-row" (click)="editarDetalleDesdeCatalogo(item)">Editar detalle</button>
                          <button type="button" class="btn-row btn-row-del" (click)="cambiarEstadoDesdeCatalogo(item, false)">Desactivar</button>
                        } @else if (item.estadoPortada === 'Desactivado') {
                          <button type="button" class="btn-row btn-row-react" (click)="cambiarEstadoDesdeCatalogo(item, true)">Reactivar</button>
                          <button type="button" class="btn-row" (click)="editarDetalleDesdeCatalogo(item)">Editar detalle</button>
                        } @else {
                          <button type="button" class="btn-row btn-row-pub" (click)="jalarAPublicacion(item)" title="Crear publicación de inicio con esta área y puesto">
                            + Publicar en inicio
                          </button>
                          <button type="button" class="btn-row" (click)="abrirEditar(item)">Editar</button>
                          <button type="button" class="btn-row btn-row-del" (click)="eliminar(item)">Eliminar</button>
                        }
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="empty-cell">No hay áreas ni puestos que coincidan con el filtro.</td>
                  </tr>
                }
              </tbody>
            </table>

            @if (filtrados().length > 0) {
              <nav class="paginacion-postulantes" aria-label="Páginas de áreas y puestos">
                <span class="pag-info">Mostrando <strong>{{ rangoPaginacion(filtrados().length, paginaActual()) }}</strong> registros · Máx. {{ maxFilasPorPagina }}/pág.</span>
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
      }

      <!-- MODAL PUBLICACIÓN DE INICIO (CON DETALLE / SECCIONES) -->
      @if (modalPubAbierto()) {
        <div class="modal-backdrop">
          <div class="modal-window modal-wide">
            <div class="modal-header">
              <h2>{{ editandoPubId() ? 'Editar Publicación de Inicio' : 'Nueva Publicación de Inicio' }}</h2>
              <button type="button" class="btn-close" (click)="modalPubAbierto.set(false)">✕</button>
            </div>

            <!-- Selector rápido opcional para jalar del Catálogo General -->
            @if (!editandoPubId() && items().length > 0) {
              <div class="pull-box">
                <label for="pull-catalogo">Jalar datos desde Catálogo General (opcional):</label>
                <select id="pull-catalogo" [ngModel]="''" (ngModelChange)="seleccionarDesdeCatalogo($event)">
                  <option value="">— Seleccionar área y puesto existente —</option>
                  @for (c of items(); track c.id) {
                    <option [value]="c.id">{{ c.area }} — {{ c.puesto }} ({{ c.perfil }})</option>
                  }
                </select>
              </div>
            }

            <div class="form-row-2">
              <div class="form-group">
                <label for="pub-area">Área *</label>
                <input id="pub-area" type="text" [(ngModel)]="formPub.area" maxlength="150" placeholder="EJ. RECURSOS HUMANOS" />
              </div>
              <div class="form-group">
                <label for="pub-form-perfil">Perfil *</label>
                <select id="pub-form-perfil" [(ngModel)]="formPub.perfil">
                  <option value="Administrativo">Administrativo</option>
                  <option value="Operativo">Operativo</option>
                  <option value="Practicante">Practicante</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="pub-puesto">Título del puesto visible en inicio *</label>
              <input id="pub-puesto" type="text" [(ngModel)]="formPub.puesto" maxlength="200" placeholder="Ej. Asistente de Recursos Humanos exp. en empresas industriales" data-no-uppercase />
            </div>

            <label class="chk-lbl">
              <input type="checkbox" [(ngModel)]="formPub.activa" />
              <span>Publicar inmediatamente en la pantalla de inicio</span>
            </label>

            <div class="secciones-editor">
              <div class="secciones-head">
                <strong>Secciones de detalle (requisitos, funciones, beneficios)</strong>
                <button type="button" class="btn-row" (click)="agregarSeccion()">+ Agregar sección</button>
              </div>
              @for (sec of seccionesForm(); track $index) {
                <div class="seccion-card">
                  <div class="seccion-card-head">
                    <input type="text" [(ngModel)]="sec.titulo" placeholder="Título (ej. ¿A QUIÉN BUSCAMOS?)" data-no-uppercase />
                    @if (seccionesForm().length > 1) {
                      <button type="button" class="btn-row btn-row-del" (click)="quitarSeccion($index)">Quitar</button>
                    }
                  </div>
                  <textarea
                    rows="4"
                    [(ngModel)]="sec.lineasTexto"
                    placeholder="Escribe cada requisito o función en una línea distinta..."
                    data-no-uppercase
                  ></textarea>
                </div>
              }
            </div>

            @if (modalError()) {
              <div class="error-banner">{{ modalError() }}</div>
            }

            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="modalPubAbierto.set(false)">Cancelar</button>
              <button type="button" class="btn-primary" (click)="guardarPublicacion()" [disabled]="guardando()">
                {{ guardando() ? 'Guardando...' : (editandoPubId() ? 'Guardar publicación' : 'Publicar en inicio') }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL CREAR / EDITAR CATÁLOGO GENERAL -->
      @if (modalAbierto()) {
        <div class="modal-backdrop">
          <div class="modal-window">
            <div class="modal-header">
              <h2>{{ editandoId() ? 'Editar Área y Puesto' : 'Nuevo Puesto / Área (Catálogo General)' }}</h2>
              <button type="button" class="btn-close" (click)="modalAbierto.set(false)">✕</button>
            </div>

            <div class="form-group">
              <label for="vac-area">Área *</label>
              <input id="vac-area" type="text" [(ngModel)]="form.area" maxlength="150" placeholder="EJ. RECURSOS HUMANOS" />
            </div>

            <div class="form-group">
              <label for="vac-puesto">Puesto *</label>
              <input id="vac-puesto" type="text" [(ngModel)]="form.puesto" maxlength="150" placeholder="EJ. ANALISTA DE SELECCIÓN" />
            </div>

            <div class="form-group">
              <label for="vac-form-perfil">Perfil *</label>
              <select id="vac-form-perfil" [(ngModel)]="form.perfil">
                <option value="Administrativo">Administrativo</option>
                <option value="Operativo">Operativo</option>
                <option value="Practicante">Practicante</option>
              </select>
            </div>

            @if (modalError()) {
              <div class="error-banner">{{ modalError() }}</div>
            }

            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="modalAbierto.set(false)">Cancelar</button>
              <button type="button" class="btn-primary" (click)="guardar()" [disabled]="guardando()">
                {{ guardando() ? 'Guardando...' : (editandoId() ? 'Guardar cambios' : 'Crear registro') }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL IMPORTAR EXCEL / CSV -->
      @if (importarAbierto()) {
        <div class="modal-backdrop">
          <div class="modal-window modal-wide">
            <div class="modal-header">
              <h2>Importar al Catálogo General (Excel / CSV)</h2>
              <button type="button" class="btn-close" (click)="importarAbierto.set(false)">✕</button>
            </div>

            <div class="import-top">
              <p class="import-desc">
                Sube un archivo <strong>.xlsx</strong>, <strong>.csv</strong> o <strong>.tsv</strong> con columnas:
                <code>Area</code>, <code>Puesto</code> y <code>Perfil</code> (Administrativo / Operativo / Practicante).
              </p>
              <div class="import-btns">
                <button type="button" class="btn-secondary" (click)="descargarPlantilla()">Descargar plantilla Excel</button>
                <label class="btn-primary file-lbl">
                  Seleccionar archivo
                  <input type="file" accept=".xlsx,.csv,.tsv,.txt" (change)="onArchivoImport($event)" hidden />
                </label>
              </div>
            </div>

            @if (filasImport().length > 0) {
              <div class="preview-meta">
                <strong>{{ filasValidasImport().length }}</strong> válida(s) de {{ filasImport().length }} fila(s) leída(s).
                Revisa o corrige antes de importar:
              </div>
              <div class="import-scroll">
                <table class="data-table import-table">
                  <thead>
                    <tr>
                      <th>Área</th>
                      <th>Puesto</th>
                      <th>Perfil</th>
                      <th class="text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (r of filasImport(); track $index) {
                      <tr>
                        <td><input type="text" [(ngModel)]="r.area" (ngModelChange)="revalidarFila(r)" /></td>
                        <td><input type="text" [(ngModel)]="r.puesto" (ngModelChange)="revalidarFila(r)" /></td>
                        <td>
                          <select [(ngModel)]="r.perfil">
                            <option value="Administrativo">Administrativo</option>
                            <option value="Operativo">Operativo</option>
                            <option value="Practicante">Practicante</option>
                          </select>
                        </td>
                        <td class="text-center">
                          <span class="mini-stat" [class.stat-green]="r.valida" [class.stat-red]="!r.valida">
                            {{ r.valida ? 'Listo' : 'Incompleto' }}
                          </span>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }

            @if (modalError()) {
              <div class="error-banner">{{ modalError() }}</div>
            }

            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="importarAbierto.set(false)">Cerrar</button>
              <button
                type="button"
                class="btn-primary"
                (click)="confirmarImportacion()"
                [disabled]="guardando() || filasValidasImport().length === 0"
              >
                {{ guardando() ? 'Importando...' : 'Confirmar importación (' + filasValidasImport().length + ')' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .vac-wrapper { display: flex; flex-direction: column; gap: 1rem; }
    .subtabs-bar { display: flex; gap: 0.6rem; flex-wrap: wrap; }
    .subtab-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      padding: 0.65rem 1.1rem;
      border-radius: 10px;
      border: 1px solid #d8e2ed;
      background: #fff;
      color: #334155;
      font-size: 0.9rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .subtab-btn:hover { border-color: #f2a65d; background: #fffaf5; }
    .subtab-btn.active { background: #163b68; border-color: #163b68; color: #fff; }
    .subtab-pill { font-size: 0.72rem; font-weight: 800; padding: 0.16rem 0.5rem; border-radius: 999px; background: #f1f5f9; color: #475569; }
    .subtab-btn.active .subtab-pill { background: #F58426; color: #fff; }

    .filters-bar { display: flex; gap: 0.8rem; flex-wrap: wrap; align-items: center; background: #fff; padding: 0.95rem 1.2rem; border-radius: var(--radius-md); border: 1px solid #dce4ed; box-shadow: 0 5px 20px rgba(24,44,75,.045); }
    .search-input-group { flex: 1; min-width: 210px; position: relative; display: flex; align-items: center; }
    .search-icon { position: absolute; left: 10px; opacity: 0.6; }
    .search-input-group input { width: 100%; padding: 0.6rem 0.8rem 0.6rem 2.2rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: #f8fafc; }
    .filter-select-group { display: flex; align-items: center; gap: 0.4rem; font-size: 0.86rem; }
    .filter-select-group select { padding: 0.56rem 0.7rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: #f8fafc; font-size: 0.86rem; }
    .btn-excel { border-color: #b7dfc6 !important; color: #0f5f32 !important; background: #f3fbf6 !important; font-weight: 700 !important; gap: 0.45rem !important; }
    .btn-excel:hover { background: #e6f6ec !important; border-color: #107c41 !important; }
    .excel-icon { width: 18px; height: 18px; flex-shrink: 0; }

    .feedback-banner { display: flex; justify-content: space-between; align-items: center; padding: 0.8rem 1rem; border-radius: 8px; background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; font-weight: 600; }
    .feedback-banner.feedback-error { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
    .btn-close-banner { background: transparent; border: none; cursor: pointer; font-size: 1rem; color: inherit; }

    .table-container { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md); overflow-x: auto; box-shadow: var(--shadow-sm); }
    .list-heading { min-width: 680px; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.05rem 1.3rem; background: linear-gradient(105deg, #fffaf5, #ffffff 65%); border-bottom: 1px solid #e2e8f0; flex-wrap: wrap; }
    .list-heading h2 { color: #112848; font-size: 1.15rem; margin: .15rem 0; font-weight: 800; }
    .list-heading p { color: #63738b; font-size: .82rem; margin: 0; }
    .list-eyebrow { color: #d96a00; font-size: .66rem; font-weight: 800; letter-spacing: .08em; }
    .list-heading-meta { display: flex; align-items: center; gap: .45rem; flex-wrap: wrap; }
    .mini-stat { display: inline-flex; align-items: center; padding: .26rem .6rem; border-radius: 999px; font-size: .73rem; font-weight: 700; white-space: nowrap; border: 1px solid transparent; }
    .stat-green { background: #ecfdf5; color: #047857; border-color: #a7f3d0; }
    .stat-blue { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
    .stat-slate { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
    .stat-plain { background: #f8fafc; color: #64748b; border-color: #e2e8f0; }
    .stat-red { background: #fef2f2; color: #b91c1c; border-color: #fecaca; }
    .list-count { color: #ad5200; background: #fff0de; border: 1px solid #ffd5a8; padding: .34rem .72rem; border-radius: 999px; white-space: nowrap; font-weight: 800; font-size: .76rem; }

    .data-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; min-width: 720px; }
    .data-table th, .data-table td { padding: 0.8rem 1rem; border-bottom: 1px solid var(--color-border); text-align: left; vertical-align: middle; }
    .data-table th { background: #f4f7fb; color: #506886; font-weight: 700; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.055em; }
    .data-table tbody tr:hover { background: #fff9f3; }
    .text-center { text-align: center !important; }
    .text-right { text-align: right !important; }
    .badge-perfil { display: inline-flex; padding: 0.24rem 0.65rem; border-radius: 999px; font-size: 0.75rem; font-weight: 700; background: #eff6ff; color: #1e3a8a; border: 1px solid #bfdbfe; }
    .badge-perfil.perfil-op { background: #fff7ed; color: #c2410c; border-color: #fed7aa; }
    .badge-perfil.perfil-pr { background: #f5f3ff; color: #6d28d9; border-color: #ddd6fe; }

    .toggle-vis-btn { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.3rem 0.7rem; border-radius: 999px; border: 1px solid #cbd5e1; background: #f1f5f9; color: #475569; font-size: 0.76rem; font-weight: 700; cursor: pointer; }
    .toggle-vis-btn .toggle-dot { width: 8px; height: 8px; border-radius: 50%; background: #94a3b8; }
    .toggle-vis-btn.on { background: #dcfce7; border-color: #86efac; color: #166534; }
    .toggle-vis-btn.on .toggle-dot { background: #16a34a; }

    .row-actions { display: flex; justify-content: flex-end; gap: 0.4rem; flex-wrap: nowrap; white-space: nowrap; }
    .btn-row { padding: 0.38rem 0.72rem; font-size: 0.78rem; font-weight: 700; border: 1px solid #d8e2ed; background: #fff; color: #1e3a5f; border-radius: 6px; cursor: pointer; }
    .btn-row:hover { background: #f8fafc; border-color: #94a3b8; }
    .btn-row-pub { border-color: #fdba74; color: #c2410c; background: #fff7ed; }
    .btn-row-pub:hover { background: #ffedd5; }
    .btn-row-react { border-color: #86efac; color: #166534; background: #f0fdf4; }
    .btn-row-react:hover { background: #dcfce7; }
    .btn-row-del { color: #b91c1c; border-color: #fecaca; }
    .btn-row-del:hover { background: #fef2f2; border-color: #f87171; }
    .sol-loading, .empty-cell { text-align: center !important; padding: 2rem !important; color: #64748b; }

    .paginacion-postulantes { display: flex; justify-content: space-between; align-items: center; gap: .75rem; flex-wrap: wrap; padding: .8rem 1.25rem; background: #f8fafc; border-top: 1px solid #e2e8f0; color: #52657d; font-size: .82rem; }
    .pag-controls { display: flex; align-items: center; gap: .35rem; flex-wrap: wrap; }
    .pag-btn, .pag-num { height: 32px; min-width: 32px; padding: 0 .65rem; border-radius: 7px; border: 1px solid #d8e2ed; background: #fff; color: #27435f; font-size: .8rem; font-weight: 700; cursor: pointer; }
    .pag-num.active { background: #F58426; border-color: #F58426; color: #fff; }
    .pag-btn:disabled { opacity: .45; cursor: not-allowed; }

    .modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; z-index: 130; padding: 1rem; }
    .modal-window { background: #fff; border-radius: 14px; width: 100%; max-width: 500px; max-height: 90vh; overflow-y: auto; padding: 1.4rem; box-shadow: 0 20px 45px rgba(15,23,42,0.22); display: flex; flex-direction: column; gap: 0.85rem; }
    .modal-wide { max-width: 820px; }
    .modal-header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.65rem; border-bottom: 1px solid #e2e8f0; }
    .modal-header h2 { font-size: 1.15rem; font-weight: 800; margin: 0; color: #0f172a; }
    .btn-close { background: transparent; border: none; font-size: 1.2rem; cursor: pointer; }
    .pull-box { display: flex; flex-direction: column; gap: 0.3rem; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 0.7rem 0.85rem; }
    .pull-box label { font-size: 0.78rem; font-weight: 700; color: #1e3a8a; }
    .pull-box select { padding: 0.5rem 0.65rem; border: 1px solid #93c5fd; border-radius: 6px; background: #fff; font-size: 0.84rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.3rem; }
    .form-group label { font-size: 0.83rem; font-weight: 700; color: #334155; }
    .form-group input[type="text"], .form-group select { padding: 0.6rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; align-items: end; }
    .chk-lbl { display: flex; align-items: center; gap: 0.5rem; font-size: 0.88rem; font-weight: 600; cursor: pointer; }
    .secciones-editor { display: flex; flex-direction: column; gap: 0.65rem; }
    .secciones-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; font-size: 0.86rem; color: #1e293b; }
    .seccion-card { display: flex; flex-direction: column; gap: 0.45rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.75rem; }
    .seccion-card-head { display: flex; gap: 0.5rem; align-items: center; }
    .seccion-card-head input { flex: 1; padding: 0.48rem 0.65rem; border: 1px solid #cbd5e1; border-radius: 6px; font-weight: 700; font-size: 0.86rem; }
    .seccion-card textarea { width: 100%; padding: 0.55rem 0.65rem; border: 1px solid #cbd5e1; border-radius: 6px; font: inherit; font-size: 0.84rem; resize: vertical; }
    .error-banner { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.84rem; font-weight: 600; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 0.65rem; flex-wrap: wrap; padding-top: 0.7rem; border-top: 1px solid #e2e8f0; }

    .import-top { display: flex; flex-direction: column; gap: 0.7rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 0.9rem; }
    .import-desc { font-size: 0.85rem; color: #475569; margin: 0; line-height: 1.5; }
    .import-desc code { background: #fff0de; color: #c2410c; padding: 0.1rem 0.35rem; border-radius: 4px; font-weight: 700; }
    .import-btns { display: flex; gap: 0.65rem; flex-wrap: wrap; }
    .file-lbl { cursor: pointer; }
    .preview-meta { font-size: 0.84rem; color: #334155; }
    .import-scroll { max-height: 300px; overflow: auto; border: 1px solid #e2e8f0; border-radius: 8px; }
    .import-table { min-width: 560px; }
    .import-table input[type="text"], .import-table select { width: 100%; padding: 0.38rem 0.5rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 0.82rem; }
    @media (max-width: 640px) { .form-row-2 { grid-template-columns: 1fr; } }
  `]
})
export class AreasPuestosManagerComponent implements OnInit {
  private service = inject(CatalogoVacantesService);
  private confirm = inject(ConfirmDialogService);

  readonly maxFilasPorPagina = MAX_FILAS_POR_PAGINA;
  readonly rangoPaginacion = rangoPaginacion;
  readonly listaPaginas = listaPaginas;

  subTab = signal<'publicaciones' | 'catalogo'>('publicaciones');

  // --- Submódulo 1: Publicaciones de inicio ---
  publicaciones = signal<VacantePublicacionDto[]>([]);
  cargandoPub = signal(false);
  busquedaPub = signal('');
  perfilPubFiltro = signal('Todos');
  modalPubAbierto = signal(false);
  editandoPubId = signal<number | null>(null);
  formPub: { area: string; puesto: string; perfil: PerfilVacante; activa: boolean } = {
    area: '', puesto: '', perfil: 'Administrativo', activa: true
  };
  seccionesForm = signal<SeccionForm[]>([]);

  resumenPub = computed(() => {
    const all = this.publicaciones();
    return {
      activas: all.filter(p => p.activa).length,
      ocultas: all.filter(p => !p.activa).length
    };
  });

  publicacionesFiltradas = computed(() => {
    const q = this.busquedaPub().toUpperCase().trim();
    const perf = this.perfilPubFiltro();
    // Publicaciones de Inicio muestra solo vacantes en estado Visible; las Desactivadas viven en Catálogo General.
    return this.publicaciones().filter(p => {
      if (!p.activa) return false;
      if (perf !== 'Todos' && p.perfil !== perf) return false;
      if (!q) return true;
      return p.area.toUpperCase().includes(q) || p.puesto.toUpperCase().includes(q);
    });
  });

  // --- Submódulo 2: Catálogo general ---
  items = signal<VacanteItemDto[]>([]);
  cargando = signal(false);
  busqueda = signal('');
  perfilFiltro = signal('Todos');
  estadoPortadaFiltro = signal('Todos');
  pagina = signal(1);
  feedback = signal<string | null>(null);
  feedbackError = signal(false);

  modalAbierto = signal(false);
  editandoId = signal<number | null>(null);
  form: GuardarVacanteRequest = { area: '', puesto: '', perfil: 'Administrativo', visibleEnPortada: false };
  guardando = signal(false);
  modalError = signal<string | null>(null);

  importarAbierto = signal(false);
  filasImport = signal<FilaImportacion[]>([]);
  filasValidasImport = computed(() => this.filasImport().filter(f => f.valida));

  filtrados = computed(() => {
    const q = this.busqueda().toUpperCase().trim();
    const perf = this.perfilFiltro();
    const est = this.estadoPortadaFiltro();
    return this.items().filter(i => {
      if (perf !== 'Todos' && i.perfil !== perf) return false;
      if (est !== 'Todos' && (i.estadoPortada || 'SinPublicacion') !== est) return false;
      if (!q) return true;
      return i.area.toUpperCase().includes(q) || i.puesto.toUpperCase().includes(q);
    });
  });

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / MAX_FILAS_POR_PAGINA)));
  paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));
  paginados = computed(() =>
    this.filtrados().slice((this.paginaActual() - 1) * MAX_FILAS_POR_PAGINA, this.paginaActual() * MAX_FILAS_POR_PAGINA)
  );

  ngOnInit(): void {
    this.cargarPublicaciones();
    this.cargar();
  }

  cargarPublicaciones(): void {
    this.cargandoPub.set(true);
    this.service.listarPublicaciones().subscribe({
      next: list => {
        this.publicaciones.set(list);
        this.cargandoPub.set(false);
      },
      error: err => {
        this.cargandoPub.set(false);
        this.mostrar(err?.error?.mensaje || 'No se pudieron cargar las publicaciones de inicio.', true);
      }
    });
  }

  cargar(): void {
    this.cargando.set(true);
    this.service.listar().subscribe({
      next: list => {
        this.items.set(list);
        this.cargando.set(false);
      },
      error: err => {
        this.cargando.set(false);
        this.mostrar(err?.error?.mensaje || 'No se pudo cargar el catálogo general.', true);
      }
    });
  }

  // --- CRUD Publicaciones de Inicio ---
  private areaPuestoIdPub: number | null = null;

  abrirNuevaPublicacion(): void {
    this.modalError.set(null);
    this.editandoPubId.set(null);
    this.areaPuestoIdPub = null;
    this.formPub = { area: '', puesto: '', perfil: 'Administrativo', activa: true };
    this.seccionesForm.set([
      { titulo: '¿A QUIÉN BUSCAMOS?', lineasTexto: '' },
      { titulo: 'FUNCIONES', lineasTexto: '' }
    ]);
    this.modalPubAbierto.set(true);
  }

  abrirEditarPublicacion(pub: VacantePublicacionDto): void {
    this.modalError.set(null);
    this.editandoPubId.set(pub.id);
    this.areaPuestoIdPub = pub.areaPuestoId ?? null;
    this.formPub = {
      area: pub.area,
      puesto: pub.puesto,
      perfil: (pub.perfil as PerfilVacante) || 'Administrativo',
      activa: pub.activa
    };
    this.seccionesForm.set(
      pub.secciones.length > 0
        ? pub.secciones.map(s => ({ titulo: s.titulo, lineasTexto: s.contenido.join('\n') }))
        : [{ titulo: '¿A QUIÉN BUSCAMOS?', lineasTexto: '' }]
    );
    this.modalPubAbierto.set(true);
  }

  jalarAPublicacion(item: VacanteItemDto): void {
    this.subTab.set('publicaciones');
    this.abrirNuevaPublicacion();
    this.areaPuestoIdPub = item.id;
    this.formPub = {
      area: item.area,
      puesto: item.puesto,
      perfil: (item.perfil as PerfilVacante) || 'Administrativo',
      activa: true
    };
  }

  editarDetalleDesdeCatalogo(item: VacanteItemDto): void {
    const pub = this.publicaciones().find(p => p.id === item.publicacionId);
    if (pub) {
      this.abrirEditarPublicacion(pub);
      return;
    }
    this.jalarAPublicacion(item);
  }

  cambiarEstadoDesdeCatalogo(item: VacanteItemDto, activar: boolean): void {
    if (!item.publicacionId) return;
    this.service.cambiarActivaPublicacion(item.publicacionId, activar).subscribe({
      next: () => {
        this.mostrar(
          activar
            ? `"${item.puesto}" reactivada y Visible en la pantalla de inicio.`
            : `"${item.puesto}" pasó a estado Desactivado (conserva su detalle en Catálogo General).`,
          false
        );
        this.cargarPublicaciones();
        this.cargar();
      },
      error: err => this.mostrar(err?.error?.mensaje || 'No se pudo actualizar el estado.', true)
    });
  }

  seleccionarDesdeCatalogo(idStr: string): void {
    const id = Number(idStr);
    const match = this.items().find(i => i.id === id);
    if (!match) return;
    this.areaPuestoIdPub = match.id;
    this.formPub.area = match.area;
    this.formPub.puesto = match.puesto;
    this.formPub.perfil = (match.perfil as PerfilVacante) || 'Administrativo';
  }

  agregarSeccion(): void {
    this.seccionesForm.update(list => [...list, { titulo: '', lineasTexto: '' }]);
  }

  quitarSeccion(idx: number): void {
    this.seccionesForm.update(list => list.filter((_, i) => i !== idx));
  }

  guardarPublicacion(): void {
    this.modalError.set(null);
    const area = this.formPub.area.trim().toUpperCase();
    const puesto = this.formPub.puesto.trim();
    if (area.length < 2 || puesto.length < 2) {
      this.modalError.set('Ingresa un área y título de puesto válidos.');
      return;
    }

    const secciones = this.seccionesForm()
      .map(s => ({
        titulo: s.titulo.trim(),
        contenido: s.lineasTexto.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
      }))
      .filter(s => s.titulo.length > 0 && s.contenido.length > 0);

    const payload: GuardarPublicacionPortadaRequest = {
      areaPuestoId: this.areaPuestoIdPub,
      area,
      puesto,
      perfil: this.formPub.perfil,
      activa: this.formPub.activa,
      secciones
    };

    this.guardando.set(true);
    const id = this.editandoPubId();
    const obs = id ? this.service.actualizarPublicacion(id, payload) : this.service.crearPublicacion(payload);
    obs.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalPubAbierto.set(false);
        this.mostrar(
          this.formPub.activa
            ? (id ? 'Publicación actualizada y Visible en el inicio.' : 'Publicación creada y Visible en el inicio.')
            : 'Publicación guardada como Desactivado en Catálogo General.',
          false
        );
        this.cargarPublicaciones();
        this.cargar();
      },
      error: err => {
        this.guardando.set(false);
        this.modalError.set(err?.error?.mensaje || 'No se pudo guardar la publicación.');
      }
    });
  }

  alternarActivaPub(pub: VacantePublicacionDto): void {
    const nueva = !pub.activa;
    this.service.cambiarActivaPublicacion(pub.id, nueva).subscribe({
      next: () => {
        this.mostrar(
          nueva
            ? `"${pub.puesto}" reactivada y Visible en el inicio.`
            : `"${pub.puesto}" pasó a estado Desactivado y ahora se gestiona desde Catálogo General (conservando su detalle).`,
          false
        );
        this.cargarPublicaciones();
        this.cargar();
      },
      error: err => this.mostrar(err?.error?.mensaje || 'No se pudo actualizar el estado.', true)
    });
  }

  async eliminarPublicacion(pub: VacantePublicacionDto): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Eliminar publicación de inicio',
      message: `¿Deseas eliminar "${pub.puesto}" de la pantalla de inicio? El catálogo general y los expedientes no se verán afectados.`,
      confirmText: 'Sí, eliminar',
      variant: 'danger'
    });
    if (!ok) return;

    this.service.eliminarPublicacion(pub.id).subscribe({
      next: () => {
        this.mostrar('Publicación eliminada.', false);
        this.cargarPublicaciones();
        this.cargar();
      },
      error: err => this.mostrar(err?.error?.mensaje || 'No se pudo eliminar la publicación.', true)
    });
  }

  // --- CRUD Catálogo General ---
  abrirNuevo(): void {
    this.modalError.set(null);
    this.editandoId.set(null);
    this.form = { area: '', puesto: '', perfil: 'Administrativo', visibleEnPortada: false };
    this.modalAbierto.set(true);
  }

  abrirEditar(item: VacanteItemDto): void {
    this.modalError.set(null);
    this.editandoId.set(item.id);
    this.form = {
      area: item.area,
      puesto: item.puesto,
      perfil: (item.perfil as PerfilVacante) || 'Administrativo',
      visibleEnPortada: false
    };
    this.modalAbierto.set(true);
  }

  guardar(): void {
    this.modalError.set(null);
    const payload: GuardarVacanteRequest = {
      area: this.form.area.trim().toUpperCase(),
      puesto: this.form.puesto.trim().toUpperCase(),
      perfil: this.form.perfil,
      visibleEnPortada: false
    };
    if (payload.area.length < 2 || payload.puesto.length < 2) {
      this.modalError.set('Ingresa un área y puesto válidos.');
      return;
    }

    this.guardando.set(true);
    const id = this.editandoId();
    const obs = id ? this.service.actualizar(id, payload) : this.service.crear(payload);
    obs.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.mostrar(id ? 'Catálogo actualizado.' : 'Puesto y área agregados al catálogo general.', false);
        this.cargar();
      },
      error: err => {
        this.guardando.set(false);
        this.modalError.set(err?.error?.mensaje || 'No se pudo guardar el registro.');
      }
    });
  }

  async eliminar(item: VacanteItemDto): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Eliminar del catálogo general',
      message: `¿Deseas eliminar "${item.puesto}" del área "${item.area}"? Los expedientes históricos no se verán afectados.`,
      confirmText: 'Sí, eliminar',
      variant: 'danger'
    });
    if (!ok) return;

    this.service.eliminar(item.id).subscribe({
      next: () => {
        this.mostrar('Registro eliminado del catálogo general.', false);
        this.cargar();
      },
      error: err => this.mostrar(err?.error?.mensaje || 'No se pudo eliminar el registro.', true)
    });
  }

  abrirImportar(): void {
    this.modalError.set(null);
    this.filasImport.set([]);
    this.importarAbierto.set(true);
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

  async descargarPlantilla(): Promise<void> {
    const wb = await this.crearWorkbook();
    const ws = wb.addWorksheet('Catalogo');
    ws.addRow(['Area', 'Puesto', 'Perfil']);
    ws.addRow(['RECURSOS HUMANOS', 'ANALISTA DE SELECCION', 'Administrativo']);
    ws.addRow(['PRODUCCION', 'OPERARIO TEXTIL', 'Operativo']);
    ws.addRow(['SISTEMAS', 'PRACTICANTE DE TI', 'Practicante']);
    ws.getRow(1).eachCell(c => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF58426' } };
    });
    ws.columns = [{ width: 26 }, { width: 32 }, { width: 18 }];
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Plantilla_Catalogo_HIALPESA.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  }

  async onArchivoImport(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.modalError.set(null);
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    try {
      const filas: FilaImportacion[] = [];
      if (ext === 'xlsx') {
        const wb = await this.crearWorkbook();
        await wb.xlsx.load(await file.arrayBuffer());
        const ws = wb.worksheets[0];
        if (!ws) throw new Error('El archivo no contiene hojas.');
        ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
          if (rowNumber === 1) return;
          const v = row.values as unknown[];
          const area = String(v[1] ?? '').trim().toUpperCase();
          const puesto = String(v[2] ?? '').trim().toUpperCase();
          const perfil = this.normalizarPerfil(String(v[3] ?? ''));
          filas.push({ area, puesto, perfil, visibleEnPortada: false, valida: area.length >= 2 && puesto.length >= 2 });
        });
      } else {
        const text = (await file.text()).replace(/^\uFEFF/, '');
        const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
        if (lines.length < 2) throw new Error('El archivo no tiene filas de datos.');
        const delim = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';'
          : ((lines[0].match(/\t/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? '\t' : ',');
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(delim).map(s => s.replace(/^"|"$/g, '').trim());
          const area = (cols[0] ?? '').toUpperCase();
          const puesto = (cols[1] ?? '').toUpperCase();
          const perfil = this.normalizarPerfil(cols[2] ?? '');
          filas.push({ area, puesto, perfil, visibleEnPortada: false, valida: area.length >= 2 && puesto.length >= 2 });
        }
      }
      if (filas.length === 0) throw new Error('No se encontraron filas para importar.');
      this.filasImport.set(filas);
    } catch (err: any) {
      this.modalError.set(err?.message || 'No se pudo leer el archivo seleccionado.');
    }
  }

  revalidarFila(f: FilaImportacion): void {
    f.area = f.area.toUpperCase();
    f.puesto = f.puesto.toUpperCase();
    f.valida = f.area.trim().length >= 2 && f.puesto.trim().length >= 2;
  }

  confirmarImportacion(): void {
    const validas: GuardarVacanteRequest[] = this.filasValidasImport().map(f => ({
      area: f.area.trim().toUpperCase(),
      puesto: f.puesto.trim().toUpperCase(),
      perfil: f.perfil,
      visibleEnPortada: false
    }));
    if (validas.length === 0) return;

    this.guardando.set(true);
    this.service.importar(validas).subscribe({
      next: res => {
        this.guardando.set(false);
        this.importarAbierto.set(false);
        this.mostrar(res.mensaje, false);
        this.cargar();
      },
      error: err => {
        this.guardando.set(false);
        this.modalError.set(err?.error?.mensaje || 'No se pudo completar la importación.');
      }
    });
  }

  private normalizarPerfil(raw: string): PerfilVacante {
    const up = raw.trim().toUpperCase();
    if (up.startsWith('OP')) return 'Operativo';
    if (up.startsWith('PR')) return 'Practicante';
    return 'Administrativo';
  }

  private mostrar(msg: string, esError: boolean): void {
    this.feedback.set(msg);
    this.feedbackError.set(esError);
  }
}

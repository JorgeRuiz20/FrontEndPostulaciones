import { Component, EventEmitter, Input, Output, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RRHHService } from '../../core/services/rrhh.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { PruebaCatalogoDto, CrearPostulanteRequest, AreaConPuestosDto } from '../../core/models/models';
import { catalogoGeneral, catalogoParaPerfil, EntradaPerfilPuesto, PerfilPuesto, normalizarCatalogo } from '../../core/models/catalogo-perfiles';

interface PruebaSeleccionada {
  codigo: string;
  titulo: string;
  minutos: number;
  seleccionada: boolean;
}

@Component({
  selector: 'app-nuevo-postulante-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop fade-in">
      <div class="modal-window">
        
        <div class="modal-header">
          <h2>
            @if (modalidad === 'CambioPuesto') {
              {{ tipoMotivo() ? 'Nuevo Cambio — ' + motivoResumen() : 'Nuevo Cambio — Seleccione el Motivo' }}
            } @else {
              Registrar Postulante y Asignar Pruebas
            }
          </h2>
          <button type="button" class="btn-close" (click)="cerrar()">✕</button>
        </div>

        @if (modalidad === 'CambioPuesto' && !tipoMotivo()) {
          <div class="motivo-selector-body">
            <p class="motivo-intro">Seleccione el motivo por el cual se evaluará al trabajador interno:</p>
            <div class="motivos-grid">
              <button type="button" class="motivo-card" (click)="seleccionarTipoMotivo('CambioPuesto')">
                <span class="motivo-icon">💼</span>
                <div class="motivo-text">
                  <strong>Cambio de Puesto</strong>
                  <span>Postulación a un nuevo cargo, ascenso o promoción interna.</span>
                </div>
                <span class="motivo-arrow">→</span>
              </button>
              <button type="button" class="motivo-card" (click)="seleccionarTipoMotivo('CambioArea')">
                <span class="motivo-icon">🏢</span>
                <div class="motivo-text">
                  <strong>Cambio de Área</strong>
                  <span>Traslado a otra área de trabajo manteniendo o ajustando su cargo.</span>
                </div>
                <span class="motivo-arrow">→</span>
              </button>
              <button type="button" class="motivo-card" (click)="seleccionarTipoMotivo('Otros')">
                <span class="motivo-icon">📝</span>
                <div class="motivo-text">
                  <strong>Otros Motivos</strong>
                  <span>Incremento salarial, evaluación de desempeño, ratificación u otro motivo.</span>
                </div>
                <span class="motivo-arrow">→</span>
              </button>
            </div>
            <div class="motivo-footer">
              <button type="button" class="btn-secondary" (click)="cerrar()">Cancelar</button>
            </div>
          </div>
        } @else {
        <form (ngSubmit)="guardar()" class="modal-form">
          @if (modalidad === 'CambioPuesto') {
            <div class="motivo-banner">
              <span>Motivo seleccionado: <strong>{{ motivoResumen() }}</strong></span>
              <button type="button" class="btn-link-motivo" (click)="tipoMotivo.set(null)">← Cambiar motivo</button>
            </div>
          }

          <div class="form-grid">

            @if (modalidad === 'CambioPuesto') {
              <div class="form-section-title full-width">1. Datos del Trabajador</div>
              <div class="form-group">
                <label for="codigo-trabajador">Código del Trabajador *</label>
                <input
                  id="codigo-trabajador"
                  type="text"
                  [(ngModel)]="codigoTrabajador"
                  name="codigoTrabajador"
                  placeholder="Ej. TRB-0145"
                  maxlength="40"
                  required
                />
              </div>
            }

            <div class="form-group">
              <label>{{ modalidad === 'CambioPuesto' ? 'DNI del Trabajador *' : 'DNI del Postulante *' }}</label>
              <input type="text" [ngModel]="dni" (ngModelChange)="dni = ($event || '').replace(/\D/g, '').slice(0, 8)" name="dni" placeholder="Ej. 72839401" inputmode="numeric" pattern="[0-9]{8}" required minlength="8" maxlength="8" />
            </div>

            @if (modalidad !== 'CambioPuesto') {
              <div class="form-group full-width">
                <label for="perfil-catalogo">Perfil para áreas y puestos</label>
                <select id="perfil-catalogo" name="perfilCatalogo" [ngModel]="perfilCatalogo()" (ngModelChange)="cambiarPerfilCatalogo($event)">
                  <option value="Administrativo">Administrativo</option>
                  <option value="Operativo">Operativo</option>
                </select>
                <small>El perfil filtra las opciones; las pruebas pueden personalizarse por separado.</small>
                <label class="checkbox-container"><input type="checkbox" name="incluirOtrosCatalogo" [ngModel]="incluirOtrosCatalogo()" (ngModelChange)="incluirOtrosCatalogo.set($event)" /> Incluir puestos ya utilizados en registros anteriores</label>
                @if (incluirOtrosCatalogo()) { <small>Los puestos históricos ajenos al Excel no tienen perfil confirmado.</small> }
                @if (errorCatalogoPerfil()) { <small>No se pudo cargar el catálogo por perfil. Puedes registrar los datos manualmente.</small> }
                @if (seleccionFueraPerfil()) { <small>El área y puesto seleccionados no figuran clasificados para este perfil; verifica su asignación.</small> }
              </div>
            }
            <div class="form-group" [class.full-width]="modalidad === 'CambioPuesto'">
              <label>Correo Electrónico *</label>
              <input type="email" [(ngModel)]="email" name="email" [placeholder]="modalidad === 'CambioPuesto' ? 'trabajador@hialpesa.com' : 'postulante@ejemplo.com'" required />
            </div>

            <div class="form-group">
              <label>Nombres *</label>
              <input type="text" [(ngModel)]="nombres" name="nombres" placeholder="Nombres" required />
            </div>

            <div class="form-group">
              <label>Apellidos *</label>
              <input type="text" [(ngModel)]="apellidos" name="apellidos" placeholder="Apellidos" required />
            </div>

            <div class="form-group">
              <label>Género *</label>
              <select [(ngModel)]="genero" name="genero" required>
                <option value="">Seleccione género</option>
                <option value="MASCULINO">MASCULINO</option>
                <option value="FEMENINO">FEMENINO</option>
              </select>
            </div>

            @if (modalidad === 'CambioPuesto') {
              <div class="form-section-title full-width">2. Situación Actual y Destino</div>
              @if (tipoMotivo() === 'Otros') {
                <div class="form-group full-width">
                  <label for="motivo-detalle">Especifique el motivo *</label>
                  <input
                    id="motivo-detalle"
                    type="text"
                    [(ngModel)]="motivoPersonalizado"
                    name="motivoPersonalizado"
                    placeholder="Ej. Incremento Salarial, Evaluación de Desempeño..."
                    maxlength="100"
                    required
                  />
                  <div class="motivo-chips">
                    <button type="button" class="motivo-chip" (click)="motivoPersonalizado = 'Incremento Salarial'">Incremento Salarial</button>
                    <button type="button" class="motivo-chip" (click)="motivoPersonalizado = 'Evaluación de Desempeño'">Evaluación de Desempeño</button>
                    <button type="button" class="motivo-chip" (click)="motivoPersonalizado = 'Ratificación / Renovación'">Ratificación / Renovación</button>
                  </div>
                </div>
              }
            }

            <div class="form-group" [class.full-width]="modalidad === 'CambioPuesto'">
              <label for="area-trabajo">{{ modalidad === 'CambioPuesto' ? 'Área actual *' : 'Área de trabajo *' }}</label>
              <div class="combobox-wrapper">
                <input
                  id="area-trabajo"
                  type="text"
                  [ngModel]="areaTrabajo()"
                  (ngModelChange)="alEscribirArea($event)"
                  (focus)="abrirComboArea()"
                  (blur)="cerrarComboAreaDiferido()"
                  (keydown.enter)="confirmarAreaConEnter($event)"
                  name="areaTrabajo"
                  placeholder="Buscar o seleccionar área..."
                  autocomplete="off"
                  required
                  maxlength="150"
                />
                @if (areaTrabajo()) {
                  <button type="button" class="combo-clear" title="Limpiar área" (mousedown)="$event.preventDefault(); limpiarArea()">✕</button>
                }
                <button type="button" class="combo-toggle" title="Mostrar áreas" (mousedown)="$event.preventDefault(); toggleComboArea()">▾</button>

                @if (areaDropdownOpen()) {
                  <div class="combo-dropdown">
                    <div class="combo-search-bar">
                      <input
                        type="text"
                        [ngModel]="areaFiltro()"
                        (ngModelChange)="areaFiltro.set($event)"
                        (mousedown)="$event.stopPropagation()"
                        (blur)="cerrarComboAreaDiferido()"
                        (keydown.enter)="confirmarAreaConEnter($event)"
                        name="areaFiltroInput"
                        placeholder="Buscar área..."
                        autocomplete="off"
                      />
                    </div>
                    <div class="combo-options">
                      @for (area of areasFiltradas(); track area.nombre) {
                        <button
                          type="button"
                          class="combo-option"
                          [class.selected]="area.nombre === areaTrabajo()"
                          (mousedown)="$event.preventDefault(); seleccionarArea(area.nombre)"
                        >
                          <span>{{ area.nombre }}</span>
                        </button>
                      } @empty {
                        <div class="combo-empty">Sin coincidencias en catálogo.</div>
                      }
                      @if (textoNuevaArea()) {
                        <button
                          type="button"
                          class="combo-add-new"
                          (mousedown)="$event.preventDefault(); seleccionarArea(textoNuevaArea()!)"
                        >
                          + Usar y guardar nueva área: "{{ textoNuevaArea() }}"
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>

            @if (modalidad !== 'CambioPuesto') {
              <div class="form-group">
                <label for="fuente-reclutamiento">Fuente de reclutamiento *</label>
                <select id="fuente-reclutamiento" [(ngModel)]="fuenteReclutamiento" name="fuenteReclutamiento" required>
                  <option value="">Seleccione una fuente</option>
                  <option *ngFor="let fuente of fuentes" [value]="fuente">{{ fuente }}</option>
                </select>
              </div>
            }

            <div class="form-group full-width">
              <div class="label-row">
                <label for="puesto-postula">{{ modalidad === 'CambioPuesto' ? 'Cargo / Puesto actual *' : 'Puesto al que Postula *' }}</label>
                @if (areaTienePuestosMapeados()) {
                  <button
                    type="button"
                    class="btn-toggle-scope"
                    (click)="alternarAlcancePuestos()"
                  >
                    {{ mostrarTodosPuestos()
                      ? 'Viendo todos · Filtrar por área'
                      : 'Del área · Ver todos los puestos' }}
                  </button>
                } @else if (puestosCatalogoActivo().length > 0) {
                  <span class="scope-hint">Catálogo completo</span>
                }
              </div>
              <div class="combobox-wrapper">
                <input
                  id="puesto-postula"
                  type="text"
                  [ngModel]="puesto()"
                  (ngModelChange)="alEscribirPuesto($event)"
                  (focus)="abrirComboPuesto()"
                  (blur)="cerrarComboPuestoDiferido()"
                  (keydown.enter)="confirmarPuestoConEnter($event)"
                  name="puesto"
                  placeholder="Buscar o seleccionar puesto..."
                  autocomplete="off"
                  required
                  maxlength="150"
                />
                @if (puesto()) {
                  <button type="button" class="combo-clear" title="Limpiar puesto" (mousedown)="$event.preventDefault(); limpiarPuesto()">✕</button>
                }
                <button type="button" class="combo-toggle" title="Mostrar puestos" (mousedown)="$event.preventDefault(); toggleComboPuesto()">▾</button>

                @if (puestoDropdownOpen()) {
                  <div class="combo-dropdown">
                    <div class="combo-search-bar">
                      <input
                        type="text"
                        [ngModel]="puestoFiltro()"
                        (ngModelChange)="puestoFiltro.set($event)"
                        (mousedown)="$event.stopPropagation()"
                        (blur)="cerrarComboPuestoDiferido()"
                        (keydown.enter)="confirmarPuestoConEnter($event)"
                        name="puestoFiltroInput"
                        placeholder="Buscar puesto..."
                        autocomplete="off"
                      />
                      @if (areaTienePuestosMapeados()) {
                        <button
                          type="button"
                          class="combo-scope-pill"
                          (mousedown)="$event.preventDefault(); alternarAlcancePuestos()"
                        >
                          {{ mostrarTodosPuestos() ? 'Solo área' : 'Ver todos' }}
                        </button>
                      }
                    </div>
                    <div class="combo-options">
                      @for (item of puestosFiltrados(); track item) {
                        <button
                          type="button"
                          class="combo-option"
                          [class.selected]="item === puesto()"
                          (mousedown)="$event.preventDefault(); seleccionarPuesto(item)"
                        >
                          <span>{{ item }}</span>
                        </button>
                      } @empty {
                        <div class="combo-empty">Sin coincidencias en catálogo.</div>
                      }
                      @if (textoNuevoPuesto()) {
                        <button
                          type="button"
                          class="combo-add-new"
                          (mousedown)="$event.preventDefault(); seleccionarPuesto(textoNuevoPuesto()!)"
                        >
                          + Usar y guardar nuevo puesto: "{{ textoNuevoPuesto() }}"
                        </button>
                      }
                      @if (puestosFiltradosTotal() > puestosFiltrados().length) {
                        <div class="combo-more-hint">
                          Mostrando {{ puestosFiltrados().length }} de {{ puestosFiltradosTotal() }} puestos — escriba para filtrar más.
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>

            @if (modalidad === 'CambioPuesto' && tipoMotivo() === 'CambioArea') {
              <div class="form-group full-width">
                <label for="area-destino">Nueva área a la que postula *</label>
                <div class="combobox-wrapper">
                  <input
                    id="area-destino"
                    type="text"
                    [ngModel]="areaDestino()"
                    (ngModelChange)="alEscribirAreaDestino($event)"
                    (focus)="abrirComboAreaDestino()"
                    (blur)="cerrarComboAreaDestinoDiferido()"
                    (keydown.enter)="confirmarAreaDestinoConEnter($event)"
                    name="areaDestino"
                    placeholder="Buscar o seleccionar nueva área..."
                    autocomplete="off"
                    required
                    maxlength="150"
                  />
                  @if (areaDestino()) {
                    <button type="button" class="combo-clear" title="Limpiar área destino" (mousedown)="$event.preventDefault(); limpiarAreaDestino()">✕</button>
                  }
                  <button type="button" class="combo-toggle" title="Mostrar áreas" (mousedown)="$event.preventDefault(); toggleComboAreaDestino()">▾</button>

                  @if (areaDestinoDropdownOpen()) {
                    <div class="combo-dropdown">
                      <div class="combo-search-bar">
                        <input
                          type="text"
                          [ngModel]="areaDestinoFiltro()"
                          (ngModelChange)="areaDestinoFiltro.set($event)"
                          (mousedown)="$event.stopPropagation()"
                          (blur)="cerrarComboAreaDestinoDiferido()"
                          (keydown.enter)="confirmarAreaDestinoConEnter($event)"
                          name="areaDestinoFiltroInput"
                          placeholder="Buscar nueva área..."
                          autocomplete="off"
                        />
                      </div>
                      <div class="combo-options">
                        @for (area of areasDestinoFiltradas(); track area.nombre) {
                          <button
                            type="button"
                            class="combo-option"
                            [class.selected]="area.nombre === areaDestino()"
                            (mousedown)="$event.preventDefault(); seleccionarAreaDestino(area.nombre)"
                          >
                            <span>{{ area.nombre }}</span>
                          </button>
                        } @empty {
                          <div class="combo-empty">Sin coincidencias en catálogo.</div>
                        }
                        @if (textoNuevaAreaDestino()) {
                          <button
                            type="button"
                            class="combo-add-new"
                            (mousedown)="$event.preventDefault(); seleccionarAreaDestino(textoNuevaAreaDestino()!)"
                          >
                            + Usar y guardar nueva área: "{{ textoNuevaAreaDestino() }}"
                          </button>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>

            }

            @if (modalidad === 'CambioPuesto' && (tipoMotivo() === 'CambioPuesto' || tipoMotivo() === 'CambioArea')) {
              <div class="form-group full-width">
                <div class="label-row">
                  <label for="puesto-destino">Nuevo puesto al que postula *</label>
                  @if (areaDestinoTienePuestosMapeados()) {
                    <button
                      type="button"
                      class="btn-toggle-scope"
                      (click)="alternarAlcancePuestosDestino()"
                    >
                      {{ mostrarTodosPuestosDestino()
                        ? 'Viendo todos · Filtrar por área'
                        : 'Del área · Ver todos los puestos' }}
                    </button>
                  } @else if (todosLosPuestos().length > 0) {
                    <span class="scope-hint">Catálogo completo</span>
                  }
                </div>
                <div class="combobox-wrapper">
                  <input
                    id="puesto-destino"
                    type="text"
                    [ngModel]="puestoDestino()"
                    (ngModelChange)="alEscribirPuestoDestino($event)"
                    (focus)="abrirComboPuestoDestino()"
                    (blur)="cerrarComboPuestoDestinoDiferido()"
                    (keydown.enter)="confirmarPuestoDestinoConEnter($event)"
                    name="puestoDestino"
                    placeholder="Buscar o seleccionar nuevo puesto..."
                    autocomplete="off"
                    required
                    maxlength="150"
                  />
                  @if (puestoDestino()) {
                    <button type="button" class="combo-clear" title="Limpiar nuevo puesto" (mousedown)="$event.preventDefault(); limpiarPuestoDestino()">✕</button>
                  }
                  <button type="button" class="combo-toggle" title="Mostrar puestos" (mousedown)="$event.preventDefault(); toggleComboPuestoDestino()">▾</button>

                  @if (puestoDestinoDropdownOpen()) {
                    <div class="combo-dropdown">
                      <div class="combo-search-bar">
                        <input
                          type="text"
                          [ngModel]="puestoDestinoFiltro()"
                          (ngModelChange)="puestoDestinoFiltro.set($event)"
                          (mousedown)="$event.stopPropagation()"
                          (blur)="cerrarComboPuestoDestinoDiferido()"
                          (keydown.enter)="confirmarPuestoDestinoConEnter($event)"
                          name="puestoDestinoFiltroInput"
                          placeholder="Buscar nuevo puesto..."
                          autocomplete="off"
                        />
                      </div>
                      <div class="combo-options">
                        @for (item of puestosDestinoFiltrados(); track item) {
                          <button
                            type="button"
                            class="combo-option"
                            [class.selected]="item === puestoDestino()"
                            (mousedown)="$event.preventDefault(); seleccionarPuestoDestino(item)"
                          >
                            <span>{{ item }}</span>
                          </button>
                        } @empty {
                          <div class="combo-empty">Sin coincidencias en catálogo.</div>
                        }
                        @if (textoNuevoPuestoDestino()) {
                          <button
                            type="button"
                            class="combo-add-new"
                            (mousedown)="$event.preventDefault(); seleccionarPuestoDestino(textoNuevoPuestoDestino()!)"
                          >
                            + Usar y guardar nuevo puesto: "{{ textoNuevoPuestoDestino() }}"
                          </button>
                        }
                        @if (puestosDestinoFiltradosTotal() > puestosDestinoFiltrados().length) {
                          <div class="combo-more-hint">
                            Mostrando {{ puestosDestinoFiltrados().length }} de {{ puestosDestinoFiltradosTotal() }} puestos — escriba para filtrar más.
                          </div>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

          </div>

          <!-- Selección y parametrización de pruebas -->
          <div class="pruebas-section">
            <h3>Asignación de Pruebas y Tiempos Límites</h3>
            <div class="form-group">
              <label for="tipo-postulante">Tipo de postulante</label>
              <select id="tipo-postulante" name="tipoPostulante" [(ngModel)]="tipoPostulante" (ngModelChange)="cambiarTipo()">
                <option value="Administrativo">Administrativo: todas las pruebas</option>
                <option value="Operativo">Operativo: DISC</option>
                <option value="Personalizado">Personalizado</option>
              </select>
            </div>
            <p class="section-help">Seleccione las evaluaciones a rendir y ajuste la duración máxima en minutos para cada una.</p>

            <div class="pruebas-list">
              <div *ngFor="let p of pruebasDisponibles" class="prueba-item-row" [class.row-active]="p.seleccionada">
                <label class="checkbox-container">
                  <input type="checkbox" [(ngModel)]="p.seleccionada" (ngModelChange)="tipoPostulante = 'Personalizado'" [name]="'chk_' + p.codigo" />
                  <span class="custom-chk"></span>
                  <div class="prueba-info">
                    <strong>{{ p.titulo }}</strong>
                  </div>
                </label>

                <div class="tiempo-input-group" *ngIf="p.seleccionada">
                  <label>Duración:</label>
                  <input type="number" [(ngModel)]="p.minutos" [name]="'min_' + p.codigo" min="5" max="120" />
                  <span>minutos</span>
                </div>
              </div>
            </div>
          </div>

          <div class="options-row">
            <label class="checkbox-container">
              <input type="checkbox" [(ngModel)]="enviarCorreoInmediato" name="enviarCorreo" />
              <span class="custom-chk"></span>
              <span>Enviar correo electrónico con enlace y credenciales inmediatamente al registrar</span>
            </label>
          </div>

          <div *ngIf="errorMsg()" class="error-banner">
            {{ errorMsg() }}
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" (click)="cerrar()">Cancelar</button>
            <button type="submit" class="btn-primary" [disabled]="loading() || !dni || !nombres || !email">
              {{ loading() ? 'Registrando...' : (modalidad === 'CambioPuesto' ? 'Registrar Cambio' : 'Registrar y Asignar') }}
            </button>
          </div>

        </form>
        }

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
      max-width: 720px;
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
      align-items: center;
    }
    .modal-header h2 {
      font-size: 1.35rem;
      font-weight: 800;
    }
    .btn-close {
      background: transparent;
      border: none;
      font-size: 1.4rem;
      cursor: pointer;
      color: var(--color-text-muted);
    }
    .modal-form {
      padding: 1.5rem 2rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .motivo-selector-body {
      padding: 1.5rem 2rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .motivo-intro {
      color: var(--color-text-muted);
      font-size: 0.95rem;
      margin: 0;
    }
    .motivos-grid {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .motivo-card {
      display: flex;
      align-items: center;
      gap: 1rem;
      width: 100%;
      padding: 1.1rem 1.25rem;
      background: #f8fafc;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      cursor: pointer;
      text-align: left;
      transition: all 0.15s ease;
    }
    .motivo-card:hover {
      background: #fff7ed;
      border-color: var(--color-primary);
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(245, 132, 38, 0.12);
    }
    .motivo-icon {
      font-size: 1.75rem;
      flex-shrink: 0;
    }
    .motivo-text {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }
    .motivo-text strong {
      font-size: 1rem;
      color: var(--color-text-main);
    }
    .motivo-text span {
      font-size: 0.85rem;
      color: var(--color-text-muted);
    }
    .motivo-arrow {
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--color-primary);
    }
    .motivo-footer {
      display: flex;
      justify-content: flex-end;
      padding-top: 0.5rem;
      border-top: 1px solid var(--color-border);
    }
    .motivo-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.7rem 1rem;
      background: #fff7ed;
      border: 1px solid #fed7aa;
      border-radius: var(--radius-sm);
      color: #9a3412;
      font-size: 0.9rem;
    }
    .btn-link-motivo {
      background: transparent;
      border: none;
      color: #c2410c;
      font-weight: 700;
      font-size: 0.85rem;
      cursor: pointer;
      text-decoration: underline;
    }
    .form-section-title {
      font-size: 0.82rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #1e3a8a;
      padding-bottom: 0.35rem;
      border-bottom: 1px solid var(--color-border);
      margin-top: 0.25rem;
    }
    .motivo-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-top: 0.5rem;
    }
    .motivo-chip {
      padding: 0.3rem 0.65rem;
      font-size: 0.78rem;
      font-weight: 600;
      border: 1px solid #cbd5e1;
      border-radius: 999px;
      background: #f8fafc;
      color: var(--color-text-main);
      cursor: pointer;
    }
    .motivo-chip:hover {
      background: #fff7ed;
      border-color: var(--color-primary);
      color: #c2410c;
    }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }
    .form-group.full-width,
    .form-section-title.full-width {
      grid-column: 1 / -1;
    }
    .form-group label {
      display: block;
      font-size: 0.85rem;
      font-weight: 700;
      margin-bottom: 0.4rem;
      color: var(--color-text-main);
    }
    .form-group input, .form-group select {
      width: 100%;
      padding: 0.65rem 0.85rem;
      font-size: 0.95rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      outline: none;
    }
    .form-group input:focus {
      border-color: var(--color-primary);
    }
    .pruebas-section h3 {
      font-size: 1.1rem;
      font-weight: 700;
      margin-bottom: 0.25rem;
    }
    .section-help {
      font-size: 0.85rem;
      color: var(--color-text-muted);
      margin-bottom: 1rem;
    }
    .pruebas-list {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .prueba-item-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 1rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: #f8fafc;
      transition: all 0.2s ease;
    }
    .prueba-item-row.row-active {
      background: #ffffff;
      border-color: var(--color-primary);
    }
    .checkbox-container {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      cursor: pointer;
      user-select: none;
    }
    .checkbox-container input[type="checkbox"] {
      width: 18px;
      height: 18px;
      accent-color: var(--color-primary);
    }
    .tiempo-input-group {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.85rem;
    }
    .tiempo-input-group input {
      width: 65px;
      padding: 0.35rem 0.5rem;
      border: 1px solid var(--color-border);
      border-radius: 4px;
      text-align: center;
      font-weight: 700;
    }
    .options-row {
      padding: 0.5rem 0;
      font-size: 0.9rem;
    }
    .error-banner {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      padding: 0.75rem 1rem;
      border-radius: var(--radius-sm);
      font-size: 0.9rem;
    }
    .label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.4rem;
    }
    .label-row label {
      margin-bottom: 0;
    }
    .btn-toggle-scope {
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
      border-radius: 999px;
      padding: 0.15rem 0.6rem;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
    }
    .btn-toggle-scope:hover {
      background: #dbeafe;
    }
    .scope-hint {
      font-size: 0.72rem;
      color: var(--color-text-muted);
    }
    .combobox-wrapper {
      position: relative;
    }
    .combobox-wrapper > input {
      padding-right: 3.4rem;
    }
    .combo-clear, .combo-toggle {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      background: transparent;
      border: none;
      cursor: pointer;
      color: var(--color-text-muted);
      font-size: 0.85rem;
      padding: 0.25rem 0.35rem;
      line-height: 1;
    }
    .combo-toggle {
      right: 0.45rem;
    }
    .combo-clear {
      right: 1.85rem;
    }
    .combo-clear:hover, .combo-toggle:hover {
      color: var(--color-text-main);
    }
    .combo-dropdown {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      background: #ffffff;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.16);
      z-index: 60;
      overflow: hidden;
    }
    .combo-search-bar {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.45rem;
      background: #f8fafc;
      border-bottom: 1px solid var(--color-border);
    }
    .combo-search-bar input {
      flex: 1;
      padding: 0.4rem 0.6rem;
      font-size: 0.85rem;
      border: 1px solid var(--color-border);
      border-radius: 4px;
      background: #ffffff;
    }
    .combo-scope-pill {
      background: #fff7ed;
      color: #c2410c;
      border: 1px solid #fed7aa;
      border-radius: 4px;
      padding: 0.35rem 0.55rem;
      font-size: 0.72rem;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .combo-options {
      max-height: 220px;
      overflow-y: auto;
    }
    .combo-option {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      text-align: left;
      padding: 0.52rem 0.75rem;
      border: none;
      background: #ffffff;
      font-size: 0.86rem;
      color: var(--color-text-main);
      cursor: pointer;
      border-bottom: 1px solid #f1f5f9;
    }
    .combo-option:hover, .combo-option.selected {
      background: #fff7ed;
      color: #9a3412;
      font-weight: 600;
    }
    .combo-badge {
      background: #f1f5f9;
      color: #475569;
      border-radius: 999px;
      padding: 0.1rem 0.45rem;
      font-size: 0.72rem;
      font-weight: 700;
      flex-shrink: 0;
    }
    .combo-empty, .combo-more-hint {
      padding: 0.6rem 0.75rem;
      font-size: 0.8rem;
      color: var(--color-text-muted);
      text-align: center;
      background: #f8fafc;
    }
    .combo-add-new {
      width: 100%;
      text-align: left;
      padding: 0.55rem 0.75rem;
      border: none;
      border-top: 1px dashed #cbd5e1;
      background: #f0fdf4;
      color: #166534;
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
    }
    .combo-add-new:hover {
      background: #dcfce7;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
      padding-top: 1rem;
      border-top: 1px solid var(--color-border);
    }
    @media (max-width: 640px) {
      .modal-backdrop { padding: 0.65rem; }
      .modal-window { max-height: 94vh; }
      .modal-header, .modal-form, .motivo-selector-body { padding: 1rem 1.1rem; }
      .modal-header h2 { font-size: 1.12rem; }
      .form-grid { grid-template-columns: 1fr; }
      .prueba-item-row { flex-direction: column; align-items: flex-start; gap: 0.65rem; }
      .motivo-card { padding: 0.9rem; gap: 0.75rem; }
      .motivo-banner { flex-direction: column; align-items: flex-start; }
      .modal-footer { flex-direction: column-reverse; }
      .modal-footer button { width: 100%; }
    }
  `]
})
export class NuevoPostulanteModalComponent implements OnInit {
  @Input() modalidad: 'Postulante' | 'CambioPuesto' = 'Postulante';
  @Output() onCreado = new EventEmitter<string>();
  @Output() onCerrar = new EventEmitter<void>();

  private rrhhService = inject(RRHHService);
  private catalogoService = inject(CatalogoService);
  private confirmDialog = inject(ConfirmDialogService);

  tipoMotivo = signal<'CambioPuesto' | 'CambioArea' | 'Otros' | null>(null);
  motivoPersonalizado = '';
  codigoTrabajador = '';
  dni = '';
  nombres = '';
  apellidos = '';
  genero = '';
  email = '';
  puesto = signal('');
  areaTrabajo = signal('');
  areaDestino = signal('');
  puestoDestino = signal('');
  fuenteReclutamiento = '';
  fechaNacimiento = '';
  formacionAcademica = '';
  especialidad = '';
  readonly fuentes = ['Computrabajo', 'LinkedIn', 'Facebook', 'TikTok', 'Instagram', 'Agencias de empleo', 'Avisos en el mercado', 'Avisos en la fábrica', 'Referidos', 'Reingreso'];
  tipoPostulante: 'Administrativo' | 'Operativo' | 'Personalizado' = 'Administrativo';
  enviarCorreoInmediato = true;

  areasCatalogo = signal<AreaConPuestosDto[]>([]);
  todosLosPuestos = signal<string[]>([]);
  perfilCatalogo = signal<PerfilPuesto>('Administrativo');
  entradasPerfil = signal<EntradaPerfilPuesto[]>([]);
  incluirOtrosCatalogo = signal(true);
  errorCatalogoPerfil = signal(false);
  catalogoGeneral = computed(() => this.entradasPerfil().length ? catalogoGeneral(this.entradasPerfil(), this.areasCatalogo()) : this.areasCatalogo());
  catalogoActivo = computed(() => this.modalidad === 'CambioPuesto' ? this.catalogoGeneral() : catalogoParaPerfil(this.entradasPerfil(), this.areasCatalogo(), this.perfilCatalogo(), this.incluirOtrosCatalogo()));
  puestosCatalogoActivo = computed(() => [...new Set(this.catalogoActivo().flatMap(a => a.puestos))]);
  seleccionFueraPerfil = computed(() => {
    const area = normalizarCatalogo(this.areaTrabajo());
    const puesto = normalizarCatalogo(this.puesto());
    return this.modalidad !== 'CambioPuesto' && !!area && !!puesto && this.entradasPerfil().length > 0 && !this.entradasPerfil().some(e => normalizarCatalogo(e.area) === area && normalizarCatalogo(e.puesto) === puesto && e.perfil === this.perfilCatalogo());
  });

  areaDropdownOpen = signal(false);
  puestoDropdownOpen = signal(false);
  areaFiltro = signal('');
  puestoFiltro = signal('');
  mostrarTodosPuestos = signal(false);

  areaDestinoDropdownOpen = signal(false);
  puestoDestinoDropdownOpen = signal(false);
  areaDestinoFiltro = signal('');
  puestoDestinoFiltro = signal('');
  mostrarTodosPuestosDestino = signal(false);

  private areaBlurTimer: ReturnType<typeof setTimeout> | null = null;
  private puestoBlurTimer: ReturnType<typeof setTimeout> | null = null;
  private areaDestinoBlurTimer: ReturnType<typeof setTimeout> | null = null;
  private puestoDestinoBlurTimer: ReturnType<typeof setTimeout> | null = null;

  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  areasFiltradas = computed(() => {
    const q = this.normalizarTexto(this.areaFiltro() || '');
    const lista = this.catalogoActivo();
    if (!q) return lista;
    return lista.filter(a => this.normalizarTexto(a.nombre).includes(q));
  });

  areasDestinoFiltradas = computed(() => {
    const q = this.normalizarTexto(this.areaDestinoFiltro() || '');
    const lista = this.catalogoGeneral();
    if (!q) return lista;
    return lista.filter(a => this.normalizarTexto(a.nombre).includes(q));
  });

  puestosDelAreaDestinoActual = computed(() => {
    const areaRef = this.tipoMotivo() === 'CambioPuesto' ? this.areaTrabajo() : this.areaDestino();
    const areaNorm = this.normalizarTexto(areaRef);
    if (!areaNorm) return [];
    const match = this.catalogoGeneral().find(a => this.normalizarTexto(a.nombre) === areaNorm);
    return match?.puestos ?? [];
  });

  areaDestinoTienePuestosMapeados = computed(() => this.puestosDelAreaDestinoActual().length > 0);

  puestosDestinoBaseActual = computed(() => {
    if (!this.mostrarTodosPuestosDestino() && this.areaDestinoTienePuestosMapeados()) {
      return this.puestosDelAreaDestinoActual();
    }
    return [...new Set(this.catalogoGeneral().flatMap(a => a.puestos))];
  });

  private puestosDestinoCoincidentes = computed(() => {
    const q = this.normalizarTexto(this.puestoDestinoFiltro() || '');
    const base = this.puestosDestinoBaseActual();
    if (!q) return base;
    return base.filter(p => this.normalizarTexto(p).includes(q));
  });

  puestosDestinoFiltradosTotal = computed(() => this.puestosDestinoCoincidentes().length);
  puestosDestinoFiltrados = computed(() => this.puestosDestinoCoincidentes().slice(0, 80));

  textoNuevaAreaDestino = computed(() => {
    const raw = (this.areaDestinoFiltro() || this.areaDestino()).trim();
    if (raw.length < 2) return null;
    const norm = this.normalizarTexto(raw);
    const existe = this.areasCatalogo().some(a => this.normalizarTexto(a.nombre) === norm);
    return existe ? null : raw;
  });

  textoNuevoPuestoDestino = computed(() => {
    const raw = (this.puestoDestinoFiltro() || this.puestoDestino()).trim();
    if (raw.length < 2) return null;
    const norm = this.normalizarTexto(raw);
    const existe = this.todosLosPuestos().some(p => this.normalizarTexto(p) === norm);
    return existe ? null : raw;
  });

  puestosDelAreaActual = computed(() => {
    const areaNorm = this.normalizarTexto(this.areaTrabajo());
    if (!areaNorm) return [];
    const match = this.catalogoActivo().find(a => this.normalizarTexto(a.nombre) === areaNorm);
    return match?.puestos ?? [];
  });

  areaTienePuestosMapeados = computed(() => this.puestosDelAreaActual().length > 0);

  puestosBaseActual = computed(() => {
    if (this.modalidad !== 'CambioPuesto' && !this.mostrarTodosPuestos() && this.areaTrabajo().trim()) return this.puestosDelAreaActual();
    if (!this.mostrarTodosPuestos() && this.areaTienePuestosMapeados()) {
      return this.puestosDelAreaActual();
    }
    return this.puestosCatalogoActivo();
  });

  private puestosCoincidentes = computed(() => {
    const q = this.normalizarTexto(this.puestoFiltro() || '');
    const base = this.puestosBaseActual();
    if (!q) return base;
    return base.filter(p => this.normalizarTexto(p).includes(q));
  });

  puestosFiltradosTotal = computed(() => this.puestosCoincidentes().length);
  puestosFiltrados = computed(() => this.puestosCoincidentes().slice(0, 120));

  textoNuevaArea = computed(() => {
    const raw = (this.areaFiltro().trim() || this.areaTrabajo().trim());
    if (!raw) return null;
    const norm = this.normalizarTexto(raw);
    const existe = this.areasCatalogo().some(a => this.normalizarTexto(a.nombre) === norm);
    return existe ? null : raw;
  });

  textoNuevoPuesto = computed(() => {
    const raw = (this.puestoFiltro().trim() || this.puesto().trim());
    if (!raw) return null;
    const norm = this.normalizarTexto(raw);
    const existe = this.todosLosPuestos().some(p => this.normalizarTexto(p) === norm);
    return existe ? null : raw;
  });

  pruebasDisponibles: PruebaSeleccionada[] = [];
  loading = signal(false);
  errorMsg = signal<string | null>(null);

  ngOnInit(): void {
    this.catalogoService.obtenerPerfilesPuestos().subscribe({
      next: entradas => this.entradasPerfil.set(entradas),
      error: () => this.errorCatalogoPerfil.set(true)
    });
    this.catalogoService.obtenerPruebas().subscribe({
      next: (pruebas) => {
        this.pruebasDisponibles = pruebas.map(p => ({
          codigo: p.codigo,
          titulo: p.titulo,
          minutos: p.minutosSugeridos,
          seleccionada: true
        }));
        this.aplicarTipo();
      }
    });

    this.catalogoService.obtenerAreasYPuestos().subscribe({
      next: (catalogo) => {
        this.areasCatalogo.set(catalogo.areas ?? []);
        this.todosLosPuestos.set(catalogo.todosLosPuestos ?? []);
      }
    });
  }

  abrirComboArea(): void {
    if (this.areaBlurTimer) clearTimeout(this.areaBlurTimer);
    this.areaFiltro.set('');
    this.areaDropdownOpen.set(true);
    this.puestoDropdownOpen.set(false);
  }

  toggleComboArea(): void {
    if (this.areaDropdownOpen()) {
      this.areaDropdownOpen.set(false);
    } else {
      this.abrirComboArea();
    }
  }

  cerrarComboAreaDiferido(): void {
    this.areaBlurTimer = setTimeout(() => this.areaDropdownOpen.set(false), 160);
  }

  alEscribirArea(valor: string): void {
    this.areaTrabajo.set(valor);
    this.areaFiltro.set(valor);
    this.areaDropdownOpen.set(true);
  }

  seleccionarArea(nombre: string): void {
    this.areaTrabajo.set(nombre);
    this.areaFiltro.set('');
    this.areaDropdownOpen.set(false);
    this.mostrarTodosPuestos.set(false);
  }

  limpiarArea(): void {
    this.areaTrabajo.set('');
    this.areaFiltro.set('');
    this.mostrarTodosPuestos.set(false);
  }

  abrirComboPuesto(): void {
    if (this.puestoBlurTimer) clearTimeout(this.puestoBlurTimer);
    this.puestoFiltro.set('');
    this.puestoDropdownOpen.set(true);
    this.areaDropdownOpen.set(false);
  }

  toggleComboPuesto(): void {
    if (this.puestoDropdownOpen()) {
      this.puestoDropdownOpen.set(false);
    } else {
      this.abrirComboPuesto();
    }
  }

  cerrarComboPuestoDiferido(): void {
    this.puestoBlurTimer = setTimeout(() => this.puestoDropdownOpen.set(false), 160);
  }

  alEscribirPuesto(valor: string): void {
    this.puesto.set(valor);
    this.puestoFiltro.set(valor);
    this.puestoDropdownOpen.set(true);
  }

  seleccionarPuesto(nombre: string): void {
    this.puesto.set(nombre);
    this.puestoFiltro.set('');
    this.puestoDropdownOpen.set(false);
  }

  limpiarPuesto(): void {
    this.puesto.set('');
    this.puestoFiltro.set('');
  }

  alternarAlcancePuestos(): void {
    this.mostrarTodosPuestos.update(v => !v);
  }

  abrirComboAreaDestino(): void {
    if (this.areaDestinoBlurTimer) clearTimeout(this.areaDestinoBlurTimer);
    this.areaDestinoFiltro.set('');
    this.areaDestinoDropdownOpen.set(true);
    this.puestoDestinoDropdownOpen.set(false);
  }

  toggleComboAreaDestino(): void {
    if (this.areaDestinoDropdownOpen()) this.areaDestinoDropdownOpen.set(false);
    else this.abrirComboAreaDestino();
  }

  cerrarComboAreaDestinoDiferido(): void {
    this.areaDestinoBlurTimer = setTimeout(() => this.areaDestinoDropdownOpen.set(false), 160);
  }

  alEscribirAreaDestino(valor: string): void {
    this.areaDestino.set(valor);
    this.areaDestinoFiltro.set(valor);
    this.areaDestinoDropdownOpen.set(true);
  }

  seleccionarAreaDestino(nombre: string): void {
    this.areaDestino.set(nombre);
    this.areaDestinoFiltro.set('');
    this.areaDestinoDropdownOpen.set(false);
    this.mostrarTodosPuestosDestino.set(false);
  }

  limpiarAreaDestino(): void {
    this.areaDestino.set('');
    this.areaDestinoFiltro.set('');
    this.mostrarTodosPuestosDestino.set(false);
  }

  abrirComboPuestoDestino(): void {
    if (this.puestoDestinoBlurTimer) clearTimeout(this.puestoDestinoBlurTimer);
    this.puestoDestinoFiltro.set('');
    this.puestoDestinoDropdownOpen.set(true);
    this.areaDestinoDropdownOpen.set(false);
  }

  toggleComboPuestoDestino(): void {
    if (this.puestoDestinoDropdownOpen()) this.puestoDestinoDropdownOpen.set(false);
    else this.abrirComboPuestoDestino();
  }

  cerrarComboPuestoDestinoDiferido(): void {
    this.puestoDestinoBlurTimer = setTimeout(() => this.puestoDestinoDropdownOpen.set(false), 160);
  }

  alEscribirPuestoDestino(valor: string): void {
    this.puestoDestino.set(valor);
    this.puestoDestinoFiltro.set(valor);
    this.puestoDestinoDropdownOpen.set(true);
  }

  seleccionarPuestoDestino(nombre: string): void {
    this.puestoDestino.set(nombre);
    this.puestoDestinoFiltro.set('');
    this.puestoDestinoDropdownOpen.set(false);
  }

  limpiarPuestoDestino(): void {
    this.puestoDestino.set('');
    this.puestoDestinoFiltro.set('');
  }

  alternarAlcancePuestosDestino(): void {
    this.mostrarTodosPuestosDestino.update(v => !v);
  }

  confirmarAreaDestinoConEnter(event: Event): void {
    event.preventDefault();
    const raw = (this.areaDestinoFiltro().trim() || this.areaDestino().trim());
    if (!raw) return;
    const norm = this.normalizarTexto(raw);
    const exacta = this.catalogoGeneral().find(a => this.normalizarTexto(a.nombre) === norm);
    if (exacta) { this.seleccionarAreaDestino(exacta.nombre); return; }
    const filtradas = this.areasDestinoFiltradas();
    if (filtradas.length > 0) { this.seleccionarAreaDestino(filtradas[0].nombre); return; }
    this.seleccionarAreaDestino(raw);
  }

  confirmarPuestoDestinoConEnter(event: Event): void {
    event.preventDefault();
    const raw = (this.puestoDestinoFiltro().trim() || this.puestoDestino().trim());
    if (!raw) return;
    const norm = this.normalizarTexto(raw);
    const exactoScope = this.puestosDestinoBaseActual().find(p => this.normalizarTexto(p) === norm);
    if (exactoScope) { this.seleccionarPuestoDestino(exactoScope); return; }
    const exactoGlobal = this.todosLosPuestos().find(p => this.normalizarTexto(p) === norm);
    if (exactoGlobal) { this.seleccionarPuestoDestino(exactoGlobal); return; }
    const filtrados = this.puestosDestinoFiltrados();
    if (filtrados.length > 0) { this.seleccionarPuestoDestino(filtrados[0]); return; }
    this.seleccionarPuestoDestino(raw);
  }

  confirmarAreaConEnter(event: Event): void {
    event.preventDefault();
    const raw = (this.areaFiltro().trim() || this.areaTrabajo().trim());
    if (!raw) return;
    const norm = this.normalizarTexto(raw);
    const exacta = this.catalogoActivo().find(a => this.normalizarTexto(a.nombre) === norm);
    if (exacta) {
      this.seleccionarArea(exacta.nombre);
      return;
    }
    const filtradas = this.areasFiltradas();
    if (filtradas.length > 0) {
      this.seleccionarArea(filtradas[0].nombre);
      return;
    }
    this.seleccionarArea(raw);
  }

  confirmarPuestoConEnter(event: Event): void {
    event.preventDefault();
    const raw = (this.puestoFiltro().trim() || this.puesto().trim());
    if (!raw) return;
    const norm = this.normalizarTexto(raw);
    const exactoScope = this.puestosBaseActual().find(p => this.normalizarTexto(p) === norm);
    if (exactoScope) {
      this.seleccionarPuesto(exactoScope);
      return;
    }
    const exactoGlobal = this.puestosCatalogoActivo().find(p => this.normalizarTexto(p) === norm);
    if (exactoGlobal) {
      this.seleccionarPuesto(exactoGlobal);
      return;
    }
    const filtrados = this.puestosFiltrados();
    if (filtrados.length > 0) {
      this.seleccionarPuesto(filtrados[0]);
      return;
    }
    this.seleccionarPuesto(raw);
  }

  cambiarPerfilCatalogo(perfil: PerfilPuesto): void {
    this.perfilCatalogo.set(perfil);
    if (this.tipoPostulante !== 'Personalizado') { this.tipoPostulante = perfil; this.aplicarTipo(); }
  }

  cambiarTipo(): void {
    if (this.tipoPostulante !== 'Personalizado') this.perfilCatalogo.set(this.tipoPostulante);
    this.aplicarTipo();
  }

  cerrar(): void {
    this.onCerrar.emit();
  }

  seleccionarTipoMotivo(tipo: 'CambioPuesto' | 'CambioArea' | 'Otros'): void {
    this.tipoMotivo.set(tipo);
    this.errorMsg.set(null);
  }

  motivoResumen(): string {
    const t = this.tipoMotivo();
    if (t === 'CambioPuesto') return 'Cambio de Puesto';
    if (t === 'CambioArea') return 'Cambio de Área';
    if (t === 'Otros') return this.motivoPersonalizado.trim() || 'Otros Motivos';
    return 'Cambio de Puesto';
  }

  aplicarTipo(): void {
    if (this.tipoPostulante === 'Personalizado') return;
    for (const prueba of this.pruebasDisponibles) {
      prueba.seleccionada = this.tipoPostulante === 'Administrativo' || prueba.codigo === 'DISC-HIALPESA';
    }
  }

  async guardar(): Promise<void> {
    if (this.loading()) return;
    const esCambio = this.modalidad === 'CambioPuesto';
    const tipoM = this.tipoMotivo();
    const motivoFinal = esCambio ? this.motivoResumen() : '';
    const requiereAreaDest = esCambio && tipoM === 'CambioArea';
    const requierePuestoDest = esCambio && (tipoM === 'CambioPuesto' || tipoM === 'CambioArea');

    if (!this.dni.trim() || !this.nombres.trim() || !this.apellidos.trim() || !this.genero || !this.email.trim() || !this.puesto().trim() || !this.areaTrabajo().trim() || (!esCambio && !this.fuenteReclutamiento) || (esCambio && (!this.codigoTrabajador.trim() || (tipoM === 'Otros' && !this.motivoPersonalizado.trim()) || (requiereAreaDest && !this.areaDestino().trim()) || (requierePuestoDest && !this.puestoDestino().trim())))) {
      this.errorMsg.set('Por favor complete todos los campos obligatorios (*).');
      return;
    }
    if (!/^\d{8}$/.test(this.dni.trim())) {
      this.errorMsg.set('El DNI debe tener exactamente 8 dígitos numéricos.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email.trim())) {
      this.errorMsg.set('Ingrese un correo electrónico válido.');
      return;
    }
    if ([this.nombres, this.apellidos, this.puesto(), this.areaTrabajo(), this.codigoTrabajador, this.areaDestino(), this.puestoDestino(), this.motivoPersonalizado].some(v => /[<>]/.test(v))) {
      this.errorMsg.set('Los campos de texto no pueden contener caracteres < o >.');
      return;
    }

    const pruebasSel = this.pruebasDisponibles
      .filter(p => p.seleccionada)
      .map(p => ({ codigoPrueba: p.codigo, minutosDuracion: p.minutos }));

    if (pruebasSel.length === 0) {
      this.errorMsg.set('Debe seleccionar al menos una prueba para asignar.');
      return;
    }

    const ok = await this.confirmDialog.confirm({
      title: esCambio ? 'Confirmar registro de trabajador' : 'Confirmar registro de postulante',
      message: `¿Confirmas registrar a ${this.nombres.trim()} ${this.apellidos.trim()} (DNI ${this.dni.trim()}) con ${pruebasSel.length} prueba(s) asignada(s)?`,
      detail: this.enviarCorreoInmediato
        ? `Se enviará inmediatamente un correo con sus credenciales de acceso a ${this.email.trim()}.`
        : 'El registro se creará sin enviar correo automático.',
      confirmText: this.enviarCorreoInmediato ? 'Registrar y enviar correo' : 'Sí, registrar',
      variant: 'primary'
    });
    if (!ok) return;

    this.loading.set(true);
    this.errorMsg.set(null);

    const areaNorm = this.normalizarTexto(this.areaTrabajo());
    const areaCanonica = this.areasCatalogo().find(a => this.normalizarTexto(a.nombre) === areaNorm)?.nombre ?? this.areaTrabajo().trim();
    const puestoNorm = this.normalizarTexto(this.puesto());
    const puestoCanonico = this.todosLosPuestos().find(p => this.normalizarTexto(p) === puestoNorm) ?? this.puesto().trim();

    const areaDestNorm = this.normalizarTexto(this.areaDestino());
    const areaDestCanonica = esCambio
      ? (tipoM === 'CambioArea' && this.areaDestino().trim()
        ? (this.areasCatalogo().find(a => this.normalizarTexto(a.nombre) === areaDestNorm)?.nombre ?? this.areaDestino().trim())
        : areaCanonica)
      : null;
    const puestoDestNorm = this.normalizarTexto(this.puestoDestino());
    const puestoDestCanonico = esCambio
      ? ((tipoM === 'CambioPuesto' || tipoM === 'CambioArea') && this.puestoDestino().trim()
        ? (this.todosLosPuestos().find(p => this.normalizarTexto(p) === puestoDestNorm) ?? this.puestoDestino().trim())
        : puestoCanonico)
      : null;

    const req: CrearPostulanteRequest = {
      dni: this.dni,
      nombres: this.nombres,
      apellidos: this.apellidos,
      genero: this.genero,
      email: this.email,
      puesto: puestoCanonico,
      tipoPostulante: this.tipoPostulante,
      areaTrabajo: areaCanonica,
      fuenteReclutamiento: esCambio ? motivoFinal : this.fuenteReclutamiento,
      modalidad: this.modalidad,
      codigoTrabajador: esCambio ? this.codigoTrabajador.trim().toUpperCase() : null,
      motivoCambio: esCambio ? motivoFinal : null,
      areaDestino: areaDestCanonica,
      puestoDestino: puestoDestCanonico,
      fechaNacimiento: this.fechaNacimiento ? this.fechaNacimiento : null,
      formacionAcademica: this.formacionAcademica.trim() || null,
      especialidad: this.especialidad.trim() || null,
      procesoId: 'PROC-2026-01',
      pruebas: pruebasSel,
      enviarCorreoInmediato: this.enviarCorreoInmediato
    };

    this.rrhhService.crearPostulante(req).subscribe({
      next: (postulante) => {
        this.loading.set(false);
        const mensaje = !this.enviarCorreoInmediato
          ? 'Postulante registrado sin enviar correo.'
          : postulante.estadoEnvioCorreo === 'Enviado'
            ? `Postulante registrado. Correo enviado a ${this.email.trim()}.`
            : `Postulante registrado, pero el correo a ${this.email.trim()} no figura como enviado. Revisa el estado antes de reenviarlo.`;
        this.onCreado.emit(mensaje);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err.error?.mensaje || 'Error al registrar el postulante.');
      }
    });
  }
}

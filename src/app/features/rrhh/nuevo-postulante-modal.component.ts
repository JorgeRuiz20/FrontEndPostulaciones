import { Component, EventEmitter, Output, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RRHHService } from '../../core/services/rrhh.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { PruebaCatalogoDto, CrearPostulanteRequest, AreaConPuestosDto } from '../../core/models/models';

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
          <h2>Registrar Postulante y Asignar Pruebas</h2>
          <button type="button" class="btn-close" (click)="cerrar()">✕</button>
        </div>

        <form (ngSubmit)="guardar()" class="modal-form">
          <div class="form-grid">
            
            <div class="form-group">
              <label>DNI del Postulante *</label>
              <input type="text" [ngModel]="dni" (ngModelChange)="dni = ($event || '').replace(/\D/g, '').slice(0, 8)" name="dni" placeholder="Ej. 72839401" inputmode="numeric" pattern="[0-9]{8}" required minlength="8" maxlength="8" />
            </div>

            <div class="form-group">
              <label>Correo Electrónico *</label>
              <input type="email" [(ngModel)]="email" name="email" placeholder="postulante@ejemplo.com" required />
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
              <label for="area-trabajo">Área de trabajo *</label>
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

            <div class="form-group">
              <label for="fuente-reclutamiento">Fuente de reclutamiento *</label>
              <select id="fuente-reclutamiento" [(ngModel)]="fuenteReclutamiento" name="fuenteReclutamiento" required>
                <option value="">Seleccione una fuente</option>
                <option *ngFor="let fuente of fuentes" [value]="fuente">{{ fuente }}</option>
              </select>
            </div>

            <div class="form-group full-width">
              <div class="label-row">
                <label for="puesto-postula">Puesto al que Postula *</label>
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
                } @else if (todosLosPuestos().length > 0) {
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

          </div>

          <!-- Selección y parametrización de pruebas -->
          <div class="pruebas-section">
            <h3>Asignación de Pruebas y Tiempos Límites</h3>
            <div class="form-group">
              <label for="tipo-postulante">Tipo de postulante</label>
              <select id="tipo-postulante" name="tipoPostulante" [(ngModel)]="tipoPostulante" (ngModelChange)="aplicarTipo()">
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
              {{ loading() ? 'Registrando...' : 'Registrar y Asignar' }}
            </button>
          </div>

        </form>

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
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }
    .form-group.full-width {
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
  `]
})
export class NuevoPostulanteModalComponent implements OnInit {
  @Output() onCreado = new EventEmitter<string>();
  @Output() onCerrar = new EventEmitter<void>();

  private rrhhService = inject(RRHHService);
  private catalogoService = inject(CatalogoService);

  dni = '';
  nombres = '';
  apellidos = '';
  email = '';
  puesto = signal('');
  areaTrabajo = signal('');
  fuenteReclutamiento = '';
  fechaNacimiento = '';
  formacionAcademica = '';
  especialidad = '';
  readonly fuentes = ['Computrabajo', 'LinkedIn', 'Facebook', 'TikTok', 'Instagram', 'Agencias de empleo', 'Avisos en el mercado', 'Avisos en la fábrica', 'Referidos'];
  tipoPostulante: 'Administrativo' | 'Operativo' | 'Personalizado' = 'Administrativo';
  enviarCorreoInmediato = true;

  areasCatalogo = signal<AreaConPuestosDto[]>([]);
  todosLosPuestos = signal<string[]>([]);

  areaDropdownOpen = signal(false);
  puestoDropdownOpen = signal(false);
  areaFiltro = signal('');
  puestoFiltro = signal('');
  mostrarTodosPuestos = signal(false);

  private areaBlurTimer: ReturnType<typeof setTimeout> | null = null;
  private puestoBlurTimer: ReturnType<typeof setTimeout> | null = null;

  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  areasFiltradas = computed(() => {
    const q = this.normalizarTexto(this.areaFiltro() || '');
    const lista = this.areasCatalogo();
    if (!q) return lista;
    return lista.filter(a => this.normalizarTexto(a.nombre).includes(q));
  });

  puestosDelAreaActual = computed(() => {
    const areaNorm = this.normalizarTexto(this.areaTrabajo());
    if (!areaNorm) return [];
    const match = this.areasCatalogo().find(a => this.normalizarTexto(a.nombre) === areaNorm);
    return match?.puestos ?? [];
  });

  areaTienePuestosMapeados = computed(() => this.puestosDelAreaActual().length > 0);

  puestosBaseActual = computed(() => {
    if (!this.mostrarTodosPuestos() && this.areaTienePuestosMapeados()) {
      return this.puestosDelAreaActual();
    }
    return this.todosLosPuestos();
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

  confirmarAreaConEnter(event: Event): void {
    event.preventDefault();
    const raw = (this.areaFiltro().trim() || this.areaTrabajo().trim());
    if (!raw) return;
    const norm = this.normalizarTexto(raw);
    const exacta = this.areasCatalogo().find(a => this.normalizarTexto(a.nombre) === norm);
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
    const exactoGlobal = this.todosLosPuestos().find(p => this.normalizarTexto(p) === norm);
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

  cerrar(): void {
    this.onCerrar.emit();
  }

  aplicarTipo(): void {
    if (this.tipoPostulante === 'Personalizado') return;
    for (const prueba of this.pruebasDisponibles) {
      prueba.seleccionada = this.tipoPostulante === 'Administrativo' || prueba.codigo === 'DISC-HIALPESA';
    }
  }

  guardar(): void {
    if (this.loading()) return;
    if (!this.dni.trim() || !this.nombres.trim() || !this.apellidos.trim() || !this.email.trim() || !this.puesto().trim() || !this.areaTrabajo().trim() || !this.fuenteReclutamiento) {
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
    if ([this.nombres, this.apellidos, this.puesto(), this.areaTrabajo()].some(v => /[<>]/.test(v))) {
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

    if (this.enviarCorreoInmediato && !window.confirm(`Al registrar a ${this.nombres.trim()} ${this.apellidos.trim()}, se enviará un correo de acceso a ${this.email.trim()}. ¿Deseas continuar?`)) return;

    this.loading.set(true);
    this.errorMsg.set(null);

    const areaNorm = this.normalizarTexto(this.areaTrabajo());
    const areaCanonica = this.areasCatalogo().find(a => this.normalizarTexto(a.nombre) === areaNorm)?.nombre ?? this.areaTrabajo().trim();
    const puestoNorm = this.normalizarTexto(this.puesto());
    const puestoCanonico = this.todosLosPuestos().find(p => this.normalizarTexto(p) === puestoNorm) ?? this.puesto().trim();

    const req: CrearPostulanteRequest = {
      dni: this.dni,
      nombres: this.nombres,
      apellidos: this.apellidos,
      email: this.email,
      puesto: puestoCanonico,
      tipoPostulante: this.tipoPostulante,
      areaTrabajo: areaCanonica,
      fuenteReclutamiento: this.fuenteReclutamiento,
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

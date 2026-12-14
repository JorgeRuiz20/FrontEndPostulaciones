import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/admin.service';
import {
  UsuarioInternoDto,
  PostulanteResumenDto,
  CrearUsuarioInternoRequest,
  ActualizarUsuarioInternoRequest,
  ActualizarPostulanteAdminRequest
} from '../../core/models/models';
import { NuevoPostulanteModalComponent } from '../rrhh/nuevo-postulante-modal.component';

@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, NuevoPostulanteModalComponent],
  template: `
    <div class="admin-wrapper fade-in">
      <div class="top-header">
        <div>
          <h1>Panel de Administración</h1>
          <p class="subtitle">Gestión integral de usuarios internos (RR. HH. / Administrador), roles, postulantes y credenciales</p>
        </div>
        <div class="header-actions">
          <button type="button" class="btn-secondary" (click)="abrirModalNuevoUsuario()">
            + Nuevo Usuario RR. HH. / Admin
          </button>
          <button type="button" class="btn-primary" (click)="mostrarModalNuevoPostulante.set(true)">
            + Nuevo Postulante
          </button>
        </div>
      </div>

      <!-- Tarjetas resumen -->
      <div class="metrics-grid">
        <div class="metric-card">
          <span class="metric-num">{{ usuarios().length }}</span>
          <span class="metric-title">Usuarios Internos</span>
        </div>
        <div class="metric-card accent-blue">
          <span class="metric-num">{{ totalAdmins() }}</span>
          <span class="metric-title">Administradores</span>
        </div>
        <div class="metric-card accent-orange">
          <span class="metric-num">{{ totalRRHH() }}</span>
          <span class="metric-title">Recursos Humanos</span>
        </div>
        <div class="metric-card">
          <span class="metric-num">{{ postulantes().length }}</span>
          <span class="metric-title">Postulantes</span>
        </div>
        <div class="metric-card accent-red">
          <span class="metric-num">{{ totalBloqueados() }}</span>
          <span class="metric-title">Bloqueados</span>
        </div>
      </div>

      <!-- Mensaje de operación -->
      @if (mensajeFeedback()) {
        <div class="feedback-banner" [class.feedback-error]="esErrorFeedback()">
          <span>{{ mensajeFeedback() }}</span>
          <button type="button" class="btn-close-banner" (click)="mensajeFeedback.set(null)">✕</button>
        </div>
      }

      <!-- Pestañas -->
      <div class="tabs-bar">
        <button
          type="button"
          class="tab-btn"
          [class.active]="tabActiva() === 'usuarios'"
          (click)="tabActiva.set('usuarios')"
        >
          👥 Usuarios Internos (RR. HH. y Admin)
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="tabActiva() === 'postulantes'"
          (click)="tabActiva.set('postulantes')"
        >
          🧑‍💼 Postulantes
        </button>
      </div>

      <!-- TAB 1: USUARIOS INTERNOS -->
      @if (tabActiva() === 'usuarios') {
        <div class="filters-bar">
          <div class="search-input-group">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              [ngModel]="busquedaUsuario()"
              (ngModelChange)="busquedaUsuario.set($event)"
              placeholder="Buscar por usuario, nombre o correo..."
            />
          </div>
          <div class="filter-select-group">
            <label>Rol:</label>
            <select [ngModel]="rolFiltro()" (ngModelChange)="rolFiltro.set($event)">
              <option value="Todos">Todos</option>
              <option value="Administrador">Administrador</option>
              <option value="RecursosHumanos">Recursos Humanos</option>
            </select>
          </div>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre Completo</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (u of usuariosFiltrados(); track u.id) {
                <tr>
                  <td><strong>{{ u.username }}</strong></td>
                  <td>{{ u.nombres }}</td>
                  <td>{{ u.email || 'Sin correo' }}</td>
                  <td>
                    <span class="badge-rol" [class.rol-admin]="u.rol === 'Administrador'">
                      {{ u.rol === 'Administrador' ? 'Administrador' : 'Recursos Humanos' }}
                    </span>
                  </td>
                  <td>
                    <span class="badge-estado" [class.inactivo]="!u.activo">
                      {{ u.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </td>
                  <td class="text-right">
                    <div class="actions-group">
                      <button type="button" class="btn-action" (click)="abrirEditarUsuario(u)" title="Editar usuario">
                        ✏️ Editar
                      </button>
                      <button type="button" class="btn-action" (click)="restablecerUsuario(u)" title="Generar nueva contraseña y enviar por correo">
                        🔑 Restablecer / Enviar
                      </button>
                      <button type="button" class="btn-action btn-danger" (click)="eliminarUsuario(u)" title="Eliminar usuario">
                        🗑️ Eliminar
                      </button>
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
              (ngModelChange)="busquedaPostulante.set($event)"
              placeholder="Buscar por DNI, nombre, puesto o correo..."
            />
          </div>
          <div class="filter-select-group">
            <label>Estado:</label>
            <select [ngModel]="estadoPostulanteFiltro()" (ngModelChange)="estadoPostulanteFiltro.set($event)">
              <option value="Todos">Todos</option>
              <option value="No iniciado">No iniciado</option>
              <option value="En proceso">En proceso</option>
              <option value="Completado">Completado</option>
              <option value="Bloqueado">Bloqueado</option>
            </select>
          </div>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>DNI</th>
                <th>Postulante</th>
                <th>Área / Puesto</th>
                <th>Estado</th>
                <th>Correo / Envío</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (p of postulantesFiltrados(); track p.id) {
                <tr>
                  <td><strong>{{ p.dni }}</strong></td>
                  <td>
                    <div class="cand-name">{{ p.nombreCompleto }}</div>
                    <div class="cand-sub">{{ p.email }}</div>
                  </td>
                  <td>
                    <div>{{ p.areaTrabajo || '-' }}</div>
                    <div class="cand-sub">{{ p.puesto }}</div>
                  </td>
                  <td>
                    <span
                      class="badge-status"
                      [class.badge-completado]="p.estadoGeneral === 'Completado'"
                      [class.badge-en-curso]="p.estadoGeneral === 'En proceso'"
                      [class.badge-pendiente]="p.estadoGeneral === 'No iniciado'"
                      [class.badge-bloqueado]="p.estadoGeneral === 'Bloqueado'"
                    >
                      {{ p.estadoGeneral }}
                    </span>
                  </td>
                  <td>
                    <div>{{ p.estadoEnvioCorreo }}</div>
                    @if (p.fechaEnvioCorreo) {
                      <div class="cand-sub">{{ p.fechaEnvioCorreo | date:'dd/MM HH:mm' }}</div>
                    }
                  </td>
                  <td class="text-right">
                    <div class="actions-group">
                      <button type="button" class="btn-action" (click)="abrirEditarPostulante(p)">
                        ✏️ Editar
                      </button>
                      <button type="button" class="btn-action" (click)="reenviarPostulante(p)">
                        📧 Reenviar
                      </button>
                      <button type="button" class="btn-action" (click)="restablecerPostulante(p)">
                        🔑 Restablecer
                      </button>
                      <button type="button" class="btn-action btn-danger" (click)="eliminarPostulante(p)">
                        🗑️ Eliminar
                      </button>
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
                    <option value="Administrador">Administrador</option>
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
                  <label>Área de trabajo</label>
                  <input type="text" [(ngModel)]="formPostulante.areaTrabajo" name="pArea" maxlength="150" />
                </div>
                <div class="form-group">
                  <label>Puesto *</label>
                  <input type="text" [(ngModel)]="formPostulante.puesto" name="pPuesto" required maxlength="150" />
                </div>
              </div>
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

      <!-- MODAL: NUEVO POSTULANTE (Reutilizado) -->
      @if (mostrarModalNuevoPostulante()) {
        <app-nuevo-postulante-modal
          (onCerrar)="mostrarModalNuevoPostulante.set(false)"
          (onCreado)="onPostulanteCreado($event)"
        ></app-nuevo-postulante-modal>
      }
    </div>
  `,
  styles: [`
    .admin-wrapper { max-width: 1200px; margin: 0 auto; width: 100%; }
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
    .tabs-bar { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; border-bottom: 2px solid var(--color-border); padding-bottom: 0.5rem; }
    .tab-btn { background: transparent; border: none; padding: 0.65rem 1.1rem; font-weight: 700; font-size: 0.95rem; color: var(--color-text-muted); cursor: pointer; border-radius: var(--radius-sm); }
    .tab-btn.active { background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }
    .filters-bar { display: flex; gap: 1rem; flex-wrap: wrap; align-items: center; background: #fff; padding: 1rem 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--color-border); margin-bottom: 1.25rem; }
    .search-input-group { flex: 1; min-width: 240px; position: relative; display: flex; align-items: center; }
    .search-icon { position: absolute; left: 10px; opacity: 0.6; }
    .search-input-group input { width: 100%; padding: 0.65rem 0.85rem 0.65rem 2.2rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); }
    .filter-select-group { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
    .filter-select-group select { padding: 0.6rem 0.8rem; border: 1px solid var(--color-border); border-radius: var(--radius-sm); }
    .table-container { background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md); overflow-x: auto; box-shadow: var(--shadow-sm); }
    .data-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .data-table th, .data-table td { padding: 0.85rem 1rem; border-bottom: 1px solid var(--color-border); text-align: left; }
    .data-table th { background: #f8fafc; font-weight: 700; font-size: 0.82rem; text-transform: uppercase; color: var(--color-text-muted); }
    .text-right { text-align: right !important; }
    .cand-name { font-weight: 700; }
    .cand-sub { font-size: 0.8rem; color: var(--color-text-muted); }
    .badge-rol { padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.78rem; font-weight: 700; background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }
    .badge-rol.rol-admin { background: #eff6ff; color: #1e3a8a; border-color: #bfdbfe; }
    .badge-estado { padding: 0.2rem 0.55rem; border-radius: 999px; font-size: 0.76rem; font-weight: 700; background: #dcfce7; color: #166534; }
    .badge-estado.inactivo { background: #f1f5f9; color: #475569; }
    .badge-bloqueado { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
    .actions-group { display: flex; justify-content: flex-end; gap: 0.4rem; flex-wrap: wrap; }
    .btn-action { padding: 0.35rem 0.65rem; font-size: 0.78rem; font-weight: 600; border: 1px solid var(--color-border); background: #fff; border-radius: 6px; cursor: pointer; }
    .btn-action:hover { background: #f8fafc; }
    .btn-action.btn-danger { color: #b91c1c; border-color: #fecaca; }
    .btn-action.btn-danger:hover { background: #fef2f2; }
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
    .modal-footer { display: flex; justify-content: flex-end; gap: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--color-border); }
  `]
})
export class AdminPanelComponent implements OnInit {
  private adminService = inject(AdminService);

  tabActiva = signal<'usuarios' | 'postulantes'>('usuarios');
  usuarios = signal<UsuarioInternoDto[]>([]);
  postulantes = signal<PostulanteResumenDto[]>([]);

  busquedaUsuario = signal('');
  rolFiltro = signal('Todos');
  busquedaPostulante = signal('');
  estadoPostulanteFiltro = signal('Todos');

  mensajeFeedback = signal<string | null>(null);
  esErrorFeedback = signal(false);

  modalUsuarioAbierto = signal(false);
  editandoUsuarioId = signal<string | null>(null);
  editandoPostulanteId = signal<string | null>(null);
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
    fuenteReclutamiento: ''
  };

  totalAdmins = computed(() => this.usuarios().filter(u => u.rol === 'Administrador').length);
  totalRRHH = computed(() => this.usuarios().filter(u => u.rol === 'RecursosHumanos').length);
  totalBloqueados = computed(() => this.postulantes().filter(p => p.estadoGeneral === 'Bloqueado').length);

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

  postulantesFiltrados = computed(() => {
    const q = this.busquedaPostulante().toLowerCase().trim();
    const est = this.estadoPostulanteFiltro();
    return this.postulantes().filter(p => {
      if (est !== 'Todos' && p.estadoGeneral !== est) return false;
      if (!q) return true;
      return p.dni.toLowerCase().includes(q) ||
        p.nombreCompleto.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.puesto.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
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
  }

  private mostrarMensaje(msg: string, esError = false): void {
    this.mensajeFeedback.set(msg);
    this.esErrorFeedback.set(esError);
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

  guardarUsuario(): void {
    if (this.guardandoModal()) return;
    this.errorModal.set(null);
    this.guardandoModal.set(true);

    const id = this.editandoUsuarioId();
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

  restablecerUsuario(u: UsuarioInternoDto): void {
    const aviso = u.email
      ? `Se generará una nueva contraseña para ${u.username} y se enviará a ${u.email}. ¿Continuar?`
      : `El usuario ${u.username} no tiene correo registrado. Se generará una nueva contraseña para copiar. ¿Continuar?`;
    if (!window.confirm(aviso)) return;
    this.adminService.restablecerUsuario(u.id, !!u.email).subscribe({
      next: (res) => {
        const extra = res.correoEnviado ? ` Correo enviado a ${u.email}.` : '';
        this.mostrarMensaje(`Nueva clave para ${u.username}: ${res.nuevaPassword}.${extra}`);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'Error al restablecer credenciales.', true)
    });
  }

  eliminarUsuario(u: UsuarioInternoDto): void {
    if (!window.confirm(`¿Eliminar al usuario ${u.username} (${u.rol})? Esta acción no se puede deshacer.`)) return;
    this.adminService.eliminarUsuario(u.id).subscribe({
      next: () => {
        this.cargarTodo();
        this.mostrarMensaje(`Usuario ${u.username} eliminado.`);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo eliminar el usuario.', true)
    });
  }

  abrirEditarPostulante(p: PostulanteResumenDto): void {
    const partes = p.nombreCompleto.trim().split(/\s+/);
    const nombres = partes.length > 1 ? partes.slice(0, Math.ceil(partes.length / 2)).join(' ') : p.nombreCompleto;
    const apellidos = partes.length > 1 ? partes.slice(Math.ceil(partes.length / 2)).join(' ') : '';
    this.editandoPostulanteId.set(p.id);
    this.formPostulante = {
      dni: p.dni,
      nombres,
      apellidos,
      email: p.email,
      puesto: p.puesto,
      areaTrabajo: p.areaTrabajo ?? '',
      tipoPostulante: p.tipoPostulante ?? 'Administrativo',
      fuenteReclutamiento: p.fuenteReclutamiento ?? ''
    };
    this.errorModal.set(null);
  }

  guardarPostulanteEditado(): void {
    const id = this.editandoPostulanteId();
    if (!id || this.guardandoModal()) return;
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
      fuenteReclutamiento: this.formPostulante.fuenteReclutamiento.trim() || null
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

  reenviarPostulante(p: PostulanteResumenDto): void {
    if (!window.confirm(`¿Reenviar el correo de acceso a ${p.email}?`)) return;
    this.adminService.reenviarAccesoPostulante(p.id).subscribe({
      next: (res) => {
        this.cargarTodo();
        this.mostrarMensaje(res.mensaje, !res.enviado);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo reenviar el correo.', true)
    });
  }

  restablecerPostulante(p: PostulanteResumenDto): void {
    if (!window.confirm(`¿Restablecer acceso de ${p.nombreCompleto} (DNI ${p.dni}) por 24 horas y enviar correo?`)) return;
    this.adminService.restablecerAccesoPostulante(p.id).subscribe({
      next: (res) => {
        this.cargarTodo();
        this.mostrarMensaje(`Acceso restablecido para ${p.dni}. Nueva clave: ${res.nuevaPassword}`);
      },
      error: (err) => this.mostrarMensaje(err?.error?.mensaje || 'No se pudo restablecer acceso.', true)
    });
  }

  eliminarPostulante(p: PostulanteResumenDto): void {
    if (!window.confirm(`¿Eliminar al postulante ${p.nombreCompleto} (DNI ${p.dni})?`)) return;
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
}

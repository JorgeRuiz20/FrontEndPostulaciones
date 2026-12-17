import { Component, EventEmitter, OnInit, Output, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { SesionActivaDto } from '../../core/models/models';

@Component({
  selector: 'app-sesiones-activas-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sm-backdrop fade-in" (click)="cerrar()">
      <div class="sm-window" (click)="$event.stopPropagation()" role="dialog" aria-modal="true">
        <div class="sm-header">
          <div>
            <h2>Sesiones activas</h2>
            <p class="sm-subtitle">Dispositivos y navegadores con sesión iniciada en tu cuenta</p>
          </div>
          <button type="button" class="sm-close" (click)="cerrar()" aria-label="Cerrar">✕</button>
        </div>

        <div class="sm-body">
          @if (errorMsg()) {
            <div class="sm-alert sm-alert-error">{{ errorMsg() }}</div>
          }
          @if (infoMsg()) {
            <div class="sm-alert sm-alert-ok">{{ infoMsg() }}</div>
          }

          @if (cargando()) {
            <div class="sm-loading">Cargando sesiones activas...</div>
          } @else if (sesiones().length === 0) {
            <div class="sm-empty">No se encontraron sesiones activas registradas.</div>
          } @else {
            <div class="sm-list">
              @for (s of sesiones(); track s.id) {
                <div class="sm-item" [class.sm-item-actual]="s.esActual">
                  <div class="sm-item-main">
                    <div class="sm-item-top">
                      <span class="sm-device" [title]="s.userAgent || ''">
                        {{ formatearDispositivo(s.userAgent) }}
                      </span>
                      @if (s.esActual) {
                        <span class="sm-badge-actual">Esta es tu sesión actual</span>
                      }
                    </div>
                    <div class="sm-meta">
                      <span><strong>IP:</strong> {{ s.createdByIp || 'No disponible' }}</span>
                      <span><strong>Inicio:</strong> {{ s.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                      <span><strong>Expira:</strong> {{ s.expiresAt | date:'dd/MM/yyyy HH:mm' }}</span>
                    </div>
                    @if (s.userAgent) {
                      <div class="sm-ua-raw">{{ s.userAgent }}</div>
                    }
                  </div>

                  <div class="sm-item-action">
                    <button
                      type="button"
                      class="sm-btn-row"
                      [class.sm-btn-danger]="s.esActual"
                      [disabled]="procesandoId() === s.id"
                      (click)="revocar(s)">
                      {{ procesandoId() === s.id ? 'Cerrando...' : 'Cerrar esta sesión' }}
                    </button>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <div class="sm-footer">
          <button
            type="button"
            class="sm-btn-other"
            [disabled]="cargando() || cerrandoOtras() || otrasSesionesCount() === 0"
            (click)="cerrarOtras()">
            {{ cerrandoOtras() ? 'Cerrando...' : 'Cerrar todas las demás sesiones (' + otrasSesionesCount() + ')' }}
          </button>
          <button type="button" class="btn-secondary" (click)="cerrar()">Cerrar</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .sm-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.58);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      z-index: 200;
    }
    .sm-window {
      width: 100%;
      max-width: 720px;
      max-height: 90vh;
      background: #ffffff;
      border-radius: 14px;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.22);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .sm-header {
      padding: 1.15rem 1.4rem;
      border-bottom: 1px solid var(--color-border);
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
    }
    .sm-header h2 { font-size: 1.2rem; font-weight: 800; margin: 0; color: #0f172a; }
    .sm-subtitle { font-size: 0.85rem; color: var(--color-text-muted); margin-top: 0.2rem; }
    .sm-close { background: transparent; border: none; font-size: 1.25rem; cursor: pointer; color: var(--color-text-muted); }
    .sm-body {
      padding: 1.15rem 1.4rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .sm-alert { padding: 0.7rem 0.9rem; border-radius: 8px; font-size: 0.86rem; font-weight: 600; }
    .sm-alert-error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
    .sm-alert-ok { background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; }
    .sm-loading, .sm-empty { text-align: center; padding: 2rem 1rem; color: var(--color-text-muted); font-size: 0.92rem; }
    .sm-list { display: flex; flex-direction: column; gap: 0.7rem; }
    .sm-item {
      border: 1px solid var(--color-border);
      border-radius: 10px;
      padding: 0.9rem 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      background: #f8fafc;
    }
    .sm-item-actual {
      background: #f0fdf4;
      border-color: #86efac;
    }
    .sm-item-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.35rem; }
    .sm-item-top { display: flex; align-items: center; flex-wrap: wrap; gap: 0.5rem; }
    .sm-device { font-weight: 800; font-size: 0.94rem; color: #0f172a; }
    .sm-badge-actual {
      font-size: 0.73rem;
      font-weight: 800;
      background: #16a34a;
      color: #ffffff;
      padding: 0.18rem 0.55rem;
      border-radius: 999px;
    }
    .sm-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem 1rem;
      font-size: 0.8rem;
      color: #475569;
    }
    .sm-ua-raw {
      font-size: 0.72rem;
      color: #94a3b8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sm-item-action { flex-shrink: 0; }
    .sm-btn-row {
      padding: 0.45rem 0.8rem;
      font-size: 0.8rem;
      font-weight: 700;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      cursor: pointer;
    }
    .sm-btn-row:hover:not(:disabled) { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
    .sm-btn-row.sm-btn-danger { border-color: #fecaca; color: #b91c1c; }
    .sm-btn-row:disabled { opacity: 0.5; cursor: not-allowed; }
    .sm-footer {
      padding: 0.9rem 1.4rem;
      border-top: 1px solid var(--color-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.65rem;
    }
    .sm-btn-other {
      padding: 0.58rem 1rem;
      border-radius: 8px;
      border: 1px solid #fed7aa;
      background: #fff7ed;
      color: #c2410c;
      font-weight: 700;
      font-size: 0.84rem;
      cursor: pointer;
    }
    .sm-btn-other:hover:not(:disabled) { background: #ffedd5; }
    .sm-btn-other:disabled { opacity: 0.5; cursor: not-allowed; }
    @media (max-width: 640px) {
      .sm-backdrop { padding: 0.5rem; }
      .sm-header, .sm-body, .sm-footer { padding: 0.9rem 1rem; }
      .sm-item { flex-direction: column; align-items: stretch; gap: 0.65rem; }
      .sm-btn-row { width: 100%; }
      .sm-footer { flex-direction: column-reverse; align-items: stretch; }
      .sm-footer button { width: 100%; }
    }
  `]
})
export class SesionesActivasModalComponent implements OnInit {
  private auth = inject(AuthService);
  private confirmDialog = inject(ConfirmDialogService);
  @Output() onCerrar = new EventEmitter<void>();

  sesiones = signal<SesionActivaDto[]>([]);
  cargando = signal(true);
  procesandoId = signal<string | null>(null);
  cerrandoOtras = signal(false);
  errorMsg = signal<string | null>(null);
  infoMsg = signal<string | null>(null);
  otrasSesionesCount = computed(() => this.sesiones().filter(s => !s.esActual).length);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.errorMsg.set(null);
    this.auth.obtenerSesiones().subscribe({
      next: (lista) => {
        this.sesiones.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudieron cargar las sesiones activas.');
      }
    });
  }

  async revocar(s: SesionActivaDto): Promise<void> {
    const ok = await this.confirmDialog.confirm({
      title: s.esActual ? '¿Cerrar tu sesión actual?' : '¿Cerrar esta sesión remota?',
      message: s.esActual
        ? 'Estás a punto de cerrar la sesión que estás usando ahora y volverás al login.'
        : `Se cerrará la sesión en ${this.formatearDispositivo(s.userAgent)} (IP ${s.createdByIp || 'No disponible'}).`,
      confirmText: 'Sí, cerrar sesión',
      variant: s.esActual ? 'warning' : 'danger'
    });
    if (!ok) return;

    this.procesandoId.set(s.id);
    this.errorMsg.set(null);
    this.auth.revocarSesion(s.id).subscribe({
      next: () => {
        this.procesandoId.set(null);
        if (s.esActual) {
          this.cerrar();
          this.auth.logout();
          return;
        }
        this.infoMsg.set('Sesión cerrada correctamente.');
        this.cargar();
      },
      error: (err) => {
        this.procesandoId.set(null);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudo cerrar la sesión seleccionada.');
      }
    });
  }

  async cerrarOtras(): Promise<void> {
    if (this.otrasSesionesCount() === 0 || this.cerrandoOtras()) return;
    const ok = await this.confirmDialog.confirm({
      title: '¿Cerrar todas las demás sesiones?',
      message: `Se cerrarán ${this.otrasSesionesCount()} sesión(es) en otros dispositivos/navegadores. Tu sesión actual permanecerá activa.`,
      confirmText: 'Sí, cerrar las demás',
      variant: 'warning'
    });
    if (!ok) return;

    this.cerrandoOtras.set(true);
    this.errorMsg.set(null);
    this.auth.cerrarOtrasSesiones().subscribe({
      next: () => {
        this.cerrandoOtras.set(false);
        this.infoMsg.set('Todas las demás sesiones fueron cerradas.');
        this.cargar();
      },
      error: (err) => {
        this.cerrandoOtras.set(false);
        this.errorMsg.set(err?.error?.mensaje || 'No se pudieron cerrar las demás sesiones.');
      }
    });
  }

  formatearDispositivo(ua?: string | null): string {
    if (!ua) return 'Dispositivo desconocido';
    const browser = ua.includes('Edg/')
      ? 'Microsoft Edge'
      : ua.includes('Chrome/')
        ? 'Google Chrome'
        : ua.includes('Firefox/')
          ? 'Mozilla Firefox'
          : ua.includes('Safari/') && !ua.includes('Chrome/')
            ? 'Safari'
            : 'Navegador web';
    const os = ua.includes('Android')
      ? 'Android'
      : ua.includes('iPhone') || ua.includes('iPad')
        ? 'iOS'
        : ua.includes('Windows')
          ? 'Windows'
          : ua.includes('Mac OS')
            ? 'macOS'
            : ua.includes('Linux')
              ? 'Linux'
              : 'SO desconocido';
    return `${browser} · ${os}`;
  }

  cerrar(): void {
    this.onCerrar.emit();
  }
}

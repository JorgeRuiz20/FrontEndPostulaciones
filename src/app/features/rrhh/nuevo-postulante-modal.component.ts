import { Component, EventEmitter, Output, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RRHHService } from '../../core/services/rrhh.service';
import { CatalogoService } from '../../core/services/catalogo.service';
import { PruebaCatalogoDto, CrearPostulanteRequest } from '../../core/models/models';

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
              <input type="text" [(ngModel)]="dni" name="dni" placeholder="Ej. 72839401" required maxlength="12" />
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

            <div class="form-group full-width">
              <label>Puesto al que Postula *</label>
              <input type="text" [(ngModel)]="puesto" name="puesto" placeholder="Ej. Operario de Costura Industrial" required />
            </div>

            <div class="form-group">
              <label for="area-trabajo">Área de trabajo *</label>
              <input id="area-trabajo" type="text" [(ngModel)]="areaTrabajo" name="areaTrabajo" required maxlength="150" />
            </div>
            <div class="form-group">
              <label for="fuente-reclutamiento">Fuente de reclutamiento *</label>
              <select id="fuente-reclutamiento" [(ngModel)]="fuenteReclutamiento" name="fuenteReclutamiento" required>
                <option value="">Seleccione una fuente</option>
                <option *ngFor="let fuente of fuentes" [value]="fuente">{{ fuente }}</option>
              </select>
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
  puesto = '';
  areaTrabajo = '';
  fuenteReclutamiento = '';
  fechaNacimiento = '';
  formacionAcademica = '';
  especialidad = '';
  readonly fuentes = ['Computrabajo', 'LinkedIn', 'Facebook', 'TikTok', 'Instagram', 'Agencias de empleo', 'Avisos en el mercado', 'Avisos en la fábrica'];
  tipoPostulante: 'Administrativo' | 'Operativo' | 'Personalizado' = 'Administrativo';
  enviarCorreoInmediato = true;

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
    if (!this.dni.trim() || !this.nombres.trim() || !this.apellidos.trim() || !this.email.trim() || !this.puesto.trim() || !this.areaTrabajo.trim() || !this.fuenteReclutamiento) {
      this.errorMsg.set('Por favor complete todos los campos obligatorios (*).');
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

    const req: CrearPostulanteRequest = {
      dni: this.dni,
      nombres: this.nombres,
      apellidos: this.apellidos,
      email: this.email,
      puesto: this.puesto,
      tipoPostulante: this.tipoPostulante,
      areaTrabajo: this.areaTrabajo.trim(),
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

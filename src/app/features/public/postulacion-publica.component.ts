import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SolicitudesService } from '../../core/services/solicitudes.service';
import { ValidacionDniResponse } from '../../core/models/models';
import { VACANTES_PUBLICAS } from '../../core/models/vacantes-publicas';
import { FUENTES_RECLUTAMIENTO } from '../../core/utils/fuentes-reclutamiento';

@Component({
  selector: 'app-postulacion-publica',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="postular-page fade-in">
      <div class="postular-card">
        <div class="postular-head">
          <a routerLink="/" class="back-link">&larr; Cambiar puesto</a>
          <span class="eyebrow">HIALPESA · POSTULACIÓN EN LÍNEA</span>
          <h1>Completa tus datos de postulación</h1>
          <p>
            Tu solicitud será revisada por el equipo de Recursos Humanos. Si es aprobada, recibirás
            tus credenciales de acceso al portal en tu correo electrónico.
          </p>
        </div>

        @if (enviado()) {
          <div class="success-box">
            <div class="success-icon" aria-hidden="true">✓</div>
            <h2>¡Solicitud enviada correctamente!</h2>
            <p>
              Registramos tu postulación para <strong>{{ puesto() }}</strong> ({{ areaTrabajo() }}).
              Nuestro equipo de Recursos Humanos revisará tus datos y te notificará a
              <strong>{{ email }}</strong>.
            </p>
            <div class="success-actions">
              <a routerLink="/" class="btn-primary">Volver al inicio</a>
              <a routerLink="/login" class="btn-secondary">Ya tengo credenciales</a>
            </div>
          </div>
        } @else {
          <div class="selected-role-banner">
            <div class="role-item">
              <span class="role-lbl">Perfil</span>
              <strong>{{ tipoPostulante() }}</strong>
            </div>
            <div class="role-item">
              <span class="role-lbl">Área seleccionada</span>
              <strong>{{ areaTrabajo() || 'Sin área' }}</strong>
            </div>
            <div class="role-item">
              <span class="role-lbl">Puesto</span>
              <strong>{{ puesto() || 'Sin puesto' }}</strong>
            </div>
          </div>

          @if (!areaTrabajo() || !puesto()) {
            <div class="error-banner">
              Selecciona una vacante disponible desde la portada para postular.
              <a routerLink="/" class="inline-link">Ir a elegir puesto</a>
            </div>
          }

          <form class="postular-form" (ngSubmit)="enviar()" #f="ngForm">
            <!-- Campo honeypot oculto anti-bot -->
            <input
              type="text"
              name="website"
              [(ngModel)]="website"
              tabindex="-1"
              autocomplete="off"
              class="hp-field"
              aria-hidden="true"
            />

            <div class="form-grid-2">
              <div class="form-group">
                <label for="pub-dni">DNI (8 dígitos) *</label>
                <input
                  id="pub-dni"
                  type="text"
                  name="dni"
                  [(ngModel)]="dni"
                  (ngModelChange)="onDniChange($event)"
                  (blur)="verificarDni()"
                  maxlength="8"
                  inputmode="numeric"
                  placeholder="EJ. 72345678"
                  required
                  data-no-uppercase
                />
                @if (validandoDni()) {
                  <small class="hint-neutral">Verificando DNI...</small>
                } @else if (estadoDni(); as est) {
                  <small [class]="est.permitido ? 'hint-ok' : 'hint-err'">
                    {{ est.mensaje }}
                  </small>
                }
              </div>

              <div class="form-group">
                <label for="pub-genero">Género *</label>
                <select id="pub-genero" name="genero" [(ngModel)]="genero" required>
                  <option value="">Selecciona una opción</option>
                  <option value="MASCULINO">MASCULINO</option>
                  <option value="FEMENINO">FEMENINO</option>
                </select>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label for="pub-nombres">Nombres *</label>
                <input
                  id="pub-nombres"
                  type="text"
                  name="nombres"
                  [(ngModel)]="nombres"
                  maxlength="120"
                  placeholder="EJ. JUAN CARLOS"
                  required
                />
              </div>

              <div class="form-group">
                <label for="pub-apellidos">Apellidos *</label>
                <input
                  id="pub-apellidos"
                  type="text"
                  name="apellidos"
                  [(ngModel)]="apellidos"
                  maxlength="120"
                  placeholder="EJ. PÉREZ QUISPE"
                  required
                />
              </div>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label for="pub-email">Correo electrónico *</label>
                <input
                  id="pub-email"
                  type="email"
                  name="email"
                  [(ngModel)]="email"
                  maxlength="180"
                  placeholder="nombre@correo.com"
                  required
                  data-no-uppercase
                />
                <small class="hint-neutral">Aquí te enviaremos la respuesta y tus credenciales.</small>
              </div>

              <div class="form-group">
                <label for="pub-fuente">Fuente de reclutamiento *</label>
                <select id="pub-fuente" name="fuente" [(ngModel)]="fuenteReclutamiento" required>
                  @for (src of fuentes; track src) {
                    <option [value]="src">{{ src }}</option>
                  }
                </select>
              </div>
            </div>

            @if (errorMsg()) {
              <div class="error-banner" role="alert">{{ errorMsg() }}</div>
            }

            <div class="form-note">
              Si tu solicitud es aprobada, al ingresar al portal completarás tu celular, fecha de
              nacimiento, formación académica, especialidad y currículum vitae (CV).
            </div>

            <div class="form-actions">
              <a routerLink="/" class="btn-secondary">Cancelar</a>
              <button
                type="submit"
                class="btn-primary"
                [disabled]="enviando() || !areaTrabajo() || !puesto() || (estadoDni() !== null && !estadoDni()!.permitido)"
              >
                {{ enviando() ? 'Enviando solicitud...' : 'Enviar solicitud de postulación' }}
              </button>
            </div>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .postular-page { max-width: 820px; margin: 1.5rem auto 2.5rem; padding: 0 0.5rem; }
    .postular-card {
      background: #ffffff;
      border: 1px solid #fde2d6;
      border-radius: 18px;
      padding: 2rem;
      box-shadow: 0 14px 34px rgba(15, 23, 42, 0.08);
    }
    .back-link { display: inline-block; color: #c2410c; font-weight: 700; font-size: 0.88rem; text-decoration: none; margin-bottom: 0.9rem; }
    .back-link:hover { text-decoration: underline; }
    .eyebrow { display: block; color: #F58426; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; margin-bottom: 0.3rem; }
    .postular-head h1 { font-size: 1.75rem; font-weight: 800; color: #0f172a; margin: 0 0 0.4rem; }
    .postular-head p { color: #64748b; font-size: 0.94rem; line-height: 1.5; margin: 0 0 1.35rem; }

    .selected-role-banner {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;
      background: linear-gradient(105deg, #fff7ed 0%, #fffaf5 100%);
      border: 1px solid #fed7aa;
      border-radius: 12px;
      padding: 0.95rem 1.1rem;
      margin-bottom: 1.35rem;
    }
    .role-item { display: flex; flex-direction: column; gap: 0.15rem; min-width: 0; }
    .role-lbl { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #c2410c; }
    .role-item strong { color: #1e293b; font-size: 0.92rem; overflow-wrap: anywhere; }

    .postular-form { display: flex; flex-direction: column; gap: 1rem; }
    .hp-field { position: absolute; left: -9999px; opacity: 0; pointer-events: none; }
    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.32rem; }
    .form-group label { font-size: 0.84rem; font-weight: 700; color: #334155; }
    .form-group input, .form-group select {
      padding: 0.68rem 0.85rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.92rem;
      background: #fff;
      color: #0f172a;
    }
    .form-group input:focus, .form-group select:focus { border-color: #F58426; outline: 2px solid #fed7aa; }
    .hint-neutral { font-size: 0.76rem; color: #64748b; }
    .hint-ok { font-size: 0.78rem; color: #15803d; font-weight: 600; }
    .hint-err { font-size: 0.78rem; color: #b91c1c; font-weight: 600; }

    .form-note {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 0.75rem 1rem;
      font-size: 0.83rem;
      color: #475569;
    }
    .error-banner {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      font-size: 0.86rem;
      font-weight: 600;
      margin-bottom: 0.5rem;
    }
    .inline-link { color: #b91c1c; font-weight: 800; margin-left: 0.35rem; }
    .form-actions { display: flex; justify-content: flex-end; gap: 0.75rem; flex-wrap: wrap; padding-top: 0.5rem; }

    .success-box { text-align: center; padding: 1.5rem 0.75rem; }
    .success-icon {
      width: 60px; height: 60px; border-radius: 50%; margin: 0 auto 1rem;
      background: #dcfce7; color: #166534; font-size: 2rem; font-weight: 900;
      display: grid; place-items: center;
    }
    .success-box h2 { font-size: 1.45rem; font-weight: 800; color: #0f172a; margin-bottom: 0.5rem; }
    .success-box p { color: #475569; max-width: 520px; margin: 0 auto 1.5rem; line-height: 1.6; }
    .success-actions { display: flex; justify-content: center; gap: 0.75rem; flex-wrap: wrap; }

    @media (max-width: 640px) {
      .postular-card { padding: 1.25rem; }
      .selected-role-banner, .form-grid-2 { grid-template-columns: 1fr; }
      .form-actions { flex-direction: column-reverse; }
      .form-actions button, .form-actions a { width: 100%; justify-content: center; text-align: center; }
    }
  `]
})
export class PostulacionPublicaComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private solicitudesService = inject(SolicitudesService);

  readonly fuentes = FUENTES_RECLUTAMIENTO;

  tipoPostulante = signal<'Administrativo' | 'Operativo'>('Administrativo');
  areaTrabajo = signal('');
  puesto = signal('');

  dni = '';
  nombres = '';
  apellidos = '';
  genero = '';
  email = '';
  fuenteReclutamiento = 'Portal web Hialpesa';
  website = '';

  validandoDni = signal(false);
  estadoDni = signal<ValidacionDniResponse | null>(null);
  enviando = signal(false);
  enviado = signal(false);
  errorMsg = signal<string | null>(null);

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const id = (params.get('vacante') ?? '').trim();
      const perfil = (params.get('perfil') ?? '').trim().toLocaleUpperCase('es');
      const area = (params.get('area') ?? '').trim().toLocaleUpperCase('es');
      const puesto = (params.get('puesto') ?? '').trim().toLocaleUpperCase('es');
      const vacante = VACANTES_PUBLICAS.find(v => id ? v.id === id : v.perfil.toLocaleUpperCase('es') === perfil && v.area.toLocaleUpperCase('es') === area && v.puesto.toLocaleUpperCase('es') === puesto);
      this.tipoPostulante.set(vacante?.perfil ?? 'Administrativo');
      this.areaTrabajo.set(vacante?.area.toLocaleUpperCase('es') ?? '');
      this.puesto.set(vacante?.puesto.toLocaleUpperCase('es') ?? '');
    });
  }

  onDniChange(val: string): void {
    const soloDigitos = (val ?? '').replace(/\D/g, '').slice(0, 8);
    this.dni = soloDigitos;
    this.estadoDni.set(null);
    if (soloDigitos.length === 8) {
      this.verificarDni();
    }
  }

  verificarDni(): void {
    const limpio = this.dni.trim();
    if (!limpio) {
      this.estadoDni.set(null);
      return;
    }
    if (!/^\d{8}$/.test(limpio)) {
      this.estadoDni.set({
        permitido: false,
        codigo: 'INVALIDO',
        mensaje: 'El DNI debe tener exactamente 8 dígitos numéricos.'
      });
      return;
    }
    this.validandoDni.set(true);
    this.solicitudesService.validarDni(limpio).subscribe({
      next: res => {
        this.estadoDni.set(res);
        this.validandoDni.set(false);
      },
      error: () => {
        this.validandoDni.set(false);
      }
    });
  }

  enviar(): void {
    this.errorMsg.set(null);
    if (!/^\d{8}$/.test(this.dni.trim())) {
      this.errorMsg.set('Ingresa un DNI válido de 8 dígitos.');
      return;
    }
    if (!this.nombres.trim() || !this.apellidos.trim() || !this.genero || !this.email.trim()) {
      this.errorMsg.set('Completa todos los campos obligatorios.');
      return;
    }
    if (this.estadoDni() && !this.estadoDni()!.permitido) {
      this.errorMsg.set(this.estadoDni()!.mensaje);
      return;
    }

    this.enviando.set(true);
    this.solicitudesService.enviarSolicitudPublica({
      dni: this.dni.trim(),
      nombres: this.nombres.trim().toUpperCase(),
      apellidos: this.apellidos.trim().toUpperCase(),
      email: this.email.trim().toLowerCase(),
      genero: this.genero.trim().toUpperCase(),
      tipoPostulante: this.tipoPostulante(),
      areaTrabajo: this.areaTrabajo(),
      puesto: this.puesto(),
      fuenteReclutamiento: this.fuenteReclutamiento,
      website: this.website
    }).subscribe({
      next: () => {
        this.enviando.set(false);
        this.enviado.set(true);
      },
      error: err => {
        this.enviando.set(false);
        this.errorMsg.set(err?.error?.mensaje || err?.error?.error || 'No se pudo enviar tu solicitud. Intenta nuevamente.');
      }
    });
  }
}

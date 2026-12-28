import { Component, Input, Output, EventEmitter, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DetallePostulanteDto, DetalleEvaluacionPostulanteDto, PruebaCatalogoDto } from '../../core/models/models';
import { CatalogoService } from '../../core/services/catalogo.service';
import { RRHHService } from '../../core/services/rrhh.service';
import { ReportePostulantePdfService } from '../../core/services/reporte-postulante-pdf.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { HoraPeruPipe } from '../../core/pipes/hora-peru.pipe';

@Component({
  selector: 'app-detalle-postulante-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, HoraPeruPipe],
  template: `
    <div class="modal-backdrop fade-in">
      <div class="modal-window">
        
        <div class="modal-header">
          <div class="exp-header-title">
            <span class="exp-brand"><img src="assets/logo-hialpesa.png" alt="Hialpesa"></span>
            <h2>Expediente del Postulante</h2>
          </div>
          <button type="button" class="btn-close" aria-label="Cerrar expediente" (click)="cerrar()">✕</button>
        </div>

        <div class="modal-body">

          <section class="asignar-card" [class.asignar-card-expanded]="mostrandoAsignacion()">
            <div class="asignar-top-bar">
              <div class="identidad-postulante">
                <strong>{{ postulante.nombres }} {{ postulante.apellidos }}</strong>
                <span>DNI: {{ postulante.dni }} &nbsp; | &nbsp; {{ postulante.puesto }}</span>
              </div>
              <button type="button" class="btn-secondary" (click)="abrirAsignacion()" [disabled]="cargandoCatalogo()">
                {{ mostrandoAsignacion() ? 'Ocultar asignación' : '+ Añadir pruebas' }}
              </button>
            </div>
            <div *ngIf="mostrandoAsignacion()" class="asignar-panel">
              <p>Seleccione las pruebas adicionales. Las pruebas ya asignadas no se repiten.</p>
              <p *ngIf="postulante.accesoBloqueado">El acceso anterior está bloqueado. Para que el postulante pueda ingresar, restablécelo desde la lista de RR. HH. después de asignar.</p>
              <p *ngIf="pruebasDisponibles.length === 0 && !cargandoCatalogo()">No hay pruebas adicionales disponibles.</p>
              <div *ngFor="let prueba of pruebasDisponibles" class="asignar-fila">
                <label><input type="checkbox" [(ngModel)]="prueba.seleccionada" [disabled]="asignando()" /> {{ prueba.titulo }}</label>
                <label *ngIf="prueba.seleccionada">Minutos <input type="number" min="1" max="120" [(ngModel)]="prueba.minutos" [disabled]="asignando()" /></label>
              </div>
              <p *ngIf="mensajeAsignacion()" role="status">{{ mensajeAsignacion() }}</p>
              <button type="button" class="btn-primary" (click)="asignarPruebas()" [disabled]="asignando() || !haySeleccion()">{{ asignando() ? 'Asignando...' : 'Guardar pruebas seleccionadas' }}</button>
            </div>
          </section>

          <!-- Metadatos generales -->
          <div class="postulante-meta-card">
            <div class="meta-item meta-principal meta-tipo"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M3 21v-2c0-4 4-6 9-6s9 2 9 6v2z"/></svg><span class="meta-label">Tipo de postulante</span><span class="meta-val">{{ postulante.tipoPostulante || 'No registrado' }}</span></div>
            <div class="meta-item meta-principal meta-area"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6a2 2 0 0 1 2 2v1h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3V5a2 2 0 0 1 2-2zm0 3h6V5H9z"/></svg><span class="meta-label">{{ postulante.modalidad === 'CambioPuesto' ? 'Área actual' : 'Área de trabajo' }}</span><span class="meta-val">{{ postulante.areaTrabajo || 'No registrada' }}</span></div>
            <div class="meta-item meta-principal meta-fecha"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 9v11h14V9zM7 11h3v3H7zm5 0h3v3h-3zm-5 5h3v2H7zm5 0h3v2h-3z"/></svg><span class="meta-label">Fecha de envío de acceso</span><span class="meta-val">{{ postulante.fechaEnvioCorreo ? (postulante.fechaEnvioCorreo | horaPeru) : 'No enviado' }}</span></div>
            <div class="meta-item meta-principal meta-correo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm0 2 9 6 9-6H3zm18 10V9l-9 6-9-6v8z"/></svg><span class="meta-label">Correo electrónico</span><span class="meta-val">{{ postulante.email }}</span></div>
          </div>
          <details class="datos-expandibles">
            <summary>Datos personales y del proceso</summary>
            <div class="postulante-meta-card meta-adicional">
            <div class="meta-item" *ngIf="postulante.codigoTrabajador"><span class="meta-label">Código de Trabajador:</span><span class="meta-val">{{ postulante.codigoTrabajador }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad === 'CambioPuesto'"><span class="meta-label">Motivo:</span><span class="meta-val">{{ postulante.motivoCambio || 'Cambio de Puesto' }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad === 'CambioPuesto'"><span class="meta-label">Cargo / Puesto actual:</span><span class="meta-val">{{ postulante.puesto || 'No registrado' }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad === 'CambioPuesto'"><span class="meta-label">Nueva área a la que postula:</span><span class="meta-val">{{ postulante.areaDestino || 'No registrada' }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad === 'CambioPuesto'"><span class="meta-label">Nuevo puesto al que postula:</span><span class="meta-val">{{ postulante.puestoDestino || 'No registrado' }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad !== 'CambioPuesto'"><span class="meta-label">Fuente de reclutamiento:</span><span class="meta-val">{{ postulante.fuenteReclutamiento || 'No registrada' }}</span></div>
            <div class="meta-item">
              <span class="meta-label">Proceso:</span>
              <span class="meta-val">{{ postulante.procesoId }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Currículum Vitae:</span>
              <span class="meta-val">{{ postulante.tieneCv ? (postulante.nombreArchivoCv || 'Adjuntado') : 'No adjuntado' }}</span>
            </div>
            </div>
            <div class="datos-personales">
              <div><span>Fecha de nacimiento</span><strong>{{ postulante.fechaNacimiento ? (postulante.fechaNacimiento | slice:0:10 | date:'dd/MM/yyyy':'UTC') : 'No registrada' }}</strong></div>
              <div><span>Género</span><strong>{{ postulante.genero || 'No registrado' }}</strong></div>
              <div><span>Celular</span><strong>{{ postulante.celular || 'No registrado' }}</strong></div>
              <div><span>Formación académica</span><strong>{{ postulante.formacionAcademica || 'No registrada' }}</strong></div>
              <div><span>Especialidad</span><strong>{{ postulante.especialidad || 'No registrada' }}</strong></div>
            </div>
          </details>

          <!-- Franja de Resumen Global y Comparativo -->
          <details class="avance-expandible" *ngIf="postulante.evaluaciones.length > 0"><summary>Ver avance y tiempo del proceso</summary><div class="expediente-overview-bar">
            <div class="ov-stats">
              <div class="ov-kpi">
                <span class="ov-lbl">Avance del proceso</span>
                <div class="ov-val">{{ getResumenGlobal().completadas }} / {{ getResumenGlobal().total }} pruebas</div>
                <div class="ov-track">
                  <div class="ov-fill fill-ok" [style.width.%]="getResumenGlobal().pctAvance"></div>
                </div>
              </div>
              <div class="ov-kpi">
                <span class="ov-lbl">Tiempo total utilizado</span>
                <div class="ov-val">{{ formatMin(getResumenGlobal().minUsados) }} / {{ getResumenGlobal().minAsignados }} min</div>
                <div class="ov-track">
                  <div class="ov-fill fill-orange" [style.width.%]="getResumenGlobal().pctTiempo"></div>
                </div>
              </div>
            </div>
          </div></details>

          <!-- Mini-Dashboard de Resultados por Prueba con gráficos (clic para ver resultado directo) -->
          <div class="pruebas-heading"><strong>✓ &nbsp; Pruebas aplicadas</strong><span>{{ getResumenGlobal().completadas }} de {{ getResumenGlobal().total }} completadas</span></div>
          <div class="eval-mini-grid">
            <button
              *ngFor="let ev of postulante.evaluaciones; let idx = index"
              type="button"
              class="eval-mini-card"
              [class.active]="evaluacionActiva()?.id === ev.id"
              [ngClass]="'tone-' + getMiniResumen(ev).tone"
              (click)="seleccionarEvaluacion(ev)">
              <div class="mini-card-top">
                <span class="mini-card-order">{{ idx + 1 }}</span>
              </div>
              <span class="prueba-icono" aria-hidden="true" [ngSwitch]="ev.tipoPrueba">
                <svg *ngSwitchCase="'DISC'" viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M3 21v-2c0-4 4-6 9-6s9 2 9 6v2z"/></svg>
                <svg *ngSwitchCase="'InstruccionesComplejas'" viewBox="0 0 24 24"><path d="M5 2h10l4 4v16H5zm9 1v5h4zM8 11v2h8v-2zm0 4v2h8v-2z"/></svg>
                <svg *ngSwitchCase="'DominosTIG'" viewBox="0 0 24 24"><path d="M9 2h6v3a3 3 0 1 1 3 3h3v6h-3a3 3 0 1 1-3 3v4H9v-4a3 3 0 1 1-3-3H3V8h3a3 3 0 1 1 3-3z"/></svg>
                <svg *ngSwitchCase="'AnalogiasWAIS'" viewBox="0 0 24 24"><path d="M3 14h4v7H3zm7-4h4v11h-4zm7-4h4v15h-4zM3 11l6-4 4 2 6-5h-3V2h6v6h-2V5l-7 6-4-2-5 4z"/></svg>
                <svg *ngSwitchCase="'ComprensionWAIS'" viewBox="0 0 24 24"><path d="M12 21S2 15 2 8.5C2 3 8 2 12 6c4-4 10-3 10 2.5C22 15 12 21 12 21z"/></svg>
                <svg *ngSwitchDefault viewBox="0 0 24 24"><path d="M3 17.5V21h3.5L18 9.5 14.5 6zM20.7 6.8a1 1 0 0 0 0-1.4l-2.1-2.1a1 1 0 0 0-1.4 0l-1.6 1.6 3.5 3.5z"/></svg>
              </span>
              <div class="mini-card-title">{{ ev.tituloPrueba }}</div>
              <div class="mini-card-result">{{ getMiniResumen(ev).valor }}</div>
              <span class="tab-badge" [class.badge-ok]="ev.estado === 'Completado'">{{ ev.estado }}</span>
            </button>
          </div>

          <div class="evaluaciones-navegacion" *ngIf="postulante.evaluaciones.length > 1">
            <button type="button" class="btn-secondary" (click)="cambiarEvaluacion(-1)" [disabled]="indiceEvaluacion() <= 0">← Prueba anterior</button>
            <span class="nav-counter" aria-live="polite">Prueba {{ indiceEvaluacion() + 1 }} de {{ postulante.evaluaciones.length }}</span>
            <button type="button" class="btn-secondary" (click)="cambiarEvaluacion(1)" [disabled]="indiceEvaluacion() >= postulante.evaluaciones.length - 1">Prueba siguiente →</button>
          </div>

          <!-- Detalle de la Evaluación Seleccionada -->
          <div class="eval-detail-view" *ngIf="evaluacionActiva()">
            
            <div class="eval-summary-header">
              <div class="stat-box">
                <svg class="stat-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18M7 14h2m3 0h2m3 0h1M7 18h2m3 0h2m3 0h1"/></svg>
                <span class="stat-label">Estado:</span>
                <span class="stat-val font-bold">{{ evaluacionActiva()?.estado }}</span>
              </div>
              <div class="stat-box">
                <svg class="stat-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/></svg>
                <span class="stat-label">Duración Configurada:</span>
                <span class="stat-val">{{ evaluacionActiva()?.minutosDuracion }} min</span>
              </div>
              <div class="stat-box">
                <svg class="stat-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h14M5 22h14M7 2v4c0 3 2 4 5 6-3 2-5 3-5 6v4M17 2v4c0 3-2 4-5 6 3 2 5 3 5 6v4M8 19h8"/></svg>
                <span class="stat-label">Tiempo Utilizado:</span>
                <span class="stat-val">{{ evaluacionActiva()?.minutosUtilizados }} min</span>
              </div>
              <div class="stat-box">
                <svg class="stat-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 20 5v6c0 5-3 8-8 11-5-3-8-6-8-11V5z" fill="currentColor" stroke="currentColor"/><path d="m8 12 3 3 5-6" stroke="#fff"/></svg>
                <span class="stat-label">Condición de Cierre:</span>
                <span class="stat-val">{{ evaluacionActiva()?.condicionCierre || '-' }}</span>
              </div>
              <div class="stat-box">
                <svg class="stat-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V2m1 2h8l5 4-5 4H6"/></svg>
                <span class="stat-label">Inicio / Fin:</span>
                <span class="stat-val font-sm">
                  {{ evaluacionActiva()?.fechaInicio ? (evaluacionActiva()?.fechaInicio | horaPeru) : '-' }} al
                  {{ evaluacionActiva()?.fechaFin ? (evaluacionActiva()?.fechaFin | horaPeru) : '-' }}
                </span>
              </div>
            </div>

            <!-- Reenviar esta prueba (nuevo intento en el mismo expediente) -->
            <div class="reenviar-prueba-bar" *ngIf="evaluacionActiva() as evAct">
              <div class="reenviar-bar-top">
                <button
                  *ngIf="puedeReenviarPrueba(evAct)"
                  type="button"
                  class="btn-reenviar-prueba"
                  (click)="abrirReenvioPrueba(evAct)">
                  {{ mostrandoReenvio() ? 'Cancelar reenvío' : '↻ Reenviar esta prueba' }}
                </button>
                <span *ngIf="evAct.estado === 'Completado' && !puedeReenviarPrueba(evAct)" class="reenvio-hint">
                  Ya existe un intento pendiente o en curso de esta prueba en este expediente.
                </span>
                <span *ngIf="mensajeReenvio()" class="reenvio-msg" [class.reenvio-err]="errorReenvio()" role="status">
                  {{ mensajeReenvio() }}
                </span>
              </div>

              <div *ngIf="mostrandoReenvio() && puedeReenviarPrueba(evAct)" class="reenviar-panel">
                <p class="reenviar-desc">
                  Se reiniciará <strong>{{ evAct.tituloPrueba }}</strong> en este mismo expediente (<strong>se sobrescribirá su resultado anterior</strong>, sin crear otra prueba aparte).
                  Los datos personales, CV y demás pruebas permanecerán intactos.
                </p>
                <p *ngIf="postulante.accesoBloqueado" class="reenviar-warn">
                  El acceso está bloqueado. Si deseas enviar el correo, primero restablece el acceso desde la lista de RR. HH.
                </p>
                <div class="reenviar-controls">
                  <label class="reenviar-field">
                    Duración (min):
                    <input type="number" min="1" max="120" [(ngModel)]="reenvioMinutos" [disabled]="reenviando()" />
                  </label>
                  <label class="reenviar-chk">
                    <input type="checkbox" [(ngModel)]="reenvioEnviarCorreo" [disabled]="reenviando()" />
                    <span>Enviar correo de acceso con nueva contraseña (renueva plazo de 24 h)</span>
                  </label>
                  <button type="button" class="btn-primary" (click)="confirmarReenvioPrueba(evAct)" [disabled]="reenviando()">
                    {{ reenviando() ? 'Reenviando...' : 'Confirmar reenvío' }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Desglose de respuestas según la prueba -->
            <div class="respuestas-content-card">
              
              <!-- 1. Si aún no ha respondido -->
              <div *ngIf="!evaluacionActiva()?.respuestasJson && !evaluacionActiva()?.analisisDisc && !evaluacionActiva()?.analisisInstrucciones" class="empty-answers">
                <p>El postulante aún no ha registrado respuestas para esta prueba.</p>
              </div>

              <!-- 2. Si es WARTEGG (Galería de dibujos) -->
              <div *ngIf="evaluacionActiva()?.tipoPrueba === 'Wartegg' && evaluacionActiva()?.respuestasJson" class="wartegg-report">
                <h4>Dibujos del Test de Wartegg:</h4>
                <div class="wartegg-gallery">
                  <div *ngFor="let cuadro of [1,2,3,4,5,6,7,8]" class="draw-item">
                    <span class="draw-num">Cuadro {{ cuadro }} (Orden: {{ getWarteggData()?.ordenes?.[cuadro] || '-' }})</span>
                    <div class="draw-img-frame">
                      <img 
                        *ngIf="getWarteggData()?.dibujosBase64?.[cuadro]" 
                        [src]="getWarteggData().dibujosBase64[cuadro]" 
                        alt="Dibujo Wartegg {{ cuadro }}" 
                      />
                      <span *ngIf="!getWarteggData()?.dibujosBase64?.[cuadro]" class="no-draw">Sin trazo</span>
                    </div>
                    <span class="draw-title">"{{ getWarteggData()?.titulos?.[cuadro] || 'Sin título' }}"</span>
                  </div>
                </div>

                <div class="wartegg-answers-summary">
                  <h5>Preferencias declaradas:</h5>
                  <p><strong>Más le gustó:</strong> {{ getWarteggData()?.masGusto || '-' }}</p>
                  <p><strong>Menos le gustó:</strong> {{ getWarteggData()?.menosGusto || '-' }}</p>
                  <p><strong>Más fácil:</strong> {{ getWarteggData()?.masFacil || '-' }}</p>
                  <p><strong>Más difícil:</strong> {{ getWarteggData()?.masDificil || '-' }}</p>
                </div>
              </div>

              <!-- 3. Si es DISC -->
              <div *ngIf="evaluacionActiva()?.tipoPrueba === 'DISC' && (evaluacionActiva()?.respuestasJson || evaluacionActiva()?.analisisDisc)" class="disc-report">
                <ng-container *ngIf="evaluacionActiva()?.analisisDisc as disc; else discFallback">
                  <!-- Banner de resultado y validación -->
                  <div class="criterio-banner" [class.banner-warn]="disc.requiereValidacion" [class.banner-ok]="!disc.requiereValidacion">
                    <div class="banner-top">
                      <span class="banner-eyebrow">Evaluación Automática Validada — Plantilla Test DISC (28 grupos)</span>
                      <span class="badge-validacion" [class.badge-warn]="disc.requiereValidacion">
                        {{ disc.requiereValidacion ? '⚠ Requiere revisión' : '✓ Criterios verificados' }}
                      </span>
                    </div>
                    <div class="banner-main-row">
                      <strong class="banner-title">
                        {{ disc.validoParaPerfil ? ('Patrón del ' + disc.patronClasico) : 'Perfil no determinado (respuestas incompletas)' }}
                      </strong>
                      <span *ngIf="disc.codigoSegmento" class="codigo-pill">Código: {{ disc.codigoSegmento }}</span>
                    </div>
                    <p class="banner-sub">{{ disc.mensajeValidacion }}</p>
                  </div>

                  <!-- Ficha descriptiva oficial del patrón -->
                  <div *ngIf="disc.fichaPerfil as ficha" class="disc-ficha-card">
                    <h4>Referencia Descriptiva del Patrón: {{ ficha.nombre }}</h4>
                    <div class="ficha-grid">
                      <div><strong>Emociones:</strong> {{ ficha.emociones }}</div>
                      <div><strong>Meta:</strong> {{ ficha.meta }}</div>
                      <div><strong>Juzga a los demás por:</strong> {{ ficha.juzgaALosDemasPor }}</div>
                      <div><strong>Influye mediante:</strong> {{ ficha.influyeMediante }}</div>
                      <div><strong>Valor para la organización:</strong> {{ ficha.valorOrganizacion }}</div>
                      <div><strong>Abusa de:</strong> {{ ficha.abusaDe }}</div>
                      <div><strong>Bajo presión:</strong> {{ ficha.bajoPresion }}</div>
                      <div><strong>Teme:</strong> {{ ficha.teme }}</div>
                      <div class="ficha-full"><strong>Sería más eficaz si:</strong> {{ ficha.seriaMasEficazSi }}</div>
                    </div>
                    <div *ngIf="ficha.observaciones.length" class="ficha-obs">
                      <strong>Observaciones de la plantilla:</strong>
                      <p *ngFor="let obs of ficha.observaciones">{{ obs }}</p>
                    </div>
                  </div>

                  <div class="detail-hint-bar">
                    Resultado directo en pantalla. Para ver la trazabilidad completa de los 28 grupos, descarga el <strong>Informe Excel</strong> o el <strong>PDF de evaluaciones</strong>.
                  </div>
                </ng-container>

                <ng-template #discFallback>
                  <div class="empty-answers">
                    <p>El resultado automático de DISC estará disponible al descargar el PDF o Excel.</p>
                  </div>
                </ng-template>
              </div>

              <!-- 4. Si es Dominós TIG-2 -->
              <div *ngIf="evaluacionActiva()?.tipoPrueba === 'DominosTIG' && evaluacionActiva()?.respuestasJson" class="dominos-report">
                <div *ngIf="evaluacionActiva()?.analisisDominos as analisis"
                     class="criterio-banner"
                     [ngClass]="analisis.aciertos >= 9 ? 'banner-ok' : (analisis.aciertos >= 5 ? 'banner-warn' : 'banner-err')">
                  <div class="banner-top">
                    <span class="banner-eyebrow">Evaluación Automática Validada — Dominós TIG-2 (Baremo 50 ítems)</span>
                    <span class="badge-validacion"
                          [ngClass]="analisis.aciertos >= 9 ? '' : (analisis.aciertos >= 5 ? 'badge-warn' : 'badge-err')">
                      {{ analisis.rangoCategorico || '-' }}
                    </span>
                  </div>
                  <div class="ic-kpi-grid">
                    <div class="ic-kpi">
                      <span class="kpi-lbl">Puntaje Total</span>
                      <strong class="kpi-num">{{ analisis.aciertos }} {{ analisis.aciertos === 1 ? 'punto' : 'puntos' }}</strong>
                      <small>Sobre 50 ejercicios</small>
                    </div>
                    <div class="ic-kpi">
                      <span class="kpi-lbl">Rango Categórico</span>
                      <strong class="kpi-num" style="font-size:1.05rem">{{ analisis.rangoCategorico || '-' }}</strong>
                      <small>Baremo TIG-2</small>
                    </div>
                    <div class="ic-kpi">
                      <span class="kpi-lbl">Correctos / Incorrectos</span>
                      <strong class="kpi-num">{{ analisis.aciertos }} / {{ analisis.incorrectos }}</strong>
                      <small>Aciertos vs Errores</small>
                    </div>
                    <div class="ic-kpi">
                      <span class="kpi-lbl">Sin responder</span>
                      <strong class="kpi-num">{{ analisis.incompletos }}</strong>
                      <small>Ítems en blanco</small>
                    </div>
                  </div>
                </div>

                <div class="detail-hint-bar">
                  Resultado directo en pantalla. Para ver el detalle ficha por ficha de los 50 ejercicios, descarga el <strong>Informe Excel</strong> o el <strong>PDF de evaluaciones</strong>.
                </div>
              </div>

              <!-- 5. Si es WAIS Analogías o Comprensión -->
              <div *ngIf="(evaluacionActiva()?.tipoPrueba === 'AnalogiasWAIS' || evaluacionActiva()?.tipoPrueba === 'ComprensionWAIS') && (evaluacionActiva()?.respuestasJson || evaluacionActiva()?.analisisWais)" class="text-report">
                <ng-container *ngIf="evaluacionActiva()?.analisisWais as wais; else waisLegacy">
                  <div class="criterio-banner banner-ok">
                    <div class="banner-top">
                      <span class="banner-eyebrow">Evaluación Automática Validada — {{ wais.subtest }} ({{ wais.baremoEdad }})</span>
                      <span class="badge-validacion">{{ wais.categoria }}</span>
                    </div>
                    <div class="ic-kpi-grid">
                      <div class="ic-kpi">
                        <span class="kpi-lbl">Puntaje Directo</span>
                        <strong class="kpi-num">{{ wais.puntajeDirecto }} / {{ wais.puntajeDirectoMaximo }}</strong>
                        <small>Máximo 36 pts (18 × 2)</small>
                      </div>
                      <div class="ic-kpi">
                        <span class="kpi-lbl">Puntaje Escalar</span>
                        <strong class="kpi-num">{{ wais.puntajeEscalar }}</strong>
                        <small>Escala Tabla A.1 (1–19)</small>
                      </div>
                      <div class="ic-kpi">
                        <span class="kpi-lbl">Ítems Respondidos</span>
                        <strong class="kpi-num">{{ wais.itemsRespondidos }} / {{ wais.totalItems }}</strong>
                        <small>Opción múltiple (0 / 1 / 2 pts)</small>
                      </div>
                      <div class="ic-kpi">
                        <span class="kpi-lbl">Categoría</span>
                        <strong class="kpi-num" style="font-size:1rem">{{ wais.categoria }}</strong>
                        <small>Según puntaje escalar</small>
                      </div>
                    </div>
                    <p *ngIf="wais.descripcion" class="banner-sub"><strong>Interpretación:</strong> {{ wais.descripcion }}</p>
                  </div>
                  <div class="detail-hint-bar">
                    Resultado directo en pantalla. Para ver las respuestas ítem por ítem, descarga el <strong>Informe Excel</strong> o el <strong>PDF de evaluaciones</strong>.
                  </div>
                </ng-container>
                <ng-template #waisLegacy>
                  <div class="info-note">
                    <strong>Estado de completitud:</strong> {{ getTextRespondidasCount() }} preguntas respondidas.
                  </div>
                </ng-template>
              </div>

              <!-- 6. Si es Instrucciones Complejas (I.C.) -->
              <div *ngIf="evaluacionActiva()?.tipoPrueba === 'InstruccionesComplejas' && (evaluacionActiva()?.respuestasJson || evaluacionActiva()?.analisisInstrucciones)" class="ic-report">
                <ng-container *ngIf="evaluacionActiva()?.analisisInstrucciones as ic">
                  <!-- Banner KPI oficial -->
                  <div class="criterio-banner" [class.banner-ok]="ic.categoria === 'Adecuado'" [class.banner-warn]="ic.categoria === 'Regular'" [class.banner-err]="ic.categoria.startsWith('Inferior')">
                    <div class="banner-top">
                      <span class="banner-eyebrow">Evaluación Automática Validada — Test Instrucciones Complejas (Dr. Mariano Yela)</span>
                      <span class="badge-validacion" [class.badge-warn]="ic.categoria === 'Regular'" [class.badge-err]="ic.categoria.startsWith('Inferior')">
                        Categoría: {{ ic.categoria }}
                      </span>
                    </div>
                    <div class="ic-kpi-grid">
                      <div class="ic-kpi">
                        <span class="kpi-lbl">Puntaje Bruto (E + O)</span>
                        <strong class="kpi-num">{{ ic.puntajeBruto }}</strong>
                        <small>Mejor puntaje = 0</small>
                      </div>
                      <div class="ic-kpi">
                        <span class="kpi-lbl">Aciertos (X correctas)</span>
                        <strong class="kpi-num">{{ ic.aciertos }} / {{ ic.totalEsperadas }}</strong>
                        <small>Marcas hechas: {{ ic.marcasRealizadas }}</small>
                      </div>
                      <div class="ic-kpi">
                        <span class="kpi-lbl">Errores</span>
                        <strong class="kpi-num text-err">{{ ic.errores }}</strong>
                        <small>Marcó de más</small>
                      </div>
                      <div class="ic-kpi">
                        <span class="kpi-lbl">Omisiones</span>
                        <strong class="kpi-num text-warn">{{ ic.omisiones }}</strong>
                        <small>Faltó marcar X</small>
                      </div>
                      <div class="ic-kpi">
                        <span class="kpi-lbl">P.S. Universitarios</span>
                        <strong class="kpi-num">{{ ic.percentilUniversitarios }}</strong>
                        <small>Baremo oficial pág. 4</small>
                      </div>
                      <div class="ic-kpi">
                        <span class="kpi-lbl">P.S. Escuela Media</span>
                        <strong class="kpi-num">{{ ic.percentilEscuelaMedia }}</strong>
                        <small>Baremo oficial pág. 4</small>
                      </div>
                    </div>
                    <p class="banner-sub"><strong>Referencia de baremo:</strong> {{ ic.interpretacionBaremo }}</p>
                  </div>

                  <div class="detail-hint-bar">
                    Resultado directo en pantalla. Para ver la comprobación fila por fila (25 registros × 3 columnas), descarga el <strong>Informe Excel</strong> o el <strong>PDF de evaluaciones</strong>.
                  </div>
                </ng-container>
              </div>

            </div>

          </div>

        </div>

        <div class="modal-footer">
          <span *ngIf="errorPdf()" role="alert" class="pdf-error">{{ errorPdf() }}</span>
          <button *ngIf="postulante.tieneCv" type="button" class="btn-secondary download-btn cv-btn" [disabled]="descargandoCv()" (click)="descargarCv()">
            <span class="download-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6M9 15h6M9 18h4"/></svg></span>
            <span>{{ descargandoCv() ? 'Descargando CV...' : 'Descargar CV' }}</span>
          </button>
          <button type="button" class="btn-secondary download-btn excel-btn" (click)="descargarInformeExcel()">
            <span class="download-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5zM15 3v5h4M11 11l4 6m0-6-4 6"/></svg></span>
            <span>Descargar informe Excel</span>
          </button>
          <button type="button" class="btn-secondary download-btn pdf-btn" [disabled]="generandoPdf()" (click)="descargarPdf()">
            <span class="download-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h8l4 4v7M14 3v5h4M12 12v8m-3-3 3 3 3-3M5 21h14"/></svg></span>
            <span>{{ generandoPdf() ? 'Generando PDF...' : 'Descargar PDF de evaluaciones' }}</span>
          </button>
          <button type="button" class="btn-primary" (click)="cerrar()">Cerrar</button>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .download-btn { display: inline-flex; align-items: center; justify-content: center; gap: .65rem; min-height: 46px; border-radius: 9px; transition: background .16s ease, border-color .16s ease, transform .16s ease; }
    .download-btn:not(:disabled):hover { transform: translateY(-1px); background: #f8fafc; border-color: #aebed2; }
    .download-btn:focus-visible { outline: 3px solid #8ab4f8; outline-offset: 2px; }
    .download-icon { width: 30px; height: 30px; flex: 0 0 30px; display: grid; place-items: center; border-radius: 7px; background: #edf3fb; color: #28588a; }
    .download-icon svg { width: 20px; height: 20px; }
    .excel-btn .download-icon { background: #e6f5ec; color: #137a43; }
    .pdf-btn .download-icon { background: #fff0ee; color: #c83d37; }
    .exp-brand { display: inline-block; color: #f58216; font-size: 1.05rem; font-weight: 800; margin-bottom: .35rem; }
    .seccion-titulo { color: #102d50; font-size: 1rem; font-weight: 800; margin: .25rem 0 -.3rem; }
    .datos-personales { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr)); gap: .65rem; }
    .datos-personales > div { min-width: 0; padding: .8rem 1rem; background: #f1f6fc; border: 1px solid #dbe5f2; border-radius: 10px; }
    .datos-personales span { display: block; font-size: .72rem; color: #637792; font-weight: 700; margin-bottom: .3rem; }
    .datos-personales strong { display: block; color: #142844; font-size: .9rem; overflow-wrap: anywhere; }
    .pruebas-heading { background: #102d50; color: #fff; display: flex; justify-content: space-between; align-items: center; gap: .75rem; border-radius: 10px; padding: .8rem 1rem; margin: 1rem 0 .5rem; }
    .pruebas-heading span { background: #e5f8ec; color: #147b3a; border-radius: 999px; padding: .3rem .75rem; font-size: .8rem; font-weight: 700; }
    .eval-mini-grid { display: flex !important; flex-direction: column; gap: .35rem !important; }
    .eval-mini-card { display: grid !important; grid-template-columns: 110px minmax(0, 1fr) minmax(140px, auto); align-items: center; gap: .7rem; min-height: 64px; padding: .7rem 1rem !important; border-top: 1px solid #dce4ef !important; border-left: 4px solid #f58216 !important; text-align: left; }
    .eval-mini-card.tone-ok { border-left-color: #16a34a !important; }
    .eval-mini-card.tone-warn { border-left-color: #f59e0b !important; }
    .eval-mini-card.tone-err { border-left-color: #dc2626 !important; }
    .mini-card-top { gap: .5rem; }
    .mini-card-result { color: #102d50; font-weight: 800; }
    .mini-card-foot { grid-column: 2 / 4; margin-top: 0 !important; }
    @media (max-width: 640px) { .eval-mini-card { grid-template-columns: 1fr; } .mini-card-foot { grid-column: auto; } .pruebas-heading { flex-wrap: wrap; } }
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
      max-width: 950px;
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
      align-items: flex-start;
    }
    .modal-header h2 {
      font-size: 1.35rem;
      font-weight: 800;
    }
    .subtitle {
      font-size: 0.95rem;
      color: var(--color-text-muted);
      margin-top: 0.2rem;
    }
    .btn-close {
      background: transparent;
      border: none;
      font-size: 1.4rem;
      cursor: pointer;
      color: var(--color-text-muted);
    }
    .modal-body {
      padding: 1.5rem 2rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .postulante-meta-card {
      background: #f8fafc;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      padding: 1rem 1.25rem;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 0.75rem;
    }
    .meta-item {
      font-size: 0.88rem;
    }
    .meta-label {
      color: var(--color-text-muted);
      display: block;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .asignar-card { margin: 0; padding: 0.75rem 1rem; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: #fff; }
    .asignar-top-bar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    .asignar-hint { font-size: 0.85rem; font-weight: 700; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
    .asignar-panel { margin-top: 0.85rem; padding-top: 0.85rem; border-top: 1px solid var(--color-border); }
    .asignar-card p { margin: .5rem 0; }
    .asignar-fila { display: flex; justify-content: space-between; flex-wrap: wrap; gap: .5rem; padding: .5rem 0; }
    .asignar-fila input[type=number] { width: 65px; }
    .meta-val {
      font-weight: 600;
      color: var(--color-text-main);
    }
    .link-code {
      font-family: monospace;
      color: var(--color-primary);
    }
    .expediente-overview-bar {
      display: grid;
      grid-template-columns: 0.9fr 1.1fr;
      gap: 1rem;
      background: #ffffff;
      border: 1px solid var(--color-border);
      border-radius: 14px;
      padding: 1rem 1.15rem;
    }
    .ov-stats {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 0.85rem;
    }
    .ov-kpi {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .ov-lbl {
      font-size: 0.72rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
    }
    .ov-val {
      font-size: 0.96rem;
      font-weight: 800;
      color: #0f172a;
    }
    .ov-track {
      height: 7px;
      border-radius: 999px;
      background: #f1f5f9;
      overflow: hidden;
    }
    .ov-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.3s ease;
    }
    .fill-ok { background: #16a34a; }
    .fill-orange { background: #F58426; }
    .ov-compare {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      border-left: 1px solid #f1f5f9;
      padding-left: 1rem;
    }
    .ov-compare-list {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .ov-comp-row {
      display: grid;
      grid-template-columns: 98px 1fr 104px;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.78rem;
    }
    .ov-comp-name {
      color: #475569;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ov-comp-track {
      height: 8px;
      border-radius: 999px;
      background: #f1f5f9;
      overflow: hidden;
    }
    .ov-comp-fill {
      height: 100%;
      border-radius: 999px;
    }
    .ov-comp-val {
      text-align: right;
      color: #0f172a;
      font-size: 0.76rem;
    }
    .mini-viz {
      margin: auto 0 0.15rem;
      padding-top: 0.25rem;
    }
    .viz-disc {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.4rem;
      align-items: end;
      padding: 0.2rem 0.25rem 0;
    }
    .viz-disc-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.18rem;
    }
    .viz-disc-track {
      width: 100%;
      max-width: 24px;
      height: 30px;
      border-radius: 4px;
      background: #f1f5f9;
      display: flex;
      align-items: flex-end;
      overflow: hidden;
    }
    .viz-disc-bar {
      width: 100%;
      border-radius: 4px 4px 0 0;
    }
    .viz-disc-col span {
      font-size: 0.68rem;
      font-weight: 800;
      color: #475569;
    }
    .viz-seg-track {
      height: 8px;
      border-radius: 999px;
      background: #e2e8f0;
      display: flex;
      overflow: hidden;
    }
    .viz-seg-ok { background: #16a34a; height: 100%; }
    .viz-seg-err { background: #dc2626; height: 100%; }
    .viz-seg-omi { background: #f59e0b; height: 100%; }
    .viz-ic-legend {
      display: flex;
      justify-content: space-between;
      font-size: 0.69rem;
      font-weight: 700;
      color: #166534;
      margin-top: 0.25rem;
    }
    .viz-ic-legend .txt-err { color: #b91c1c; }
    .viz-ic-legend .txt-warn { color: #b45309; }
    .viz-bar-wrap {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }
    .viz-bar-track {
      height: 8px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
    }
    .viz-bar-fill {
      height: 100%;
      border-radius: 999px;
    }
    .viz-bar-lbl {
      font-size: 0.69rem;
      font-weight: 700;
      color: #64748b;
    }
    .viz-scale-wrap {
      display: flex;
      flex-direction: column;
      gap: 0.22rem;
      padding-top: 0.2rem;
    }
    .viz-scale-track {
      position: relative;
      height: 6px;
      border-radius: 999px;
      background: linear-gradient(90deg, #fecaca 0%, #fde68a 45%, #bbf7d0 75%, #86efac 100%);
    }
    .viz-scale-fill {
      display: none;
    }
    .viz-scale-dot {
      position: absolute;
      top: 50%;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: #0f172a;
      border: 2px solid #ffffff;
      transform: translate(-50%, -50%);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
    }
    .viz-scale-labels {
      display: flex;
      justify-content: space-between;
      font-size: 0.68rem;
      font-weight: 700;
      color: #64748b;
    }
    .viz-wartegg {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      gap: 3px;
      padding-top: 0.35rem;
    }
    .viz-w-block {
      height: 8px;
      border-radius: 2px;
      background: #e2e8f0;
    }
    .viz-w-block.done {
      background: #16a34a;
    }
    .disc-chart-wide {
      max-width: 360px;
      margin: 0 auto;
      width: 100%;
    }
    @media (max-width: 760px) {
      .expediente-overview-bar {
        grid-template-columns: 1fr;
      }
      .ov-compare {
        border-left: none;
        border-top: 1px solid #f1f5f9;
        padding-left: 0;
        padding-top: 0.85rem;
      }
    }
    .eval-mini-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 0.75rem;
      align-items: stretch;
    }
    .eval-mini-card {
      width: 100%;
      padding: 0.9rem 1rem;
      border: 1px solid var(--color-border);
      border-top: 3px solid #cbd5e1;
      border-radius: 12px;
      background: #ffffff;
      color: var(--color-text-main);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      text-align: left;
      transition: all 0.16s ease;
    }
    .eval-mini-card:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
    }
    .eval-mini-card.tone-ok { border-top-color: #16a34a; }
    .eval-mini-card.tone-warn { border-top-color: #f59e0b; }
    .eval-mini-card.tone-err { border-top-color: #dc2626; }
    .eval-mini-card.tone-info { border-top-color: #2563eb; }
    .eval-mini-card.active {
      background: #FFF6EE;
      border-color: #F58426;
      border-top-color: #F58426;
      box-shadow: 0 4px 14px rgba(245, 132, 38, 0.16);
    }
    .mini-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .mini-card-order {
      width: 22px;
      height: 22px;
      border-radius: 999px;
      background: #f1f5f9;
      color: #475569;
      font-size: 0.76rem;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .eval-mini-card.active .mini-card-order {
      background: #F58426;
      color: #ffffff;
    }
    .mini-card-title {
      font-size: 0.84rem;
      font-weight: 700;
      color: #334155;
      line-height: 1.3;
    }
    .mini-card-result {
      font-size: 0.96rem;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.25;
    }
    .eval-mini-card.active .mini-card-result {
      color: #C85E0A;
    }
    .mini-card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.4rem;
      margin-top: auto;
      padding-top: 0.25rem;
    }
    .mini-card-sub {
      font-size: 0.74rem;
      font-weight: 600;
      color: #64748b;
    }
    .mini-time-chip {
      font-size: 0.72rem;
      font-weight: 700;
      color: #475569;
      background: #f1f5f9;
      padding: 0.15rem 0.45rem;
      border-radius: 999px;
      white-space: nowrap;
    }
    .detail-hint-bar {
      margin-top: 1rem;
      padding: 0.65rem 0.9rem;
      border-radius: 8px;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      color: #64748b;
      font-size: 0.82rem;
      line-height: 1.4;
    }
    .evaluaciones-navegacion {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.6rem 0.85rem;
      background: #f8fafc;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      font-size: 0.85rem;
    }
    .nav-counter {
      font-weight: 700;
      color: var(--color-text-muted);
    }
    .evaluaciones-navegacion button:disabled { opacity: 0.45; cursor: not-allowed; }
    .tab-badge {
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 9999px;
      background: #e2e8f0;
      color: #475569;
    }
    .tab-badge.badge-ok {
      background: #dcfce7;
      color: #166534;
    }
    .eval-summary-header {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      background: #fdfaf7;
      padding: 1rem;
      border-radius: var(--radius-sm);
      border: 1px solid #fed7aa;
      margin-bottom: 1.25rem;
    }
    .stat-box {
      flex: 1;
      min-width: 120px;
    }
    .stat-label {
      font-size: 0.75rem;
      color: #9a3412;
      display: block;
      font-weight: 700;
      text-transform: uppercase;
    }
    .stat-val {
      font-size: 0.95rem;
      color: var(--color-text-main);
    }
    .font-bold {
      font-weight: 800;
    }
    .font-sm {
      font-size: 0.8rem;
    }
    .respuestas-content-card {
      background: white;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      padding: 1.5rem;
    }
    .empty-answers {
      text-align: center;
      color: var(--color-text-muted);
      padding: 2rem;
    }
    .wartegg-gallery {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin: 1rem 0 1.5rem;
    }
    .draw-item {
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      padding: 0.5rem;
      text-align: center;
    }
    .draw-num {
      font-size: 0.75rem;
      font-weight: 700;
      display: block;
      margin-bottom: 0.35rem;
    }
    .draw-img-frame {
      width: 160px;
      height: 160px;
      border: 2px solid #1e293b;
      margin: 0 auto 0.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      background: white;
    }
    .draw-img-frame img {
      max-width: 100%;
      max-height: 100%;
    }
    .draw-title {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--color-text-main);
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .wartegg-answers-summary {
      background: #f8fafc;
      padding: 1rem;
      border-radius: var(--radius-sm);
      font-size: 0.88rem;
      line-height: 1.6;
    }
    .criterio-banner {
      border-radius: 10px;
      padding: 1rem 1.25rem;
      margin-bottom: 1.25rem;
      border: 1px solid #bfdbfe;
      background: #eff6ff;
    }
    .criterio-banner.banner-ok {
      background: #f0fdf4;
      border-color: #bbf7d0;
    }
    .criterio-banner.banner-warn {
      background: #fffbeb;
      border-color: #fde68a;
    }
    .criterio-banner.banner-err {
      background: #fef2f2;
      border-color: #fecaca;
    }
    .banner-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 0.5rem;
    }
    .banner-eyebrow {
      font-size: 0.75rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #1e3a8a;
    }
    .badge-validacion {
      font-size: 0.78rem;
      font-weight: 700;
      padding: 0.2rem 0.65rem;
      border-radius: 9999px;
      background: #dcfce7;
      color: #166534;
    }
    .badge-validacion.badge-warn {
      background: #fef3c7;
      color: #92400e;
    }
    .badge-validacion.badge-err {
      background: #fee2e2;
      color: #991b1b;
    }
    .banner-main-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 0.35rem;
    }
    .banner-title {
      font-size: 1.25rem;
      color: #0f172a;
    }
    .codigo-pill {
      background: #1e3a8a;
      color: white;
      font-family: monospace;
      font-weight: 800;
      font-size: 0.92rem;
      padding: 0.2rem 0.65rem;
      border-radius: 6px;
    }
    .banner-sub {
      font-size: 0.86rem;
      color: #334155;
      margin: 0.35rem 0 0;
      line-height: 1.45;
    }
    .disc-audit-layout {
      display: grid;
      grid-template-columns: 1.6fr 1fr;
      gap: 1.25rem;
      align-items: start;
      margin-bottom: 1.25rem;
    }
    .disc-audit-layout.single-col {
      grid-template-columns: 1fr;
    }
    @media (max-width: 780px) {
      .disc-audit-layout { grid-template-columns: 1fr; }
    }
    .disc-table-box h4, .disc-chart-box h4, .disc-ficha-card h4 {
      font-size: 0.95rem;
      font-weight: 800;
      margin-bottom: 0.6rem;
      color: #0f172a;
    }
    .audit-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
    }
    .audit-table th, .audit-table td {
      border: 1px solid #dbe2ea;
      padding: 0.45rem 0.55rem;
      text-align: center;
    }
    .audit-table th:first-child, .audit-table td:first-child { text-align: left; }
    .audit-table th { background: #f1f5f9; font-weight: 700; color: #334155; }
    .audit-table tfoot td { background: #f8fafc; }
    .row-neutro td { background: #fafafa; color: #64748b; }
    .text-muted { color: #64748b; font-size: 0.8rem; }
    .fac-pill, .fac-mini {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      border-radius: 4px;
      color: white;
    }
    .fac-pill { width: 22px; height: 22px; font-size: 0.78rem; margin-right: 4px; }
    .fac-mini { font-size: 0.7rem; padding: 1px 5px; margin-left: 4px; }
    .fac-D { background: #dc2626; }
    .fac-I { background: #d97706; }
    .fac-S { background: #16a34a; }
    .fac-C { background: #2563eb; }
    .fac-N { background: #64748b; }
    .disc-chart-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.85rem;
      text-align: center;
    }
    .disc-svg-chart { width: 100%; max-width: 240px; height: auto; display: block; margin: 0 auto; }
    .chart-caption { font-size: 0.74rem; color: #64748b; display: block; margin-top: 0.25rem; }
    .disc-ficha-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 1rem 1.25rem;
      margin-bottom: 1rem;
      font-size: 0.86rem;
      line-height: 1.5;
    }
    .ficha-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 0.55rem 1rem;
    }
    .ficha-full { grid-column: 1 / -1; }
    .ficha-obs {
      margin-top: 0.85rem;
      padding-top: 0.75rem;
      border-top: 1px solid #e2e8f0;
      color: #334155;
    }
    .ficha-obs p { margin: 0.45rem 0 0; }
    .disc-summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 0.65rem;
      margin-top: 0.75rem;
    }
    .disc-card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }
    .grupo-state { font-size: 0.72rem; font-weight: 700; color: #b45309; }
    .grupo-state.state-ok { color: #16a34a; }
    .card-invalid { border-color: #fca5a5 !important; background: #fef2f2; }
    .info-note {
      background: #f8fafc;
      border-left: 3px solid #64748b;
      padding: 0.65rem 0.9rem;
      border-radius: 4px;
      font-size: 0.86rem;
      color: #334155;
      margin-bottom: 1rem;
    }
    .ic-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 0.65rem;
      margin: 0.65rem 0;
    }
    .ic-kpi {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.6rem 0.75rem;
      display: flex;
      flex-direction: column;
    }
    .kpi-lbl { font-size: 0.72rem; font-weight: 700; color: #64748b; text-transform: uppercase; }
    .kpi-num { font-size: 1.2rem; font-weight: 800; color: #0f172a; margin: 2px 0; }
    .ic-kpi small { font-size: 0.72rem; color: #64748b; }
    .text-err { color: #dc2626 !important; }
    .text-warn { color: #d97706 !important; }
    .ic-rules-note { font-size: 0.8rem; color: #475569; margin: 0.35rem 0 0.75rem; line-height: 1.45; }
    .revision-ic { width: 100%; border-collapse: collapse; font-size: .83rem; }
    .revision-ic th, .revision-ic td { border: 1px solid #dbe2ea; padding: .42rem .5rem; text-align: left; }
    .revision-ic th { background: #f1f5f9; }
    .revision-ic tfoot td { background: #f8fafc; }
    .ic-cell-badge {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 0.76rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .ic-ok-x { background: #dcfce7; color: #166534; }
    .ic-ok-empty { color: #94a3b8; font-weight: 500; }
    .ic-error { background: #fee2e2; color: #991b1b; }
    .ic-omision { background: #fef3c7; color: #92400e; }
    .disc-item-card {
      border: 1px solid var(--color-border);
      padding: 0.65rem 0.85rem;
      border-radius: var(--radius-sm);
      font-size: 0.85rem;
    }
    .disc-choices {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-top: 4px;
    }
    .choice-mas {
      color: #16a34a;
      font-weight: 600;
    }
    .choice-menos {
      color: #dc2626;
      font-weight: 600;
    }
    .dominos-answers-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 1rem;
    }
    .domino-res-box {
      border: 1px solid var(--color-border);
      border-radius: 6px;
      padding: 6px 8px;
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.85rem;
      background: #ffffff;
    }
    .domino-res-box.domino-ok {
      border-color: #86efac;
      background: #f0fdf4;
    }
    .domino-res-box.domino-err {
      border-color: #fca5a5;
      background: #fef2f2;
    }
    .domino-res-box.domino-empty {
      border-color: #e2e8f0;
      background: #f8fafc;
      opacity: 0.8;
    }
    .domino-esp {
      font-size: 0.7rem;
      color: #b91c1c;
      font-weight: 600;
    }
    .domino-ej-num {
      font-weight: 700;
      color: var(--color-text-muted);
    }
    .domino-mini-ficha {
      width: 20px;
      height: 38px;
      border: 1px solid #1e293b;
      border-radius: 3px;
      display: flex;
      flex-direction: column;
      text-align: center;
      font-weight: 800;
      font-size: 0.75rem;
      line-height: 18px;
    }
    .domino-mini-ficha .sep {
      height: 1px;
      background: #1e293b;
    }
    .text-answers-list {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      margin-top: 1rem;
    }
    .text-answer-item {
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 0.75rem;
    }
    .item-index {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--color-primary);
      display: block;
      margin-bottom: 0.2rem;
    }
    .item-text {
      font-size: 0.92rem;
      line-height: 1.4;
      background: #f8fafc;
      padding: 0.6rem 0.85rem;
      border-radius: 4px;
      border-left: 3px solid #cbd5e1;
    }
    .modal-footer {
      padding: 1rem 2rem;
      border-top: 1px solid var(--color-border);
      display: flex;
      justify-content: flex-end;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.65rem;
    }
    .pdf-error { color: #991b1b; margin-right: auto; }
    .disc-table-box, .ic-table-wrap, .audit-table-wrap {
      max-width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
    }
    /* Expediente: cabecera y filas compactas inspiradas en el formato de RR. HH. */
    .modal-window { max-width: 1380px; border-radius: 20px; overflow: hidden; }
    .modal-header { align-items: center; padding: 1rem 1.8rem; }
    .exp-header-title { display: flex; align-items: center; gap: 1.5rem; min-width: 0; }
    .exp-brand { color: #3f4651; font-size: 1.45rem; white-space: nowrap; border-right: 2px solid #f58216; padding-right: 1.5rem; margin: 0; }
    .exp-brand span { color: #f58216; letter-spacing: -.3rem; margin-right: .45rem; }
    .modal-header h2 { color: #0e1e3b; font-size: clamp(1.25rem, 2vw, 2rem); margin: 0; }
    .modal-body { gap: .85rem; overflow-x: hidden; }
    .modal-body > * { flex-shrink: 0; }
    .exp-brand img { display: block; width: 185px; max-height: 54px; object-fit: contain; }
    .asignar-card { background: #f0f5fd; border: none; border-left: 4px solid #f58216; padding: 1rem 1.2rem; }
    .identidad-postulante { min-width: 0; display: grid; gap: .25rem; }
    .identidad-postulante strong { color: #0c1935; font-size: 1.3rem; overflow-wrap: anywhere; }
    .identidad-postulante span { color: #405777; font-size: .95rem; overflow-wrap: anywhere; }
    .datos-expandibles { border: 1px solid #dbe5f2; border-radius: 10px; padding: .75rem 1rem; background: #fbfcff; }
    .datos-expandibles summary { cursor: pointer; color: #173459; font-weight: 750; }
    .datos-expandibles[open] .datos-personales { margin-top: .75rem; }
    .postulante-meta-card { background: transparent; border: 0; padding: 0; gap: .65rem; }
    .postulante-meta-card:not(.meta-adicional) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .postulante-meta-card .meta-item { min-width: 0; background: #f1f6fd; border: 1px solid #dbe5f2; border-radius: 11px; padding: .85rem 1rem; }
    .postulante-meta-card .meta-principal { position: relative; min-height: 88px; padding-left: 3.7rem; display: flex; flex-direction: column; justify-content: center; }
    .meta-principal::before { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); font-size: 1.65rem; font-weight: 800; }
    .meta-principal::before { display: none; }
    .meta-principal svg { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); width: 37px; height: 37px; fill: currentColor; }
    .meta-tipo { color: #398af4; } .meta-area { color: #f58216; } .meta-fecha { color: #63799d; } .meta-correo { color: #10a653; }
    .meta-tipo::before { content: '●'; color: #398af4; } .meta-area::before { content: '▣'; color: #f58216; }
    .meta-fecha::before { content: '▦'; color: #63799d; } .meta-correo::before { content: '✉'; color: #10a653; }
    .meta-principal .meta-label { font-size: .78rem; text-transform: none; color: #233957; }
    .meta-principal .meta-val { font-size: 1.05rem; font-weight: 800; color: #0c1935; }
    .meta-adicional { margin-top: .75rem; }
    .avance-expandible summary { cursor: pointer; color: #536b87; font-size: .82rem; font-weight: 700; }
    .postulante-meta-card .meta-item:nth-child(4n + 2) { background: #fff7ef; border-color: #fae3d2; }
    .meta-val { overflow-wrap: anywhere; }
    .pruebas-heading { margin: .15rem 0 0; min-height: 54px; }
    .eval-mini-grid { gap: 0 !important; border: 1px solid #dce4ef; border-radius: 12px; overflow: hidden; }
    .eval-mini-card { grid-template-columns: 38px 38px minmax(0, 1fr) minmax(100px, auto) auto; border-radius: 0 !important; border-bottom: 0 !important; min-height: 57px; flex: 0 0 auto; }
    .prueba-icono { font-size: 1.5rem; color: #f58216; text-align: center; }
    .prueba-icono svg { width: 27px; height: 27px; fill: currentColor; display: block; margin: auto; }
    .eval-summary-header .stat-box { position: relative; padding-left: 2.8rem; min-height: 54px; display: flex; flex-direction: column; justify-content: center; }
    .stat-icon { position: absolute; left: .45rem; top: 50%; transform: translateY(-50%); width: 30px; height: 30px; fill: none; stroke: #0d468f; color: #0d468f; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .eval-summary-header .stat-box + .stat-box { border-left: 1px solid #d5dfec; }
    .modal-body { font-size: 1rem; }
    .mini-card-title { font-size: 1rem !important; }
    .mini-card-result { font-size: 1rem !important; }
    .stat-label { font-size: .84rem !important; }
    .stat-val { font-size: 1rem !important; }
    .tab-badge { font-size: .8rem !important; }
    .eval-mini-card:nth-child(2) .prueba-icono { color: #398af4; } .eval-mini-card:nth-child(3) .prueba-icono { color: #8145b4; }
    .eval-mini-card:nth-child(4) .prueba-icono { color: #16a34a; } .eval-mini-card:nth-child(5) .prueba-icono { color: #ed4889; }
    .eval-mini-card:nth-child(1) { border-left-color: #f58216 !important; } .eval-mini-card:nth-child(2) { border-left-color: #398af4 !important; }
    .eval-mini-card:nth-child(3) { border-left-color: #8145b4 !important; } .eval-mini-card:nth-child(4) { border-left-color: #16a34a !important; } .eval-mini-card:nth-child(5) { border-left-color: #ed4889 !important; }
    .eval-mini-card .tab-badge { justify-self: end; white-space: nowrap; }
    .eval-mini-card:focus-visible { outline: 3px solid #2863a9; outline-offset: -3px; }
    .eval-summary-header { background: #f3f6fb; border-color: #dde5f0; }
    .reenviar-prueba-bar { margin: .75rem 0 1rem; display: flex; flex-direction: column; gap: .6rem; }
    .reenviar-bar-top { display: flex; align-items: center; gap: .75rem; flex-wrap: wrap; }
    .btn-reenviar-prueba { padding: .48rem .95rem; border-radius: 8px; border: 1px solid #f2a65d; background: #fff7ed; color: #c2410c; font-size: .85rem; font-weight: 700; cursor: pointer; transition: all .15s ease; }
    .btn-reenviar-prueba:hover { background: #ffedd5; border-color: #F58426; }
    .reenvio-hint { font-size: .82rem; color: #64748b; font-style: italic; }
    .reenvio-msg { font-size: .84rem; font-weight: 600; color: #166534; background: #f0fdf4; border: 1px solid #bbf7d0; padding: .35rem .7rem; border-radius: 6px; }
    .reenvio-msg.reenvio-err { color: #991b1b; background: #fef2f2; border-color: #fecaca; }
    .reenviar-panel { background: #fffaf5; border: 1px solid #fed7aa; border-radius: 10px; padding: .9rem 1rem; display: flex; flex-direction: column; gap: .65rem; }
    .reenviar-desc { margin: 0; font-size: .86rem; color: #334155; line-height: 1.45; }
    .reenviar-warn { margin: 0; font-size: .83rem; font-weight: 600; color: #9a3412; background: #ffedd5; padding: .45rem .7rem; border-radius: 6px; }
    .reenviar-controls { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .reenviar-field { display: inline-flex; align-items: center; gap: .45rem; font-size: .85rem; font-weight: 700; color: #1e293b; }
    .reenviar-field input[type="number"] { width: 76px; padding: .38rem .5rem; border: 1px solid #cbd5e1; border-radius: 6px; font-size: .85rem; }
    .reenviar-chk { display: inline-flex; align-items: center; gap: .45rem; font-size: .84rem; font-weight: 600; color: #334155; cursor: pointer; }
    @media (max-width: 640px) {
      .exp-header-title { gap: .6rem; flex-wrap: wrap; }
      .exp-brand { font-size: 1rem; padding-right: .6rem; }
      .identidad-postulante strong { font-size: 1.05rem; }
      .eval-mini-card { grid-template-columns: 30px 28px minmax(0, 1fr) auto; }
      .eval-mini-card .mini-card-result { grid-column: 3 / 5; }
      .eval-mini-card .tab-badge { grid-column: 4; grid-row: 1; }
      .postulante-meta-card:not(.meta-adicional) { grid-template-columns: 1fr; }
    }
    @media (max-width: 900px) {
      .modal-backdrop { padding: 0.75rem; }
      .modal-header { padding: 1.15rem 1.25rem; }
      .modal-body { padding: 1.15rem 1.25rem; }
      .modal-footer { padding: 0.9rem 1.25rem; }
    }
    @media (max-width: 640px) {
      .modal-backdrop { padding: 0.45rem; }
      .modal-window { max-height: 95vh; border-radius: var(--radius-md); }
      .modal-header { padding: 0.95rem 1rem; gap: 0.5rem; }
      .modal-header h2 { font-size: 1.15rem; }
      .subtitle { font-size: 0.84rem; overflow-wrap: anywhere; }
      .modal-body { padding: 0.95rem 1rem; gap: 0.95rem; }
      .postulante-meta-card { grid-template-columns: 1fr; padding: 0.85rem 1rem; gap: 0.6rem; }
      .eval-row-btn { padding: 0.6rem 0.75rem; font-size: 0.85rem; }
      .evaluaciones-navegacion { justify-content: center; gap: 0.45rem; }
      .evaluaciones-navegacion button { flex: 1 1 44%; font-size: 0.82rem; padding: 0.45rem 0.6rem; }
      .nav-counter { width: 100%; text-align: center; order: -1; }
      .modal-footer {
        padding: 0.85rem 1rem;
        flex-direction: column-reverse;
        align-items: stretch;
        gap: 0.5rem;
      }
      .modal-footer button { width: 100%; justify-content: center; }
      .pdf-error { margin-right: 0; text-align: center; font-size: 0.84rem; }
    }
  `]
})
export class DetallePostulanteModalComponent implements OnInit {
  private readonly reportePdf = inject(ReportePostulantePdfService);
  private readonly catalogo = inject(CatalogoService);
  private readonly rrhh = inject(RRHHService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  @Input() postulante!: DetallePostulanteDto;
  @Output() onCerrar = new EventEmitter<void>();
  @Output() onAsignadas = new EventEmitter<void>();

  evaluacionActiva = signal<DetalleEvaluacionPostulanteDto | null>(null);
  generandoPdf = signal(false);
  errorPdf = signal<string | null>(null);
  mostrandoAsignacion = signal(false);
  cargandoCatalogo = signal(false);
  asignando = signal(false);
  mensajeAsignacion = signal('');
  pruebasDisponibles: Array<{ codigo: string; titulo: string; minutos: number; seleccionada: boolean }> = [];

  mostrandoReenvio = signal(false);
  reenviando = signal(false);
  mensajeReenvio = signal('');
  errorReenvio = signal(false);
  reenvioMinutos = 20;
  reenvioEnviarCorreo = true;

  puedeReenviarPrueba(ev: DetalleEvaluacionPostulanteDto): boolean {
    if (ev.estado !== 'Completado') return false;
    return !this.postulante.evaluaciones.some(e =>
      e.codigoPrueba.toUpperCase() === ev.codigoPrueba.toUpperCase() && e.estado !== 'Completado'
    );
  }

  abrirReenvioPrueba(ev: DetalleEvaluacionPostulanteDto): void {
    this.mensajeReenvio.set('');
    this.errorReenvio.set(false);
    if (this.mostrandoReenvio()) {
      this.mostrandoReenvio.set(false);
      return;
    }
    this.reenvioMinutos = ev.minutosDuracion || 20;
    this.reenvioEnviarCorreo = !this.postulante.accesoBloqueado;
    this.mostrandoReenvio.set(true);
  }

  async confirmarReenvioPrueba(ev: DetalleEvaluacionPostulanteDto): Promise<void> {
    if (this.reenviando()) return;
    if (!Number.isInteger(this.reenvioMinutos) || this.reenvioMinutos < 1 || this.reenvioMinutos > 120) {
      this.errorReenvio.set(true);
      this.mensajeReenvio.set('Ingresa una duración válida entre 1 y 120 minutos.');
      return;
    }
    const ok = await this.confirmDialog.confirm({
      title: 'Reenviar y sobrescribir prueba',
      message: `¿Reiniciar "${ev.tituloPrueba}" para ${this.postulante.nombres} ${this.postulante.apellidos}?`,
      detail: this.reenvioEnviarCorreo
        ? 'Se sobrescribirá el resultado anterior de esta prueba (las demás pruebas, datos y CV no cambian) y se enviará correo con nueva contraseña y plazo de 24 h.'
        : 'Se sobrescribirá el resultado anterior de esta prueba (las demás pruebas, datos y CV no cambian) y NO se enviará correo automáticamente.',
      confirmText: 'Sí, reenviar prueba',
      variant: 'primary'
    });
    if (!ok) return;

    this.reenviando.set(true);
    this.mensajeReenvio.set('');
    this.errorReenvio.set(false);
    this.rrhh.reenviarPrueba(this.postulante.id, {
      codigoPrueba: ev.codigoPrueba,
      minutosDuracion: this.reenvioMinutos,
      enviarCorreo: this.reenvioEnviarCorreo
    }).subscribe({
      next: res => {
        this.reenviando.set(false);
        this.mostrandoReenvio.set(false);
        this.errorReenvio.set(false);
        this.mensajeReenvio.set(res.mensaje);
        this.onAsignadas.emit();
      },
      error: err => {
        this.reenviando.set(false);
        this.errorReenvio.set(true);
        this.mensajeReenvio.set(err?.error?.mensaje || 'No se pudo reenviar la prueba. Inténtalo nuevamente.');
      }
    });
  }

  abrirAsignacion(): void {
    if (this.mostrandoAsignacion()) { this.mostrandoAsignacion.set(false); return; }
    this.mostrandoAsignacion.set(true);
    this.mensajeAsignacion.set('');
    this.cargandoCatalogo.set(true);
    this.catalogo.obtenerPruebas().subscribe({
      next: (catalogo: PruebaCatalogoDto[]) => {
        const asignadas = new Set(this.postulante.evaluaciones.map(e => e.codigoPrueba.toUpperCase()));
        this.pruebasDisponibles = catalogo.filter(p => !asignadas.has(p.codigo.toUpperCase())).map(p => ({ codigo: p.codigo, titulo: p.titulo, minutos: p.minutosSugeridos, seleccionada: false }));
        this.cargandoCatalogo.set(false);
      },
      error: () => { this.cargandoCatalogo.set(false); this.mensajeAsignacion.set('No se pudo cargar el catálogo. Cierra esta sección y vuelve a intentarlo.'); }
    });
  }

  haySeleccion(): boolean { return this.pruebasDisponibles.some(p => p.seleccionada); }

  async asignarPruebas(): Promise<void> {
    if (this.asignando()) return;
    const seleccion = this.pruebasDisponibles.filter(p => p.seleccionada);
    if (!seleccion.length || seleccion.some(p => !Number.isInteger(p.minutos) || p.minutos < 1 || p.minutos > 120)) {
      this.mensajeAsignacion.set('Selecciona al menos una prueba y una duración entre 1 y 120 minutos.'); return;
    }
    const ok = await this.confirmDialog.confirm({
      title: 'Confirmar asignación de pruebas',
      message: `¿Asignar ${seleccion.length} prueba(s) adicional(es) a ${this.postulante.nombres} ${this.postulante.apellidos}?`,
      detail: 'No se enviará correo automáticamente al postulante.',
      confirmText: 'Sí, asignar pruebas',
      variant: 'primary'
    });
    if (!ok) return;
    this.asignando.set(true);
    this.rrhh.asignarPruebas(this.postulante.id, seleccion.map(p => ({ codigoPrueba: p.codigo, minutosDuracion: p.minutos }))).subscribe({
      next: res => { this.asignando.set(false); this.mostrandoAsignacion.set(false); this.pruebasDisponibles = []; this.mensajeAsignacion.set(`${res.asignadas} prueba(s) asignada(s).`); this.onAsignadas.emit(); },
      error: err => { this.asignando.set(false); this.mensajeAsignacion.set(err.error?.mensaje || 'No se pudo confirmar la asignación. Actualiza el expediente antes de reintentar.'); }
    });
  }

  async descargarInformeExcel(): Promise<void> {
    this.errorPdf.set(null);
    try {
      const excelMod = await import('exceljs') as unknown as {
        Workbook?: new () => import('exceljs').Workbook;
        default?: { Workbook?: new () => import('exceljs').Workbook };
      };
      const WorkbookCtor = excelMod.Workbook ?? excelMod.default?.Workbook;
      if (!WorkbookCtor) throw new Error('No se pudo inicializar ExcelJS.');
      const libro = new WorkbookCtor();
    libro.creator = 'HIALPESA - Recursos Humanos';
    libro.created = new Date();

    const ws = libro.addWorksheet('Informe Psicolaboral', {
      pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    ws.columns = [{ width: 32 }, { width: 42 }, { width: 22 }, { width: 58 }];

    const fillTitulo = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFD9D9D9' } };
    const fillSeccion = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFEDEDED' } };
    const fillSub = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFF7F7F7' } };
    const borderThin = {
      top: { style: 'thin' as const, color: { argb: 'FF808080' } },
      left: { style: 'thin' as const, color: { argb: 'FF808080' } },
      bottom: { style: 'thin' as const, color: { argb: 'FF808080' } },
      right: { style: 'thin' as const, color: { argb: 'FF808080' } }
    };

    const addSection = (texto: string): void => {
      const r = ws.addRow([texto, '', '', '']);
      ws.mergeCells(r.number, 1, r.number, 4);
      r.height = 22;
      r.getCell(1).font = { bold: true, size: 11, color: { argb: 'FF0F172A' } };
      r.getCell(1).fill = fillSeccion;
      r.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' };
      for (let c = 1; c <= 4; c++) r.getCell(c).border = borderThin;
    };

    const addPair = (l1: string, v1: string, l2: string, v2: string): void => {
      const r = ws.addRow([l1, v1, l2, v2]);
      r.height = 20;
      r.getCell(1).font = { bold: true, size: 10 }; r.getCell(1).fill = fillSub;
      r.getCell(3).font = { bold: true, size: 10 }; r.getCell(3).fill = fillSub;
      for (let c = 1; c <= 4; c++) {
        r.getCell(c).border = borderThin;
        r.getCell(c).alignment = { vertical: 'middle', wrapText: true };
      }
    };

    // Título principal
    const rTit = ws.addRow(['INFORME PSICOLABORAL', '', '', '']);
    ws.mergeCells(rTit.number, 1, rTit.number, 4);
    rTit.height = 28;
    rTit.getCell(1).font = { bold: true, size: 14, color: { argb: 'FF000000' } };
    rTit.getCell(1).fill = fillTitulo;
    rTit.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    for (let c = 1; c <= 4; c++) rTit.getCell(c).border = borderThin;
    ws.addRow([]);

    // 1. DATOS GENERALES
    addSection('1. DATOS GENERALES');
    const p = this.postulante;
    const fechaEval = p.evaluaciones.find(e => e.fechaFin)?.fechaFin
      ? new Date(p.evaluaciones.find(e => e.fechaFin)!.fechaFin!).toLocaleDateString('es-PE')
      : new Date().toLocaleDateString('es-PE');
    let fechaNacTxt = '-';
    let edadTxt = '-';
    if (p.fechaNacimiento) {
      const nac = new Date(p.fechaNacimiento);
      if (!Number.isNaN(nac.getTime())) {
        fechaNacTxt = nac.toLocaleDateString('es-PE');
        const hoy = new Date();
        let edad = hoy.getFullYear() - nac.getFullYear();
        const m = hoy.getMonth() - nac.getMonth();
        if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
        edadTxt = `${edad} años`;
      }
    }
    addPair('Apellidos y Nombres:', `${p.apellidos} ${p.nombres}`.trim(), 'DNI:', p.dni);
    addPair('Fecha de nacimiento / Edad:', `${fechaNacTxt} / ${edadTxt}`, 'Fecha de Evaluación:', fechaEval);
    if (p.modalidad === 'CambioPuesto') {
      addPair('Código de Trabajador:', p.codigoTrabajador || '-', 'Motivo:', p.motivoCambio || 'Cambio de Puesto');
      addPair('Cargo Actual:', p.puesto || '-', 'Área Actual:', p.areaTrabajo || '-');
      addPair('Nuevo Puesto:', p.puestoDestino || '-', 'Nueva Área:', p.areaDestino || '-');
    } else {
      addPair('Puesto:', p.puesto || '-', 'Área:', p.areaTrabajo || '-');
      addPair('Motivo de Evaluación:', `${p.procesoId}${p.tipoPostulante ? ' (' + p.tipoPostulante + ')' : ''}`, 'Fuente:', p.fuenteReclutamiento || '-');
    }
    ws.addRow([]);

    // 2. FORMACIÓN ACADÉMICA Y EXPERIENCIA LABORAL
    addSection('2. FORMACIÓN ACADÉMICA Y EXPERIENCIA LABORAL');
    addPair('Formación Académica:', p.formacionAcademica || '-', 'Especialidad:', p.especialidad || '-');
    ws.addRow([]);

    // 3. EVALUACIÓN DE COMPETENCIAS Y PERFIL (Resultados automáticos de cada prueba)
    addSection('3. EVALUACIÓN DE COMPETENCIAS Y PERFIL');
    const rHdr = ws.addRow(['Prueba Psicolaboral', 'Resultado Automático / Puntaje', 'Estado', 'Detalle / Baremo']);
    rHdr.height = 22;
    for (let c = 1; c <= 4; c++) {
      rHdr.getCell(c).font = { bold: true, size: 10, color: { argb: 'FF000000' } };
      rHdr.getCell(c).fill = fillTitulo;
      rHdr.getCell(c).border = borderThin;
      rHdr.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
    }

    const resumenBullets: string[] = [];
    for (const ev of p.evaluaciones) {
      let resultadoClaro = ev.resultadoResumen || (ev.estado === 'Completado' ? 'Completado' : 'Pendiente');
      let detalle = '-';

      if (ev.analisisDisc) {
        const d = ev.analisisDisc;
        if (d.validoParaPerfil && d.fichaPerfil) {
          resultadoClaro = `Patrón: ${d.patronClasico}`;
          detalle = `Meta: ${d.fichaPerfil.meta} | Valor: ${d.fichaPerfil.valorOrganizacion} | Bajo presión: ${d.fichaPerfil.bajoPresion}`;
          resumenBullets.push(`• DISC (Patrón ${d.patronClasico}): ${d.fichaPerfil.valorOrganizacion}`);
        } else {
          resultadoClaro = d.validoParaPerfil ? `Patrón: ${d.patronClasico}` : 'Incompleto (requiere 28/28 grupos)';
          detalle = d.mensajeValidacion;
          resumenBullets.push(`• DISC: ${resultadoClaro}`);
        }
      } else if (ev.analisisInstrucciones) {
        const ic = ev.analisisInstrucciones;
        resultadoClaro = `Puntaje Bruto: ${ic.puntajeBruto} (Errores: ${ic.errores}, Omisiones: ${ic.omisiones})`;
        detalle = `Categoría: ${ic.categoria} | ${ic.interpretacionBaremo}`;
        resumenBullets.push(`• Instrucciones Complejas: ${ic.categoria} — Errores: ${ic.errores}, Omisiones: ${ic.omisiones} (Bruto: ${ic.puntajeBruto})`);
      } else if (ev.analisisDominos) {
        const dm = ev.analisisDominos;
        resultadoClaro = `${dm.aciertos} ${dm.aciertos === 1 ? 'punto' : 'puntos'}`;
        detalle = `Rango: ${dm.rangoCategorico || '-'} | Correctos: ${dm.aciertos} | Incorrectos: ${dm.incorrectos} | Sin responder: ${dm.incompletos}`;
        resumenBullets.push(`• Dominós: ${dm.aciertos} puntos (${dm.rangoCategorico || '-'})`);
      } else if (ev.analisisWais) {
        const w = ev.analisisWais;
        resultadoClaro = `Puntaje Escalar: ${w.puntajeEscalar}`;
        detalle = `Puntaje Total: ${w.puntajeDirecto}/${w.puntajeDirectoMaximo} | Categoría: ${w.categoria} — ${w.descripcion || ''}`.trim();
        resumenBullets.push(`• ${w.subtest}: Escalar ${w.puntajeEscalar} (Total ${w.puntajeDirecto}/${w.puntajeDirectoMaximo}) — ${w.categoria}`);
      }

      const rEv = ws.addRow([
        ev.tituloPrueba,
        resultadoClaro,
        ev.estado,
        detalle
      ]);
      const lineas = Math.max(2, Math.ceil(resultadoClaro.length / 36), Math.ceil(detalle.length / 52));
      rEv.height = Math.max(42, lineas * 16 + 10);
      rEv.getCell(1).font = { bold: true, size: 9.5 };
      for (let c = 1; c <= 4; c++) {
        rEv.getCell(c).border = borderThin;
        rEv.getCell(c).alignment = { vertical: 'middle', wrapText: true };
      }
    }
    ws.addRow([]);

    // 4. RESULTADOS Y RECOMENDACIONES
    addSection('4. RESULTADOS Y RECOMENDACIONES');
    const rRes = ws.addRow(['Resultados:', resumenBullets.length ? resumenBullets.join('\n') : 'Sin evaluaciones completadas.', '', '']);
    ws.mergeCells(rRes.number, 2, rRes.number, 4);
    rRes.height = Math.max(48, resumenBullets.length * 16 + 10);
    rRes.getCell(1).font = { bold: true, size: 10 }; rRes.getCell(1).fill = fillSub;
    for (let c = 1; c <= 4; c++) {
      rRes.getCell(c).border = borderThin;
      rRes.getCell(c).alignment = { vertical: 'top', wrapText: true };
    }

    const rRec = ws.addRow(['Recomendaciones:', '(Completar según criterio del evaluador y perfil del puesto)', '', '']);
    ws.mergeCells(rRec.number, 2, rRec.number, 4);
    rRec.height = 42;
    rRec.getCell(1).font = { bold: true, size: 10 }; rRec.getCell(1).fill = fillSub;
    for (let c = 1; c <= 4; c++) {
      rRec.getCell(c).border = borderThin;
      rRec.getCell(c).alignment = { vertical: 'top', wrapText: true };
    }

    ws.addRow([]);
    ws.addRow([]);
    const rFirmas = ws.addRow(['___________________________________', '', '___________________________________', '']);
    ws.mergeCells(rFirmas.number, 1, rFirmas.number, 2);
    ws.mergeCells(rFirmas.number, 3, rFirmas.number, 4);
    rFirmas.height = 22;
    rFirmas.getCell(1).alignment = { vertical: 'bottom', horizontal: 'center' };
    rFirmas.getCell(3).alignment = { vertical: 'bottom', horizontal: 'center' };
    const rFirmasLbl = ws.addRow(['Firma del Evaluador', '', 'Sello / Firma RRHH', '']);
    ws.mergeCells(rFirmasLbl.number, 1, rFirmasLbl.number, 2);
    ws.mergeCells(rFirmasLbl.number, 3, rFirmasLbl.number, 4);
    rFirmasLbl.height = 20;
    rFirmasLbl.getCell(1).font = { bold: true, size: 10 }; rFirmasLbl.getCell(1).alignment = { vertical: 'top', horizontal: 'center' };
    rFirmasLbl.getCell(3).font = { bold: true, size: 10 }; rFirmasLbl.getCell(3).alignment = { vertical: 'top', horizontal: 'center' };

    const contenido = await libro.xlsx.writeBuffer();
    const blob = new Blob([contenido], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Informe_Psicolaboral_${p.dni}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    } catch {
      this.errorPdf.set('No se pudo generar el Informe Excel. Intenta nuevamente.');
    }
  }

  async descargarPdf(): Promise<void> {
    if (this.generandoPdf()) return;
    this.generandoPdf.set(true);
    this.errorPdf.set(null);
    try {
      await this.reportePdf.descargar(this.postulante);
    } catch {
      this.errorPdf.set('No se pudo generar el PDF. Intenta nuevamente.');
    } finally {
      this.generandoPdf.set(false);
    }
  }

  private ordenPrueba(tipo: number | string | undefined, codigo?: string): number {
    if (typeof tipo === 'number') {
      switch (tipo) {
        case 1: return 0; // DISC
        case 5: return 1; // InstruccionesComplejas
        case 4: return 2; // Wartegg
        case 0: return 3; // DominosTIG
        case 2: return 4; // AnalogiasWAIS
        case 3: return 5; // ComprensionWAIS
      }
    }
    const code = (codigo || String(tipo || '')).toUpperCase();
    if (code.includes('DISC')) return 0;
    if (code.includes('INSTRUCCIONES') || code.includes('IC')) return 1;
    if (code.includes('WARTEGG')) return 2;
    if (code.includes('DOMINOS')) return 3;
    if (code.includes('ANALOGIAS')) return 4;
    if (code.includes('COMPRENSION')) return 5;
    return 6;
  }

  ngOnInit(): void {
    if (this.postulante.evaluaciones && this.postulante.evaluaciones.length > 0) {
      this.postulante.evaluaciones = [...this.postulante.evaluaciones].sort(
        (a, b) => this.ordenPrueba(a.tipoPrueba, a.codigoPrueba) - this.ordenPrueba(b.tipoPrueba, b.codigoPrueba)
      );
      this.seleccionarEvaluacion(this.postulante.evaluaciones[0]);
    }
  }

  seleccionarEvaluacion(ev: DetalleEvaluacionPostulanteDto): void {
    this.evaluacionActiva.set(ev);
  }

  discBarY(seg: number): number {
    // Seg 7 -> y=20, Seg 1 -> y=152 (step = 22px)
    const clamped = Math.max(1, Math.min(7, seg || 1));
    return 152 - (clamped - 1) * 22;
  }

  claseEstadoIc(estado: string): string {
    switch (estado) {
      case 'Acierto': return 'ic-ok-x';
      case 'Error': return 'ic-error';
      case 'Omisión': return 'ic-omision';
      default: return 'ic-ok-empty';
    }
  }

  textoEstadoIc(estado: string): string {
    switch (estado) {
      case 'Acierto': return '✓ Acierto (X)';
      case 'Error': return '✗ Error (marcó)';
      case 'Omisión': return '⚠ Omisión (faltó X)';
      default: return '· Sin marca';
    }
  }

  getDominosRespondidosCount(): number {
    return this.getDominosAnswers().filter(a => a.superior !== null && a.superior !== undefined && a.inferior !== null && a.inferior !== undefined).length;
  }

  getTextRespondidasCount(): number {
    return this.getTextAnswers().filter(a => typeof a.respuesta === 'string' && a.respuesta.trim().length > 0).length;
  }

  indiceEvaluacion(): number {
    return this.postulante.evaluaciones.findIndex(ev => ev.id === this.evaluacionActiva()?.id);
  }

  cambiarEvaluacion(direccion: number): void {
    const siguiente = this.postulante.evaluaciones[this.indiceEvaluacion() + direccion];
    if (siguiente) this.seleccionarEvaluacion(siguiente);
  }

  cerrar(): void {
    this.onCerrar.emit();
  }

  getWarteggData(): any {
    const raw = this.evaluacionActiva()?.respuestasJson;
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  getDiscData(): any {
    const raw = this.evaluacionActiva()?.respuestasJson;
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  getDiscGrupos(): number[] {
    const d = this.getDiscData();
    return Object.keys(d).map(k => parseInt(k, 10)).sort((a, b) => a - b);
  }

  getDominosAnswers(): Array<{ ejercicio: number; superior: number | null; inferior: number | null }> {
    const raw = this.evaluacionActiva()?.respuestasJson;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Object.keys(parsed).map(k => ({
        ejercicio: parseInt(k, 10),
        superior: parsed[k]?.superior,
        inferior: parsed[k]?.inferior
      })).sort((a, b) => a.ejercicio - b.ejercicio);
    } catch {
      return [];
    }
  }

  descargandoCv = signal(false);

  descargarCv(): void {
    if (this.descargandoCv()) return;
    this.descargandoCv.set(true);
    this.errorPdf.set(null);
    this.rrhh.descargarCv(this.postulante.id).subscribe({
      next: (resp) => {
        this.descargandoCv.set(false);
        const blob = resp.body;
        if (!blob) {
          this.errorPdf.set('No se pudo descargar el CV.');
          return;
        }
        const disposition = resp.headers.get('content-disposition') || '';
        const match = /filename\*?=(?:UTF-8'')?"?([^";\n]+)"?/i.exec(disposition);
        const filename = match?.[1] ? decodeURIComponent(match[1]) : (this.postulante.nombreArchivoCv || `CV_${this.postulante.dni}.pdf`);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.descargandoCv.set(false);
        this.errorPdf.set(err?.error?.mensaje || 'No se pudo descargar el CV del postulante.');
      }
    });
  }

  formatMin(val?: number | null): string {
    if (val === null || val === undefined || isNaN(val)) return '0';
    return Number.isInteger(val) ? String(val) : Number(val).toFixed(1);
  }

  getResumenGlobal(): { completadas: number; total: number; pctAvance: number; minUsados: number; minAsignados: number; pctTiempo: number } {
    const evs = this.postulante?.evaluaciones || [];
    const total = evs.length;
    const completadas = evs.filter(e => e.estado === 'Completado').length;
    const minUsados = evs.reduce((acc, e) => acc + (e.minutosUtilizados || 0), 0);
    const minAsignados = evs.reduce((acc, e) => acc + (e.minutosDuracion || 0), 0);
    return {
      completadas,
      total,
      pctAvance: total > 0 ? Math.round((completadas / total) * 100) : 0,
      minUsados,
      minAsignados,
      pctTiempo: minAsignados > 0 ? Math.min(100, Math.round((minUsados / minAsignados) * 100)) : 0
    };
  }

  getComparativoCognitivo(): Array<{ label: string; pct: number; valor: string; color: string }> {
    const res: Array<{ label: string; pct: number; valor: string; color: string }> = [];
    const abrevCat = (txt?: string | null): string => {
      const t = (txt || '').toLowerCase();
      if (t.includes('muy superior')) return 'M. Sup.';
      if (t.includes('superior')) return 'Sup.';
      if (t.includes('favorable') || t.includes('adecuado')) return 'Fav.';
      if (t.includes('promedio') || t.includes('normal')) return t.includes('inferior') ? 'N. Inf.' : 'Norm.';
      if (t.includes('regular')) return 'Reg.';
      if (t.includes('inferior')) return 'Inf.';
      return '';
    };
    for (const ev of this.postulante?.evaluaciones || []) {
      if (ev.estado !== 'Completado') continue;
      if (ev.tipoPrueba === 'InstruccionesComplejas' && ev.analisisInstrucciones) {
        const ic = ev.analisisInstrucciones;
        const pct = ic.totalEsperadas > 0 ? Math.round((ic.aciertos / ic.totalEsperadas) * 100) : 0;
        const color = ic.categoria === 'Adecuado' ? '#16a34a' : (ic.categoria === 'Regular' ? '#f59e0b' : '#dc2626');
        const tag = abrevCat(ic.categoria);
        res.push({ label: 'I.C.', pct, valor: tag ? `${pct}% · ${tag}` : `${pct}%`, color });
      } else if (ev.tipoPrueba === 'DominosTIG' && ev.analisisDominos) {
        const pct = Math.min(100, Math.round((ev.analisisDominos.aciertos / 50) * 100));
        const color = ev.analisisDominos.aciertos >= 9 ? '#16a34a' : (ev.analisisDominos.aciertos >= 5 ? '#f59e0b' : '#dc2626');
        const tag = abrevCat(ev.analisisDominos.rangoCategorico);
        res.push({ label: 'Dominós TIG-2', pct, valor: tag ? `${ev.analisisDominos.aciertos}/50 · ${tag}` : `${ev.analisisDominos.aciertos}/50`, color });
      } else if (ev.tipoPrueba === 'AnalogiasWAIS' && ev.analisisWais) {
        const pct = Math.min(100, Math.round((ev.analisisWais.puntajeEscalar / 19) * 100));
        const tag = abrevCat(ev.analisisWais.categoria);
        res.push({ label: 'Analogías', pct, valor: tag ? `Esc. ${ev.analisisWais.puntajeEscalar} · ${tag}` : `Esc. ${ev.analisisWais.puntajeEscalar}`, color: '#2563eb' });
      } else if (ev.tipoPrueba === 'ComprensionWAIS' && ev.analisisWais) {
        const pct = Math.min(100, Math.round((ev.analisisWais.puntajeEscalar / 19) * 100));
        const tag = abrevCat(ev.analisisWais.categoria);
        res.push({ label: 'Comprensión', pct, valor: tag ? `Esc. ${ev.analisisWais.puntajeEscalar} · ${tag}` : `Esc. ${ev.analisisWais.puntajeEscalar}`, color: '#16a34a' });
      }
    }
    return res;
  }

  getDiscMiniBars(ev: DetalleEvaluacionPostulanteDto): Array<{ k: string; val: number; pct: number; color: string }> {
    const d = ev.analisisDisc;
    if (!d) return [];
    const scale = (v: number) => Math.max(12, Math.min(100, Math.round((v / 7) * 100)));
    return [
      { k: 'D', val: d.segD || 0, pct: scale(d.segD || 0), color: '#dc2626' },
      { k: 'I', val: d.segI || 0, pct: scale(d.segI || 0), color: '#f59e0b' },
      { k: 'S', val: d.segS || 0, pct: scale(d.segS || 0), color: '#16a34a' },
      { k: 'C', val: d.segC || 0, pct: scale(d.segC || 0), color: '#2563eb' }
    ];
  }

  getIcSegs(ev: DetalleEvaluacionPostulanteDto): { ok: number; err: number; omi: number } {
    const ic = ev.analisisInstrucciones;
    if (!ic) return { ok: 0, err: 0, omi: 0 };
    const total = Math.max(1, ic.aciertos + ic.errores + ic.omisiones);
    return {
      ok: Math.round((ic.aciertos / total) * 100),
      err: Math.round((ic.errores / total) * 100),
      omi: Math.round((ic.omisiones / total) * 100)
    };
  }

  getDominosPct(ev: DetalleEvaluacionPostulanteDto): number {
    const dm = ev.analisisDominos;
    if (!dm) return 0;
    return Math.min(100, Math.round((dm.aciertos / 50) * 100));
  }

  getWaisPct(ev: DetalleEvaluacionPostulanteDto): number {
    const w = ev.analisisWais;
    if (!w) return 0;
    return Math.max(5, Math.min(95, Math.round(((w.puntajeEscalar - 1) / 18) * 100)));
  }

  getWarteggBlocks(ev: DetalleEvaluacionPostulanteDto): boolean[] {
    try {
      const parsed = ev.respuestasJson ? JSON.parse(ev.respuestasJson) : null;
      return [1, 2, 3, 4, 5, 6, 7, 8].map(n => !!parsed?.dibujosBase64?.[n]);
    } catch {
      return [false, false, false, false, false, false, false, false];
    }
  }

  getMiniResumen(ev: DetalleEvaluacionPostulanteDto): { valor: string; detalle: string; tone: 'ok' | 'warn' | 'err' | 'info' | 'muted' } {
    if (ev.estado !== 'Completado') {
      return {
        valor: ev.estado === 'EnCurso' ? 'En curso' : 'Pendiente',
        detalle: ev.estado === 'EnCurso' ? 'Evaluación iniciada' : 'Sin respuestas aún',
        tone: ev.estado === 'EnCurso' ? 'info' : 'muted'
      };
    }
    if (ev.tipoPrueba === 'DISC' && ev.analisisDisc) {
      const d = ev.analisisDisc;
      return {
        valor: d.validoParaPerfil ? (d.patronClasico || 'Perfil listo') : 'Incompleto',
        detalle: d.codigoSegmento ? `Cód. ${d.codigoSegmento}` : 'Test DISC',
        tone: d.requiereValidacion ? 'warn' : 'ok'
      };
    }
    if (ev.tipoPrueba === 'InstruccionesComplejas' && ev.analisisInstrucciones) {
      const ic = ev.analisisInstrucciones;
      const tone = ic.categoria === 'Adecuado' ? 'ok' : (ic.categoria === 'Regular' ? 'warn' : 'err');
      const catPrincipal = (ic.categoria || '').split('(')[0].trim();
      const catDetalle = /\(([^)]+)\)/.exec(ic.categoria || '')?.[1];
      return {
        valor: ic.categoria || 'Categoría no disponible',
        detalle: `${ic.aciertos}/${ic.totalEsperadas} aciertos`,
        tone
      };
    }
    if (ev.tipoPrueba === 'DominosTIG' && ev.analisisDominos) {
      const dm = ev.analisisDominos;
      const tone = dm.aciertos >= 9 ? 'ok' : (dm.aciertos >= 5 ? 'warn' : 'err');
      return {
        valor: dm.rangoCategorico || 'Rango no disponible',
        detalle: `${dm.aciertos} / 50 puntos`,
        tone
      };
    }
    if ((ev.tipoPrueba === 'AnalogiasWAIS' || ev.tipoPrueba === 'ComprensionWAIS') && ev.analisisWais) {
      const w = ev.analisisWais;
      return {
        valor: w.categoria || 'Categoría no disponible',
        detalle: `Puntaje escalar: ${w.puntajeEscalar}`,
        tone: 'ok'
      };
    }
    if (ev.tipoPrueba === 'Wartegg') {
      try {
        const parsed = ev.respuestasJson ? JSON.parse(ev.respuestasJson) : null;
        const count = parsed?.dibujosBase64 ? Object.values(parsed.dibujosBase64).filter(Boolean).length : 0;
        return {
          valor: `${count} / 8 dibujos`,
          detalle: 'Revisión proyectiva',
          tone: count >= 8 ? 'ok' : 'warn'
        };
      } catch {
        return { valor: 'Completado', detalle: 'Test Wartegg', tone: 'ok' };
      }
    }
    return { valor: 'Completado', detalle: 'Resultado listo', tone: 'ok' };
  }

  getTextAnswers(): Array<{ numero: number; respuesta: string }> {
    const raw = this.evaluacionActiva()?.respuestasJson;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Object.keys(parsed).map(k => ({
        numero: parseInt(k, 10),
        respuesta: parsed[k]
      })).sort((a, b) => a.numero - b.numero);
    } catch {
      return [];
    }
  }
}

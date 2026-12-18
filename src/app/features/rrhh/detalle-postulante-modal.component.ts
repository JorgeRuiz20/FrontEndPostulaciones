import { Component, Input, Output, EventEmitter, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DetallePostulanteDto, DetalleEvaluacionPostulanteDto, PruebaCatalogoDto } from '../../core/models/models';
import { CatalogoService } from '../../core/services/catalogo.service';
import { RRHHService } from '../../core/services/rrhh.service';
import { ReportePostulantePdfService } from '../../core/services/reporte-postulante-pdf.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';

@Component({
  selector: 'app-detalle-postulante-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop fade-in">
      <div class="modal-window">
        
        <div class="modal-header">
          <div>
            <h2>Expediente del Postulante</h2>
            <p class="subtitle">{{ postulante.nombres }} {{ postulante.apellidos }} &mdash; DNI: {{ postulante.dni }} ({{ postulante.puesto }})</p>
          </div>
          <button type="button" class="btn-close" (click)="cerrar()">✕</button>
        </div>

        <div class="modal-body">

          <section class="asignar-card" [class.asignar-card-expanded]="mostrandoAsignacion()">
            <div class="asignar-top-bar">
              <span class="asignar-hint">Gestión de evaluaciones asignadas</span>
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
            <div class="meta-item" *ngIf="postulante.codigoTrabajador"><span class="meta-label">Código de Trabajador:</span><span class="meta-val">{{ postulante.codigoTrabajador }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad === 'CambioPuesto'"><span class="meta-label">Motivo:</span><span class="meta-val">{{ postulante.motivoCambio || 'Cambio de Puesto' }}</span></div>
            <div class="meta-item"><span class="meta-label">Tipo de postulante:</span><span class="meta-val">{{ postulante.tipoPostulante || 'No registrado' }}</span></div>
            <div class="meta-item"><span class="meta-label">Género:</span><span class="meta-val">{{ postulante.genero || 'No registrado' }}</span></div>
            <div class="meta-item"><span class="meta-label">{{ postulante.modalidad === 'CambioPuesto' ? 'Área actual:' : 'Área de trabajo:' }}</span><span class="meta-val">{{ postulante.areaTrabajo || 'No registrada' }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad === 'CambioPuesto'"><span class="meta-label">Cargo / Puesto actual:</span><span class="meta-val">{{ postulante.puesto || 'No registrado' }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad === 'CambioPuesto'"><span class="meta-label">Nueva área a la que postula:</span><span class="meta-val">{{ postulante.areaDestino || 'No registrada' }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad === 'CambioPuesto'"><span class="meta-label">Nuevo puesto al que postula:</span><span class="meta-val">{{ postulante.puestoDestino || 'No registrado' }}</span></div>
            <div class="meta-item" *ngIf="postulante.modalidad !== 'CambioPuesto'"><span class="meta-label">Fuente de reclutamiento:</span><span class="meta-val">{{ postulante.fuenteReclutamiento || 'No registrada' }}</span></div>
            <div class="meta-item">
              <span class="meta-label">Correo Electrónico:</span>
              <span class="meta-val">{{ postulante.email }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Proceso:</span>
              <span class="meta-val">{{ postulante.procesoId }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Fecha de Envío de Acceso:</span>
              <span class="meta-val">{{ postulante.fechaEnvioCorreo ? (postulante.fechaEnvioCorreo | date:'dd/MM/yyyy HH:mm') : 'No enviado' }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Currículum Vitae:</span>
              <span class="meta-val">{{ postulante.tieneCv ? (postulante.nombreArchivoCv || 'Adjuntado') : 'No adjuntado' }}</span>
            </div>
          </div>

          <!-- Lista ordenada de Evaluaciones Asignadas (fila a fila) -->
          <div class="evaluaciones-lista">
            <button 
              *ngFor="let ev of postulante.evaluaciones; let idx = index" 
              type="button"
              class="eval-row-btn"
              [class.active]="evaluacionActiva()?.id === ev.id"
              (click)="seleccionarEvaluacion(ev)">
              <span class="eval-row-title">
                <span class="eval-row-order">{{ idx + 1 }}.</span>
                <span>{{ ev.tituloPrueba }}</span>
              </span>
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
                <span class="stat-label">Estado:</span>
                <span class="stat-val font-bold">{{ evaluacionActiva()?.estado }}</span>
              </div>
              <div class="stat-box">
                <span class="stat-label">Duración Configurada:</span>
                <span class="stat-val">{{ evaluacionActiva()?.minutosDuracion }} min</span>
              </div>
              <div class="stat-box">
                <span class="stat-label">Tiempo Utilizado:</span>
                <span class="stat-val">{{ evaluacionActiva()?.minutosUtilizados }} min</span>
              </div>
              <div class="stat-box">
                <span class="stat-label">Condición de Cierre:</span>
                <span class="stat-val">{{ evaluacionActiva()?.condicionCierre || '-' }}</span>
              </div>
              <div class="stat-box">
                <span class="stat-label">Inicio / Fin:</span>
                <span class="stat-val font-sm">
                  {{ evaluacionActiva()?.fechaInicio ? (evaluacionActiva()?.fechaInicio | date:'dd/MM HH:mm') : '-' }} al 
                  {{ evaluacionActiva()?.fechaFin ? (evaluacionActiva()?.fechaFin | date:'dd/MM HH:mm') : '-' }}
                </span>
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

                  <!-- Cuadro de Evaluación + Gráfico de Segmentos -->
                  <div class="disc-audit-layout" [class.single-col]="!disc.validoParaPerfil">
                    <div class="disc-table-box">
                      <h4>Cuadro de Evaluación (Fórmulas oficiales MÁS / MENOS / Segmento)</h4>
                      <table class="audit-table">
                        <thead>
                          <tr>
                            <th>Factor</th>
                            <th>MÁS (+)</th>
                            <th>MENOS (−)</th>
                            <th>Diferencia</th>
                            <th>Rango aplicado</th>
                            <th>Segmento (1–7)</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td><span class="fac-pill fac-D">D</span> Dominancia</td>
                            <td>{{ disc.dMas }}</td>
                            <td>{{ disc.dMenos }}</td>
                            <td class="font-bold">{{ disc.difD >= 0 ? '+' + disc.difD : disc.difD }}</td>
                            <td class="text-muted">{{ disc.validoParaPerfil ? disc.rangoSegD : '-' }}</td>
                            <td class="font-bold">{{ disc.validoParaPerfil ? disc.segD : '-' }}</td>
                          </tr>
                          <tr>
                            <td><span class="fac-pill fac-I">I</span> Influencia</td>
                            <td>{{ disc.iMas }}</td>
                            <td>{{ disc.iMenos }}</td>
                            <td class="font-bold">{{ disc.difI >= 0 ? '+' + disc.difI : disc.difI }}</td>
                            <td class="text-muted">{{ disc.validoParaPerfil ? disc.rangoSegI : '-' }}</td>
                            <td class="font-bold">{{ disc.validoParaPerfil ? disc.segI : '-' }}</td>
                          </tr>
                          <tr>
                            <td><span class="fac-pill fac-S">S</span> Estabilidad</td>
                            <td>{{ disc.sMas }}</td>
                            <td>{{ disc.sMenos }}</td>
                            <td class="font-bold">{{ disc.difS >= 0 ? '+' + disc.difS : disc.difS }}</td>
                            <td class="text-muted">{{ disc.validoParaPerfil ? disc.rangoSegS : '-' }}</td>
                            <td class="font-bold">{{ disc.validoParaPerfil ? disc.segS : '-' }}</td>
                          </tr>
                          <tr>
                            <td><span class="fac-pill fac-C">C</span> Cumplimiento</td>
                            <td>{{ disc.cMas }}</td>
                            <td>{{ disc.cMenos }}</td>
                            <td class="font-bold">{{ disc.difC >= 0 ? '+' + disc.difC : disc.difC }}</td>
                            <td class="text-muted">{{ disc.validoParaPerfil ? disc.rangoSegC : '-' }}</td>
                            <td class="font-bold">{{ disc.validoParaPerfil ? disc.segC : '-' }}</td>
                          </tr>
                          <tr class="row-neutro">
                            <td><span class="fac-pill fac-N">N</span> Neutro (G10+ / G16−)</td>
                            <td>{{ disc.nMas }}</td>
                            <td>{{ disc.nMenos }}</td>
                            <td>—</td>
                            <td class="text-muted">No altera D/I/S/C</td>
                            <td>—</td>
                          </tr>
                        </tbody>
                        <tfoot>
                          <tr>
                            <td><strong>Control de suma (debe ser 28)</strong></td>
                            <td><strong>{{ disc.totalMas }}</strong></td>
                            <td><strong>{{ disc.totalMenos }}</strong></td>
                            <td colspan="3"><strong>Grupos válidos: {{ disc.gruposCompletos }} / {{ disc.totalGrupos }}</strong></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    <!-- Gráfico visual SVG de Segmentos DISC (1 a 7) -->
                    <div *ngIf="disc.validoParaPerfil" class="disc-chart-box">
                      <h4>Perfil de Segmentos (1–7)</h4>
                      <svg viewBox="0 0 240 190" class="disc-svg-chart" role="img" [attr.aria-label]="'Perfil DISC código ' + disc.codigoSegmento">
                        <!-- Líneas horizontales de segmentos 1 a 7 -->
                        <g stroke="#e2e8f0" stroke-width="1">
                          <line x1="30" y1="20" x2="225" y2="20"/>
                          <line x1="30" y1="42" x2="225" y2="42"/>
                          <line x1="30" y1="64" x2="225" y2="64"/>
                          <line x1="30" y1="86" x2="225" y2="86" stroke="#94a3b8" stroke-dasharray="4 3"/>
                          <line x1="30" y1="108" x2="225" y2="108"/>
                          <line x1="30" y1="130" x2="225" y2="130"/>
                          <line x1="30" y1="152" x2="225" y2="152"/>
                        </g>
                        <!-- Etiquetas eje Y -->
                        <g fill="#64748b" font-size="10" text-anchor="end">
                          <text x="24" y="23">7</text><text x="24" y="45">6</text><text x="24" y="67">5</text>
                          <text x="24" y="89" font-weight="bold">4</text>
                          <text x="24" y="111">3</text><text x="24" y="133">2</text><text x="24" y="155">1</text>
                        </g>
                        <!-- Barras D, I, S, C -->
                        <rect x="46" [attr.y]="discBarY(disc.segD)" width="28" [attr.height]="156 - discBarY(disc.segD)" rx="4" fill="#dc2626"/>
                        <rect x="92" [attr.y]="discBarY(disc.segI)" width="28" [attr.height]="156 - discBarY(disc.segI)" rx="4" fill="#f59e0b"/>
                        <rect x="138" [attr.y]="discBarY(disc.segS)" width="28" [attr.height]="156 - discBarY(disc.segS)" rx="4" fill="#16a34a"/>
                        <rect x="184" [attr.y]="discBarY(disc.segC)" width="28" [attr.height]="156 - discBarY(disc.segC)" rx="4" fill="#2563eb"/>
                        <!-- Valores encima de cada barra -->
                        <g font-size="11" font-weight="bold" text-anchor="middle" fill="#0f172a">
                          <text x="60" [attr.y]="discBarY(disc.segD) - 5">{{ disc.segD }}</text>
                          <text x="106" [attr.y]="discBarY(disc.segI) - 5">{{ disc.segI }}</text>
                          <text x="152" [attr.y]="discBarY(disc.segS) - 5">{{ disc.segS }}</text>
                          <text x="198" [attr.y]="discBarY(disc.segC) - 5">{{ disc.segC }}</text>
                        </g>
                        <!-- Etiquetas eje X -->
                        <g font-size="12" font-weight="bold" text-anchor="middle" fill="#1e293b">
                          <text x="60" y="175">D</text><text x="106" y="175">I</text><text x="152" y="175">S</text><text x="198" y="175">C</text>
                        </g>
                      </svg>
                      <span class="chart-caption">Línea punteada = Segmento 4 (punto medio)</span>
                    </div>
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

                  <!-- Trazabilidad de los 28 grupos con factor exacto -->
                  <h4 style="margin-top: 1.25rem;">Trazabilidad de respuestas por grupo (28 grupos y factor sumado):</h4>
                  <div class="disc-summary-grid">
                    <div *ngFor="let g of disc.detalleGrupos" class="disc-item-card" [class.card-invalid]="!g.valido">
                      <div class="disc-card-head">
                        <strong>Grupo {{ g.grupo }}</strong>
                        <span class="grupo-state" [class.state-ok]="g.valido">{{ g.valido ? '✓ Válido' : '⚠ Incompleto' }}</span>
                      </div>
                      <div class="disc-choices">
                        <span class="choice-mas">
                          MÁS (+): {{ g.palabraMas || '-' }}
                          <span *ngIf="g.factorMas" class="fac-mini" [ngClass]="'fac-' + g.factorMas">{{ g.factorMas }}+</span>
                        </span>
                        <span class="choice-menos">
                          MENOS (−): {{ g.palabraMenos || '-' }}
                          <span *ngIf="g.factorMenos" class="fac-mini" [ngClass]="'fac-' + g.factorMenos">{{ g.factorMenos }}−</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </ng-container>

                <ng-template #discFallback>
                  <h4>Respuestas del Test DISC:</h4>
                  <div class="disc-summary-grid">
                    <div *ngFor="let num of getDiscGrupos()" class="disc-item-card">
                      <strong>Grupo {{ num }}</strong>
                      <div class="disc-choices">
                        <span class="choice-mas">MÁS (+): {{ getDiscData()[num]?.mas || '-' }}</span>
                        <span class="choice-menos">MENOS (−): {{ getDiscData()[num]?.menos || '-' }}</span>
                      </div>
                    </div>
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

                <h4>Detalle Visual de Fichas Respondidas:</h4>
                <div class="dominos-answers-grid" *ngIf="evaluacionActiva()?.analisisDominos as analisis; else dominosLegacy">
                  <div *ngFor="let item of analisis.ejercicios"
                       class="domino-res-box"
                       [ngClass]="item.estado === 'Correcto' ? 'domino-ok' : (item.estado === 'Incorrecto' ? 'domino-err' : 'domino-empty')">
                    <span class="domino-ej-num">Ej. {{ item.numero }}</span>
                    <div class="domino-mini-ficha">
                      <span class="sup">{{ item.superior !== null ? item.superior : '-' }}</span>
                      <div class="sep"></div>
                      <span class="inf">{{ item.inferior !== null ? item.inferior : '-' }}</span>
                    </div>
                    <small *ngIf="item.estado === 'Incorrecto'" class="domino-esp">Esp: {{ item.esperadaSuperior }}/{{ item.esperadaInferior }}</small>
                  </div>
                </div>
                <ng-template #dominosLegacy>
                  <div class="dominos-answers-grid">
                    <div *ngFor="let item of getDominosAnswers()" class="domino-res-box">
                      <span class="domino-ej-num">Ej. {{ item.ejercicio }}</span>
                      <div class="domino-mini-ficha">
                        <span class="sup">{{ item.superior !== null ? item.superior : '-' }}</span>
                        <div class="sep"></div>
                        <span class="inf">{{ item.inferior !== null ? item.inferior : '-' }}</span>
                      </div>
                    </div>
                  </div>
                </ng-template>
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
                  <h4>Desglose por Ítem (Alternativa seleccionada y puntaje):</h4>
                  <div class="text-answers-list">
                    <div *ngFor="let item of wais.detalleItems" class="text-answer-item">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                        <span class="item-index">{{ item.numero }}. {{ item.enunciado }}</span>
                        <span class="ic-cell-badge" [ngClass]="item.puntosObtenidos === 2 ? 'ic-ok' : (item.puntosObtenidos === 1 ? 'ic-omi' : 'ic-empty')">
                          {{ item.respondido ? ('+' + item.puntosObtenidos + ' pts') : 'Sin marcar (0 pts)' }}
                        </span>
                      </div>
                      <p class="item-text">{{ item.textoSeleccionado || 'Sin respuesta' }}</p>
                    </div>
                  </div>
                </ng-container>
                <ng-template #waisLegacy>
                  <div class="info-note">
                    <strong>Estado de completitud:</strong> {{ getTextRespondidasCount() }} preguntas respondidas.
                  </div>
                  <h4>Respuestas del Postulante:</h4>
                  <div class="text-answers-list">
                    <div *ngFor="let item of getTextAnswers()" class="text-answer-item">
                      <span class="item-index">Pregunta {{ item.numero }}:</span>
                      <p class="item-text">{{ item.respuesta || 'Sin respuesta' }}</p>
                    </div>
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

                  <h4>Comprobación fila por fila contra la plantilla oficial (25 registros)</h4>
                  <p class="ic-rules-note">
                    <strong>Col 1:</strong> Incendios/Accidentes, S/ 1,500–4,500, 15/03/1916–10/05/1917 &nbsp;|&nbsp;
                    <strong>Col 2:</strong> Vida/Accidentes, hasta S/ 3,000, 15/10/1916–20/08/1917 &nbsp;|&nbsp;
                    <strong>Col 3:</strong> Incendios/Vida, S/ 2,000–5,000, 10/02/1916–15/06/1917 (límites inclusivos).
                  </p>
                  <div style="overflow-x:auto">
                    <table class="revision-ic">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Cantidad</th>
                          <th>Seguro</th>
                          <th>Fecha</th>
                          <th>Columna 1</th>
                          <th>Columna 2</th>
                          <th>Columna 3</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr *ngFor="let f of ic.detalleFilas">
                          <td class="font-bold">{{ f.fila }}</td>
                          <td>{{ f.cantidadTexto }}</td>
                          <td>{{ f.claseSeguro }}</td>
                          <td>{{ f.fechaTexto }}</td>
                          <td><span class="ic-cell-badge" [ngClass]="claseEstadoIc(f.estadoC1)">{{ textoEstadoIc(f.estadoC1) }}</span></td>
                          <td><span class="ic-cell-badge" [ngClass]="claseEstadoIc(f.estadoC2)">{{ textoEstadoIc(f.estadoC2) }}</span></td>
                          <td><span class="ic-cell-badge" [ngClass]="claseEstadoIc(f.estadoC3)">{{ textoEstadoIc(f.estadoC3) }}</span></td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colspan="4"><strong>Totales verificados (25 filas × 3 columnas = 75 celdas)</strong></td>
                          <td colspan="3">
                            <strong>Aciertos: {{ ic.aciertos }}/{{ ic.totalEsperadas }} · Errores: {{ ic.errores }} · Omisiones: {{ ic.omisiones }} · Puntaje Bruto: {{ ic.puntajeBruto }}</strong>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </ng-container>
              </div>

            </div>

          </div>

        </div>

        <div class="modal-footer">
          <span *ngIf="errorPdf()" role="alert" class="pdf-error">{{ errorPdf() }}</span>
          <button *ngIf="postulante.tieneCv" type="button" class="btn-secondary" [disabled]="descargandoCv()" (click)="descargarCv()">
            {{ descargandoCv() ? 'Descargando CV...' : '📄 Descargar CV' }}
          </button>
          <button type="button" class="btn-secondary" (click)="descargarInformeExcel()">
            📊 Descargar Informe Excel
          </button>
          <button type="button" class="btn-secondary" [disabled]="generandoPdf()" (click)="descargarPdf()">
            {{ generandoPdf() ? 'Generando PDF...' : 'Descargar PDF de evaluaciones' }}
          </button>
          <button type="button" class="btn-primary" (click)="cerrar()">Cerrar</button>
        </div>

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
    .evaluaciones-lista {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .eval-row-btn {
      width: 100%;
      padding: 0.7rem 1rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: #f8fafc;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--color-text-main);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      text-align: left;
      transition: all 0.15s ease;
    }
    .eval-row-btn:hover {
      background: #f1f5f9;
      border-color: #cbd5e1;
    }
    .eval-row-btn.active {
      background: #fff7ed;
      border-color: var(--color-primary);
      color: #c2410c;
      box-shadow: 0 1px 4px rgba(245, 132, 38, 0.12);
    }
    .eval-row-title {
      display: flex;
      align-items: center;
      gap: 0.55rem;
    }
    .eval-row-order {
      font-weight: 800;
      color: var(--color-text-muted);
      min-width: 1.35rem;
    }
    .eval-row-btn.active .eval-row-order {
      color: var(--color-primary);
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

import { Component, Input, Output, EventEmitter, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ItemDominosTig } from '../../../core/models/models';

interface RespuestaFicha {
  superior: number | null;
  inferior: number | null;
}

@Component({
  selector: 'app-dominos-test',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="dominos-container fade-in">
      <div class="test-instructions-box">
        <strong>Instrucciones:</strong> Observe la secuencia de fichas de dominó y determine los números de puntos (de 0 a 6) correspondientes a la ficha en blanco punteada. Utilice el valor <strong>0</strong> si la mitad de la ficha no tiene ningún punto (blanca).
      </div>

      <!-- Barra de navegación rápida de ejercicios 1 a 50 -->
      <div class="items-nav-bar">
        <span class="nav-label">Ejercicios:</span>
        <div class="nav-grid">
          <button 
            type="button"
            *ngFor="let item of items; let idx = index" 
            class="item-bubble"
            [class.active]="itemActual() === idx"
            [class.answered]="tieneRespuesta(idx + 1)"
            (click)="seleccionarItem(idx)">
            {{ idx + 1 }}
          </button>
        </div>
      </div>

      <!-- Ejercicio activo -->
      <div class="exercise-card" *ngIf="ejercicioActual()">
        <div class="exercise-header">
          <h3>Ejercicio {{ itemActual() + 1 }} de {{ items.length }}</h3>
          <span class="page-hint">Página {{ ejercicioActual().paginaCuadernillo }} del cuadernillo</span>
        </div>

        <!-- Imagen del cuadernillo con zoom / visor -->
        <div class="exercise-image-wrapper">
          <svg class="dominos-page-img" [attr.viewBox]="recorteEjercicio(ejercicioActual().numero)" [style.aspect-ratio]="proporcionEjercicio(ejercicioActual().numero)" role="img" [attr.aria-label]="'Ejercicio de dominó ' + ejercicioActual().numero">
            <image [attr.href]="ejercicioActual().imagenUrl" x="0" y="0" width="1042" [attr.height]="ejercicioActual().paginaCuadernillo === 6 ? 1492 : 1473"></image>
          </svg>
        </div>

        <!-- Panel de Respuesta para la ficha incógnita -->
        <div class="response-panel">
          <h4>Seleccione los puntos de la ficha solución (Ejercicio {{ itemActual() + 1 }}):</h4>
          
          <div class="ficha-input-container">
            <!-- Representación visual de la ficha de respuesta -->
            <div class="ficha-visual">
              <div class="ficha-half superior">
                <span class="num-display">{{ getRespuesta(itemActual() + 1).superior !== null ? getRespuesta(itemActual() + 1).superior : '?' }}</span>
              </div>
              <div class="ficha-divider"></div>
              <div class="ficha-half inferior">
                <span class="num-display">{{ getRespuesta(itemActual() + 1).inferior !== null ? getRespuesta(itemActual() + 1).inferior : '?' }}</span>
              </div>
            </div>

            <!-- Selectores para Parte Superior y Parte Inferior -->
            <div class="selectors-group">
              <div class="selector-row">
                <label>Parte Superior:</label>
                <div class="dots-options">
                  <button 
                    type="button"
                    *ngFor="let val of [0, 1, 2, 3, 4, 5, 6]" 
                    class="dot-btn"
                    [class.selected]="getRespuesta(itemActual() + 1).superior === val"
                    (click)="marcarSuperior(itemActual() + 1, val)">
                    {{ val }}
                  </button>
                </div>
              </div>

              <div class="selector-row">
                <label>Parte Inferior:</label>
                <div class="dots-options">
                  <button 
                    type="button"
                    *ngFor="let val of [0, 1, 2, 3, 4, 5, 6]" 
                    class="dot-btn"
                    [class.selected]="getRespuesta(itemActual() + 1).inferior === val"
                    (click)="marcarInferior(itemActual() + 1, val)">
                    {{ val }}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Botones de Navegación -->
          <div class="exercise-actions">
            <button 
              type="button" 
              class="btn-secondary" 
              [disabled]="itemActual() === 0" 
              (click)="anterior()">
              ← Anterior
            </button>
            <span class="step-indicator">{{ itemActual() + 1 }} / {{ items.length }}</span>
            <button 
              type="button" 
              class="btn-primary" 
              [disabled]="itemActual() === items.length - 1" 
              (click)="siguiente()">
              Siguiente →
            </button>
          </div>

        </div>

      </div>

    </div>
  `,
  styles: [`
    .dominos-container {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .test-instructions-box {
      background: #eff6ff;
      border-left: 4px solid #3b82f6;
      padding: 1rem 1.25rem;
      border-radius: var(--radius-sm);
      font-size: 0.95rem;
      color: #1e3a8a;
      line-height: 1.4;
    }
    .items-nav-bar {
      background: white;
      padding: 1rem;
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-sm);
      border: 1px solid var(--color-border);
    }
    .nav-label {
      display: block;
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--color-text-muted);
      margin-bottom: 0.5rem;
      text-transform: uppercase;
    }
    .nav-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      max-height: 120px;
      overflow-y: auto;
      padding-right: 4px;
    }
    .item-bubble {
      width: 32px;
      height: 32px;
      border-radius: 6px;
      border: 1px solid var(--color-border);
      background: #f8fafc;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--color-text-main);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }
    .item-bubble:hover {
      border-color: var(--color-primary);
    }
    .item-bubble.answered {
      background: #dcfce7;
      color: #166534;
      border-color: #86efac;
    }
    .item-bubble.active {
      background: var(--color-primary);
      color: white;
      border-color: var(--color-primary);
      box-shadow: 0 0 0 2px rgba(240, 90, 34, 0.3);
    }
    .exercise-card {
      background: white;
      border-radius: var(--radius-lg);
      padding: 1.75rem;
      border: 1px solid var(--color-border);
      box-shadow: var(--shadow-sm);
    }
    .exercise-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      border-bottom: 1px solid var(--color-border);
      padding-bottom: 0.75rem;
    }
    .exercise-header h3 {
      font-size: 1.25rem;
      font-weight: 800;
    }
    .page-hint {
      font-size: 0.85rem;
      color: var(--color-text-muted);
    }
    .exercise-image-wrapper {
      max-height: 480px;
      overflow: auto;
      background: #f8fafc;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      display: flex;
      justify-content: center;
      padding: 1rem;
      margin-bottom: 1.5rem;
    }
    .dominos-page-img {
      width: 100%;
      max-width: 640px;
      height: auto;
      overflow: hidden;
      object-fit: contain;
    }
    .response-panel {
      background: #fafaf9;
      padding: 1.5rem;
      border-radius: var(--radius-md);
      border: 1px solid #e7e5e4;
    }
    .response-panel h4 {
      font-size: 1.05rem;
      font-weight: 700;
      margin-bottom: 1.25rem;
      color: var(--color-text-main);
    }
    .ficha-input-container {
      display: flex;
      align-items: center;
      gap: 2.5rem;
      flex-wrap: wrap;
      margin-bottom: 1.5rem;
    }
    .ficha-visual {
      width: 72px;
      height: 140px;
      background: white;
      border: 3px solid #1e293b;
      border-radius: 8px;
      box-shadow: var(--shadow-md);
      display: flex;
      flex-direction: column;
    }
    .ficha-half {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .num-display {
      font-size: 1.75rem;
      font-weight: 900;
      color: var(--color-primary);
    }
    .ficha-divider {
      height: 3px;
      background: #1e293b;
      width: 100%;
    }
    .selectors-group {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .selector-row label {
      display: block;
      font-size: 0.9rem;
      font-weight: 700;
      margin-bottom: 0.4rem;
      color: var(--color-text-main);
    }
    .dots-options {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .dot-btn {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-sm);
      border: 2px solid var(--color-border);
      background: white;
      font-size: 1.1rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
      color: var(--color-text-main);
    }
    .dot-btn:hover {
      border-color: var(--color-primary);
    }
    .dot-btn.selected {
      background: var(--color-primary);
      color: white;
      border-color: var(--color-primary);
      transform: scale(1.05);
    }
    .exercise-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 1rem;
      border-top: 1px solid #e7e5e4;
    }
    .step-indicator {
      font-weight: 700;
      color: var(--color-text-muted);
    }
  `]
})
export class DominosTestComponent implements OnInit {
  @Input() items: ItemDominosTig[] = [];
  @Input() initialRespuestas: string | null = null;
  @Output() respuestasChange = new EventEmitter<string>();

  itemActual = signal(0);
  respuestas: { [ejercicioNum: number]: RespuestaFicha } = {};

  recorteEjercicio(num: number): string {
    const primeras = [
      [85,105,445,452], [528,105,442,452], [85,555,298,449], [383,555,294,449], [677,555,293,449], [85,1004,445,298], [528,1004,442,298],
      [80,115,443,448], [523,115,441,448], [80,563,298,297], [378,563,294,297], [672,563,293,297], [80,860,448,445], [528,860,440,445]
    ];
    if (num <= 14) return primeras[num - 1].join(' ');
    if (num <= 20) { const i = num - 15; return `${i % 2 ? 532 : 92} ${127 + Math.floor(i / 2) * 394} 440 394`; }
    if (num <= 28) { const i = num - 21; return `${i % 2 ? 510 : 80} ${124 + Math.floor(i / 2) * 298} 430 298`; }
    if (num <= 36) { const i = num - 29; return `${i % 2 ? 538 : 88} ${122 + Math.floor(i / 2) * 306} 450 306`; }
    if (num <= 42) { const i = num - 37; return `${i % 2 ? 520 : 84} ${113 + Math.floor(i / 2) * 396} 436 396`; }
    if (num <= 45) return `78 ${105 + (num - 43) * 400} 895 400`;
    const ultimas = [[76,88,444,602], [520,88,440,602], [66,690,296,598], [362,690,291,598], [653,690,300,598]];
    return (ultimas[num - 46] ?? [0, 0, 1042, 1473]).join(' ');
  }

  proporcionEjercicio(num: number): string {
    const partes = this.recorteEjercicio(num).split(' ');
    return `${partes[2]} / ${partes[3]}`;
  }

  ngOnInit(): void {
    if (this.initialRespuestas) {
      try {
        this.respuestas = JSON.parse(this.initialRespuestas);
      } catch {
        this.respuestas = {};
      }
    }
  }

  ejercicioActual(): ItemDominosTig {
    return this.items[this.itemActual()] || this.items[0];
  }

  getRespuesta(num: number): RespuestaFicha {
    if (!this.respuestas[num]) {
      this.respuestas[num] = { superior: null, inferior: null };
    }
    return this.respuestas[num];
  }

  tieneRespuesta(num: number): boolean {
    const r = this.respuestas[num];
    return r !== undefined && r.superior !== null && r.inferior !== null;
  }

  marcarSuperior(num: number, val: number): void {
    const r = this.getRespuesta(num);
    r.superior = val;
    this.emitir();
  }

  marcarInferior(num: number, val: number): void {
    const r = this.getRespuesta(num);
    r.inferior = val;
    this.emitir();
  }

  seleccionarItem(idx: number): void {
    this.itemActual.set(idx);
  }

  anterior(): void {
    if (this.itemActual() > 0) {
      this.itemActual.update(v => v - 1);
    }
  }

  siguiente(): void {
    if (this.itemActual() < this.items.length - 1) {
      this.itemActual.update(v => v + 1);
    }
  }

  private emitir(): void {
    this.respuestasChange.emit(JSON.stringify(this.respuestas));
  }
}

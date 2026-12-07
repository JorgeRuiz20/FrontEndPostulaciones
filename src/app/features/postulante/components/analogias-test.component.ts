import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ItemAnalogiaWais } from '../../../core/models/models';

@Component({
  selector: 'app-analogias-test',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="analogias-container fade-in">
      <div class="test-instructions-box">
        <strong>Instrucciones:</strong> Lea cada par de conceptos y seleccione la alternativa que mejor exprese en qué se parecen.
      </div>

      <div class="status-indicator">
        <span>Progreso: <strong>{{ contarRespondidas() }} de {{ items.length }} preguntas contestadas</strong></span>
      </div>

      <div class="items-list">
        <div
          *ngFor="let item of items"
          class="analogia-item-card"
          [class.item-done]="!!respuestas[item.numero]">

          <div class="item-title-row">
            <span class="item-badge">{{ item.numero }}</span>
            <span class="conceptos-text">¿En qué se parecen <strong>{{ item.concepto1 }}</strong> y <strong>{{ item.concepto2 }}</strong>?</span>
            <span class="done-mark" *ngIf="!!respuestas[item.numero]">✓</span>
          </div>

          <div class="options-grid" role="radiogroup" [attr.aria-label]="'Pregunta ' + item.numero">
            <button
              type="button"
              *ngFor="let alt of item.alternativas || []; let idx = index"
              class="option-btn"
              [class.selected]="respuestas[item.numero] === alt.id"
              (click)="seleccionar(item.numero, alt.id)">
              <span class="opt-letter">{{ letras[idx] || (idx + 1) }}</span>
              <span class="opt-text">{{ alt.texto }}</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .analogias-container { display: flex; flex-direction: column; gap: 1.5rem; }
    .test-instructions-box {
      background: #eff6ff; border-left: 4px solid #3b82f6; padding: 1rem 1.25rem;
      border-radius: var(--radius-sm); font-size: 0.95rem; color: #1e3a8a; line-height: 1.4;
    }
    .status-indicator {
      background: white; padding: 0.75rem 1.25rem; border-radius: var(--radius-md);
      border: 1px solid var(--color-border); font-size: 0.95rem;
    }
    .items-list { display: flex; flex-direction: column; gap: 1rem; }
    .analogia-item-card {
      background: white; border-radius: var(--radius-md); border: 1px solid var(--color-border);
      padding: 1.25rem 1.5rem; box-shadow: var(--shadow-sm); transition: border-color 0.2s ease;
    }
    .analogia-item-card.item-done { border-color: #86efac; }
    .item-title-row { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.9rem; }
    .item-badge {
      background: #1e293b; color: white; width: 28px; height: 28px; border-radius: 50%;
      display: inline-flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 0.85rem; flex-shrink: 0;
    }
    .conceptos-text { font-size: 1.05rem; color: #0f172a; flex: 1; }
    .done-mark { color: #16a34a; font-weight: 800; font-size: 1.15rem; }
    .options-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0.6rem;
    }
    .option-btn {
      display: flex; align-items: flex-start; gap: 0.65rem; text-align: left;
      padding: 0.75rem 0.9rem; border-radius: var(--radius-sm);
      border: 1px solid #cbd5e1; background: #f8fafc; cursor: pointer;
      transition: all 0.15s ease; font-size: 0.92rem; color: #1e293b;
    }
    .option-btn:hover { border-color: #3b82f6; background: #eff6ff; }
    .option-btn.selected {
      border-color: #2563eb; background: #dbeafe; color: #1e3a8a; font-weight: 600;
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.18);
    }
    .opt-letter {
      width: 22px; height: 22px; border-radius: 4px; background: white; border: 1px solid #cbd5e1;
      display: inline-flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 0.78rem; flex-shrink: 0; color: #475569;
    }
    .option-btn.selected .opt-letter {
      background: #2563eb; border-color: #2563eb; color: white;
    }
    .opt-text { line-height: 1.35; }
  `]
})
export class AnalogiasTestComponent implements OnInit {
  @Input() items: ItemAnalogiaWais[] = [];
  @Input() initialRespuestas: string | null = null;
  @Output() respuestasChange = new EventEmitter<string>();

  readonly letras = ['A', 'B', 'C', 'D', 'E', 'F'];
  respuestas: Record<number, string> = {};

  ngOnInit(): void {
    if (this.initialRespuestas) {
      try {
        const parsed = JSON.parse(this.initialRespuestas);
        if (parsed && typeof parsed === 'object') {
          this.respuestas = parsed;
        }
      } catch {
        // Ignorar JSON inválido
      }
    }
  }

  seleccionar(numero: number, altId: string): void {
    this.respuestas[numero] = altId;
    this.respuestasChange.emit(JSON.stringify(this.respuestas));
  }

  contarRespondidas(): number {
    return this.items.filter(i => !!this.respuestas[i.numero]).length;
  }
}

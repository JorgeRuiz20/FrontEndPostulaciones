import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ItemAnalogiaWais } from '../../../core/models/models';

@Component({
  selector: 'app-analogias-test',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="analogias-container fade-in">
      <div class="test-instructions-box">
        <strong>Instrucciones:</strong> Indique en qué se parecen los dos conceptos de cada ítem.
        <br>
        <em>Ejemplo:</em> <strong>Dos – Siete</strong> → <em>"Ambos son números, ambas son cifras."</em>
      </div>

      <div class="status-indicator">
        <span>Progreso: <strong>{{ contarRespondidas() }} de {{ items.length }} preguntas contestadas</strong></span>
      </div>

      <div class="items-list">
        <div 
          *ngFor="let item of items" 
          class="analogia-item-card"
          [class.item-done]="!!respuestas[item.numero]?.trim()">
          
          <div class="item-title-row">
            <span class="item-badge">{{ item.numero }}</span>
            <span class="conceptos-text">{{ item.concepto1 }} &mdash; {{ item.concepto2 }}</span>
            <span class="done-mark" *ngIf="!!respuestas[item.numero]?.trim()">✓</span>
          </div>

          <div class="input-row">
            <textarea
              rows="2"
              [(ngModel)]="respuestas[item.numero]"
              (ngModelChange)="onCambio()"
              placeholder="Explique aquí en qué se parecen...">
            </textarea>
          </div>

        </div>
      </div>

    </div>
  `,
  styles: [`
    .analogias-container {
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
    .status-indicator {
      background: white;
      padding: 0.75rem 1.25rem;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      font-size: 0.95rem;
    }
    .items-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .analogia-item-card {
      background: white;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      padding: 1.25rem 1.5rem;
      box-shadow: var(--shadow-sm);
      transition: border-color 0.2s ease;
    }
    .analogia-item-card.item-done {
      border-color: #86efac;
    }
    .item-title-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }
    .item-badge {
      background: #f1f5f9;
      color: var(--color-text-main);
      font-weight: 800;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
    }
    .conceptos-text {
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--color-text-main);
    }
    .done-mark {
      color: #16a34a;
      font-weight: bold;
      margin-left: auto;
    }
    .input-row textarea {
      width: 100%;
      padding: 0.75rem 1rem;
      font-size: 0.95rem;
      font-family: inherit;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      outline: none;
      resize: vertical;
      transition: border-color 0.2s ease;
    }
    .input-row textarea:focus {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 3px rgba(240, 90, 34, 0.15);
    }
  `]
})
export class AnalogiasTestComponent implements OnInit {
  @Input() items: ItemAnalogiaWais[] = [];
  @Input() initialRespuestas: string | null = null;
  @Output() respuestasChange = new EventEmitter<string>();

  respuestas: { [numero: number]: string } = {};

  ngOnInit(): void {
    if (this.initialRespuestas) {
      try {
        this.respuestas = JSON.parse(this.initialRespuestas);
      } catch {
        this.respuestas = {};
      }
    }
  }

  contarRespondidas(): number {
    return this.items.filter(it => !!this.respuestas[it.numero]?.trim()).length;
  }

  onCambio(): void {
    this.respuestasChange.emit(JSON.stringify(this.respuestas));
  }
}

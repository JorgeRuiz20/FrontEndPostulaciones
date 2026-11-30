import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ItemComprensionWais } from '../../../core/models/models';

@Component({
  selector: 'app-comprension-test',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="comprension-container fade-in">
      <div class="test-instructions-box">
        <strong>Instrucciones:</strong> Conteste las siguientes preguntas argumentando con claridad y sentido común según su propio criterio y experiencia.
      </div>

      <div class="status-indicator">
        <span>Progreso: <strong>{{ contarRespondidas() }} de {{ items.length }} preguntas contestadas</strong></span>
      </div>

      <div class="items-list">
        <div 
          *ngFor="let item of items" 
          class="comprension-card"
          [class.item-done]="!!respuestas[item.numero]?.trim()">
          
          <div class="item-header">
            <span class="q-badge">{{ item.numero }}</span>
            <h4 class="q-title">{{ item.pregunta }}</h4>
            <span class="done-mark" *ngIf="!!respuestas[item.numero]?.trim()">✓</span>
          </div>

          <div class="input-wrapper">
            <textarea
              rows="3"
              [(ngModel)]="respuestas[item.numero]"
              (ngModelChange)="onCambio()"
              placeholder="Escriba su respuesta detallada aquí...">
            </textarea>
          </div>

        </div>
      </div>

    </div>
  `,
  styles: [`
    .comprension-container {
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
      gap: 1.25rem;
    }
    .comprension-card {
      background: white;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      padding: 1.5rem;
      box-shadow: var(--shadow-sm);
      transition: border-color 0.2s ease;
    }
    .comprension-card.item-done {
      border-color: #86efac;
    }
    .item-header {
      display: flex;
      align-items: flex-start;
      gap: 0.85rem;
      margin-bottom: 0.9rem;
    }
    .q-badge {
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
      flex-shrink: 0;
      margin-top: 2px;
    }
    .q-title {
      font-size: 1.05rem;
      font-weight: 700;
      color: var(--color-text-main);
      line-height: 1.4;
      flex: 1;
    }
    .done-mark {
      color: #16a34a;
      font-weight: bold;
    }
    .input-wrapper textarea {
      width: 100%;
      padding: 0.85rem 1rem;
      font-size: 0.95rem;
      font-family: inherit;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      outline: none;
      resize: vertical;
      transition: border-color 0.2s ease;
    }
    .input-wrapper textarea:focus {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 3px rgba(240, 90, 34, 0.15);
    }
  `]
})
export class ComprensionTestComponent implements OnInit {
  @Input() items: ItemComprensionWais[] = [];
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

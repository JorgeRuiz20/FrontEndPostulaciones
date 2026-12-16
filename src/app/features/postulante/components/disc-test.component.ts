import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GrupoDisc } from '../../../core/models/models';

interface RespuestaDiscGrupo {
  mas: string | null;
  menos: string | null;
}

@Component({
  selector: 'app-disc-test',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="disc-container fade-in">
      <div class="test-instructions-box">
        <strong>Instrucciones:</strong> En cada uno de los 28 grupos de palabras, escoja la palabra que <strong>MÁS</strong> lo(a) represente y márquela en la columna <strong>MÁS (+)</strong>, y escoja la palabra que <strong>MENOS</strong> lo(a) represente y márquela en la columna <strong>MENOS (-)</strong>.
        <br>
        <span class="warning-text">* Nota: No puede seleccionar la misma palabra en ambas columnas dentro de un mismo grupo.</span>
      </div>

      <!-- Resumen de avance del test DISC -->
      <div class="disc-status-bar">
        <span>Progreso: <strong>{{ contarGruposCompletos() }} de {{ grupos.length }} grupos contestados</strong></span>
      </div>

      <!-- Cuadrícula de 28 grupos -->
      <div class="grupos-grid">
        <div 
          *ngFor="let g of grupos" 
          class="grupo-card"
          [class.grupo-completo]="esGrupoCompleto(g.numero)">
          
          <div class="grupo-header">
            <span class="grupo-num">Grupo {{ g.numero }}</span>
            <span class="grupo-check" *ngIf="esGrupoCompleto(g.numero)">✓ Listo</span>
          </div>

          <table class="grupo-table">
            <thead>
              <tr>
                <th class="th-palabra">Palabra</th>
                <th class="th-opt">MÁS (+)</th>
                <th class="th-opt">MENOS (-)</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of g.palabras" [class.row-selected]="getRespuesta(g.numero).mas === item.palabra || getRespuesta(g.numero).menos === item.palabra">
                <td class="td-palabra">{{ item.palabra }}</td>
                
                <!-- Columna MÁS -->
                <td class="td-opt">
                  <input 
                    type="radio" 
                    [name]="'mas_' + g.numero"
                    [value]="item.palabra"
                    [checked]="getRespuesta(g.numero).mas === item.palabra"
                    (change)="marcarMas(g.numero, item.palabra)"
                  />
                </td>

                <!-- Columna MENOS -->
                <td class="td-opt">
                  <input 
                    type="radio" 
                    [name]="'menos_' + g.numero"
                    [value]="item.palabra"
                    [checked]="getRespuesta(g.numero).menos === item.palabra"
                    (change)="marcarMenos(g.numero, item.palabra)"
                  />
                </td>
              </tr>
            </tbody>
          </table>

        </div>
      </div>

    </div>
  `,
  styles: [`
    .disc-container {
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
    .warning-text {
      font-size: 0.85rem;
      color: #b45309;
      font-weight: 600;
      margin-top: 0.35rem;
      display: inline-block;
    }
    .disc-status-bar {
      background: white;
      padding: 0.85rem 1.25rem;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      font-size: 0.95rem;
    }
    .grupos-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
      gap: 1.25rem;
    }
    .grupo-card {
      background: white;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      overflow: hidden;
      box-shadow: var(--shadow-sm);
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .grupo-card.grupo-completo {
      border-color: #86efac;
    }
    .grupo-header {
      background: #f8fafc;
      padding: 0.75rem 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--color-border);
    }
    .grupo-num {
      font-weight: 800;
      font-size: 0.95rem;
      color: var(--color-text-main);
    }
    .grupo-check {
      color: #16a34a;
      font-size: 0.8rem;
      font-weight: 700;
    }
    .grupo-table {
      width: 100%;
      border-collapse: collapse;
    }
    .grupo-table th {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 0.5rem 0.75rem;
      color: var(--color-text-muted);
      background: #fafafa;
      border-bottom: 1px solid var(--color-border);
    }
    .th-palabra {
      text-align: left;
    }
    .th-opt {
      text-align: center;
      width: 60px;
    }
    .grupo-table td {
      padding: 0.65rem 0.75rem;
      border-bottom: 1px solid #f1f5f9;
      font-size: 0.9rem;
    }
    .td-palabra {
      font-weight: 500;
      color: var(--color-text-main);
    }
    .td-opt {
      text-align: center;
    }
    .td-opt input[type="radio"] {
      cursor: pointer;
      width: 18px;
      height: 18px;
      accent-color: var(--color-primary);
    }
    .row-selected {
      background-color: #fffaf5;
    }
  `]
})
export class DiscTestComponent implements OnInit {
  @Input() grupos: GrupoDisc[] = [];
  @Input() initialRespuestas: string | null = null;
  @Output() respuestasChange = new EventEmitter<string>();

  respuestas: { [grupoNum: number]: RespuestaDiscGrupo } = {};

  ngOnInit(): void {
    if (this.initialRespuestas) {
      try {
        this.respuestas = JSON.parse(this.initialRespuestas);
      } catch {
        this.respuestas = {};
      }
    }
  }

  getRespuesta(grupoNum: number): RespuestaDiscGrupo {
    if (!this.respuestas[grupoNum]) {
      this.respuestas[grupoNum] = { mas: null, menos: null };
    }
    return this.respuestas[grupoNum];
  }

  esGrupoCompleto(grupoNum: number): boolean {
    const r = this.respuestas[grupoNum];
    return !!r && !!r.mas && !!r.menos;
  }

  contarGruposCompletos(): number {
    return this.grupos.filter(g => this.esGrupoCompleto(g.numero)).length;
  }

  marcarMas(grupoNum: number, palabra: string): void {
    const r = this.getRespuesta(grupoNum);
    // Si ya era menos, quitamos menos para evitar conflicto
    if (r.menos === palabra) {
      r.menos = null;
    }
    r.mas = palabra;
    this.emitir();
  }

  marcarMenos(grupoNum: number, palabra: string): void {
    const r = this.getRespuesta(grupoNum);
    // Si ya era más, quitamos más para evitar conflicto
    if (r.mas === palabra) {
      r.mas = null;
    }
    r.menos = palabra;
    this.emitir();
  }

  private emitir(): void {
    this.respuestasChange.emit(JSON.stringify(this.respuestas));
  }
}

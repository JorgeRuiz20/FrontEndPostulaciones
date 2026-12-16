import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ItemInstruccionCompleja } from '../../../core/models/models';

interface MarcaFila {
  c1: boolean;
  c2: boolean;
  c3: boolean;
}

@Component({
  selector: 'app-instrucciones-test',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="ic-container fade-in">
      <div class="reglas-card">
        <h3>SIGUIENDO INSTRUCCIONES COMPLEJAS</h3>
        <ul class="reglas-list">
          <li><strong>Columna 1:</strong> Marque con una <strong>(X)</strong> a la altura de cada seguro de <strong>incendios o de accidentes</strong> desde <strong>1,500 a 4,500 soles inclusive</strong>, contratado entre el <strong>15 de Marzo de 1916 y el 10 de Mayo de 1917</strong>.</li>
          <li><strong>Columna 2:</strong> Marque con una <strong>(X)</strong> a la altura de cada seguro de <strong>vida o de accidentes</strong>, <strong>hasta 3,000 soles inclusive</strong>, contratado entre el <strong>15 de Octubre de 1916 y el 20 de Agosto de 1917</strong>.</li>
          <li><strong>Columna 3:</strong> Marque con una <strong>(X)</strong> a la altura de cada seguro de <strong>incendios o de vida</strong>, desde <strong>2,000 a 5,000 soles inclusive</strong>, contratado entre el <strong>10 de Febrero de 1916 y el 15 de Junio de 1917</strong>.</li>
        </ul>
        <p class="trabaje-deprisa">TRABAJE DEPRISA PROCURANDO NO EQUIVOCARSE</p>
      </div>

      <div class="tabla-card">
        <table class="ic-table">
          <thead>
            <tr>
              <th>#</th>
              <th>CANTIDAD</th>
              <th>CLASE DE SEGURO</th>
              <th>FECHA</th>
              <th class="col-check">1</th>
              <th class="col-check">2</th>
              <th class="col-check">3</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let item of items">
              <td class="td-num">{{ item.fila }}</td>
              <td>{{ item.cantidadTexto }}</td>
              <td>{{ item.claseSeguro }}</td>
              <td>{{ item.fechaTexto }}</td>
              <td class="col-check" (click)="toggle(item.fila, 'c1')">
                <span class="x-box" [class.checked]="getFila(item.fila).c1">{{ getFila(item.fila).c1 ? 'X' : '' }}</span>
              </td>
              <td class="col-check" (click)="toggle(item.fila, 'c2')">
                <span class="x-box" [class.checked]="getFila(item.fila).c2">{{ getFila(item.fila).c2 ? 'X' : '' }}</span>
              </td>
              <td class="col-check" (click)="toggle(item.fila, 'c3')">
                <span class="x-box" [class.checked]="getFila(item.fila).c3">{{ getFila(item.fila).c3 ? 'X' : '' }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .ic-container { display: flex; flex-direction: column; gap: 1.5rem; }
    .reglas-card { background: #eff6ff; border-left: 4px solid #3b82f6; padding: 1.25rem 1.5rem; border-radius: var(--radius-sm); color: #1e3a8a; }
    .reglas-card h3 { font-size: 1.05rem; font-weight: 800; margin-bottom: 0.75rem; }
    .reglas-list { margin-left: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.92rem; line-height: 1.45; }
    .trabaje-deprisa { margin-top: 0.85rem; font-weight: 800; font-size: 0.9rem; text-align: center; color: #b45309; letter-spacing: 0.04em; }
    .tabla-card { background: white; border-radius: var(--radius-md); border: 1px solid var(--color-border); overflow-x: auto; box-shadow: var(--shadow-sm); }
    .ic-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    .ic-table th { background: #f8fafc; padding: 0.75rem 1rem; text-align: left; font-weight: 800; border-bottom: 2px solid var(--color-border); color: var(--color-text-main); }
    .ic-table td { padding: 0.55rem 1rem; border-bottom: 1px solid #f1f5f9; }
    .ic-table tr:hover { background: #fafafa; }
    .td-num { font-weight: 700; color: var(--color-text-muted); width: 40px; }
    .col-check { text-align: center !important; width: 70px; cursor: pointer; user-select: none; }
    .x-box { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 28px; border: 1px solid #cbd5e1; border-radius: 4px; font-weight: 800; font-size: 1rem; background: white; transition: all 0.15s ease; }
    .x-box:hover { border-color: var(--color-primary); }
    .x-box.checked { background: var(--color-primary); color: white; border-color: var(--color-primary); }
    @media (max-width: 640px) {
      .reglas-card { padding: 1rem; }
      .ic-table th, .ic-table td { padding: 0.5rem 0.5rem; font-size: 0.82rem; }
      .col-check { width: 50px; }
      .x-box { width: 34px; height: 34px; }
    }
  `]
})
export class InstruccionesTestComponent implements OnInit {
  @Input() items: ItemInstruccionCompleja[] = [];
  @Input() initialRespuestas: string | null = null;
  @Output() respuestasChange = new EventEmitter<string>();

  respuestas: { [fila: number]: MarcaFila } = {};

  ngOnInit(): void {
    if (this.initialRespuestas) {
      try {
        this.respuestas = JSON.parse(this.initialRespuestas);
      } catch {
        this.respuestas = {};
      }
    }
  }

  getFila(fila: number): MarcaFila {
    if (!this.respuestas[fila]) {
      this.respuestas[fila] = { c1: false, c2: false, c3: false };
    }
    return this.respuestas[fila];
  }

  toggle(fila: number, col: 'c1' | 'c2' | 'c3'): void {
    const f = this.getFila(fila);
    f[col] = !f[col];
    this.respuestasChange.emit(JSON.stringify(this.respuestas));
  }
}

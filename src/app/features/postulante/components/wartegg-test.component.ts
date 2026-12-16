import { Component, Input, Output, EventEmitter, OnInit, AfterViewInit, ViewChildren, QueryList, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ItemWartegg } from '../../../core/models/models';

interface WarteggState {
  titulos: { [cuadro: number]: string };
  ordenes: { [cuadro: number]: number | null };
  dibujosBase64: { [cuadro: number]: string };
  masGusto: string;
  menosGusto: string;
  masFacil: string;
  masDificil: string;
}

@Component({
  selector: 'app-wartegg-test',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="wartegg-container fade-in">
      <div class="test-instructions-box">
        <strong>Instrucciones:</strong> En cada uno de los 8 recuadros encontrará un estímulo gráfico inicial.
        Complete cada cuadro realizando el dibujo que prefiera utilizando el ratón o pantalla táctil. 
        Para cada dibujo, asigne un título breve e indique el orden en que lo dibujó (1 al 8).
        Al finalizar los 8 dibujos, conteste las 4 preguntas de preferencia en la parte inferior.
      </div>

      <!-- Barra de herramientas de dibujo -->
      <div class="drawing-tools-bar">
        <span class="tool-label">Herramienta:</span>
        <button 
          type="button" 
          class="tool-btn" 
          [class.active]="herramienta === 'lapiz'" 
          (click)="seleccionarHerramienta('lapiz')">
          ✏️ Lápiz
        </button>
        <button 
          type="button" 
          class="tool-btn" 
          [class.active]="herramienta === 'borrador'" 
          (click)="seleccionarHerramienta('borrador')">
          🧹 Borrador
        </button>
        <span class="tool-sep">|</span>
        <span class="tool-label">Grosor:</span>
        <button 
          type="button" 
          class="tool-btn" 
          [class.active]="grosor === 2" 
          (click)="grosor = 2">
          Fino
        </button>
        <button 
          type="button" 
          class="tool-btn" 
          [class.active]="grosor === 4" 
          (click)="grosor = 4">
          Medio
        </button>
      </div>

      <!-- Cuadrícula de 8 recuadros (2 filas de 4 columnas) -->
      <div class="wartegg-grid">
        <div *ngFor="let item of items; let idx = index" class="cuadro-card">
          <div class="cuadro-card-header">
            <span class="cuadro-num">Cuadro {{ item.cuadroNumero }}</span>
            <button type="button" class="btn-clear" (click)="limpiarCanvas(item.cuadroNumero)">
              Limpiar
            </button>
          </div>

          <!-- Canvas interactivo con el estímulo de fondo -->
          <div class="canvas-wrapper">
            <canvas 
              #canvasRef
              [attr.data-cuadro]="item.cuadroNumero"
              width="560" 
              height="560" 
              class="wartegg-canvas"
              (mousedown)="iniciarTrazo($event, item.cuadroNumero)"
              (mousemove)="moverTrazo($event, item.cuadroNumero)"
              (mouseup)="terminarTrazo(item.cuadroNumero)"
              (mouseleave)="terminarTrazo(item.cuadroNumero)"
              (touchstart)="iniciarTrazoTouch($event, item.cuadroNumero)"
              (touchmove)="moverTrazoTouch($event, item.cuadroNumero)"
              (touchend)="terminarTrazo(item.cuadroNumero)">
            </canvas>
          </div>

          <!-- Metadatos del cuadro: Título y Orden -->
          <div class="cuadro-meta-inputs">
            <div class="input-group">
              <label>Título del dibujo {{ item.cuadroNumero }}:</label>
              <input 
                type="text" 
                [(ngModel)]="state.titulos[item.cuadroNumero]" 
                (ngModelChange)="onCambio()"
                placeholder="Ej. Casa, Barco, Sol..."
              />
            </div>
            <div class="input-group orden-input">
              <label>Orden:</label>
              <select [(ngModel)]="state.ordenes[item.cuadroNumero]" (ngModelChange)="onCambio()">
                <option [ngValue]="null">-</option>
                <option *ngFor="let n of [1,2,3,4,5,6,7,8]" [ngValue]="n">{{ n }}°</option>
              </select>
            </div>
          </div>

        </div>
      </div>

      <!-- Preguntas finales de preferencia (Wartegg oficial) -->
      <div class="preguntas-finales-card">
        <h3>Preguntas complementarias:</h3>
        <div class="preguntas-grid">
          <div class="pref-field">
            <label>1. Dibujo que más le gustó:</label>
            <input 
              type="text" 
              [(ngModel)]="state.masGusto" 
              (ngModelChange)="onCambio()" 
              placeholder="Indique número o título"
            />
          </div>
          <div class="pref-field">
            <label>2. Dibujo que menos le gustó:</label>
            <input 
              type="text" 
              [(ngModel)]="state.menosGusto" 
              (ngModelChange)="onCambio()" 
              placeholder="Indique número o título"
            />
          </div>
          <div class="pref-field">
            <label>3. Dibujo que le pareció más fácil:</label>
            <input 
              type="text" 
              [(ngModel)]="state.masFacil" 
              (ngModelChange)="onCambio()" 
              placeholder="Indique número o título"
            />
          </div>
          <div class="pref-field">
            <label>4. Dibujo que le pareció más difícil:</label>
            <input 
              type="text" 
              [(ngModel)]="state.masDificil" 
              (ngModelChange)="onCambio()" 
              placeholder="Indique número o título"
            />
          </div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .wartegg-container {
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
    .drawing-tools-bar {
      background: white;
      padding: 0.75rem 1.25rem;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .tool-label {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--color-text-muted);
      text-transform: uppercase;
    }
    .tool-btn {
      padding: 0.45rem 0.85rem;
      border: 1px solid var(--color-border);
      background: #f8fafc;
      border-radius: var(--radius-sm);
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .tool-btn.active {
      background: var(--color-primary);
      color: white;
      border-color: var(--color-primary);
    }
    .tool-sep {
      color: var(--color-border);
      margin: 0 0.25rem;
    }
    .wartegg-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr));
      gap: 1.5rem;
    }
    .cuadro-card {
      background: white;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      padding: 1.25rem;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .cuadro-card-header {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }
    .cuadro-num {
      font-weight: 800;
      font-size: 1rem;
      color: var(--color-text-main);
    }
    .btn-clear {
      background: transparent;
      border: none;
      color: #ef4444;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-clear:hover {
      text-decoration: underline;
    }
    .canvas-wrapper {
      width: 100%;
      max-width: 280px;
      aspect-ratio: 1;
      box-sizing: border-box;
      border: 3px solid #1e293b;
      border-radius: 4px;
      position: relative;
      background: #ffffff;
      touch-action: none;
      box-shadow: 0 2px 6px rgba(0,0,0,0.1);
    }
    .wartegg-canvas {
      width: 100%;
      height: 100%;
      display: block;
      cursor: crosshair;
    }
    .cuadro-meta-inputs {
      width: 100%;
      margin-top: 1rem;
      display: flex;
      gap: 0.75rem;
    }
    .input-group {
      flex: 1;
    }
    .input-group.orden-input {
      flex: 0 0 75px;
    }
    .input-group label {
      display: block;
      font-size: 0.75rem;
      font-weight: 700;
      margin-bottom: 0.3rem;
      color: var(--color-text-muted);
    }
    .input-group input, .input-group select {
      width: 100%;
      padding: 0.5rem 0.65rem;
      font-size: 0.85rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      outline: none;
    }
    .input-group input:focus, .input-group select:focus {
      border-color: var(--color-primary);
    }
    .preguntas-finales-card {
      background: white;
      padding: 1.5rem;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border);
      box-shadow: var(--shadow-sm);
    }
    .preguntas-finales-card h3 {
      font-size: 1.15rem;
      font-weight: 800;
      margin-bottom: 1.25rem;
      color: var(--color-text-main);
    }
    .preguntas-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
      gap: 1.25rem;
    }
    .pref-field label {
      display: block;
      font-size: 0.88rem;
      font-weight: 700;
      margin-bottom: 0.4rem;
      color: var(--color-text-main);
    }
    .pref-field input {
      width: 100%;
      padding: 0.7rem 0.85rem;
      font-size: 0.9rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      outline: none;
    }
    .pref-field input:focus {
      border-color: var(--color-primary);
    }
    @media (max-width: 640px) {
      .cuadro-card { padding: 0.9rem; }
      .preguntas-finales-card { padding: 1rem; }
      .cuadro-meta-inputs { flex-direction: column; }
      .input-group.orden-input { flex: 1; }
    }
  `]
})
export class WarteggTestComponent implements OnInit, AfterViewInit {
  @Input() items: ItemWartegg[] = [];
  @Input() initialRespuestas: string | null = null;
  @Output() respuestasChange = new EventEmitter<string>();

  @ViewChildren('canvasRef') canvasRefs!: QueryList<ElementRef<HTMLCanvasElement>>;

  herramienta: 'lapiz' | 'borrador' = 'lapiz';
  grosor = 2;

  state: WarteggState = {
    titulos: {},
    ordenes: {},
    dibujosBase64: {},
    masGusto: '',
    menosGusto: '',
    masFacil: '',
    masDificil: ''
  };

  private dibujando = false;
  private canvasContexts = new Map<number, CanvasRenderingContext2D>();

  ngOnInit(): void {
    if (this.initialRespuestas) {
      try {
        const parsed = JSON.parse(this.initialRespuestas);
        this.state = { ...this.state, ...parsed };
      } catch {
        // Inicial
      }
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.inicializarCanvases();
    }, 150);
  }

  seleccionarHerramienta(h: 'lapiz' | 'borrador'): void {
    this.herramienta = h;
  }

  private inicializarCanvases(): void {
    this.canvasRefs.forEach(ref => {
      const el = ref.nativeElement;
      const num = parseInt(el.getAttribute('data-cuadro') || '1', 10);
      const ctx = el.getContext('2d');
      if (ctx) {
        this.canvasContexts.set(num, ctx);
        this.cargarFondoEstimulo(num, el, ctx);
      }
    });
  }

  private cargarFondoEstimulo(num: number, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
    const item = this.items.find(i => i.cuadroNumero === num);
    if (!item) return;

    // Si ya había dibujo guardado previamente
    if (this.state.dibujosBase64[num]) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        if (num === 2 && img.naturalWidth === 280 && img.naturalHeight === 280) {
          this.quitarFranjaAntigua(ctx);
        }
      };
      img.src = this.state.dibujosBase64[num];
    } else {
      // Recortar únicamente el interior blanco de cada cuadro de la hoja original.
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const columnas = [130, 500, 863, 1225];
        const anchos = [328, 321, 319, 318];
        const indice = (num - 1) % 4;
        const fuenteY = num <= 4 ? 577 : 1015;
        const fuenteAlto = num <= 4 ? 321 : 321;
        ctx.drawImage(img, columnas[indice], fuenteY, anchos[indice], fuenteAlto, 0, 0, canvas.width, canvas.height);
      };
      img.onerror = () => {
        // Fallback si no carga imagen: dibujar fondo blanco
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      };
      img.src = 'assets/pruebas/wartegg/hoja_completa.png';
    }
  }

  private quitarFranjaAntigua(ctx: CanvasRenderingContext2D): void {
    const width = ctx.canvas.width;
    const height = Math.ceil(ctx.canvas.height * 0.2);
    const image = ctx.getImageData(0, 0, width, height);
    const rows: number[] = [];
    for (let y = 0; y < height; y++) {
      let dark = 0;
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (image.data[i] < 55 && image.data[i + 1] < 55 && image.data[i + 2] < 55) dark++;
      }
      if (dark > width * 0.95) rows.push(y);
    }
    // La franja histórica ocupa muchas filas completas; no tocar trazos normales.
    if (rows.length < ctx.canvas.height * 0.04) return;
    // Incluir los bordes antialiasados grises, que quedan junto a la franja negra.
    const first = Math.max(0, rows[0] - 4);
    const last = Math.min(height - 1, rows[rows.length - 1] + 4);
    for (let y = first; y <= last; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        image.data[i] = 255; image.data[i + 1] = 255; image.data[i + 2] = 255; image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  iniciarTrazo(e: MouseEvent, cuadroNum: number): void {
    this.dibujando = true;
    const ctx = this.canvasContexts.get(cuadroNum);
    if (!ctx) return;

    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const x = (e.clientX - rect.left) * ctx.canvas.width / rect.width;
    const y = (e.clientY - rect.top) * ctx.canvas.height / rect.height;

    ctx.beginPath();
    ctx.moveTo(x, y);
    this.aplicarEstiloTrazo(ctx);
  }

  moverTrazo(e: MouseEvent, cuadroNum: number): void {
    if (!this.dibujando) return;
    const ctx = this.canvasContexts.get(cuadroNum);
    if (!ctx) return;

    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const x = (e.clientX - rect.left) * ctx.canvas.width / rect.width;
    const y = (e.clientY - rect.top) * ctx.canvas.height / rect.height;

    ctx.lineTo(x, y);
    ctx.stroke();
  }

  iniciarTrazoTouch(e: TouchEvent, cuadroNum: number): void {
    e.preventDefault();
    if (e.touches.length === 0) return;
    this.dibujando = true;
    const ctx = this.canvasContexts.get(cuadroNum);
    if (!ctx) return;

    const touch = e.touches[0];
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const x = (touch.clientX - rect.left) * ctx.canvas.width / rect.width;
    const y = (touch.clientY - rect.top) * ctx.canvas.height / rect.height;

    ctx.beginPath();
    ctx.moveTo(x, y);
    this.aplicarEstiloTrazo(ctx);
  }

  moverTrazoTouch(e: TouchEvent, cuadroNum: number): void {
    e.preventDefault();
    if (!this.dibujando || e.touches.length === 0) return;
    const ctx = this.canvasContexts.get(cuadroNum);
    if (!ctx) return;

    const touch = e.touches[0];
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const x = (touch.clientX - rect.left) * ctx.canvas.width / rect.width;
    const y = (touch.clientY - rect.top) * ctx.canvas.height / rect.height;

    ctx.lineTo(x, y);
    ctx.stroke();
  }

  terminarTrazo(cuadroNum: number): void {
    if (!this.dibujando) return;
    this.dibujando = false;

    // Guardar imagen en base64
    const ref = this.canvasRefs.find(r => r.nativeElement.getAttribute('data-cuadro') === cuadroNum.toString());
    if (ref) {
      this.state.dibujosBase64[cuadroNum] = ref.nativeElement.toDataURL('image/png');
      this.onCambio();
    }
  }

  limpiarCanvas(cuadroNum: number): void {
    const ref = this.canvasRefs.find(r => r.nativeElement.getAttribute('data-cuadro') === cuadroNum.toString());
    const ctx = this.canvasContexts.get(cuadroNum);
    if (ref && ctx) {
      delete this.state.dibujosBase64[cuadroNum];
      this.cargarFondoEstimulo(cuadroNum, ref.nativeElement, ctx);
      this.onCambio();
    }
  }

  private aplicarEstiloTrazo(ctx: CanvasRenderingContext2D): void {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (this.herramienta === 'borrador') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = this.grosor * 8;
    } else {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = this.grosor * 2;
    }
  }

  onCambio(): void {
    this.respuestasChange.emit(JSON.stringify(this.state));
  }
}

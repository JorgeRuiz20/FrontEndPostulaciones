import { Injectable, inject } from '@angular/core';
import { DetalleEvaluacionPostulanteDto, DetallePostulanteDto } from '../models/models';
import { CatalogoService } from './catalogo.service';
import { firstValueFrom } from 'rxjs';

type Respuestas = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class ReportePostulantePdfService {
  private readonly catalogo = inject(CatalogoService);

  async descargar(postulante: DetallePostulanteDto): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const catalogos = await Promise.all(postulante.evaluaciones.map(async ev => {
      try { return await firstValueFrom(this.catalogo.obtenerPrueba(ev.codigoPrueba)); }
      catch { return null; }
    }));
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    const margin = 18;
    let y = 25;
    let page = 1;

    const header = (): void => {
      pdf.setFillColor(18, 47, 78);
      pdf.rect(0, 0, width, 17, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(255, 255, 255);
      pdf.text('HIALPESA  |  Portal de Evaluaciones', margin, 11);
      pdf.setTextColor(35, 47, 63);
    };
    const footer = (): void => {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(105, 117, 131);
      pdf.text('Documento confidencial - uso exclusivo de Recursos Humanos', margin, height - 10);
      pdf.text(String(page), width - margin, height - 10, { align: 'right' });
      pdf.setTextColor(35, 47, 63);
    };
    const nextPage = (): void => {
      footer();
      pdf.addPage();
      page++;
      header();
      y = 25;
    };
    const ensure = (space: number): void => {
      if (y + space > height - 20) nextPage();
    };
    const line = (label: string, value: unknown, indent = 0): void => {
      const text = `${label}: ${value === null || value === undefined || value === '' ? 'Sin respuesta' : String(value)}`;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      for (const part of pdf.splitTextToSize(text, width - 2 * margin - indent) as string[]) {
        ensure(6);
        pdf.text(part, margin + indent, y);
        y += 5;
      }
      y += 1;
    };
    const title = (text: string): void => {
      ensure(15);
      y += 4;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(13);
      pdf.setTextColor(18, 47, 78);
      pdf.text(text, margin, y);
      pdf.setTextColor(35, 47, 63);
      y += 9;
    };
    const date = (value?: string): string => value ? new Date(value).toLocaleString('es-PE') : '-';

    header();
    title('Expediente individual de evaluaciones');
    line('Postulante', `${postulante.nombres} ${postulante.apellidos}`);
    line('DNI', postulante.dni);
    line('Puesto', postulante.puesto);
    line('Proceso', postulante.procesoId);
    line('Correo', postulante.email);
    line('Generado', new Date().toLocaleString('es-PE'));
    line('Evaluaciones asignadas', postulante.evaluaciones.length);

    for (const [index, ev] of postulante.evaluaciones.entries()) {
      const catalogo = catalogos[index];
      const items = Array.isArray(catalogo?.contenido) ? catalogo.contenido as Respuestas[] : [];
      title(ev.tituloPrueba);
      if (catalogo?.instrucciones) line('Instrucciones', catalogo.instrucciones);
      line('Estado', ev.estado);
      line('Inicio', date(ev.fechaInicio));
      line('Fin', date(ev.fechaFin));
      line('Duración', `${ev.minutosUtilizados} de ${ev.minutosDuracion} minutos`);
      line('Cierre', ev.condicionCierre ?? '-');
      if (ev.resultadoResumen) line('Resultado registrado', ev.resultadoResumen);
      if (ev.puntajeTotal !== null && ev.puntajeTotal !== undefined) line('Puntaje registrado', ev.puntajeTotal);

      const data = this.parse(ev);
      if (!data) line('Respuestas', ev.respuestasJson ? 'No se pudieron interpretar las respuestas guardadas.' : 'Aún no registradas.');
      const answers = data ?? {};
      if (!catalogo && ev.tipoPrueba !== 'Wartegg') {
        line('Aviso', 'No se pudo cargar el catálogo necesario para mostrar las preguntas de esta prueba.');
        continue;
      }
      if (ev.tipoPrueba === 'DISC') {
        line('Criterio', 'Perfil calculado automáticamente; las elecciones MAS y MENOS se muestran por grupo.');
        for (const grupo of items) {
          const key = String(grupo['numero']);
          const selected = this.record(answers[key]);
          const palabras = Array.isArray(grupo['palabras']) ? grupo['palabras'] as Array<{ palabra: string }> : [];
          ensure(46);
          pdf.setFillColor(239, 246, 255); pdf.roundedRect(margin, y - 4, width - margin * 2, 42, 2, 2, 'F');
          pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10);
          pdf.text(`Grupo ${key}`, margin + 3, y + 1);
          pdf.text('MAS (+)', width - margin - 37, y + 1);
          pdf.text('MENOS (-)', width - margin - 18, y + 1);
          y += 7;
          for (const palabra of palabras) {
            pdf.setFont('helvetica', 'normal'); pdf.text(palabra.palabra, margin + 4, y);
            pdf.circle(width - margin - 31, y - 1, 2); pdf.circle(width - margin - 9, y - 1, 2);
            if (selected['mas'] === palabra.palabra) pdf.circle(width - margin - 31, y - 1, 1, 'F');
            if (selected['menos'] === palabra.palabra) pdf.circle(width - margin - 9, y - 1, 1, 'F');
            y += 7;
          }
          y += 6;
        }
      } else if (ev.tipoPrueba === 'DominosTIG') {
        line('Criterio', 'Se muestran las dos mitades elegidas; este módulo no registra una corrección automática.');
        const paginas = [...new Set(items.map(x => Number(x['paginaCuadernillo'])))].filter(Number.isFinite).sort((a, b) => a - b);
        for (const pagina of paginas) {
          const ejercicios = items.filter(x => Number(x['paginaCuadernillo']) === pagina);
          nextPage();
          title(`Dominós - página ${pagina} del cuadernillo`);
          const url = String(ejercicios[0]?.['imagenUrl'] ?? '');
          try {
            const image = await this.loadImage(url);
            const imageWidth = 150;
            const imageHeight = Math.min(170, imageWidth * image.naturalHeight / image.naturalWidth);
            ensure(imageHeight + 8);
            pdf.addImage(image, 'PNG', margin, y, imageWidth, imageHeight);
            y += imageHeight + 8;
          } catch { line('Imagen', 'No se pudo cargar la página del cuadernillo.'); }
          for (const ejercicio of ejercicios) {
            ensure(20);
            const key = String(ejercicio['numero']);
            const v = this.record(answers[key]);
            pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.text(`Ejercicio ${key}`, margin, y + 5);
            pdf.roundedRect(margin + 35, y - 1, 14, 15, 1, 1); pdf.line(margin + 35, y + 6, margin + 49, y + 6);
            pdf.text(String(v['superior'] ?? '?'), margin + 42, y + 4, { align: 'center' });
            pdf.text(String(v['inferior'] ?? '?'), margin + 42, y + 12, { align: 'center' });
            for (const [row, field] of ['superior', 'inferior'].entries()) {
              pdf.setFont('helvetica', 'normal'); pdf.text(row === 0 ? 'Superior' : 'Inferior', margin + 55, y + 3 + row * 8);
              for (let n = 0; n <= 6; n++) {
                const x = margin + 80 + n * 11; const yy = y - 2 + row * 8;
                if (v[field] === n) { pdf.setFillColor(240, 90, 34); pdf.roundedRect(x, yy, 8, 6, 1, 1, 'F'); pdf.setTextColor(255, 255, 255); }
                else { pdf.setDrawColor(180); pdf.roundedRect(x, yy, 8, 6, 1, 1); }
                pdf.text(String(n), x + 4, yy + 4.5, { align: 'center' }); pdf.setTextColor(35, 47, 63);
              }
            }
            y += 21;
          }
        }
      } else if (ev.tipoPrueba === 'AnalogiasWAIS' || ev.tipoPrueba === 'ComprensionWAIS') {
        line('Criterio', 'Respuestas abiertas para revisión profesional; sin calificación automática.');
        for (const question of items) {
          const key = String(question['numero']);
          const prompt = ev.tipoPrueba === 'AnalogiasWAIS'
            ? `${question['concepto1'] ?? ''} - ${question['concepto2'] ?? ''}`
            : String(question['pregunta'] ?? '');
          pdf.setFontSize(10);
          const prompts = pdf.splitTextToSize(`${key}. ${prompt}`, 162) as string[];
          const response = pdf.splitTextToSize(String(answers[key] || 'Sin respuesta'), 154) as string[];
          const minHeight = 20 + prompts.length * 5;
          ensure(Math.min(minHeight + 10, 245));
          pdf.setFillColor(239, 246, 255); pdf.roundedRect(margin, y - 3, 174, prompts.length * 5 + 7, 2, 2, 'F');
          pdf.setFont('helvetica', 'bold'); for (const part of prompts) { pdf.text(part, margin + 4, y + 2); y += 5; }
          y += 5;
          pdf.setFont('helvetica', 'normal');
          for (const part of response) { ensure(7); pdf.text(part, margin + 5, y); y += 5; }
          ensure(5); pdf.setDrawColor(190, 200, 210); pdf.line(margin + 3, y, margin + 171, y); y += 8;
        }
      } else if (ev.tipoPrueba === 'InstruccionesComplejas') {
        line('Criterio', 'Errores, omisiones y categoría figuran en el resultado automático cuando la prueba está finalizada.');
        const tableHeader = (): void => {
          ensure(12); pdf.setFillColor(18, 47, 78); pdf.rect(margin, y - 4, 174, 8, 'F');
          pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8); pdf.setTextColor(255, 255, 255);
          pdf.text('#    CANTIDAD', margin + 2, y + 1); pdf.text('SEGURO', margin + 48, y + 1);
          pdf.text('FECHA', margin + 79, y + 1); pdf.text('1     2     3', margin + 143, y + 1);
          pdf.setTextColor(35, 47, 63); y += 9;
        };
        tableHeader();
        for (const row of items) {
          if (y + 8 > height - 20) { nextPage(); tableHeader(); }
          const key = String(row['fila']); const v = this.record(answers[key]);
          pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8);
          pdf.text(key, margin + 2, y); pdf.text(String(row['cantidadTexto'] ?? ''), margin + 11, y, { maxWidth: 35 });
          pdf.text(String(row['claseSeguro'] ?? ''), margin + 48, y, { maxWidth: 28 });
          pdf.text(String(row['fechaTexto'] ?? ''), margin + 79, y, { maxWidth: 58 });
          for (let c = 1; c <= 3; c++) {
            const x = margin + 142 + (c - 1) * 9; pdf.rect(x, y - 4, 5, 5);
            if (v[`c${c}`]) { pdf.setFont('helvetica', 'bold'); pdf.text('X', x + 0.8, y); }
          }
          y += 7;
        }
      } else if (ev.tipoPrueba === 'Wartegg') {
        line('Criterio', 'Dibujos y preferencias declaradas para interpretación profesional; sin calificación automática.');
        const titles = this.record(answers['titulos']);
        const orders = this.record(answers['ordenes']);
        const drawings = this.record(answers['dibujosBase64']);
        for (let i = 1; i <= 8; i++) {
          line(`Cuadro ${i}`, `Orden: ${orders[String(i)] ?? '-'} | Título: ${titles[String(i)] || 'Sin título'}`);
          const drawing = drawings[String(i)];
          if (typeof drawing === 'string' && drawing.startsWith('data:image/png;base64,')) {
            ensure(56);
            try {
              pdf.addImage(drawing, 'PNG', margin + 3, y, 50, 50);
              y += 54;
            } catch {
              line('Dibujo', 'No se pudo incorporar la imagen guardada.');
            }
          } else {
            line('Dibujo', 'Sin trazo guardado.');
          }
        }
        line('Más le gustó', answers['masGusto']);
        line('Menos le gustó', answers['menosGusto']);
        line('Más fácil', answers['masFacil']);
        line('Más difícil', answers['masDificil']);
      }
    }
    footer();
    pdf.save(`HIALPESA-evaluaciones-${postulante.dni}.pdf`);
  }

  private parse(ev: DetalleEvaluacionPostulanteDto): Respuestas | null {
    if (!ev.respuestasJson) return null;
    try {
      const value: unknown = JSON.parse(ev.respuestasJson);
      return this.record(value);
    } catch {
      return null;
    }
  }

  private loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Imagen no disponible'));
      image.src = url;
    });
  }

  private record(value: unknown): Respuestas {
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Respuestas : {};
  }
}

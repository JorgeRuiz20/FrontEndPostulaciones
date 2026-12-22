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
      pdf.text('HIALPESA  |  Portal de Reclutamiento', margin, 11);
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
    title(postulante.modalidad === 'CambioPuesto' ? `Expediente individual — ${postulante.motivoCambio || 'Trabajador Interno'}` : 'Expediente individual de evaluaciones');
    if (postulante.codigoTrabajador) line('Código de Trabajador', postulante.codigoTrabajador);
    if (postulante.modalidad === 'CambioPuesto') line('Motivo', postulante.motivoCambio || 'Cambio de Puesto');
    line(postulante.modalidad === 'CambioPuesto' ? 'Trabajador' : 'Postulante', `${postulante.nombres} ${postulante.apellidos}`);
    line('DNI', postulante.dni);
    if (postulante.fechaNacimiento) {
      const nac = new Date(postulante.fechaNacimiento);
      if (!Number.isNaN(nac.getTime())) {
        const hoy = new Date();
        let edad = hoy.getFullYear() - nac.getFullYear();
        const m = hoy.getMonth() - nac.getMonth();
        if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
        line('Fecha de nacimiento / Edad', `${nac.toLocaleDateString('es-PE')} (${edad} años)`);
      }
    }
    if (postulante.formacionAcademica) line('Formación académica', postulante.formacionAcademica);
    if (postulante.especialidad) line('Especialidad', postulante.especialidad);
    if (postulante.modalidad === 'CambioPuesto') {
      line('Cargo actual', postulante.puesto);
      if (postulante.areaTrabajo) line('Área actual', postulante.areaTrabajo);
      if (postulante.puestoDestino) line('Nuevo puesto al que postula', postulante.puestoDestino);
      if (postulante.areaDestino) line('Nueva área a la que postula', postulante.areaDestino);
    } else {
      line('Puesto', postulante.puesto);
      if (postulante.areaTrabajo) line('Área', postulante.areaTrabajo);
    }
    line('Proceso', postulante.procesoId);
    line('Correo', postulante.email);
    line('Generado', new Date().toLocaleString('es-PE'));
    line('Evaluaciones asignadas', postulante.evaluaciones.length);

    // Cuadro Resumen Ejecutivo en página 1
    y += 3;
    ensure(20 + postulante.evaluaciones.length * 8);
    pdf.setFillColor(18, 47, 78);
    pdf.rect(margin, y - 4, 174, 7, 'F');
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8); pdf.setTextColor(255, 255, 255);
    pdf.text('PRUEBA', margin + 2, y + 0.5);
    pdf.text('ESTADO', margin + 74, y + 0.5);
    pdf.text('RESUMEN / RESULTADO AUTOMÁTICO', margin + 98, y + 0.5);
    pdf.setTextColor(35, 47, 63);
    y += 7;
    for (const evSum of postulante.evaluaciones) {
      const resTxt = evSum.resultadoResumen || (evSum.estado === 'Completado' ? 'Completado' : 'Pendiente');
      const wrappedRes = pdf.splitTextToSize(resTxt, 74) as string[];
      const rowH = Math.max(6.5, wrappedRes.length * 4 + 2);
      ensure(rowH + 2);
      pdf.setDrawColor(215, 222, 232); pdf.rect(margin, y - 4, 174, rowH);
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(7.5);
      pdf.text(evSum.tituloPrueba, margin + 2, y, { maxWidth: 70 });
      pdf.setFont('helvetica', 'normal');
      pdf.text(evSum.estado, margin + 74, y);
      pdf.text(wrappedRes, margin + 98, y);
      y += rowH;
    }
    y += 4;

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
        const disc = ev.analisisDisc;
        if (disc) {
          line('Validación de criterios', disc.mensajeValidacion);
          if (disc.validoParaPerfil) {
            line('Patrón clásico', `${disc.patronClasico} (Código de segmento: ${disc.codigoSegmento})`);
          }

          // Cuadro de Evaluación DISC
          ensure(62);
          pdf.setFillColor(18, 47, 78);
          pdf.rect(margin, y - 4, 174, 7, 'F');
          pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8); pdf.setTextColor(255, 255, 255);
          pdf.text('FACTOR', margin + 3, y + 0.5);
          pdf.text('MAS (+)', margin + 45, y + 0.5);
          pdf.text('MENOS (-)', margin + 67, y + 0.5);
          pdf.text('DIF', margin + 92, y + 0.5);
          pdf.text('RANGO BAREMO', margin + 112, y + 0.5);
          pdf.text('SEG (1-7)', margin + 150, y + 0.5);
          pdf.setTextColor(35, 47, 63);
          y += 7;

          const filasDisc = [
            ['D - Dominancia', String(disc.dMas), String(disc.dMenos), `${disc.difD >= 0 ? '+' : ''}${disc.difD}`, disc.validoParaPerfil ? disc.rangoSegD : '-', disc.validoParaPerfil ? String(disc.segD) : '-'],
            ['I - Influencia', String(disc.iMas), String(disc.iMenos), `${disc.difI >= 0 ? '+' : ''}${disc.difI}`, disc.validoParaPerfil ? disc.rangoSegI : '-', disc.validoParaPerfil ? String(disc.segI) : '-'],
            ['S - Estabilidad', String(disc.sMas), String(disc.sMenos), `${disc.difS >= 0 ? '+' : ''}${disc.difS}`, disc.validoParaPerfil ? disc.rangoSegS : '-', disc.validoParaPerfil ? String(disc.segS) : '-'],
            ['C - Cumplimiento', String(disc.cMas), String(disc.cMenos), `${disc.difC >= 0 ? '+' : ''}${disc.difC}`, disc.validoParaPerfil ? disc.rangoSegC : '-', disc.validoParaPerfil ? String(disc.segC) : '-'],
            ['N - Neutro (G10+ / G16-)', String(disc.nMas), String(disc.nMenos), '-', 'No altera D/I/S/C', '-'],
            ['CONTROL TOTAL (28)', String(disc.totalMas), String(disc.totalMenos), `Válidos: ${disc.gruposCompletos}/${disc.totalGrupos}`, '', disc.codigoSegmento || '-']
          ];
          for (const [idxRow, rowVals] of filasDisc.entries()) {
            const isTotal = idxRow === filasDisc.length - 1;
            if (isTotal) { pdf.setFillColor(241, 245, 249); pdf.rect(margin, y - 4, 174, 6.5, 'F'); }
            pdf.setDrawColor(215, 222, 232); pdf.rect(margin, y - 4, 174, 6.5);
            pdf.setFont('helvetica', isTotal ? 'bold' : 'normal'); pdf.setFontSize(8);
            pdf.text(rowVals[0], margin + 3, y + 0.5);
            pdf.text(rowVals[1], margin + 48, y + 0.5);
            pdf.text(rowVals[2], margin + 72, y + 0.5);
            pdf.text(rowVals[3], margin + 92, y + 0.5);
            pdf.text(rowVals[4], margin + 112, y + 0.5);
            pdf.text(rowVals[5], margin + 155, y + 0.5);
            y += 6.5;
          }
          y += 4;

          // Gráfico vectorial de barras (Segmentos 1-7)
          if (disc.validoParaPerfil) {
            ensure(44);
            const gx = margin + 20;
            const gy = y + 2;
            const gh = 30;
            pdf.setDrawColor(220, 226, 234);
            for (let s = 1; s <= 7; s++) {
              const ly = gy + gh - ((s - 1) * (gh / 6));
              pdf.line(gx, ly, gx + 120, ly);
              pdf.setFont('helvetica', s === 4 ? 'bold' : 'normal'); pdf.setFontSize(7);
              pdf.text(String(s), gx - 4, ly + 1, { align: 'right' });
            }
            const bars: Array<{ lbl: string; seg: number; rgb: [number, number, number] }> = [
              { lbl: 'D', seg: disc.segD, rgb: [220, 38, 38] },
              { lbl: 'I', seg: disc.segI, rgb: [217, 119, 6] },
              { lbl: 'S', seg: disc.segS, rgb: [22, 163, 74] },
              { lbl: 'C', seg: disc.segC, rgb: [37, 99, 235] }
            ];
            bars.forEach((b, bi) => {
              const bx = gx + 12 + bi * 28;
              const bh = Math.max(3, (b.seg / 7) * gh);
              const by = gy + gh - bh;
              pdf.setFillColor(b.rgb[0], b.rgb[1], b.rgb[2]);
              pdf.rect(bx, by, 14, bh, 'F');
              pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8); pdf.setTextColor(15, 23, 42);
              pdf.text(String(b.seg), bx + 7, by - 1.5, { align: 'center' });
              pdf.text(b.lbl, bx + 7, gy + gh + 5, { align: 'center' });
            });
            pdf.setTextColor(35, 47, 63);
            y += 42;
          }

          // Ficha descriptiva oficial
          if (disc.fichaPerfil) {
            const fp = disc.fichaPerfil;
            line('Emociones', fp.emociones);
            line('Meta', fp.meta);
            line('Juzga a los demás por', fp.juzgaALosDemasPor);
            line('Influye mediante', fp.influyeMediante);
            line('Valor para la organización', fp.valorOrganizacion);
            line('Abusa de', fp.abusaDe);
            line('Bajo presión', fp.bajoPresion);
            line('Teme', fp.teme);
            line('Sería más eficaz si', fp.seriaMasEficazSi);
            for (const [oi, obs] of (fp.observaciones ?? []).entries()) {
              line(`Observación ${oi + 1}`, obs);
            }
          }
        } else {
          line('Criterio', 'Elecciones MAS y MENOS registradas por grupo.');
        }

        const detalleMap = new Map((ev.analisisDisc?.detalleGrupos ?? []).map(d => [String(d.grupo), d]));
        for (const grupo of items) {
          const key = String(grupo['numero']);
          const selected = this.record(answers[key]);
          const det = detalleMap.get(key);
          const palabras = Array.isArray(grupo['palabras']) ? grupo['palabras'] as Array<{ palabra: string }> : [];
          ensure(46);
          pdf.setFillColor(239, 246, 255); pdf.roundedRect(margin, y - 4, width - margin * 2, 42, 2, 2, 'F');
          pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10);
          const factorHint = det ? `  [MAS: ${det.factorMas ?? '-'} | MENOS: ${det.factorMenos ?? '-'}]` : '';
          pdf.text(`Grupo ${key}${factorHint}`, margin + 3, y + 1);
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
        const analisis = ev.analisisDominos;
        line('Criterio', analisis ? `Puntaje: ${analisis.aciertos} puntos (Rango: ${analisis.rangoCategorico || '-'}). Correctos: ${analisis.aciertos} | Incorrectos: ${analisis.incorrectos} | Sin responder: ${analisis.incompletos}.` : 'La corrección estará disponible al finalizar la prueba.');
        const domMap = new Map((analisis?.ejercicios ?? []).map(e => [String(e.numero), e]));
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
            pdf.addImage(image, 'PNG', margin, y, imageWidth, imageHeight, undefined, 'FAST');
            y += imageHeight + 8;
          } catch { line('Imagen', 'No se pudo cargar la página del cuadernillo.'); }
          for (const ejercicio of ejercicios) {
            ensure(20);
            const key = String(ejercicio['numero']);
            const v = this.record(answers[key]);
            const detDom = domMap.get(key);
            const estadoDom = detDom
              ? (detDom.estado === 'Correcto' ? 'OK' : detDom.estado === 'Incorrecto' ? `ERR (${detDom.esperadaSuperior}/${detDom.esperadaInferior})` : 'INC')
              : '';
            pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.text(`Ej. ${key}${estadoDom ? ' [' + estadoDom + ']' : ''}`, margin, y + 5);
            pdf.roundedRect(margin + 35, y - 1, 14, 15, 1, 1); pdf.line(margin + 35, y + 6, margin + 49, y + 6);
            pdf.text(String(v['superior'] ?? '?'), margin + 42, y + 4, { align: 'center' });
            pdf.text(String(v['inferior'] ?? '?'), margin + 42, y + 12, { align: 'center' });
            for (const [row, field] of ['superior', 'inferior'].entries()) {
              pdf.setFont('helvetica', 'normal'); pdf.text(row === 0 ? 'Superior' : 'Inferior', margin + 55, y + 3 + row * 8);
              for (let n = 0; n <= 6; n++) {
                const x = margin + 80 + n * 11; const yy = y - 2 + row * 8;
                if (v[field] === n) { pdf.setFillColor(245, 132, 38); pdf.roundedRect(x, yy, 8, 6, 1, 1, 'F'); pdf.setTextColor(255, 255, 255); }
                else { pdf.setDrawColor(180); pdf.roundedRect(x, yy, 8, 6, 1, 1); }
                pdf.text(String(n), x + 4, yy + 4.5, { align: 'center' }); pdf.setTextColor(35, 47, 63);
              }
            }
            y += 21;
            const correccion = analisis?.ejercicios.find(e => e.numero === Number(key));
            if (correccion) line('Corrección', `${correccion.estado} · Esperado: ${correccion.esperadaSuperior}/${correccion.esperadaInferior}`);
          }
        }
      } else if (ev.tipoPrueba === 'AnalogiasWAIS' || ev.tipoPrueba === 'ComprensionWAIS') {
        const wais = ev.analisisWais;
        if (wais) {
          line('Subtest y Baremo', `${wais.subtest} — ${wais.baremoEdad}`);
          line('Puntaje Directo / Escalar', `PD: ${wais.puntajeDirecto}/${wais.puntajeDirectoMaximo} | PE: ${wais.puntajeEscalar} (1-19) | Categoría: ${wais.categoria} | Respondidas: ${wais.itemsRespondidos}/${wais.totalItems}`);
          if (wais.descripcion) line('Interpretación', wais.descripcion);
          for (const d of wais.detalleItems) {
            pdf.setFontSize(10);
            const prompts = pdf.splitTextToSize(`${d.numero}. ${d.enunciado} [${d.respondido ? '+' + d.puntosObtenidos + ' pts' : '0 pts'}]`, 162) as string[];
            const response = pdf.splitTextToSize(String(d.textoSeleccionado || 'Sin respuesta'), 154) as string[];
            ensure(Math.min(20 + prompts.length * 5 + 10, 245));
            pdf.setFillColor(239, 246, 255); pdf.roundedRect(margin, y - 3, 174, prompts.length * 5 + 7, 2, 2, 'F');
            pdf.setFont('helvetica', 'bold'); for (const part of prompts) { pdf.text(part, margin + 4, y + 2); y += 5; }
            y += 5;
            pdf.setFont('helvetica', 'normal');
            for (const part of response) { ensure(7); pdf.text(part, margin + 5, y); y += 5; }
            ensure(5); pdf.setDrawColor(190, 200, 210); pdf.line(margin + 3, y, margin + 171, y); y += 8;
          }
        } else {
          line('Criterio', 'Respuestas registradas.');
          for (const question of items) {
            const key = String(question['numero']);
            const prompt = ev.tipoPrueba === 'AnalogiasWAIS'
              ? `${question['concepto1'] ?? ''} - ${question['concepto2'] ?? ''}`
              : String(question['pregunta'] ?? '');
            pdf.setFontSize(10);
            const prompts = pdf.splitTextToSize(`${key}. ${prompt}`, 162) as string[];
            const response = pdf.splitTextToSize(String(answers[key] || 'Sin respuesta'), 154) as string[];
            ensure(Math.min(20 + prompts.length * 5 + 10, 245));
            pdf.setFillColor(239, 246, 255); pdf.roundedRect(margin, y - 3, 174, prompts.length * 5 + 7, 2, 2, 'F');
            pdf.setFont('helvetica', 'bold'); for (const part of prompts) { pdf.text(part, margin + 4, y + 2); y += 5; }
            y += 5;
            pdf.setFont('helvetica', 'normal');
            for (const part of response) { ensure(7); pdf.text(part, margin + 5, y); y += 5; }
            ensure(5); pdf.setDrawColor(190, 200, 210); pdf.line(margin + 3, y, margin + 171, y); y += 8;
          }
        }
      } else if (ev.tipoPrueba === 'InstruccionesComplejas') {
        const ic = ev.analisisInstrucciones;
        line('Reglas aplicadas', 'Col 1: Incendios/Accidentes S/ 1,500-4,500 (15/03/1916-10/05/1917). Col 2: Vida/Accidentes <= S/ 3,000 (15/10/1916-20/08/1917). Col 3: Incendios/Vida S/ 2,000-5,000 (10/02/1916-15/06/1917). Límites inclusivos.');
        if (ic) {
          line('Baremo oficial', `Categoría: ${ic.categoria} | Puntaje Bruto (E+O): ${ic.puntajeBruto} (óptimo = 0) | Aciertos: ${ic.aciertos}/${ic.totalEsperadas} | Errores: ${ic.errores} | Omisiones: ${ic.omisiones}`);
          line('Percentiles (Manual pág. 4)', `P.S. Universitarios: ${ic.percentilUniversitarios} | P.S. Escuela Media: ${ic.percentilEscuelaMedia}`);
          line('Referencia cualitativa', ic.interpretacionBaremo);
        }
        const tableHeader = (): void => {
          ensure(12); pdf.setFillColor(18, 47, 78); pdf.rect(margin, y - 4, 174, 8, 'F');
          pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8); pdf.setTextColor(255, 255, 255);
          pdf.text('#   CANTIDAD', margin + 2, y + 1); pdf.text('SEGURO', margin + 35, y + 1);
          pdf.text('FECHA', margin + 62, y + 1); pdf.text('COL 1      COL 2      COL 3', margin + 114, y + 1);
          pdf.setTextColor(35, 47, 63); y += 9;
        };
        const badgeText = (st: string): { txt: string; rgb: [number, number, number] } => {
          if (st === 'Acierto') return { txt: 'OK (X)', rgb: [22, 101, 52] };
          if (st === 'Error') return { txt: 'ERROR', rgb: [185, 28, 28] };
          if (st === 'Omisión') return { txt: 'OMIS.', rgb: [180, 83, 9] };
          return { txt: '-', rgb: [148, 163, 184] };
        };
        tableHeader();
        const rowsIc = ic?.detalleFilas ?? [];
        if (rowsIc.length > 0) {
          for (const row of rowsIc) {
            if (y + 8 > height - 20) { nextPage(); tableHeader(); }
            pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(35, 47, 63);
            pdf.text(String(row.fila), margin + 2, y);
            pdf.text(row.cantidadTexto, margin + 10, y, { maxWidth: 24 });
            pdf.text(row.claseSeguro, margin + 35, y, { maxWidth: 25 });
            pdf.text(row.fechaTexto, margin + 62, y, { maxWidth: 50 });
            const estados = [row.estadoC1, row.estadoC2, row.estadoC3];
            estados.forEach((st, ci) => {
              const info = badgeText(st);
              pdf.setFont('helvetica', st === 'Sin marca OK' ? 'normal' : 'bold');
              pdf.setTextColor(info.rgb[0], info.rgb[1], info.rgb[2]);
              pdf.text(info.txt, margin + 116 + ci * 20, y);
            });
            pdf.setTextColor(35, 47, 63);
            y += 6.5;
          }
          if (ic) {
            ensure(10);
            pdf.setFillColor(241, 245, 249); pdf.rect(margin, y - 4, 174, 7, 'F');
            pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8);
            pdf.text(`TOTALES: Aciertos ${ic.aciertos}/${ic.totalEsperadas} | Errores ${ic.errores} | Omisiones ${ic.omisiones} | Puntaje Bruto ${ic.puntajeBruto} (${ic.categoria})`, margin + 2, y + 0.5);
            y += 9;
          }
        } else {
          for (const row of items) {
            if (y + 8 > height - 20) { nextPage(); tableHeader(); }
            const key = String(row['fila']); const v = this.record(answers[key]);
            pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8);
            pdf.text(key, margin + 2, y); pdf.text(String(row['cantidadTexto'] ?? ''), margin + 10, y, { maxWidth: 24 });
            pdf.text(String(row['claseSeguro'] ?? ''), margin + 35, y, { maxWidth: 25 });
            pdf.text(String(row['fechaTexto'] ?? ''), margin + 62, y, { maxWidth: 50 });
            for (let c = 1; c <= 3; c++) {
              pdf.text(v[`c${c}`] ? 'X' : '-', margin + 116 + (c - 1) * 20, y);
            }
            y += 6.5;
          }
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

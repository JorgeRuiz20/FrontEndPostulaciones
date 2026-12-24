/** Catálogo compartido por la postulación pública y el registro interno. */
export const FUENTES_RECLUTAMIENTO = [
  'Computrabajo', 'LinkedIn', 'Facebook', 'TikTok', 'Instagram',
  'Agencias de empleo', 'Avisos en el mercado', 'Avisos en la fábrica',
  'Referidos', 'Reingreso', 'Portal web Hialpesa', 'Bumeran',
  'Volante / Convocatoria', 'Redes sociales', 'Bolsa de trabajo', 'Otros'
] as const;

function claveFuente(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleUpperCase('es');
}

/** Conserva fuentes históricas y reúne las variantes de mayúsculas y acentos. */
export function resumenFuentes(postulantes: readonly { fuenteReclutamiento?: string | null }[]) {
  const filas = new Map<string, { label: string; count: number }>();
  for (const fuente of FUENTES_RECLUTAMIENTO) filas.set(claveFuente(fuente), { label: fuente, count: 0 });
  for (const postulante of postulantes) {
    const valor = postulante.fuenteReclutamiento?.trim() || 'No especificada';
    const clave = claveFuente(valor);
    const fila = filas.get(clave);
    if (fila) fila.count++;
    else filas.set(clave, { label: valor, count: 1 });
  }
  const total = postulantes.length;
  const ordenadas = [...filas.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));
  const max = ordenadas[0]?.count || 1;
  return ordenadas.map(f => ({ ...f, pct: total ? Math.round(f.count * 100 / total) : 0, pctMax: Math.round(f.count * 100 / max) }));
}

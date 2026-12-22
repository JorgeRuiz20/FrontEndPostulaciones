/** Máximo estándar de filas por página para todas las listas del portal. */
export const MAX_FILAS_POR_PAGINA = 10;

function timestampDe(fecha?: string | null): number {
  if (!fecha) return 0;
  const parsed = Date.parse(fecha);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Ordena registros del más reciente al más antiguo (último ingresado/enviado primero),
 * usando la misma fecha y hora visible en la columna "Correo / Envío":
 * `fechaEnvioCorreo` -> `fechaCreacion` -> desempate por `id` descendente.
 */
export function ordenarPorFechaDesc<
  T extends { fechaEnvioCorreo?: string | null; fechaCreacion?: string | null; id?: string }
>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    const fechaA = timestampDe(a.fechaEnvioCorreo) || timestampDe(a.fechaCreacion);
    const fechaB = timestampDe(b.fechaEnvioCorreo) || timestampDe(b.fechaCreacion);
    if (fechaB !== fechaA) return fechaB - fechaA;

    const creacionDiff = timestampDe(b.fechaCreacion) - timestampDe(a.fechaCreacion);
    if (creacionDiff !== 0) return creacionDiff;

    return (b.id ?? '').localeCompare(a.id ?? '');
  });
}

/** Devuelve el texto de rango visible, p. ej. "1–10 de 21". */
export function rangoPaginacion(total: number, pagina: number, maxFilas = MAX_FILAS_POR_PAGINA): string {
  if (total <= 0) return '0 de 0';
  const inicio = (pagina - 1) * maxFilas + 1;
  const fin = Math.min(pagina * maxFilas, total);
  return `${inicio}–${fin} de ${total}`;
}

/** Calcula los números de página a mostrar en la barra de paginación. */
export function listaPaginas(paginaActual: number, totalPaginas: number): number[] {
  if (totalPaginas <= 1) return [1];
  const maxBotones = 5;
  let inicio = Math.max(1, paginaActual - 2);
  let fin = Math.min(totalPaginas, inicio + maxBotones - 1);
  if (fin - inicio + 1 < maxBotones) {
    inicio = Math.max(1, fin - maxBotones + 1);
  }
  const res: number[] = [];
  for (let i = inicio; i <= fin; i++) res.push(i);
  return res;
}

/** Genera iniciales (máx. 2 letras) para el avatar de cada persona. */
export function inicialesPersona(nombre?: string | null): string {
  const partes = (nombre ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'U';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

const AVATAR_TONOS = [
  { bg: '#fff0de', fg: '#c2410c' },
  { bg: '#e6f0fb', fg: '#1e3a8a' },
  { bg: '#dcfce7', fg: '#166534' },
  { bg: '#e0f2fe', fg: '#0369a1' },
  { bg: '#ede9fe', fg: '#5b21b6' },
  { bg: '#fce7f3', fg: '#9d174d' }
];

/** Asigna un tono de avatar consistente según el nombre o identificador. */
export function tonoAvatar(seed?: string | null): { bg: string; fg: string } {
  const s = seed ?? '';
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
  }
  return AVATAR_TONOS[Math.abs(hash) % AVATAR_TONOS.length];
}

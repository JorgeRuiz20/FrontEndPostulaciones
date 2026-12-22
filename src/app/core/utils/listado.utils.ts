/** Máximo estándar de filas por página para todas las listas del portal. */
export const MAX_FILAS_POR_PAGINA = 10;

function timestampDe(fecha?: string | null): number {
  if (!fecha) return 0;
  const parsed = Date.parse(fecha);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Ordena registros del más reciente al más antiguo (último ingresado primero).
 * Usa `Date.parse` para evitar errores de comparación lexicográfica entre zonas horarias,
 * con desempate determinístico por `id` descendente.
 */
export function ordenarPorFechaDesc<T extends { fechaCreacion?: string | null; id?: string }>(
  items: readonly T[]
): T[] {
  return [...items].sort((a, b) => {
    const diff = timestampDe(b.fechaCreacion) - timestampDe(a.fechaCreacion);
    if (diff !== 0) return diff;
    return (b.id ?? '').localeCompare(a.id ?? '');
  });
}

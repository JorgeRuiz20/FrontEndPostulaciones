import { AreaConPuestosDto } from './models';

export type PerfilPuesto = 'Administrativo' | 'Operativo';
export interface EntradaPerfilPuesto {
  area: string;
  puesto: string;
  codigo: string;
  perfil: PerfilPuesto | 'Pendiente';
}

export function normalizarCatalogo(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim().replace(/\s+/g, ' ');
}

export function catalogoParaPerfil(
  entradas: readonly EntradaPerfilPuesto[], catalogo: readonly AreaConPuestosDto[],
  perfil: PerfilPuesto, incluirOtros: boolean
): AreaConPuestosDto[] {
  const areas = new Map<string, AreaConPuestosDto>();
  const agregar = (area: string, puesto: string) => {
    const clave = normalizarCatalogo(area);
    if (!clave || !puesto.trim()) return;
    let actual = areas.get(clave);
    if (!actual) { actual = { nombre: area.trim(), puestos: [] }; areas.set(clave, actual); }
    if (!actual.puestos.some(p => normalizarCatalogo(p) === normalizarCatalogo(puesto))) actual.puestos.push(puesto.trim());
  };
  for (const entrada of entradas) if (entrada.perfil === perfil) agregar(entrada.area, entrada.puesto);
  if (incluirOtros) {
    for (const entrada of entradas) if (entrada.perfil === 'Pendiente') agregar(entrada.area, entrada.puesto);
    for (const area of catalogo) for (const puesto of area.puestos) {
      const coincidencias = entradas.filter(e => normalizarCatalogo(e.area) === normalizarCatalogo(area.nombre) && normalizarCatalogo(e.puesto) === normalizarCatalogo(puesto));
      // Una posición clasificada en el otro perfil no se agrega como «histórica».
      if (coincidencias.length === 0 || coincidencias.some(e => e.perfil === 'Pendiente')) agregar(area.nombre, puesto);
    }
  }
  return [...areas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    .map(a => ({ nombre: a.nombre, puestos: a.puestos.sort((a, b) => a.localeCompare(b, 'es')) }));
}

/** Catálogo general para cambios internos: puestos clasificados y valores históricos. */
export function catalogoGeneral(entradas: readonly EntradaPerfilPuesto[], historicos: readonly AreaConPuestosDto[]): AreaConPuestosDto[] {
  const conocidos = new Set(entradas.map(e => `${normalizarCatalogo(e.area)}|${normalizarCatalogo(e.puesto)}`));
  const adicionales = historicos.map(a => ({ nombre: a.nombre, puestos: a.puestos.filter(p => !conocidos.has(`${normalizarCatalogo(a.nombre)}|${normalizarCatalogo(p)}`)) }));
  const clasificados = entradas.filter(e => e.perfil !== 'Pendiente');
  return catalogoParaPerfil([...clasificados, ...adicionales.flatMap(a => a.puestos.map(p => ({ area: a.nombre, puesto: p, codigo: '', perfil: 'Administrativo' as const })))], [], 'Administrativo', false)
    .concat(catalogoParaPerfil(clasificados, [], 'Operativo', false))
    .reduce<AreaConPuestosDto[]>((lista, area) => {
      const existente = lista.find(a => normalizarCatalogo(a.nombre) === normalizarCatalogo(area.nombre));
      if (!existente) lista.push({ nombre: area.nombre, puestos: [...area.puestos] });
      else for (const puesto of area.puestos) if (!existente.puestos.some(p => normalizarCatalogo(p) === normalizarCatalogo(puesto))) existente.puestos.push(puesto);
      return lista;
    }, []).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

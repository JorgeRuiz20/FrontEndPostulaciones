export type EstadoEvaluacion = 'Pendiente' | 'EnCurso' | 'Completado';
export type TipoPrueba = 'DominosTIG' | 'DISC' | 'AnalogiasWAIS' | 'ComprensionWAIS' | 'Wartegg' | 'InstruccionesComplejas';
export type CondicionCierre = 'Manual' | 'PorVencimiento';

export interface AuthResponse {
  exitoso: boolean;
  mensaje: string;
  token: string;
  rol: 'Postulante' | 'RecursosHumanos' | '';
  postulanteId?: string;
  dni: string;
  nombreCompleto: string;
  puesto: string;
}

export interface EvaluacionResumenDto {
  id: string;
  codigoPrueba: string;
  tituloPrueba: string;
  descripcionPrueba: string;
  tipoPrueba: TipoPrueba;
  estado: EstadoEvaluacion;
  minutosDuracion: number;
  segundosRestantes: number;
  fechaInicio?: string;
  fechaFin?: string;
  minutosUtilizados: number;
  respuestasGuardadas?: string;
}

export interface EstadoGeneralPostulanteDto {
  postulanteId: string;
  nombreCompleto: string;
  dni: string;
  puesto: string;
  totalAsignadas: number;
  totalCompletadas: number;
  totalPendientes: number;
  totalEnCurso: number;
  procesoFinalizado: boolean;
  evaluaciones: EvaluacionResumenDto[];
}

export interface IniciarEvaluacionResponse {
  id: string;
  estado: EstadoEvaluacion;
  fechaInicio?: string;
  segundosRestantes: number;
  respuestasPrevias?: string;
}

export interface PostulanteResumenDto {
  tipoPostulante?: string | null;
  areaTrabajo?: string | null;
  fuenteReclutamiento?: string | null;
  id: string;
  dni: string;
  nombreCompleto: string;
  email: string;
  puesto: string;
  procesoId: string;
  tokenAcceso: string;
  estadoGeneral: string;
  pruebasPendientes: number;
  pruebasEnCurso: number;
  pruebasCompletadas: number;
  totalPruebas: number;
  fechaEnvioCorreo?: string;
  estadoEnvioCorreo: string;
  fechaCreacion: string;
}

export interface AsignacionPruebaConfig {
  codigoPrueba: string;
  minutosDuracion: number;
}

export interface CrearPostulanteRequest {
  tipoPostulante: string;
  areaTrabajo: string;
  fuenteReclutamiento: string;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  puesto: string;
  procesoId?: string;
  pruebas: AsignacionPruebaConfig[];
  enviarCorreoInmediato: boolean;
}

export interface DetallePostulanteDto {
  tipoPostulante?: string | null;
  areaTrabajo?: string | null;
  fuenteReclutamiento?: string | null;
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  puesto: string;
  procesoId: string;
  tokenAcceso: string;
  fechaEnvioCorreo?: string;
  evaluaciones: DetalleEvaluacionPostulanteDto[];
}

export interface DetalleEvaluacionPostulanteDto {
  id: string;
  codigoPrueba: string;
  tituloPrueba: string;
  tipoPrueba: TipoPrueba;
  estado: EstadoEvaluacion;
  minutosDuracion: number;
  minutosUtilizados: number;
  fechaInicio?: string;
  fechaFin?: string;
  condicionCierre?: CondicionCierre;
  respuestasJson?: string;
  resultadoResumen?: string;
  puntajeTotal?: number;
}

export interface PruebaCatalogoDto {
  codigo: string;
  titulo: string;
  descripcion: string;
  tipoPrueba: TipoPrueba;
  minutosSugeridos: number;
  totalItems: number;
  instrucciones: string;
  contenido?: any;
}

export interface ItemAnalogiaWais {
  numero: number;
  concepto1: string;
  concepto2: string;
}

export interface ItemComprensionWais {
  numero: number;
  pregunta: string;
}

export interface ItemDiscPalabra {
  palabra: string;
  factor: 'D' | 'I' | 'S' | 'C';
}

export interface GrupoDisc {
  numero: number;
  palabras: ItemDiscPalabra[];
}

export interface ItemDominosTig {
  numero: number;
  paginaCuadernillo: number;
  imagenUrl: string;
}

export interface ItemWartegg {
  cuadroNumero: number;
  estimuloImagenUrl: string;
  descripcionEstimulo: string;
}

export interface ItemInstruccionCompleja {
  fila: number;
  cantidadTexto: string;
  monto: number;
  claseSeguro: string;
  fechaTexto: string;
}

export interface ReporteFilaExcelDto {
  dni: string;
  nombres: string;
  apellidos: string;
  puesto: string;
  proceso: string;
  prueba: string;
  estadoPrueba: string;
  fechaInicio: string;
  fechaFin: string;
  minutosUtilizados: number;
  condicionCierre: string;
  resultado: string;
}

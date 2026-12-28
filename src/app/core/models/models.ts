export type EstadoEvaluacion = 'Pendiente' | 'EnCurso' | 'Completado';
export type TipoPrueba = 'DominosTIG' | 'DISC' | 'AnalogiasWAIS' | 'ComprensionWAIS' | 'Wartegg' | 'InstruccionesComplejas';
export type CondicionCierre = 'Manual' | 'PorVencimiento';

export interface AuthResponse {
  exitoso: boolean;
  mensaje: string;
  token: string;
  rol: 'Postulante' | 'RecursosHumanos' | 'Administrador' | 'SuperAdmin' | '';
  postulanteId?: string;
  dni: string;
  nombreCompleto: string;
  puesto: string;
  csrfToken?: string | null;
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
  genero?: string | null;
  fechaNacimiento?: string | null;
  formacionAcademica?: string | null;
  especialidad?: string | null;
  celular?: string | null;
  encargado?: string | null;
  modalidad?: string | null;
  codigoTrabajador?: string | null;
  motivoCambio?: string | null;
  areaDestino?: string | null;
  puestoDestino?: string | null;
  fechaInicioEvaluacion?: string | null;
  id: string;
  dni: string;
  nombreCompleto: string;
  email: string;
  puesto: string;
  procesoId: string;
  estadoGeneral: string;
  pruebasPendientes: number;
  pruebasEnCurso: number;
  pruebasCompletadas: number;
  totalPruebas: number;
  fechaEnvioCorreo?: string;
  estadoEnvioCorreo: string;
  fechaCreacion: string;
  tieneCv?: boolean;
  nombreArchivoCv?: string | null;
}

export interface AsignacionPruebaConfig {
  codigoPrueba: string;
  minutosDuracion: number;
}

export interface ReenviarPruebaRequest {
  codigoPrueba: string;
  minutosDuracion: number;
  enviarCorreo: boolean;
}

export interface ReenviarPruebaResponse {
  evaluacionId: string;
  codigoPrueba: string;
  tituloPrueba: string;
  correoEnviado: boolean;
  mensaje: string;
}

export interface CrearPostulanteRequest {
  tipoPostulante: string;
  areaTrabajo: string;
  fuenteReclutamiento: string;
  genero?: string | null;
  fechaNacimiento?: string | null;
  formacionAcademica?: string | null;
  especialidad?: string | null;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  puesto: string;
  procesoId?: string;
  modalidad?: string | null;
  codigoTrabajador?: string | null;
  motivoCambio?: string | null;
  areaDestino?: string | null;
  puestoDestino?: string | null;
  pruebas: AsignacionPruebaConfig[];
  enviarCorreoInmediato: boolean;
}

export interface DetallePostulanteDto {
  tipoPostulante?: string | null;
  areaTrabajo?: string | null;
  fuenteReclutamiento?: string | null;
  genero?: string | null;
  fechaNacimiento?: string | null;
  formacionAcademica?: string | null;
  especialidad?: string | null;
  celular?: string | null;
  encargado?: string | null;
  modalidad?: string | null;
  codigoTrabajador?: string | null;
  motivoCambio?: string | null;
  areaDestino?: string | null;
  puestoDestino?: string | null;
  fechaInicioEvaluacion?: string | null;
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  puesto: string;
  procesoId: string;
  accesoBloqueado: boolean;
  fechaEnvioCorreo?: string;
  tieneCv?: boolean;
  nombreArchivoCv?: string | null;
  evaluaciones: DetalleEvaluacionPostulanteDto[];
}

export interface DiscGrupoDetalleDto {
  grupo: number;
  palabraMas?: string | null;
  factorMas?: string | null;
  palabraMenos?: string | null;
  factorMenos?: string | null;
  valido: boolean;
}

export interface DiscPerfilClasicoDto {
  nombre: string;
  emociones: string;
  meta: string;
  juzgaALosDemasPor: string;
  influyeMediante: string;
  valorOrganizacion: string;
  abusaDe: string;
  bajoPresion: string;
  teme: string;
  seriaMasEficazSi: string;
  observaciones: string[];
}

export interface DiscAnalisisDto {
  dMas: number;
  iMas: number;
  sMas: number;
  cMas: number;
  nMas: number;
  dMenos: number;
  iMenos: number;
  sMenos: number;
  cMenos: number;
  nMenos: number;
  totalMas: number;
  totalMenos: number;
  difD: number;
  difI: number;
  difS: number;
  difC: number;
  segD: number;
  segI: number;
  segS: number;
  segC: number;
  rangoSegD: string;
  rangoSegI: string;
  rangoSegS: string;
  rangoSegC: string;
  codigoSegmento: string;
  patronClasico: string;
  mensajeValidacion: string;
  requiereValidacion: boolean;
  validoParaPerfil: boolean;
  gruposCompletos: number;
  totalGrupos: number;
  detalleGrupos: DiscGrupoDetalleDto[];
  fichaPerfil?: DiscPerfilClasicoDto | null;
}

export interface InstruccionesFilaDetalleDto {
  fila: number;
  cantidadTexto: string;
  monto: number;
  claseSeguro: string;
  fechaTexto: string;
  esperadoC1: boolean;
  esperadoC2: boolean;
  esperadoC3: boolean;
  marcadoC1: boolean;
  marcadoC2: boolean;
  marcadoC3: boolean;
  estadoC1: 'Acierto' | 'Sin marca OK' | 'Error' | 'Omisión' | string;
  estadoC2: 'Acierto' | 'Sin marca OK' | 'Error' | 'Omisión' | string;
  estadoC3: 'Acierto' | 'Sin marca OK' | 'Error' | 'Omisión' | string;
}

export interface InstruccionesAnalisisDto {
  aciertos: number;
  totalEsperadas: number;
  marcasRealizadas: number;
  errores: number;
  omisiones: number;
  puntajeBruto: number;
  categoria: string;
  percentilUniversitarios: string;
  percentilEscuelaMedia: string;
  interpretacionBaremo: string;
  detalleFilas: InstruccionesFilaDetalleDto[];
}

export interface WaisAlternativaDto {
  id: string;
  texto: string;
}

export interface WaisItemDetalleDto {
  numero: number;
  enunciado: string;
  alternativaId?: string | null;
  textoSeleccionado?: string | null;
  puntosObtenidos: number;
  respondido: boolean;
}

export interface WaisAnalisisDto {
  subtest: string;
  baremoEdad: string;
  itemsRespondidos: number;
  totalItems: number;
  puntajeDirecto: number;
  puntajeDirectoMaximo: number;
  puntajeEscalar: number;
  categoria: string;
  descripcion?: string;
  detalleItems: WaisItemDetalleDto[];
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
  analisisDisc?: DiscAnalisisDto | null;
  analisisDominos?: { aciertos: number; incorrectos: number; incompletos: number; rangoCategorico?: string; ejercicios: Array<{ numero: number; superior: number | null; inferior: number | null; esperadaSuperior: number; esperadaInferior: number; estado: string }> } | null;
  analisisInstrucciones?: InstruccionesAnalisisDto | null;
  analisisWais?: WaisAnalisisDto | null;
}

export interface UsuarioInternoDto {
  id: string;
  username: string;
  nombres: string;
  email?: string | null;
  rol: 'RecursosHumanos' | 'Administrador' | 'SuperAdmin' | string;
  activo: boolean;
}

export interface CrearUsuarioInternoRequest {
  username: string;
  nombres: string;
  email?: string | null;
  rol: 'RecursosHumanos' | 'Administrador';
  password?: string | null;
  enviarCorreoInmediato: boolean;
}

export interface ActualizarUsuarioInternoRequest {
  nombres: string;
  email?: string | null;
  rol: 'RecursosHumanos' | 'Administrador';
  activo: boolean;
  password?: string | null;
}

export interface ActualizarPostulanteAdminRequest {
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  puesto: string;
  areaTrabajo?: string | null;
  tipoPostulante?: string | null;
  fuenteReclutamiento?: string | null;
  genero?: string | null;
  codigoTrabajador?: string | null;
  motivoCambio?: string | null;
  areaDestino?: string | null;
  puestoDestino?: string | null;
}

export interface SesionActivaDto {
  id: string;
  createdAt: string;
  expiresAt: string;
  createdByIp?: string | null;
  userAgent?: string | null;
  esActual: boolean;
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

export interface AreaConPuestosDto {
  nombre: string;
  puestos: string[];
}

export interface CatalogoAreasPuestosDto {
  areas: AreaConPuestosDto[];
  todosLosPuestos: string[];
}

export interface ItemAnalogiaWais {
  numero: number;
  concepto1: string;
  concepto2: string;
  alternativas?: WaisAlternativaDto[];
}

export interface ItemComprensionWais {
  numero: number;
  pregunta: string;
  alternativas?: WaisAlternativaDto[];
}

export interface ItemDiscPalabra {
  palabra: string;
  factor: 'D' | 'I' | 'S' | 'C' | 'N';
  factorMas?: 'D' | 'I' | 'S' | 'C' | 'N';
  factorMenos?: 'D' | 'I' | 'S' | 'C' | 'N';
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
  postulanteId?: string;
  modalidad?: string;
  codigoTrabajador?: string | null;
  motivoCambio?: string | null;
  areaTrabajo?: string | null;
  areaDestino?: string | null;
  puestoDestino?: string | null;
  dni: string;
  nombres: string;
  apellidos: string;
  puesto: string;
  proceso: string;
  prueba: string;
  tipoPrueba?: string;
  estadoPrueba: string;
  fechaInicio: string;
  fechaFin: string;
  minutosUtilizados: number;
  condicionCierre: string;
  resultado: string;
  analisisDisc?: DiscAnalisisDto | null;
  analisisDominos?: { aciertos: number; incorrectos: number; incompletos: number } | null;
  analisisInstrucciones?: InstruccionesAnalisisDto | null;
  analisisWais?: WaisAnalisisDto | null;
}

export interface UsuarioInternoDto {
  id: string;
  username: string;
  nombres: string;
  email?: string | null;
  rol: 'RecursosHumanos' | 'Administrador' | 'SuperAdmin' | string;
  activo: boolean;
}

export interface CrearUsuarioInternoRequest {
  username: string;
  nombres: string;
  email?: string | null;
  rol: 'RecursosHumanos' | 'Administrador';
  password?: string | null;
  enviarCorreoInmediato: boolean;
}

export interface ActualizarUsuarioInternoRequest {
  nombres: string;
  email?: string | null;
  rol: 'RecursosHumanos' | 'Administrador';
  activo: boolean;
  password?: string | null;
}

export interface ActualizarPostulanteAdminRequest {
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  puesto: string;
  areaTrabajo?: string | null;
  tipoPostulante?: string | null;
  fuenteReclutamiento?: string | null;
  genero?: string | null;
  codigoTrabajador?: string | null;
  motivoCambio?: string | null;
  areaDestino?: string | null;
  puestoDestino?: string | null;
}

export interface SesionActivaDto {
  id: string;
  createdAt: string;
  expiresAt: string;
  createdByIp?: string | null;
  userAgent?: string | null;
  esActual: boolean;
}

export interface CrearSolicitudPublicaRequest {
  dni: string;
  nombres: string;
  apellidos: string;
  email: string;
  genero: string;
  tipoPostulante: 'Administrativo' | 'Operativo';
  areaTrabajo: string;
  puesto: string;
  fuenteReclutamiento: string;
  website?: string;
}

export interface ValidacionDniResponse {
  permitido: boolean;
  codigo: 'OK' | 'INVALIDO' | 'EXISTE_ACTIVO' | 'SOLICITUD_PENDIENTE' | 'BLOQUEADO_TEMPORAL' | string;
  mensaje: string;
  bloqueoHasta?: string | null;
}

export interface SolicitudPostulacionDto {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  email: string;
  genero?: string | null;
  tipoPostulante: 'Administrativo' | 'Operativo' | 'Personalizado' | string;
  areaTrabajo: string;
  puesto: string;
  fuenteReclutamiento: string;
  estado: 'Pendiente' | 'Aprobada' | 'Rechazada' | string;
  motivoRechazo?: string | null;
  rechazosConsecutivos: number;
  bloqueoHasta?: string | null;
  revisadoPorNombre?: string | null;
  fechaSolicitud: string;
  fechaRevision?: string | null;
  postulanteCreadoId?: string | null;
}

export interface AprobarSolicitudRequest {
  tipoPostulante: 'Administrativo' | 'Operativo' | 'Personalizado';
  pruebas: AsignacionPruebaConfig[];
}

export interface RechazarSolicitudRequest {
  motivo: string;
}

export interface AccionSolicitudResponse {
  exitoso: boolean;
  mensaje: string;
  correoEnviado: boolean;
  postulanteCreadoId?: string | null;
  bloqueoHasta?: string | null;
  rechazosConsecutivos: number;
}

export type PerfilVacante = 'Administrativo' | 'Operativo' | 'Practicante';

export interface VacanteItemDto {
  id: number;
  areaId: number;
  area: string;
  puestoId: number;
  puesto: string;
  perfil: PerfilVacante | string;
  visibleEnPortada: boolean;
  estadoPortada?: 'Visible' | 'Desactivado' | 'SinPublicacion' | string;
  publicacionId?: number | null;
  fechaActualizacion?: string | null;
}

export interface GuardarVacanteRequest {
  area: string;
  puesto: string;
  perfil: PerfilVacante | string;
  visibleEnPortada: boolean;
}

export interface ResultadoImportacionVacantesDto {
  creados: number;
  actualizados: number;
  omitidos: number;
  mensaje: string;
}

export interface VacanteSeccionDto {
  titulo: string;
  contenido: string[];
}

export interface VacantePublicacionDto {
  id: number;
  areaPuestoId?: number | null;
  slug: string;
  area: string;
  puesto: string;
  perfil: PerfilVacante | string;
  activa: boolean;
  secciones: VacanteSeccionDto[];
  fechaActualizacion: string;
}

export interface GuardarPublicacionPortadaRequest {
  slug?: string;
  areaPuestoId?: number | null;
  area: string;
  puesto: string;
  perfil: PerfilVacante | string;
  activa: boolean;
  secciones: VacanteSeccionDto[];
}

export interface VacantePortadaPuestoDto {
  id: number;
  slug: string;
  nombre: string;
  secciones: VacanteSeccionDto[];
}

export interface VacantePortadaAreaDto {
  nombre: string;
  puestos: VacantePortadaPuestoDto[];
}

export interface VacantesPortadaPerfilDto {
  perfil: PerfilVacante | string;
  areas: VacantePortadaAreaDto[];
}

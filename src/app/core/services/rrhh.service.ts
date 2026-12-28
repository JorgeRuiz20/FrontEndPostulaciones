import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PostulanteResumenDto,
  DetallePostulanteDto,
  CrearPostulanteRequest,
  AsignacionPruebaConfig,
  ReenviarPruebaRequest,
  ReenviarPruebaResponse,
  ReporteFilaExcelDto
} from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class RRHHService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/rrhh`;

  obtenerPostulantes(busqueda?: string, estado?: string): Observable<PostulanteResumenDto[]> {
    let url = `${this.apiUrl}/postulantes?`;
    if (busqueda) url += `busqueda=${encodeURIComponent(busqueda)}&`;
    if (estado) url += `estado=${encodeURIComponent(estado)}&`;
    return this.http.get<PostulanteResumenDto[]>(url);
  }

  obtenerDetalle(postulanteId: string): Observable<DetallePostulanteDto> {
    return this.http.get<DetallePostulanteDto>(`${this.apiUrl}/postulantes/${postulanteId}`);
  }

  crearPostulante(request: CrearPostulanteRequest): Observable<PostulanteResumenDto> {
    return this.http.post<PostulanteResumenDto>(`${this.apiUrl}/postulantes`, request);
  }

  asignarPruebas(postulanteId: string, pruebas: AsignacionPruebaConfig[]): Observable<{ asignadas: number }> {
    return this.http.post<{ asignadas: number }>(`${this.apiUrl}/postulantes/${postulanteId}/pruebas`, pruebas);
  }

  reenviarPrueba(postulanteId: string, request: ReenviarPruebaRequest): Observable<ReenviarPruebaResponse> {
    return this.http.post<ReenviarPruebaResponse>(`${this.apiUrl}/postulantes/${postulanteId}/reenviar-prueba`, request);
  }

  reenviarAcceso(postulanteId: string): Observable<{ enviado: boolean; mensaje: string }> {
    return this.http.post<{ enviado: boolean; mensaje: string }>(`${this.apiUrl}/reenviar-acceso/${postulanteId}`, {});
  }

  restablecerAcceso(postulanteId: string): Observable<{ restablecido: boolean; nuevaPassword: string; mensaje: string }> {
    return this.http.post<{ restablecido: boolean; nuevaPassword: string; mensaje: string }>(`${this.apiUrl}/restablecer-acceso/${postulanteId}`, {});
  }

  obtenerReporteExportar(): Observable<ReporteFilaExcelDto[]> {
    return this.http.get<ReporteFilaExcelDto[]>(`${this.apiUrl}/reporte/exportar`);
  }

  descargarCv(postulanteId: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.apiUrl}/postulantes/${postulanteId}/cv`, {
      observe: 'response',
      responseType: 'blob'
    });
  }
}

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AccionSolicitudResponse,
  AprobarSolicitudRequest,
  CrearSolicitudPublicaRequest,
  RechazarSolicitudRequest,
  SolicitudPostulacionDto,
  ValidacionDniResponse
} from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class SolicitudesService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  validarDni(dni: string): Observable<ValidacionDniResponse> {
    return this.http.get<ValidacionDniResponse>(`${this.apiUrl}/postulacion-publica/validar-dni/${encodeURIComponent(dni.trim())}`);
  }

  enviarSolicitudPublica(req: CrearSolicitudPublicaRequest): Observable<SolicitudPostulacionDto> {
    return this.http.post<SolicitudPostulacionDto>(`${this.apiUrl}/postulacion-publica`, req);
  }

  listar(estado?: string): Observable<SolicitudPostulacionDto[]> {
    let params = new HttpParams();
    if (estado && estado !== 'Todos') {
      params = params.set('estado', estado);
    }
    return this.http.get<SolicitudPostulacionDto[]>(`${this.apiUrl}/solicitudes`, { params });
  }

  contarPendientes(): Observable<{ pendientes: number }> {
    return this.http.get<{ pendientes: number }>(`${this.apiUrl}/solicitudes/pendientes/conteo`);
  }

  aprobar(id: string, req: AprobarSolicitudRequest): Observable<AccionSolicitudResponse> {
    return this.http.post<AccionSolicitudResponse>(`${this.apiUrl}/solicitudes/${id}/aprobar`, req);
  }

  rechazar(id: string, req: RechazarSolicitudRequest): Observable<AccionSolicitudResponse> {
    return this.http.post<AccionSolicitudResponse>(`${this.apiUrl}/solicitudes/${id}/rechazar`, req);
  }
}

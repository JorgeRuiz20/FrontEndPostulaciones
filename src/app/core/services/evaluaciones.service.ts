import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EstadoGeneralPostulanteDto, IniciarEvaluacionResponse, EvaluacionResumenDto } from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class EvaluacionesService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/postulante`;

  obtenerMisEvaluaciones(postulanteId: string): Observable<EstadoGeneralPostulanteDto> {
    return this.http.get<EstadoGeneralPostulanteDto>(`${this.apiUrl}/mis-evaluaciones/${postulanteId}`);
  }

  iniciarEvaluacion(evaluacionId: string, postulanteId: string): Observable<IniciarEvaluacionResponse> {
    return this.http.post<IniciarEvaluacionResponse>(`${this.apiUrl}/evaluacion/${evaluacionId}/iniciar?postulanteId=${postulanteId}`, {});
  }

  guardarAvance(evaluacionId: string, postulanteId: string, respuestasJson: string): Observable<{ guardado: boolean }> {
    return this.http.post<{ guardado: boolean }>(`${this.apiUrl}/evaluacion/${evaluacionId}/guardar-avance?postulanteId=${postulanteId}`, {
      respuestasJson
    });
  }

  finalizarEvaluacion(evaluacionId: string, postulanteId: string, respuestasJson?: string, porVencimiento: boolean = false): Observable<{ finalizado: boolean; procesoFinalizado: boolean }> {
    return this.http.post<{ finalizado: boolean; procesoFinalizado: boolean }>(`${this.apiUrl}/evaluacion/${evaluacionId}/finalizar?postulanteId=${postulanteId}`, {
      respuestasJson,
      porVencimiento
    });
  }

  obtenerEstado(evaluacionId: string, postulanteId: string): Observable<EvaluacionResumenDto> {
    return this.http.get<EvaluacionResumenDto>(`${this.apiUrl}/evaluacion/${evaluacionId}/estado?postulanteId=${postulanteId}`);
  }

  obtenerMiFicha(postulanteId: string): Observable<{ fechaNacimiento?: string | null; genero?: string | null; formacionAcademica?: string | null; especialidad?: string | null; celular?: string | null; tieneCv?: boolean; nombreArchivoCv?: string | null; modalidad?: string; tipoPostulante?: string; fichaCompleta: boolean }> {
    return this.http.get<{ fechaNacimiento?: string | null; genero?: string | null; formacionAcademica?: string | null; especialidad?: string | null; celular?: string | null; tieneCv?: boolean; nombreArchivoCv?: string | null; modalidad?: string; tipoPostulante?: string; fichaCompleta: boolean }>(`${this.apiUrl}/mi-ficha/${postulanteId}`);
  }

  guardarMiFicha(postulanteId: string, datos: { fechaNacimiento: string; genero?: string | null; formacionAcademica: string; especialidad: string; celular: string }): Observable<{ fichaCompleta: boolean }> {
    return this.http.post<{ fichaCompleta: boolean }>(`${this.apiUrl}/mi-ficha/${postulanteId}`, datos);
  }

  subirMiCv(postulanteId: string, archivo: File): Observable<{ tieneCv: boolean; nombreArchivoCv: string }> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    return this.http.post<{ tieneCv: boolean; nombreArchivoCv: string }>(`${this.apiUrl}/mi-cv/${postulanteId}`, formData);
  }
}

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  UsuarioInternoDto,
  CrearUsuarioInternoRequest,
  ActualizarUsuarioInternoRequest,
  PostulanteResumenDto,
  CrearPostulanteRequest,
  ActualizarPostulanteAdminRequest
} from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/admin`;

  obtenerUsuarios(): Observable<UsuarioInternoDto[]> {
    return this.http.get<UsuarioInternoDto[]>(`${this.apiUrl}/usuarios`);
  }

  crearUsuario(req: CrearUsuarioInternoRequest): Observable<{ usuario: UsuarioInternoDto; claveGenerada: string; correoEnviado: boolean }> {
    return this.http.post<{ usuario: UsuarioInternoDto; claveGenerada: string; correoEnviado: boolean }>(`${this.apiUrl}/usuarios`, req);
  }

  actualizarUsuario(id: string, req: ActualizarUsuarioInternoRequest): Observable<UsuarioInternoDto> {
    return this.http.put<UsuarioInternoDto>(`${this.apiUrl}/usuarios/${id}`, req);
  }

  eliminarUsuario(id: string): Observable<{ eliminado: boolean }> {
    return this.http.delete<{ eliminado: boolean }>(`${this.apiUrl}/usuarios/${id}`);
  }

  restablecerUsuario(id: string, enviarCorreo = true): Observable<{ restablecido: boolean; nuevaPassword: string; correoEnviado: boolean }> {
    return this.http.post<{ restablecido: boolean; nuevaPassword: string; correoEnviado: boolean }>(`${this.apiUrl}/usuarios/${id}/restablecer?enviarCorreo=${enviarCorreo}`, {});
  }

  obtenerPostulantes(): Observable<PostulanteResumenDto[]> {
    return this.http.get<PostulanteResumenDto[]>(`${this.apiUrl}/postulantes`);
  }

  crearPostulante(req: CrearPostulanteRequest): Observable<PostulanteResumenDto> {
    return this.http.post<PostulanteResumenDto>(`${this.apiUrl}/postulantes`, req);
  }

  actualizarPostulante(id: string, req: ActualizarPostulanteAdminRequest): Observable<PostulanteResumenDto> {
    return this.http.put<PostulanteResumenDto>(`${this.apiUrl}/postulantes/${id}`, req);
  }

  eliminarPostulante(id: string): Observable<{ eliminado: boolean }> {
    return this.http.delete<{ eliminado: boolean }>(`${this.apiUrl}/postulantes/${id}`);
  }

  reenviarAccesoPostulante(id: string): Observable<{ enviado: boolean; mensaje: string }> {
    return this.http.post<{ enviado: boolean; mensaje: string }>(`${this.apiUrl}/postulantes/${id}/reenviar-acceso`, {});
  }

  restablecerAccesoPostulante(id: string): Observable<{ restablecido: boolean; nuevaPassword: string; mensaje: string }> {
    return this.http.post<{ restablecido: boolean; nuevaPassword: string; mensaje: string }>(`${this.apiUrl}/postulantes/${id}/restablecer-acceso`, {});
  }
}

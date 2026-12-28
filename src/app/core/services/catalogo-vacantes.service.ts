import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  GuardarVacanteRequest,
  ResultadoImportacionVacantesDto,
  VacanteItemDto,
  VacantesPortadaPerfilDto
} from '../models/models';

@Injectable({
  providedIn: 'root'
})
export class CatalogoVacantesService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  obtenerVacantesPortada(): Observable<VacantesPortadaPerfilDto[]> {
    return this.http.get<VacantesPortadaPerfilDto[]>(`${this.base}/catalogo/vacantes-portada`);
  }

  listar(perfil?: string, buscar?: string, soloVisibles?: boolean): Observable<VacanteItemDto[]> {
    let params = new HttpParams();
    if (perfil && perfil !== 'Todos') params = params.set('perfil', perfil);
    if (buscar?.trim()) params = params.set('buscar', buscar.trim());
    if (soloVisibles !== undefined) params = params.set('soloVisibles', String(soloVisibles));
    return this.http.get<VacanteItemDto[]>(`${this.base}/catalogo-admin/vacantes`, { params });
  }

  crear(req: GuardarVacanteRequest): Observable<VacanteItemDto> {
    return this.http.post<VacanteItemDto>(`${this.base}/catalogo-admin/vacantes`, req);
  }

  actualizar(id: number, req: GuardarVacanteRequest): Observable<VacanteItemDto> {
    return this.http.put<VacanteItemDto>(`${this.base}/catalogo-admin/vacantes/${id}`, req);
  }

  cambiarVisibilidad(id: number, visibleEnPortada: boolean): Observable<VacanteItemDto> {
    return this.http.patch<VacanteItemDto>(`${this.base}/catalogo-admin/vacantes/${id}/visibilidad`, { visibleEnPortada });
  }

  eliminar(id: number): Observable<{ eliminado: boolean }> {
    return this.http.delete<{ eliminado: boolean }>(`${this.base}/catalogo-admin/vacantes/${id}`);
  }

  importar(filas: GuardarVacanteRequest[]): Observable<ResultadoImportacionVacantesDto> {
    return this.http.post<ResultadoImportacionVacantesDto>(`${this.base}/catalogo-admin/vacantes/importar`, { filas });
  }
}

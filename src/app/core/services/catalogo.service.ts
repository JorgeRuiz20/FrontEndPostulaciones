import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PruebaCatalogoDto, CatalogoAreasPuestosDto } from '../models/models';
import { EntradaPerfilPuesto } from '../models/catalogo-perfiles';

@Injectable({
  providedIn: 'root'
})
export class CatalogoService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/catalogo`;

  obtenerPruebas(): Observable<PruebaCatalogoDto[]> {
    return this.http.get<PruebaCatalogoDto[]>(`${this.apiUrl}/pruebas`);
  }

  obtenerPrueba(codigo: string): Observable<PruebaCatalogoDto> {
    return this.http.get<PruebaCatalogoDto>(`${this.apiUrl}/pruebas/${codigo}`);
  }

  obtenerAreasYPuestos(): Observable<CatalogoAreasPuestosDto> {
    return this.http.get<CatalogoAreasPuestosDto>(`${this.apiUrl}/areas-puestos`);
  }

  obtenerPerfilesPuestos(): Observable<EntradaPerfilPuesto[]> {
    return this.http.get<EntradaPerfilPuesto[]>('assets/catalogo-perfiles.json');
  }
}

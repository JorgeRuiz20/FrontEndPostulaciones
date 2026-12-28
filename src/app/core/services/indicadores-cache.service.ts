import { Injectable, signal } from '@angular/core';

export interface EspacioIndicador {
  id: string;
  titulo: string;
  nombreArchivo: string;
  hojaActiva: string;
  hojas: Record<string, Array<Record<string, string>>>;
  fechaCarga: string;
  esRrhh: boolean;
  totalFilas: number;
  totalColumnas: number;
}

const DB_NAME = 'hialpesa_indicadores_cache';
const DB_VERSION = 1;
const STORE_NAME = 'espacios';

/**
 * Caché local en navegador (memoria RAM + IndexedDB) para mantener múltiples
 * archivos Excel/CSV de Indicadores separados sin tocar la base de datos ni
 * los tokens de autenticación.
 */
@Injectable({ providedIn: 'root' })
export class IndicadoresCacheService {
  readonly espacios = signal<EspacioIndicador[]>([]);
  readonly activoId = signal<string | null>(null);
  readonly cargado = signal(false);

  private dbPromise: Promise<IDBDatabase> | null = null;
  private initPromise: Promise<void> | null = null;

  async inicializar(): Promise<void> {
    if (this.cargado()) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      try {
        const db = await this.abrirDb();
        const items = await new Promise<EspacioIndicador[]>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).getAll();
          req.onsuccess = () => resolve((req.result as EspacioIndicador[]) ?? []);
          req.onerror = () => reject(req.error);
        });
        items.sort((a, b) => a.fechaCarga.localeCompare(b.fechaCarga));
        this.espacios.set(items);
        if (!this.activoId() && items.length > 0) {
          this.activoId.set(items[0].id);
        }
      } catch {
        // Fallback silencioso: si el navegador bloquea IndexedDB, opera solo en RAM
      } finally {
        this.cargado.set(true);
      }
    })();
    return this.initPromise;
  }

  async guardar(espacio: EspacioIndicador): Promise<void> {
    this.espacios.update(list => {
      const idx = list.findIndex(e => e.id === espacio.id);
      if (idx >= 0) {
        const copy = [...list];
        copy[idx] = espacio;
        return copy;
      }
      return [...list, espacio];
    });
    this.activoId.set(espacio.id);
    try {
      const db = await this.abrirDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(espacio);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Mantiene el espacio en memoria aunque falle IndexedDB
    }
  }

  async actualizarMeta(id: string, patch: Partial<Pick<EspacioIndicador, 'titulo' | 'hojaActiva' | 'totalFilas' | 'totalColumnas' | 'esRrhh'>>): Promise<void> {
    const actual = this.espacios().find(e => e.id === id);
    if (!actual) return;
    await this.guardar({ ...actual, ...patch });
  }

  async eliminar(id: string): Promise<void> {
    const restantes = this.espacios().filter(e => e.id !== id);
    this.espacios.set(restantes);
    if (this.activoId() === id) {
      this.activoId.set(restantes[0]?.id ?? null);
    }
    try {
      const db = await this.abrirDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Silencioso
    }
  }

  async limpiarTodo(): Promise<void> {
    this.espacios.set([]);
    this.activoId.set(null);
    try {
      const db = await this.abrirDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Silencioso
    }
  }

  private abrirDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB no disponible'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.dbPromise;
  }
}

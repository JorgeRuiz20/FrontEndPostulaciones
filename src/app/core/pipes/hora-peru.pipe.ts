import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'horaPeru', standalone: true })
export class HoraPeruPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '—';
    const fecha = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`);
    if (Number.isNaN(fecha.getTime())) return '—';
    return new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(fecha);
  }
}

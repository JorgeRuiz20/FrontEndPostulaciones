import { Injectable, signal } from '@angular/core';

export type ConfirmVariant = 'danger' | 'warning' | 'primary';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  detail?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
}

export interface ConfirmDialogState extends Required<Omit<ConfirmDialogOptions, 'detail'>> {
  detail?: string;
  resolve: (value: boolean) => void;
}

@Injectable({
  providedIn: 'root'
})
export class ConfirmDialogService {
  readonly state = signal<ConfirmDialogState | null>(null);

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    const prev = this.state();
    if (prev) {
      prev.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      this.state.set({
        title: options.title,
        message: options.message,
        detail: options.detail,
        confirmText: options.confirmText ?? 'Sí, continuar',
        cancelText: options.cancelText ?? 'Cancelar',
        variant: options.variant ?? 'primary',
        resolve
      });
    });
  }

  close(result: boolean): void {
    const current = this.state();
    if (!current) return;
    this.state.set(null);
    current.resolve(result);
  }
}

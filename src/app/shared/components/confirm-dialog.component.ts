import { Component, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (dialog.state(); as s) {
      <div class="cd-backdrop" (click)="dialog.close(false)" role="dialog" aria-modal="true">
        <div class="cd-card" (click)="$event.stopPropagation()">
          <div class="cd-icon-row">
            <span class="cd-icon" [ngClass]="'cd-icon-' + s.variant">
              @if (s.variant === 'danger') { ⚠️ }
              @else if (s.variant === 'warning') { 🔔 }
              @else { ℹ️ }
            </span>
            <h3 class="cd-title">{{ s.title }}</h3>
          </div>

          <p class="cd-message">{{ s.message }}</p>
          @if (s.detail) {
            <p class="cd-detail">{{ s.detail }}</p>
          }

          <div class="cd-actions">
            <button type="button" class="cd-btn cd-btn-cancel" (click)="dialog.close(false)">
              {{ s.cancelText }}
            </button>
            <button
              type="button"
              class="cd-btn"
              [ngClass]="'cd-btn-' + s.variant"
              (click)="dialog.close(true)">
              {{ s.confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .cd-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      z-index: 9999;
      animation: cdFade 0.16s ease-out;
    }
    .cd-card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border-radius: 14px;
      padding: 1.4rem 1.5rem;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
      border: 1px solid #e2e8f0;
    }
    .cd-icon-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }
    .cd-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      flex-shrink: 0;
    }
    .cd-icon-danger { background: #fef2f2; border: 1px solid #fecaca; }
    .cd-icon-warning { background: #fffbeb; border: 1px solid #fde68a; }
    .cd-icon-primary { background: #fff7ed; border: 1px solid #fed7aa; }
    .cd-title {
      font-size: 1.08rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
      line-height: 1.3;
    }
    .cd-message {
      font-size: 0.94rem;
      color: #334155;
      line-height: 1.55;
      margin: 0 0 0.5rem;
    }
    .cd-detail {
      font-size: 0.83rem;
      color: #64748b;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.6rem 0.8rem;
      margin: 0.5rem 0 0;
      line-height: 1.45;
    }
    .cd-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.65rem;
      margin-top: 1.25rem;
    }
    .cd-btn {
      padding: 0.62rem 1.15rem;
      border-radius: 8px;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid transparent;
      transition: transform 0.1s ease, opacity 0.15s ease;
    }
    .cd-btn:active { transform: scale(0.98); }
    .cd-btn-cancel {
      background: #ffffff;
      color: #334155;
      border-color: #cbd5e1;
    }
    .cd-btn-cancel:hover { background: #f8fafc; }
    .cd-btn-danger {
      background: #dc2626;
      color: #ffffff;
    }
    .cd-btn-danger:hover { background: #b91c1c; }
    .cd-btn-warning {
      background: #d97706;
      color: #ffffff;
    }
    .cd-btn-warning:hover { background: #b45309; }
    .cd-btn-primary {
      background: #F58426;
      color: #ffffff;
    }
    .cd-btn-primary:hover { background: #DF6E12; }
    @keyframes cdFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @media (max-width: 480px) {
      .cd-card { padding: 1.15rem; }
      .cd-actions { flex-direction: column-reverse; }
      .cd-btn { width: 100%; padding: 0.72rem 1rem; }
    }
  `]
})
export class ConfirmDialogComponent {
  readonly dialog = inject(ConfirmDialogService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.dialog.state()) {
      this.dialog.close(false);
    }
  }
}

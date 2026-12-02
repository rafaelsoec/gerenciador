import { Component, effect, inject, NgZone, OnDestroy, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { TUTORIAIS, TutorialService } from '../../services/tutorial.service';

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface TooltipPos {
  top: string;
  left: string;
  transform: string;
}

@Component({
  selector: 'app-tutorial-overlay',
  standalone: true,
  templateUrl: './tutorial-overlay.component.html',
  styleUrl: './tutorial-overlay.component.css',
})
export class TutorialOverlayComponent implements OnDestroy {
  protected readonly tutorial = inject(TutorialService);
  protected readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly platformId = inject(PLATFORM_ID);
  private _isBrowser = isPlatformBrowser(this.platformId);

  protected readonly tutoriais = TUTORIAIS;
  protected menuAberto = false;

  protected alvoRect = signal<Rect | null>(null);
  protected tooltipPos = signal<TooltipPos>({
    top: '50%',
    left: '50%',
    transform: 'translate(-50%,-50%)',
  });

  private _resizeObserver?: ResizeObserver;
  private _rafId?: number;

  constructor() {
    effect(() => {
      const passo = this.tutorial.passo();
      if (!passo || !this.tutorial.ativo()) {
        this.alvoRect.set(null);
        return;
      }
      // aguarda a navegação/renderização antes de medir
      this._agendarMedicao(passo.alvo, passo.posicao);
    });
  }

  private _agendarMedicao(alvo: string | null, posicao?: string): void {
    if (!this._isBrowser) return;
    if (this._rafId) cancelAnimationFrame(this._rafId);

    const tentar = (tentativas: number) => {
      this._rafId = requestAnimationFrame(() => {
        const el = alvo ? document.querySelector<HTMLElement>(alvo) : null;
        if (alvo && !el && tentativas > 0) {
          tentar(tentativas - 1);
          return;
        }
        this.zone.run(() => this._calcularPosicao(el, posicao));
      });
    };

    // aguarda até 600 ms (20 frames) para o elemento aparecer após navegação
    setTimeout(() => tentar(20), 150);
  }

  private _calcularPosicao(el: HTMLElement | null, posicao?: string): void {
    if (!el) {
      this.alvoRect.set(null);
      this.tooltipPos.set({ top: '50%', left: '50%', transform: 'translate(-50%,-50%)' });
      return;
    }

    const r = el.getBoundingClientRect();
    const pad = 8;
    this.alvoRect.set({
      top: r.top - pad,
      left: r.left - pad,
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    });

    const tooltipW = 320;
    const tooltipH = 180;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    let top = cy;
    let left = cx;
    let transform = 'translate(-50%,-50%)';

    const pos = posicao ?? this._detectarPosicao(r, vw, vh);

    switch (pos) {
      case 'right':
        left = r.right + 16;
        top = cy;
        transform = 'translateY(-50%)';
        if (left + tooltipW > vw) {
          left = r.left - tooltipW - 16;
          transform = 'translateY(-50%)';
        }
        break;
      case 'left':
        left = r.left - tooltipW - 16;
        top = cy;
        transform = 'translateY(-50%)';
        if (left < 0) {
          left = r.right + 16;
          transform = 'translateY(-50%)';
        }
        break;
      case 'top':
        top = r.top - tooltipH - 16;
        left = cx;
        transform = 'translateX(-50%)';
        if (top < 0) {
          top = r.bottom + 16;
          transform = 'translateX(-50%)';
        }
        break;
      case 'bottom':
      default:
        top = r.bottom + 16;
        left = cx;
        transform = 'translateX(-50%)';
        if (top + tooltipH > vh) {
          top = r.top - tooltipH - 16;
          transform = 'translateX(-50%)';
        }
        break;
    }

    // clamp
    left = Math.max(12, Math.min(left, vw - tooltipW - 12));
    top = Math.max(12, Math.min(top, vh - tooltipH - 12));

    this.tooltipPos.set({ top: top + 'px', left: left + 'px', transform });
  }

  private _detectarPosicao(r: DOMRect, vw: number, vh: number): string {
    const spaceRight = vw - r.right;
    const spaceLeft = r.left;
    const spaceBottom = vh - r.bottom;
    const spaceTop = r.top;
    const max = Math.max(spaceRight, spaceLeft, spaceBottom, spaceTop);
    if (max === spaceRight) return 'right';
    if (max === spaceLeft) return 'left';
    if (max === spaceBottom) return 'bottom';
    return 'top';
  }

  protected iniciarTutorial(id: string): void {
    this.tutorial.iniciar(id, this.router);
  }

  protected proximo(): void {
    this.tutorial.proximo();
  }
  protected anterior(): void {
    this.tutorial.anterior();
  }
  protected encerrar(): void {
    this.tutorial.encerrar();
  }

  protected get porcentagem(): number {
    const total = this.tutorial.totalPassos();
    if (!total) return 0;
    return Math.round(((this.tutorial.passoAtual() + 1) / total) * 100);
  }

  ngOnDestroy(): void {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._resizeObserver?.disconnect();
  }

  protected rotaHabilitada() {
    let rotaValida: Boolean = false;
    TUTORIAIS.forEach((tutorial) => {
      tutorial.passos.forEach((passo) => {
        if (this.router.url == passo.rota) {
          rotaValida = true;
        }
      });
    });

    return rotaValida;
  }
}

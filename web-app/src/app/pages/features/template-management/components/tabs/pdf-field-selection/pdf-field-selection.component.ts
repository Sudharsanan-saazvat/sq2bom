// pdf-field-selection.component.ts (VIEWPORT-FIXED CANVAS — CLICK + DRAG)
//
// ARCHITECTURE:
//   - A <canvas> is positioned `fixed` covering the entire viewport.
//   - requestAnimationFrame continuously redraws field boxes using LIVE
//     getBoundingClientRect() of the PDF page element.
//   - Click = default 30%x5% box. Drag (>5px) = custom-sized box.
//   - NO DOM children inside the PDF viewer — immune to virtual DOM re-renders.

import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgxExtendedPdfViewerModule, PdfLoadedEvent } from 'ngx-extended-pdf-viewer';
import { DocTemplate, TemplateField } from '../../../../../../models/template.model';
import { PdfTextExtractorService } from '../../../../../../services/pdf-text-extractor.service';

const PALETTE = ['#22c55e', '#3b82f6', '#f97316', '#a855f7', '#ef4444', '#14b8a6'];
const PAGE_READY_DELAY = 500;
const DRAG_THRESHOLD = 5;

@Component({
  selector: 'app-pdf-field-selection',
  standalone: true,
  imports: [CommonModule, NgxExtendedPdfViewerModule],
  templateUrl: './pdf-field-selection.component.html'
})
export class PdfFieldSelectionComponent implements OnDestroy {

  private _template!: DocTemplate;

  @Input({ required: true })
  set template(t: DocTemplate) {
    this._template = t;
    if (t?.fileUrl && t.fileUrl !== this._fileUrl) {
      this._fileUrl = t.fileUrl;
      this.fileUrl.set(t.fileUrl);
      this.extractor.loadPdf(t.fileUrl);
    }
  }
  get template(): DocTemplate { return this._template; }

  @Output() templateChange = new EventEmitter<DocTemplate>();

  @ViewChild('nameInputEl') nameInputEl?: ElementRef<HTMLInputElement>;
  @ViewChild('overlayCanvas') overlayCanvasEl?: ElementRef<HTMLCanvasElement>;
  @ViewChild('scrollContainer') scrollContainerEl?: ElementRef<HTMLDivElement>;

  private _fileUrl: string | null = null;
  private _pageReady: boolean = false;
  private _rafId: number = 0;

  // Drag state
  private _isDragging = false;
  private _dragMoved = false;
  private _dragStart: { clientX: number; clientY: number; pctX: number; pctY: number } | null = null;
  // Current drag rect in page-% (for live preview on canvas)
  private _dragRect: { x: number; y: number; w: number; h: number } | null = null;
  // The final rect before save
  private _pendingRect: { x: number; y: number; width: number; height: number } | null = null;

  readonly fileUrl = signal<string | null>(null);
  readonly isDragging = signal(false); // file dropzone
  readonly drawModeActive = signal(false);
  readonly currentPage = signal(1);
  readonly selectedField = signal<TemplateField | null>(null);
  readonly pageRendered = signal(false);

  readonly popupPx = signal<{ left: number; top: number } | null>(null);
  readonly pendingName = signal('');
  readonly pendingValue = signal('');
  readonly extracting = signal(false);

  get extractorReady() { return this.extractor.isReady; }
  get extractorLoading() { return this.extractor.isLoading; }

  constructor(readonly extractor: PdfTextExtractorService) {
    // Start the render loop immediately — runs for the entire component lifetime
    // whenever there are fields to draw OR draw mode is active.
    // This loop fires ~60fps and ALWAYS uses live getBoundingClientRect() data,
    // so it adapts to ANY scroll, resize, zoom, or virtual DOM change instantly.
    this.startRenderLoop();
  }

  private isRenderingNeeded(): boolean {
    return this.drawModeActive() || this.template?.fields?.length > 0 || this._pendingRect !== null;
  }

  ngOnDestroy(): void {
    this.extractor.destroy();
    if (this._rafId) cancelAnimationFrame(this._rafId);
  }

  /**
   * THE KEY FIX: A requestAnimationFrame loop that runs continuously
   * whenever rendering is needed. It fires ~60fps and reads
   * getBoundingClientRect() LIVE on every frame — no scroll events needed.
   * 
   * ngx-extended-pdf-viewer's internal scroll container does NOT fire
   * window/document scroll events. The only way to keep boxes locked is
   * to poll the page position on every animation frame.
   */
  private startRenderLoop(): void {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    const loop = () => {
      if (this.isRenderingNeeded()) {
        this._redrawNow();
        // Also update popup position on every frame if open
        if (this.popupPx() && this._pendingRect) {
          const vp = this.pagePctToViewportPx(this._pendingRect);
          if (vp) this.popupPx.set(vp);
        }
      }
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  // ── CANVAS RENDERING ─────────────────────────────────────────────────────────
  private getToolbarBottom(): number {
    // ngx-extended-pdf-viewer renders pdf.js's toolbar with this id
    const toolbarEl = document.querySelector('#toolbarContainer') as HTMLElement | null;
    if (toolbarEl) {
      const r = toolbarEl.getBoundingClientRect();
      if (r.height > 0) return r.bottom;
    }
    return -Infinity; // no toolbar found, don't clip extra
  }
  private getInnerViewerRect(): DOMRect | null {
    // ngx-extended-pdf-viewer / pdf.js renders its own scrolling+clipping
    // container with this id — this is the TRUE visible content area,
    // not the outer Angular wrapper div.
    const innerEl = document.querySelector('#viewerContainer') as HTMLElement | null;
    if (innerEl) {
      const r = innerEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return r;
    }
    return null;
  }
  private getScrollbarThickness(): number {
    // overflow-auto containers reserve space for a horizontal scrollbar
    // when content overflows horizontally — measure it live.
    const scrollEl = this.scrollContainerEl?.nativeElement;
    if (!scrollEl) return 0;
    return scrollEl.offsetHeight - scrollEl.clientHeight;
  }
  private _redrawNow(): void {
    const canvas = this.overlayCanvasEl?.nativeElement as HTMLCanvasElement | null;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (vw === 0 || vh === 0) return;

    canvas.width = vw * dpr;
    canvas.height = vh * dpr;
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, vw, vh);

    const pageEl = this.getPageEl();
    if (!pageEl) return;

    const pageRect = pageEl.getBoundingClientRect();
    if (pageRect.bottom < 0 || pageRect.top > vh ||
      pageRect.right < 0 || pageRect.left > vw) return;

    const scrollEl = this.scrollContainerEl?.nativeElement;
    if (!scrollEl) return;
    const containerRect = scrollEl.getBoundingClientRect();

    const toolbarBottom = this.getToolbarBottom();

    // ── Prefer the pdf.js inner viewer's real rect for the bottom/side
    //    bounds — it's the actual clipped/scrolled area users see.
    //    Fall back to the outer wrapper if pdf.js hasn't rendered it yet.
    const innerRect = this.getInnerViewerRect();

    const clipTop = Math.max(containerRect.top, toolbarBottom, 0);
    const clipBottom = Math.min(
      innerRect ? innerRect.bottom : containerRect.bottom,
      containerRect.bottom,
      vh
    );
    const clipLeft = Math.max(
      innerRect ? innerRect.left : containerRect.left,
      containerRect.left,
      0
    );
    const clipRight = Math.min(
      innerRect ? innerRect.right : containerRect.right,
      containerRect.right,
      vw
    );

    const clipX = clipLeft;
    const clipW = clipRight - clipLeft;
    const clipH = clipBottom - clipTop;

    if (clipW <= 0 || clipH <= 0) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(clipX, clipTop, clipW, clipH);
    ctx.clip();

    const pageW = pageRect.width;
    const pageH = pageRect.height;

    // 1. Draw drag preview (while dragging)
    if (this._dragRect && this._isDragging) {
      const bx = pageRect.left + (this._dragRect.x / 100) * pageW;
      const by = pageRect.top + (this._dragRect.y / 100) * pageH;
      const bw = (this._dragRect.w / 100) * pageW;
      const bh = (this._dragRect.h / 100) * pageH;

      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.setLineDash([]);
    }

    // 2. Draw pending (just-clicked) box
    if (this._pendingRect && !this._isDragging) {
      const pr = this._pendingRect;
      const bx = pageRect.left + (pr.x / 100) * pageW;
      const by = pageRect.top + (pr.y / 100) * pageH;
      const bw = (pr.width / 100) * pageW;
      const bh = (pr.height / 100) * pageH;

      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.setLineDash([]);
    }

    // 3. Draw saved field boxes
    for (const f of this.template.fields) {
      if (f.page !== this.currentPage()) continue;

      const bx = pageRect.left + (f.x / 100) * pageW;
      const by = pageRect.top + (f.y / 100) * pageH;
      const bw = (f.width / 100) * pageW;
      const bh = (f.height / 100) * pageH;

      const isSelected = this.selectedField()?.id === f.id;

      ctx.fillStyle = f.color + '22';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = f.color;
      ctx.lineWidth = isSelected ? 2.5 : 2;
      ctx.strokeRect(bx, by, bw, bh);

      if (isSelected) {
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
        ctx.setLineDash([]);
      }

      const label = `${f.order}. ${f.name}`;
      ctx.font = '10px sans-serif';
      const textW = ctx.measureText(label).width;
      const badgeH = 16;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.roundRect(bx, by - badgeH, textW + 10, badgeH, [3, 3, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(label, bx + 5, by - 5);
    }

    ctx.restore(); // ── remove clip ──
  }
  private getDrawableClipRect(): { top: number; bottom: number; left: number; right: number } | null {
    const scrollEl = this.scrollContainerEl?.nativeElement;
    if (!scrollEl) return null;
    const containerRect = scrollEl.getBoundingClientRect();
    const toolbarBottom = this.getToolbarBottom();
    const innerRect = this.getInnerViewerRect();

    const top = Math.max(containerRect.top, toolbarBottom, 0);
    const bottom = Math.min(innerRect ? innerRect.bottom : containerRect.bottom, containerRect.bottom);
    const left = Math.max(innerRect ? innerRect.left : containerRect.left, containerRect.left);
    const right = Math.min(innerRect ? innerRect.right : containerRect.right, containerRect.right);

    if (bottom <= top || right <= left) return null;
    return { top, bottom, left, right };
  }

  private isPointInDrawableArea(clientY: number, clientX: number): boolean {
    const rect = this.getDrawableClipRect();
    if (!rect) return false;
    return clientY >= rect.top && clientY <= rect.bottom &&
      clientX >= rect.left && clientX <= rect.right;
  }
  // ── Coordinate helpers ───────────────────────────────────────────────────────

  private getPageEl(page: number = this.currentPage()): HTMLElement | null {
    return document.querySelector(
      `.pdfViewer .page[data-page-number="${page}"]`
    ) as HTMLElement | null;
  }

  /** Convert mouse event to page-% coordinates */
  private mouseToPagePct(e: MouseEvent): { pctX: number; pctY: number } | null {
    const pageEl = this.getPageEl();
    if (!pageEl) return null;
    const rect = pageEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      pctX: ((e.clientX - rect.left) / rect.width) * 100,
      pctY: ((e.clientY - rect.top) / rect.height) * 100
    };
  }

  /** Convert page-% rect to viewport px for popup positioning */
  private pagePctToViewportPx(rect: { x: number; y: number; width: number; height: number }): { left: number; top: number } | null {
    const pageEl = this.getPageEl();
    if (!pageEl) return null;
    const pr = pageEl.getBoundingClientRect();
    return {
      left: pr.left + (rect.x / 100) * pr.width,
      top: pr.top + ((rect.y + rect.height) / 100) * pr.height + 10
    };
  }

  // ── File handling ─────────────────────────────────────────────────────────────

  onDragOver(e: DragEvent): void { e.preventDefault(); this.isDragging.set(true); }
  onDragLeave(): void { this.isDragging.set(false); }
  onDrop(e: DragEvent): void {
    e.preventDefault(); this.isDragging.set(false);
    const f = e.dataTransfer?.files?.[0]; if (f) this.handleFile(f);
  }
  onFileSelected(e: Event): void {
    const f = (e.target as HTMLInputElement).files?.[0]; if (f) this.handleFile(f);
  }

  private handleFile(file: File): void {
    if (file.type !== 'application/pdf') { alert('Please upload a PDF file.'); return; }
    const url = URL.createObjectURL(file);
    this._fileUrl = url;
    this.fileUrl.set(url);
    this.pageRendered.set(false);
    this._pageReady = false;
    this.extractor.loadPdf(url);
    this.templateChange.emit({
      ...this.template,
      fileUrl: url, fileName: file.name,
      fileSizeLabel: (file.size / (1024 * 1024)).toFixed(1) + ' MB'
    });
  }

  // ── PDF viewer events ─────────────────────────────────────────────────────────

  onPdfLoaded(_e: PdfLoadedEvent): void {
    setTimeout(() => {
      this._pageReady = true;
      this.pageRendered.set(true);
      this.startRenderLoop();
    }, PAGE_READY_DELAY);
  }

  onPageChange(p: number | undefined): void {
    const page = p ?? 1;
    this.currentPage.set(page);
    this.pageRendered.set(false);
    this._pageReady = false;
    this.extractor.getPageItems(page);
    setTimeout(() => {
      this._pageReady = true;
      this.pageRendered.set(true);
    }, PAGE_READY_DELAY);
  }

  toggleDrawMode(): void {
    this.drawModeActive.update(v => !v);
    if (!this.drawModeActive()) {
      this.cancelField();
    } else {
      this.startRenderLoop();
    }
  }

  // ── CANVAS MOUSE HANDLERS (click + drag) ───────────────────────────────────

  /**
   * MOUSEDOWN: Record start position. Track whether mouse moves > 5px (drag).
   */
  onCanvasMouseDown(e: MouseEvent): void {
    if (!this.drawModeActive() || !this._pageReady) return;
    if (!this.isPointInDrawableArea(e.clientY, e.clientX)) return; // ignore clicks outside the real visible/scrollable area

    const pct = this.mouseToPagePct(e);
    if (!pct) return;

    this.cancelField();
    this._isDragging = true;
    this._dragMoved = false;
    this._dragStart = { clientX: e.clientX, clientY: e.clientY, pctX: pct.pctX, pctY: pct.pctY };
    this._dragRect = { x: pct.pctX, y: pct.pctY, w: 0, h: 0 };
  }
  /**
   * MOUSEMOVE: If dragging, update drag rect. Check if moved enough for drag.
   */
  onCanvasMouseMove(e: MouseEvent): void {
    if (!this._isDragging || !this._dragStart) return;

    const dx = Math.abs(e.clientX - this._dragStart.clientX);
    const dy = Math.abs(e.clientY - this._dragStart.clientY);
    if (dx > DRAG_THRESHOLD || dy > DRAG_THRESHOLD) {
      this._dragMoved = true;
    }

    if (!this._dragMoved) return;

    // Clamp the drag point to the drawable area so the preview box
    // never tries to extend past the visible/clipped boundary.
    const clampedX = Math.min(
      Math.max(e.clientX, this.getDrawableClipRect()?.left ?? e.clientX),
      this.getDrawableClipRect()?.right ?? e.clientX
    );
    const clampedY = Math.min(
      Math.max(e.clientY, this.getDrawableClipRect()?.top ?? e.clientY),
      this.getDrawableClipRect()?.bottom ?? e.clientY
    );

    const pct = this.mouseToPagePct({ clientX: clampedX, clientY: clampedY } as MouseEvent);
    if (!pct) return;

    this._dragRect = {
      x: Math.min(this._dragStart.pctX, pct.pctX),
      y: Math.min(this._dragStart.pctY, pct.pctY),
      w: Math.abs(pct.pctX - this._dragStart.pctX),
      h: Math.abs(pct.pctY - this._dragStart.pctY)
    };
  }

  /**
   * MOUSEUP: End click or drag.
   * - If dragged → use the drag rect
   * - If clicked → create default 30%×5% box
   */
  async onCanvasMouseUp(e: MouseEvent): Promise<void> {
    if (!this._isDragging) return;
    this._isDragging = false;
    const dragRect = this._dragRect;
    this._dragRect = null;
    const start = this._dragStart;
    this._dragStart = null;

    let rect: { x: number; y: number; width: number; height: number };

    if (this._dragMoved && dragRect && dragRect.w > 1 && dragRect.h > 0.5) {
      rect = { x: dragRect.x, y: dragRect.y, width: dragRect.w, height: dragRect.h };
    } else if (start) {
      // Click: default box centered at click
      const boxW = 30, boxH = 5;
      rect = {
        x: Math.max(0, Math.min(100 - boxW, start.pctX - boxW / 2)),
        y: Math.max(0, Math.min(100 - boxH, start.pctY - boxH / 2)),
        width: boxW, height: boxH
      };
    } else {
      return;
    }

    this._pendingRect = rect;

    this.extracting.set(true);
    const pageEl = this.getPageEl();
    try {
      const result = await this.extractor.queryBox(rect, pageEl, this.currentPage());
      const vp = this.pagePctToViewportPx(rect);
      if (vp) this.popupPx.set(vp);
      this.pendingName.set(result.extractedKey);
      this.pendingValue.set(result.extractedValue);
      setTimeout(() => this.nameInputEl?.nativeElement?.focus(), 50);
    } finally {
      this.extracting.set(false);
    }
  }

  onCanvasMouseLeave(e: MouseEvent): void {
    if (this._isDragging) this.onCanvasMouseUp(e);
  }

  // ── Popup confirm / cancel ────────────────────────────────────────────────────

  confirmField(): void {
    if (!this._pendingRect) return;

    const name = this.pendingName().trim() || 'New Field';
    const value = this.pendingValue().trim();
    const order = this.template.fields.length + 1;

    const field: TemplateField = {
      id: 'f_' + Date.now(),
      name, dataType: 'Text', validation: 'Required',
      order, page: this.currentPage(),
      color: PALETTE[(order - 1) % PALETTE.length],
      x: this._pendingRect.x, y: this._pendingRect.y,
      width: this._pendingRect.width, height: this._pendingRect.height,
      extractedKey: this.pendingName().trim(),
      extractedValue: value, sampleValue: value
    };

    this.templateChange.emit({ ...this.template, fields: [...this.template.fields, field] });
    this._pendingRect = null;
    this.popupPx.set(null);
    this.pendingName.set('');
    this.pendingValue.set('');
    this.drawModeActive.set(false);
  }

  cancelField(): void {
    this._pendingRect = null;
    this._dragRect = null;
    this.popupPx.set(null);
    this.pendingName.set('');
    this.pendingValue.set('');
    this._isDragging = false;
    this._dragStart = null;
  }

  // ── Field panel ───────────────────────────────────────────────────────────────

  selectField(f: TemplateField): void { this.selectedField.set(f); }
  removeField(f: TemplateField): void {
    this.templateChange.emit({ ...this.template, fields: this.template.fields.filter(x => x.id !== f.id) });
    if (this.selectedField()?.id === f.id) this.selectedField.set(null);
  }
  clearAllFields(): void {
    if (!confirm('Remove all marked fields?')) return;
    this.templateChange.emit({ ...this.template, fields: [] });
    this.selectedField.set(null);
  }
  addFieldManually(): void {
    const order = this.template.fields.length + 1;
    const field: TemplateField = {
      id: 'f_' + Date.now(), name: 'New Field',
      dataType: 'Text', validation: 'Required', order,
      page: this.currentPage(), color: PALETTE[(order - 1) % PALETTE.length],
      x: 10, y: 10 + order * 5, width: 30, height: 4,
      extractedKey: '', extractedValue: '', sampleValue: ''
    };
    this.templateChange.emit({ ...this.template, fields: [...this.template.fields, field] });
  }
  nextColor(): string { return PALETTE[this.template.fields.length % PALETTE.length]; }

  popupLeft(): number {
    const px = this.popupPx();
    if (!px) return 0;
    return Math.min(px.left, window.innerWidth - 300);
  }
  popupTop(): number { return this.popupPx()?.top ?? 0; }
}
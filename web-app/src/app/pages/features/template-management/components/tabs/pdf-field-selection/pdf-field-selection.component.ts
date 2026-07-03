// pdf-field-selection.component.ts  (FINAL FIX)
//
// ROOT CAUSE OF SCROLL BUG:
//   getBoundingClientRect() returns VIEWPORT-relative coords.
//   When the user scrolls, the page element moves in the viewport,
//   so getBoundingClientRect().top changes — making % coords wrong.
//
// SOLUTION — store everything as px from .pdf-host top-left:
//   At draw time:
//     pageEl.getBoundingClientRect()  → viewport position of page
//     hostEl.getBoundingClientRect()  → viewport position of host
//     hostEl.scrollTop / scrollLeft   → how far host has been scrolled
//
//     fieldTopPx  = (pageRect.top  - hostRect.top)  + hostEl.scrollTop  + (pagePct.y/100 * pageEl.offsetHeight)
//     fieldLeftPx = (pageRect.left - hostRect.left) + hostEl.scrollLeft + (pagePct.x/100 * pageEl.offsetWidth)
//
//   These px values are SCROLL-STABLE: they describe position from
//   the very top of .pdf-host (not from the viewport), so
//   `position: absolute; top: Npx; left: Npx` inside .pdf-host
//   stays locked to the text no matter how far the user scrolls.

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
import { DocTemplate, TemplateField } from '../../../models/template.model';
import { PdfTextExtractorService } from '../../../services/pdf-text-extractor.service';

const PALETTE = ['#22c55e', '#3b82f6', '#f97316', '#a855f7', '#ef4444', '#14b8a6'];
const PAGE_READY_DELAY = 500;

// Scroll-stable pixel box — position from .pdf-host top-left corner
interface PxBox {
  left:   number;   // px from host left edge (scroll-corrected)
  top:    number;   // px from host top  edge (scroll-corrected)
  width:  number;   // px
  height: number;   // px
}

@Component({
  selector: 'app-pdf-field-selection',
  standalone: true,
  imports: [CommonModule, NgxExtendedPdfViewerModule],
  templateUrl: './pdf-field-selection.component.html'
})
export class PdfFieldSelectionComponent implements OnDestroy {

  // ── I/O ──────────────────────────────────────────────────────────────────────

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

  // ── View refs ─────────────────────────────────────────────────────────────────

  @ViewChild('nameInputEl')   nameInputEl?:   ElementRef<HTMLInputElement>;
  @ViewChild('pdfHost')       pdfHostEl?:     ElementRef<HTMLDivElement>;
  @ViewChild('scrollContainer') scrollContainerEl?: ElementRef<HTMLDivElement>;

  // ── Private state ─────────────────────────────────────────────────────────────

  private _fileUrl:   string | null = null;
  private _pageReady: boolean       = false;

  // During a draw: start point in px from host top-left
  private _drawStartPx: { x: number; y: number } | null = null;
  // page-% rect stored during moveDraw for text extraction
  private _currentPagePctRect: { x: number; y: number; width: number; height: number } | null = null;
  // page-% of the draw START point (needed to compute page-% rect correctly)
  private _drawStartPagePct: { x: number; y: number } | null = null;

  // ── Signals ───────────────────────────────────────────────────────────────────

  readonly fileUrl        = signal<string | null>(null);
  readonly isDragging     = signal(false);
  readonly drawModeActive = signal(false);
  readonly currentPage    = signal(1);
  readonly selectedField  = signal<TemplateField | null>(null);
  readonly pageRendered   = signal(false);

  readonly drawing = signal(false);

  // Live draw preview box — PxBox from host top-left (scroll-stable)
  readonly drawBox = signal<PxBox | null>(null);

  // Popup — PxBox from host top-left
  readonly pendingBox    = signal<PxBox | null>(null);
  readonly pendingPdfBox = signal<{ x: number; y: number; width: number; height: number } | null>(null);
  readonly pendingName   = signal('');
  readonly pendingValue  = signal('');
  readonly extracting    = signal(false);

  get extractorReady()   { return this.extractor.isReady; }
  get extractorLoading() { return this.extractor.isLoading; }

  constructor(readonly extractor: PdfTextExtractorService) {}

  ngOnDestroy(): void { this.extractor.destroy(); }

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
    setTimeout(() => { this._pageReady = true; this.pageRendered.set(true); }, PAGE_READY_DELAY);
  }

  onPageChange(p: number | undefined): void {
    const page = p ?? 1;
    this.currentPage.set(page);
    this.pageRendered.set(false);
    this._pageReady = false;
    this.extractor.getPageItems(page);
    setTimeout(() => { this._pageReady = true; this.pageRendered.set(true); }, PAGE_READY_DELAY);
  }

  toggleDrawMode(): void {
    this.drawModeActive.update(v => !v);
    if (!this.drawModeActive()) this.cancelField();
  }

  // ── Core coordinate helper ────────────────────────────────────────────────────

  /**
   * Get the rendered .page element for the current page.
   */
  private getPageEl(): HTMLElement | null {
    return document.querySelector(
      `.pdfViewer .page[data-page-number="${this.currentPage()}"]`
    ) as HTMLElement | null;
  }

  /**
   * THE KEY METHOD — converts a mouse event to a scroll-stable PxBox point.
   *
   * Returns { px, py } = pixel offsets from .pdf-host top-left corner,
   * accounting for how far the scroll container has been scrolled.
   *
   * Formula:
   *   scrollContainer.scrollTop  = how many px the user has scrolled down
   *   pageRect.top - hostRect.top = where the page is relative to host IN THE VIEWPORT
   *                                 (this changes as user scrolls)
   *
   *   px from host top = (pageRect.top - hostRect.top) + scrollTop + (mouse % * pageHeight)
   *
   * Because both the scroll-change and the viewport-offset cancel each other out,
   * the result is always measured from the ABSOLUTE top of .pdf-host.
   */
  private mouseToPxFromHost(e: MouseEvent): { px: number; py: number; pagePctX: number; pagePctY: number } | null {
    const pageEl   = this.getPageEl();
    const hostEl   = this.pdfHostEl?.nativeElement;
    const scrollEl = this.scrollContainerEl?.nativeElement;
    if (!pageEl || !hostEl || !scrollEl) return null;

    const pageRect = pageEl.getBoundingClientRect();
    const hostRect = hostEl.getBoundingClientRect();

    // Mouse position as % of the page element (0–100)
    const pagePctX = ((e.clientX - pageRect.left) / pageRect.width)  * 100;
    const pagePctY = ((e.clientY - pageRect.top)  / pageRect.height) * 100;

    // Page offset from host top-left IN THE VIEWPORT (changes with scroll)
    const viewportOffsetLeft = pageRect.left - hostRect.left;
    const viewportOffsetTop  = pageRect.top  - hostRect.top;

    // Scroll offsets — how far the container has been scrolled
    const scrollLeft = scrollEl.scrollLeft;
    const scrollTop  = scrollEl.scrollTop;

    // SCROLL-STABLE px from host top-left:
    // viewport offset + scroll = absolute offset from host origin
    const pxFromHostLeft = viewportOffsetLeft + scrollLeft + (pagePctX / 100) * pageRect.width;
    const pxFromHostTop  = viewportOffsetTop  + scrollTop  + (pagePctY / 100) * pageRect.height;

    return { px: pxFromHostLeft, py: pxFromHostTop, pagePctX, pagePctY };
  }

  /**
   * Convert a page-% box to a scroll-stable PxBox from host top-left.
   * Used when rendering saved field boxes.
   *
   * This is called once when we need to render — it uses offsetTop/offsetLeft
   * (not getBoundingClientRect) so it's NOT affected by scroll position.
   */
  fieldPxBox(f: TemplateField): PxBox {
    const pageEl = this.getPageEl();
    const hostEl = this.pdfHostEl?.nativeElement;

    if (!pageEl || !hostEl) {
      // Fallback: return approximate px from stored px if available
      return { left: f.pxLeft ?? 0, top: f.pxTop ?? 0, width: f.pxWidth ?? 100, height: f.pxHeight ?? 20 };
    }

    // offsetTop/offsetLeft give position relative to offsetParent (scroll-stable!)
    // We walk up the offset chain until we reach the host element
    let el: HTMLElement | null = pageEl;
    let offsetTop  = 0;
    let offsetLeft = 0;

    while (el && el !== hostEl) {
      offsetTop  += el.offsetTop;
      offsetLeft += el.offsetLeft;
      el = el.offsetParent as HTMLElement | null;
    }

    // Convert page-% to px
    return {
      left:   offsetLeft + (f.x      / 100) * pageEl.offsetWidth,
      top:    offsetTop  + (f.y      / 100) * pageEl.offsetHeight,
      width:             (f.width  / 100) * pageEl.offsetWidth,
      height:            (f.height / 100) * pageEl.offsetHeight
    };
  }

  // ── Mouse draw handlers ───────────────────────────────────────────────────────

  startDraw(e: MouseEvent): void {
    if (!this.drawModeActive() || !this._pageReady) return;
    e.preventDefault();

    const pos = this.mouseToPxFromHost(e);
    if (!pos) return;

    this.pendingBox.set(null);
    this.drawing.set(true);
    this._drawStartPx = { x: pos.px, y: pos.py };
    this._drawStartPagePct = { x: pos.pagePctX, y: pos.pagePctY };
    this.drawBox.set({ left: pos.px, top: pos.py, width: 0, height: 0 });
  }

  moveDraw(e: MouseEvent): void {
    if (!this.drawing() || !this._drawStartPx || !this._drawStartPagePct) return;
    e.preventDefault();

    const pos = this.mouseToPxFromHost(e);
    if (!pos) return;

    const startPx      = this._drawStartPx;
    const startPagePct = this._drawStartPagePct;

    // PxBox for live rendering (scroll-stable)
    this.drawBox.set({
      left:   Math.min(startPx.x, pos.px),
      top:    Math.min(startPx.y, pos.py),
      width:  Math.abs(pos.px - startPx.x),
      height: Math.abs(pos.py - startPx.y)
    });

    // Page-% rect for text extraction
    this._currentPagePctRect = {
      x:      Math.min(startPagePct.x, pos.pagePctX),
      y:      Math.min(startPagePct.y, pos.pagePctY),
      width:  Math.abs(pos.pagePctX - startPagePct.x),
      height: Math.abs(pos.pagePctY - startPagePct.y)
    };
  }

  async endDraw(e?: MouseEvent): Promise<void> {
    if (!this.drawing()) return;
    this.drawing.set(false);

    const pxBox      = this.drawBox();
    const pagePctRect = this._currentPagePctRect;
    this.drawBox.set(null);
    this._drawStartPx       = null;
    this._drawStartPagePct  = null;
    this._currentPagePctRect = null;

    if (!pxBox || !pagePctRect || pagePctRect.width < 1.5 || pagePctRect.height < 0.5) return;

    // Extract text using page-% coords
    this.extracting.set(true);
    const pageEl = this.getPageEl();
    const result = await this.extractor.queryBox(pagePctRect, pageEl, this.currentPage());
    this.extracting.set(false);

    // Popup appears just below the drawn box (scroll-stable px)
    this.pendingBox.set(pxBox);
    this.pendingPdfBox.set(result.pdfBox);
    this.pendingName.set(result.extractedKey);
    this.pendingValue.set(result.extractedValue);

    setTimeout(() => this.nameInputEl?.nativeElement?.focus(), 50);
  }

  onOverlayMouseLeave(e: MouseEvent): void {
    if (this.drawing()) this.endDraw(e);
  }

  // ── Popup confirm / cancel ────────────────────────────────────────────────────

  confirmField(): void {
    const pxBox  = this.pendingBox();
    const pdfBox = this.pendingPdfBox();
    if (!pxBox || !pdfBox) return;

    const name  = this.pendingName().trim() || 'New Field';
    const value = this.pendingValue().trim();
    const order = this.template.fields.length + 1;

    // Convert the pxBox back to page-% for storage on the field model
    const pageEl = this.getPageEl();
    const hostEl = this.pdfHostEl?.nativeElement;
    let pagePct = { x: 0, y: 0, width: 0, height: 0 };

    if (pageEl && hostEl) {
      let el: HTMLElement | null = pageEl;
      let offsetTop = 0; let offsetLeft = 0;
      while (el && el !== hostEl) {
        offsetTop  += el.offsetTop;
        offsetLeft += el.offsetLeft;
        el = el.offsetParent as HTMLElement | null;
      }
      pagePct = {
        x:      ((pxBox.left   - offsetLeft) / pageEl.offsetWidth)  * 100,
        y:      ((pxBox.top    - offsetTop)  / pageEl.offsetHeight) * 100,
        width:  (pxBox.width                 / pageEl.offsetWidth)  * 100,
        height: (pxBox.height                / pageEl.offsetHeight) * 100
      };
    }

    const field: TemplateField = {
      id:         'f_' + Date.now(),
      name,
      dataType:   'Text',
      validation: 'Required',
      order,
      page:       this.currentPage(),
      color:      PALETTE[(order - 1) % PALETTE.length],

      // page-% for storage / re-rendering
      x: pagePct.x, y: pagePct.y, width: pagePct.width, height: pagePct.height,

      // scroll-stable px stored for instant rendering without recalculation
      pxLeft: pxBox.left, pxTop: pxBox.top, pxWidth: pxBox.width, pxHeight: pxBox.height,

      pdfX: pdfBox.x, pdfY: pdfBox.y, pdfWidth: pdfBox.width, pdfHeight: pdfBox.height,

      extractedKey:   this.pendingName().trim(),
      extractedValue: value,
      sampleValue:    value
    };

    this.templateChange.emit({ ...this.template, fields: [...this.template.fields, field] });
    this.pendingBox.set(null);
    this.pendingPdfBox.set(null);
    this.pendingName.set('');
    this.pendingValue.set('');
  }

  cancelField(): void {
    this.pendingBox.set(null);
    this.pendingPdfBox.set(null);
    this.pendingName.set('');
    this.pendingValue.set('');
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
      pxLeft: 50, pxTop: 50 + order * 30, pxWidth: 200, pxHeight: 20,
      pdfX: 10, pdfY: 10 + order * 5, pdfWidth: 30, pdfHeight: 4,
      extractedKey: '', extractedValue: '', sampleValue: ''
    };
    this.templateChange.emit({ ...this.template, fields: [...this.template.fields, field] });
  }

  nextColor(): string { return PALETTE[this.template.fields.length % PALETTE.length]; }

  /** Keep popup from overflowing right edge of host */
  popupLeft(box: PxBox): number {
    const hostEl = this.pdfHostEl?.nativeElement;
    if (!hostEl) return box.left;
    const maxLeft = hostEl.offsetWidth - 290; // popup ~280px wide
    return Math.min(box.left, maxLeft);
  }
}

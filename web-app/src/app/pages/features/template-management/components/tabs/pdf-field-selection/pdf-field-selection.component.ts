// ─────────────────────────────────────────────────────────────────────────────
// pdf-field-selection.component.ts
// ─────────────────────────────────────────────────────────────────────────────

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
import { FieldBoxOverlayComponent } from '../../field-box-overlay/field-box-overlay.component';
import { PdfTextExtractorService } from '../../../services/pdf-text-extractor.service';

const PALETTE = ['#22c55e', '#3b82f6', '#f97316', '#a855f7', '#ef4444', '#14b8a6'];

// Time to wait (ms) for ngx-extended-pdf-viewer to render the .page element
// before we allow drawing. Usually the page is ready well within 400ms.
const PAGE_READY_DELAY = 400;

@Component({
  selector: 'app-pdf-field-selection',
  standalone: true,
  imports: [CommonModule, NgxExtendedPdfViewerModule, FieldBoxOverlayComponent],
  templateUrl: './pdf-field-selection.component.html'
})
export class PdfFieldSelectionComponent implements OnDestroy {

  // ── I/O ──────────────────────────────────────────────────────────────────────

  private _template!: DocTemplate;

  @Input({ required: true })
  set template(t: DocTemplate) {
    this._template = t;
    // Load PDF into extractor whenever a new fileUrl arrives
    if (t?.fileUrl && t.fileUrl !== this._fileUrl) {
      this._fileUrl = t.fileUrl;
      this.fileUrl.set(t.fileUrl);
      this.extractor.loadPdf(t.fileUrl);
    }
  }
  get template(): DocTemplate { return this._template; }

  @Output() templateChange = new EventEmitter<DocTemplate>();

  // ── View refs ─────────────────────────────────────────────────────────────────

  /** Auto-focused when the name popup appears */
  @ViewChild('nameInputEl') nameInputEl?: ElementRef<HTMLInputElement>;

  // ── Private state ─────────────────────────────────────────────────────────────

  private _fileUrl:     string | null = null;
  private _pageReady:   boolean       = false;

  // ── Signals ───────────────────────────────────────────────────────────────────

  readonly fileUrl        = signal<string | null>(null);
  readonly isDragging     = signal(false);
  readonly drawModeActive = signal(false);
  readonly currentPage    = signal(1);
  readonly selectedField  = signal<TemplateField | null>(null);
  readonly pageRendered   = signal(false);

  // Draw state
  readonly drawing   = signal(false);
  readonly drawStart = signal<{ x: number; y: number } | null>(null);
  readonly drawRect  = signal<{ x: number; y: number; width: number; height: number } | null>(null);

  // Popup state
  readonly pendingRect  = signal<{ x: number; y: number; width: number; height: number } | null>(null);
  readonly pendingPdfBox = signal<{ x: number; y: number; width: number; height: number } | null>(null);
  readonly pendingName  = signal('');
  readonly pendingValue = signal('');
  readonly extracting   = signal(false);

  // Expose extractor reactive state to template
  get extractorReady() {
    return this.extractor.isReady;
  }

  get extractorLoading() {
    return this.extractor.isLoading;
  }

  constructor(readonly extractor: PdfTextExtractorService) {}

  ngOnDestroy(): void {
    this.extractor.destroy();
  }

  // ── File handling ─────────────────────────────────────────────────────────────

  onDragOver(e: DragEvent): void { e.preventDefault(); this.isDragging.set(true); }
  onDragLeave(): void { this.isDragging.set(false); }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) this.handleFile(file);
  }

  onFileSelected(e: Event): void {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) this.handleFile(file);
  }

  private handleFile(file: File): void {
    if (file.type !== 'application/pdf') {
      alert('Please upload a PDF file.');
      return;
    }
    const url = URL.createObjectURL(file);
    this._fileUrl = url;
    this.fileUrl.set(url);
    this.pageRendered.set(false);
    this._pageReady = false;

    // Start extraction in background — will be ready by the time user draws
    this.extractor.loadPdf(url);

    this.templateChange.emit({
      ...this.template,
      fileUrl:       url,
      fileName:      file.name,
      fileSizeLabel: (file.size / (1024 * 1024)).toFixed(1) + ' MB'
    });
  }

  // ── PDF viewer events ─────────────────────────────────────────────────────────

  onPdfLoaded(_e: PdfLoadedEvent): void {
    // ngx-extended-pdf-viewer fires this when document is parsed,
    // but the first .page element may not be in the DOM yet.
    // We wait PAGE_READY_DELAY ms for the canvas to render.
    setTimeout(() => {
      this._pageReady = true;
      this.pageRendered.set(true);
    }, PAGE_READY_DELAY);
  }

  onPageChange(page: number | undefined): void {
    const nextPage = page ?? 1;
    this.currentPage.set(nextPage);
    this.pageRendered.set(false);
    this._pageReady = false;

    // Pre-cache the new page's text in background
    this.extractor.getPageItems(nextPage);

    setTimeout(() => {
      this._pageReady = true;
      this.pageRendered.set(true);
    }, PAGE_READY_DELAY);
  }

  // ── Draw mode toggle ──────────────────────────────────────────────────────────

  toggleDrawMode(): void {
    this.drawModeActive.update(v => !v);
    if (!this.drawModeActive()) this.cancelField();
  }

  // ── Coordinate bridge ─────────────────────────────────────────────────────────

  /**
   * CRITICAL: Get the actual rendered PDF page element from the ngx-extended-pdf-viewer DOM.
   *
   * ngx-extended-pdf-viewer renders pages inside:
   *   .pdfViewer > .page[data-page-number="N"]
   *
   * The .page element's bounding rect matches exactly what the user sees.
   * Using this (not the outer wrapper div) gives correct % coordinates.
   */
  private getPageEl(): HTMLElement | null {
    return document.querySelector(
      `.pdfViewer .page[data-page-number="${this.currentPage()}"]`
    ) as HTMLElement | null;
  }

  /**
   * Convert a mouse event's clientX/Y to % coordinates relative to
   * the actual rendered PDF page element. Returns null if the page
   * is not yet in the DOM.
   */
  private toPagePct(e: MouseEvent): { x: number; y: number } | null {
    const el = this.getPageEl();
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width)  * 100,
      y: ((e.clientY - r.top)  / r.height) * 100
    };
  }

  // ── Mouse draw handlers ───────────────────────────────────────────────────────

  startDraw(e: MouseEvent): void {
    if (!this.drawModeActive() || !this._pageReady) return;
    e.preventDefault();

    const pos = this.toPagePct(e);
    if (!pos) return;

    this.pendingRect.set(null);   // close any open popup
    this.drawing.set(true);
    this.drawStart.set(pos);
    this.drawRect.set({ x: pos.x, y: pos.y, width: 0, height: 0 });
  }

  moveDraw(e: MouseEvent): void {
    if (!this.drawing()) return;
    e.preventDefault();

    const cur   = this.toPagePct(e);
    const start = this.drawStart();
    if (!cur || !start) return;

    this.drawRect.set({
      x:      Math.min(start.x, cur.x),
      y:      Math.min(start.y, cur.y),
      width:  Math.abs(cur.x - start.x),
      height: Math.abs(cur.y - start.y)
    });
  }

  async endDraw(e?: MouseEvent): Promise<void> {
    if (!this.drawing()) return;
    this.drawing.set(false);

    const rect = this.drawRect();
    this.drawRect.set(null);
    this.drawStart.set(null);

    // Ignore tiny accidental drags
    if (!rect || rect.width < 1.5 || rect.height < 0.5) return;

    // ── Run text extraction against the drawn box ──────────────────────────
    this.extracting.set(true);
    const pageEl = this.getPageEl();
    const result = await this.extractor.queryBox(rect, pageEl, this.currentPage());
    this.extracting.set(false);

    // ── Open the name popup ────────────────────────────────────────────────
    this.pendingRect.set(rect);
    this.pendingPdfBox.set(result.pdfBox);
    this.pendingName.set(result.extractedKey);   // pre-fill name from auto-detected label
    this.pendingValue.set(result.extractedValue);

    // Focus the name input after Angular renders the popup
    setTimeout(() => this.nameInputEl?.nativeElement?.focus(), 50);
  }

  onOverlayMouseLeave(e: MouseEvent): void {
    if (this.drawing()) this.endDraw(e);
  }

  // ── Popup confirm / cancel ────────────────────────────────────────────────────

  confirmField(): void {
    const rect   = this.pendingRect();
    const pdfBox = this.pendingPdfBox();
    if (!rect || !pdfBox) return;

    const name  = this.pendingName().trim()  || 'New Field';
    const value = this.pendingValue().trim();
    const order = this.template.fields.length + 1;

    const field: TemplateField = {
      id:         'f_' + Date.now(),
      name,
      dataType:   'Text',
      validation: 'Required',
      order,
      page:       this.currentPage(),
      color:      PALETTE[(order - 1) % PALETTE.length],

      // Screen-space coords (% of rendered .page element)
      x: rect.x, y: rect.y, width: rect.width, height: rect.height,

      // PDF-space coords (same as screen % here — see service comments)
      pdfX: pdfBox.x, pdfY: pdfBox.y, pdfWidth: pdfBox.width, pdfHeight: pdfBox.height,

      // Extracted text
      extractedKey:   this.pendingName().trim(),
      extractedValue: value,
      sampleValue:    value
    };

    this.templateChange.emit({
      ...this.template,
      fields: [...this.template.fields, field]
    });

    // Reset popup but keep draw mode ON — user can immediately mark the next field
    this.pendingRect.set(null);
    this.pendingPdfBox.set(null);
    this.pendingName.set('');
    this.pendingValue.set('');
  }

  cancelField(): void {
    this.pendingRect.set(null);
    this.pendingPdfBox.set(null);
    this.pendingName.set('');
    this.pendingValue.set('');
  }

  // ── Field panel ───────────────────────────────────────────────────────────────

  selectField(field: TemplateField): void {
    this.selectedField.set(field);
  }

  removeField(field: TemplateField): void {
    this.templateChange.emit({
      ...this.template,
      fields: this.template.fields.filter(f => f.id !== field.id)
    });
    if (this.selectedField()?.id === field.id) this.selectedField.set(null);
  }

  clearAllFields(): void {
    if (!confirm('Remove all marked fields on this page?')) return;
    this.templateChange.emit({ ...this.template, fields: [] });
    this.selectedField.set(null);
  }

  addFieldManually(): void {
    const order = this.template.fields.length + 1;
    const field: TemplateField = {
      id:   'f_' + Date.now(),
      name: 'New Field',
      dataType:   'Text',
      validation: 'Required',
      order,
      page:  this.currentPage(),
      color: PALETTE[(order - 1) % PALETTE.length],
      x: 10, y: 10 + order * 5, width: 30, height: 4,
      pdfX: 10, pdfY: 10 + order * 5, pdfWidth: 30, pdfHeight: 4,
      extractedKey: '', extractedValue: '', sampleValue: ''
    };
    this.templateChange.emit({
      ...this.template,
      fields: [...this.template.fields, field]
    });
  }

  // ── UI helpers ────────────────────────────────────────────────────────────────

  nextColor(): string {
    return PALETTE[this.template.fields.length % PALETTE.length];
  }

  /** Keep popup from overflowing right edge (popup width ~250px ≈ 25% of container) */
  clampLeft(x: number): number {
    return Math.min(x, 68);
  }
}

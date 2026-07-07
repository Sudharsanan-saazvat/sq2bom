// ─────────────────────────────────────────────────────────────────────────────
// pdf-text-extractor.service.ts
//
// Uses pdfjs-dist independently of ngx-extended-pdf-viewer to:
//   1. Load a PDF and extract all text items with their bounding boxes
//   2. Given a box the user drew on screen, return the overlapping text
//      (the "value") and auto-detect the label from the left column (the "key")
//
// Install: npm install pdfjs-dist@4.9.155
//
// Worker setup (two options — pick one):
//   OPTION A (recommended, zero CDN dependency):
//     Copy node_modules/pdfjs-dist/build/pdf.worker.min.mjs → src/assets/
//     In angular.json assets array add: "src/assets/pdf.worker.min.mjs"
//     Then set: pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/pdf.worker.min.mjs';
//
//   OPTION B (CDN, works immediately without any build changes):
//     pdfjsLib.GlobalWorkerOptions.workerSrc =
//       `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
//
// This file uses OPTION B so it works out of the box.
// ─────────────────────────────────────────────────────────────────────────────
 
import { Injectable, signal } from '@angular/core';
import * as pdfjsLib from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
 
pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
 
// ── Public types ──────────────────────────────────────────────────────────────
 
/** One text item from the PDF page, coordinates in PDF-space % (0–100). */
export interface PdfTextItem {
  text:   string;
  x:      number;   // left edge as % of page width
  y:      number;   // top  edge as % of page height  (top-left origin)
  width:  number;   // % of page width
  height: number;   // % of page height
}
 
/** Returned by queryBox() after the user finishes drawing a field region. */
export interface ExtractionResult {
  /** Text items whose bounding boxes overlap the drawn box */
  valueItems:     PdfTextItem[];
  /** All overlapping text joined into one string */
  extractedValue: string;
  /** Auto-detected label from the left column on the same row(s) */
  extractedKey:   string;
  /** The drawn box expressed in PDF-space % (same as screen-space % here) */
  pdfBox:         { x: number; y: number; width: number; height: number };
}
 
// ── Internal types ────────────────────────────────────────────────────────────
 
interface PageCache {
  items:     PdfTextItem[];
  pdfWidth:  number;   // natural page width in pt
  pdfHeight: number;   // natural page height in pt
}
 
// ── Service ───────────────────────────────────────────────────────────────────
 
@Injectable({ providedIn: 'root' })
export class PdfTextExtractorService {
 
  // Reactive state — components can bind to these directly
  readonly isLoading = signal(false);
  readonly isReady   = signal(false);
  readonly pageCount = signal(0);
  readonly error     = signal<string | null>(null);
 
  private pdfDoc:     pdfjsLib.PDFDocumentProxy | null = null;
  private pageCache   = new Map<number, PageCache>();
  private currentUrl: string | null = null;
 
  // ── Load ─────────────────────────────────────────────────────────────────────
 
  /**
   * Load (or reload) a PDF from a blob URL.
   * No-ops if the same URL is already loaded and ready.
   */
  async loadPdf(url: string): Promise<void> {
    if (url === this.currentUrl && this.isReady()) return;
 
    this.isLoading.set(true);
    this.isReady.set(false);
    this.error.set(null);
    this.pageCache.clear();
    this.currentUrl = url;
 
    try {
      if (this.pdfDoc) {
        this.cleanupPdfDoc();
      }
      const task    = pdfjsLib.getDocument({ url, verbosity: 0 });
      this.pdfDoc   = await task.promise;
      this.pageCount.set(this.pdfDoc.numPages);
      this.isReady.set(true);
 
      // Pre-cache page 1 in background so first extraction is instant
      this.getPageItems(1);
    } catch (err: any) {
      this.error.set('PDF extraction failed: ' + (err?.message ?? String(err)));
    } finally {
      this.isLoading.set(false);
    }
  }
 
  // ── Extract page text ─────────────────────────────────────────────────────────
 
  /**
   * Extract and cache all text items for a given page (1-indexed).
   * Returns cached results immediately on repeat calls.
   */
  async getPageItems(pageNumber: number): Promise<PdfTextItem[]> {
    if (this.pageCache.has(pageNumber)) {
      return this.pageCache.get(pageNumber)!.items;
    }
    if (!this.pdfDoc) return [];
 
    try {
      const page     = await this.pdfDoc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const content  = await page.getTextContent();
 
      const items: PdfTextItem[] = [];
 
      for (const raw of content.items) {
        // Skip MarkedContent separators
        if (!('str' in raw)) continue;
        const item = raw as TextItem;
        if (!item.str.trim()) continue;
 
        // pdfjs transform: [scaleX, skewX, skewY, scaleY, tx, ty]
        // tx, ty = position of baseline in PDF pt with BOTTOM-LEFT origin
        const [, , , scaleY, tx, ty] = item.transform as number[];
        const fontH = Math.abs(scaleY);   // font/glyph height in pt
        const fontW = item.width;          // glyph run width in pt
 
        // Convert to % with TOP-LEFT origin
        const xPct = (tx / viewport.width)  * 100;
        const yPct = ((viewport.height - ty - fontH) / viewport.height) * 100;
        const wPct = (fontW / viewport.width)  * 100;
        const hPct = (fontH / viewport.height) * 100;
 
        items.push({ text: item.str.trim(), x: xPct, y: yPct, width: wPct, height: hPct });
      }
 
      this.pageCache.set(pageNumber, {
        items,
        pdfWidth:  viewport.width,
        pdfHeight: viewport.height
      });
 
      return items;
 
    } catch (err) {
      console.warn('[PdfExtractor] getPageItems failed:', err);
      return [];
    }
  }
 
  // ── Query a drawn box ─────────────────────────────────────────────────────────
 
  /**
   * After the user draws a box on screen, call this to:
   *   1. Find text items inside the drawn region
   *   2. Auto-detect the label (key) from the left column on the same row
   *
   * @param screenBox   Box drawn by user, in % relative to the rendered .page element
   * @param pageEl      The actual rendered .page element from ngx-extended-pdf-viewer
   *                    (queried via document.querySelector('.pdfViewer .page[data-page-number="N"]'))
   * @param pageNumber  Current page (1-indexed)
   */
  async queryBox(
    screenBox:  { x: number; y: number; width: number; height: number },
    pageEl:     HTMLElement | null,
    pageNumber: number
  ): Promise<ExtractionResult> {
    const empty: ExtractionResult = {
      valueItems: [], extractedValue: '', extractedKey: '', pdfBox: screenBox
    };
 
    const items = await this.getPageItems(pageNumber);
    if (!items.length) return empty;
 
    // ── Screen % → PDF % mapping ────────────────────────────────────────────
    // The user drew on screen using getBoundingClientRect of the .page element.
    // That gives coords as % of the *rendered* page, which already maps 1:1 to
    // PDF-space % because the PDF page fills the entire .page element exactly.
    // No additional transform needed — screenBox % === pdfBox %.
    const pdfBox = { ...screenBox };
 
    // ── Find overlapping value items ────────────────────────────────────────
    // An item "overlaps" if at least 30% of its area falls inside the box.
    const OVERLAP_RATIO = 0.30;
 
    const valueItems = items
      .filter(item => {
        const ox = Math.min(item.x + item.width,  pdfBox.x + pdfBox.width)
                 - Math.max(item.x, pdfBox.x);
        const oy = Math.min(item.y + item.height, pdfBox.y + pdfBox.height)
                 - Math.max(item.y, pdfBox.y);
        if (ox <= 0 || oy <= 0) return false;
        const itemArea    = item.width * item.height;
        const overlapArea = ox * oy;
        return itemArea > 0 && (overlapArea / itemArea) >= OVERLAP_RATIO;
      })
      .sort((a, b) => a.y !== b.y ? a.y - b.y : a.x - b.x);   // top-to-bottom, left-to-right
 
    const extractedValue = valueItems.map(i => i.text).join(' ').trim();
 
    // ── Auto-detect key (label in left column) ──────────────────────────────
    const extractedKey = this.detectKey(items, valueItems, pdfBox);
 
    return { valueItems, extractedValue, extractedKey, pdfBox };
  }
 
  // ── Key detection ─────────────────────────────────────────────────────────────
 
  /**
   * For AboveAir-style two-column label:value PDFs.
   * Find the label text that sits to the LEFT of the drawn box on the same row(s).
   *
   * Strategy:
   *  1. Compute vertical span of the value items (topY → bottomY)
   *  2. Find all items to the LEFT of pdfBox.x that overlap vertically
   *  3. Group by row, pick the row with best vertical overlap
   *  4. Join items in that row left-to-right to form the full label string
   */
  private detectKey(
    allItems:   PdfTextItem[],
    valueItems: PdfTextItem[],
    pdfBox:     { x: number; y: number; width: number; height: number }
  ): string {
    if (!valueItems.length) return '';
 
    const topY    = Math.min(...valueItems.map(i => i.y));
    const bottomY = Math.max(...valueItems.map(i => i.y + i.height));
 
    // Tolerance: allow up to 2% vertical misalignment between label and value rows
    const Y_TOL = 2.0;
 
    // Items to the left of the box that vertically overlap the value rows
    const leftCandidates = allItems.filter(item => {
      const itemRight  = item.x + item.width;
      const itemBottom = item.y + item.height;
 
      // Must be entirely to the left of the drawn box (with 1% tolerance for tight layouts)
      if (itemRight > pdfBox.x + 1) return false;
 
      // Must overlap the value row vertically
      const overlapY = Math.min(itemBottom, bottomY + Y_TOL)
                     - Math.max(item.y, topY - Y_TOL);
      return overlapY > 0;
    });
 
    if (!leftCandidates.length) return '';
 
    // Group candidates by row (items within 1% of Y are on the same row)
    const ROW_BUCKET = 1.0;
    const rowMap = new Map<number, PdfTextItem[]>();
 
    for (const c of leftCandidates) {
      // Bucket key: floor(y / ROW_BUCKET)
      const bucket = Math.floor(c.y / ROW_BUCKET);
      if (!rowMap.has(bucket)) rowMap.set(bucket, []);
      rowMap.get(bucket)!.push(c);
    }
 
    // Pick the row group with the greatest vertical overlap with valueItems
    let bestItems:   PdfTextItem[] = [];
    let bestOverlap = 0;
 
    for (const [, group] of rowMap) {
      const gTop    = Math.min(...group.map(i => i.y));
      const gBottom = Math.max(...group.map(i => i.y + i.height));
      const overlap = Math.min(gBottom, bottomY) - Math.max(gTop, topY);
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestItems   = group;
      }
    }
 
    return bestItems
      .sort((a, b) => a.x - b.x)   // left to right
      .map(i => i.text)
      .join(' ')
      .trim();
  }
 
  // ── Cleanup ───────────────────────────────────────────────────────────────────
 
  private cleanupPdfDoc(): void {
    const pdfDoc = this.pdfDoc as (pdfjsLib.PDFDocumentProxy & { destroy?: () => void }) | null;
    pdfDoc?.destroy?.();
    this.pdfDoc = null;
  }
 
  destroy(): void {
    this.cleanupPdfDoc();
    this.currentUrl = null;
    this.pageCache.clear();
    this.isReady.set(false);
    this.isLoading.set(false);
    this.pageCount.set(0);
    this.error.set(null);
  }
}
 
 
// ─────────────────────────────────────────────────────────────────────────────
// field-box-overlay.component.ts
// ─────────────────────────────────────────────────────────────────────────────

import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TemplateField } from '../../../../../models/template.model';

/**
 * Renders one field bounding box on top of the PDF page.
 *
 * Coordinates (x, y, width, height) are in % relative to the rendered
 * .page element — the same reference used when drawing, so boxes always
 * sit exactly over the text the user selected.
 *
 * Z-index 20 keeps boxes above the draw-capture overlay (z-10)
 * but below the pending-field popup (z-40).
 */
@Component({
  selector: 'app-field-box-overlay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="absolute rounded-sm group cursor-pointer transition-shadow"
      style="z-index: 20;"
      [style.left.%]="field.x"
      [style.top.%]="field.y"
      [style.width.%]="field.width"
      [style.height.%]="field.height"
      [style.border]="isSelected
        ? '2px solid ' + field.color
        : '1.5px solid ' + field.color"
      [style.backgroundColor]="field.color + (isSelected ? '28' : '15')"
      (click)="selected.emit(field)">

      <!-- Order badge (top-left) -->
      <span
        class="absolute -top-3 -left-1 min-w-[18px] h-[18px] px-1 rounded-full
               text-white text-[9px] font-bold flex items-center justify-center select-none"
        [style.backgroundColor]="field.color">
        {{ field.order }}
      </span>

      <!-- Field name label (shown on hover + when selected) -->
      <span
        class="absolute -bottom-5 left-0 text-[9px] font-semibold px-1.5 py-0.5 rounded-sm
               whitespace-nowrap max-w-[140px] truncate transition-opacity pointer-events-none"
        [class.opacity-0]="!isSelected"
        [class.group-hover:opacity-100]="!isSelected"
        [class.opacity-100]="isSelected"
        [style.backgroundColor]="field.color"
        style="color: #fff; z-index: 21;">
        {{ field.name }}
      </span>

      <!-- Extracted value tooltip (shown on hover, above the box) -->
      @if (field.sampleValue) {
        <div
          class="absolute bottom-full left-0 mb-6 hidden group-hover:flex
                 bg-slate-800 text-white text-[10px] rounded-lg px-2.5 py-2 shadow-lg
                 flex-col gap-0.5 w-48 pointer-events-none"
          style="z-index: 50;">
          <span class="text-slate-400 font-medium uppercase tracking-wide" style="font-size: 9px;">
            Extracted value
          </span>
          <span class="leading-snug">{{ field.sampleValue }}</span>
          <!-- Arrow -->
          <div class="absolute top-full left-3 border-4 border-transparent border-t-slate-800"></div>
        </div>
      }

      <!-- Remove button (top-right, hover only) -->
      <button
        type="button"
        class="absolute -top-3 -right-3 w-4 h-4 rounded-full bg-white border
               text-[9px] font-bold leading-none flex items-center justify-center
               opacity-0 group-hover:opacity-100 transition-opacity
               hover:bg-red-50 hover:border-red-400 hover:text-red-500"
        [style.borderColor]="field.color"
        [style.color]="field.color"
        (click)="$event.stopPropagation(); removed.emit(field)"
        title="Remove field">
        ✕
      </button>
    </div>
  `
})
export class FieldBoxOverlayComponent {
  @Input({ required: true }) field!: TemplateField;
  @Input() isSelected = false;
  @Output() selected = new EventEmitter<TemplateField>();
  @Output() removed  = new EventEmitter<TemplateField>();
}

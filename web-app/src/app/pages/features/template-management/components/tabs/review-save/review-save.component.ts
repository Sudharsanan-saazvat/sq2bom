import { Component, EventEmitter, Input, Output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DocTemplate } from '../../../../../../models/template.model';

@Component({
  selector: 'app-review-save',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './review-save.component.html'
})
export class ReviewSaveComponent {
  @Input({ required: true }) template!: DocTemplate;
  @Output() save = new EventEmitter<void>();
  @Output() back = new EventEmitter<void>();

  get signatureCount(): number {
    return 0;
  }
}

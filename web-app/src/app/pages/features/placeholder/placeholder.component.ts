import { Component, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-placeholder',
  standalone: true,
  template: `
    <div class="bg-white rounded-lg border border-slate-200 p-10 text-center">
      <h2 class="text-lg font-semibold text-slate-700">{{ title() }}</h2>
      <p class="text-sm text-slate-400 mt-1">This module is not implemented yet.</p>
    </div>
  `
})
export class PlaceholderComponent {
  readonly title = signal('Page');

  constructor(route: ActivatedRoute) {
    this.title.set(route.snapshot.data['title'] ?? 'Page');
  }
}

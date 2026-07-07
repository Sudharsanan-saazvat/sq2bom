import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TemplateService } from '../../../../../services/template.service';
import { DocTemplate } from '../../../../../models/template.model';

@Component({
  selector: 'app-template-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './template-list.component.html'
})
export class TemplateListComponent implements OnInit {
  readonly templates = signal<DocTemplate[]>([]);
  readonly searchTerm = signal('');
  readonly loading = signal(true);
  readonly page = signal(1);
  readonly pageSize = 4;

  readonly filtered = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const all = this.templates();
    if (!term) return all;
    return all.filter(t => t.name.toLowerCase().includes(term));
  });

  readonly paged = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));

  constructor(private templateService: TemplateService, private router: Router) {}

  ngOnInit(): void {
    this.fetchTemplates();
  }

  fetchTemplates(): void {
    this.loading.set(true);
    this.templateService.getTemplates().subscribe({
      next: (list: DocTemplate[]) => { this.templates.set(list); this.loading.set(false); },
      error: (err: Error) => { console.error('Failed to load templates', err); this.loading.set(false); }
    });
  }

  onSearch(term: string): void {
    this.searchTerm.set(term);
    this.page.set(1);
  }

  goToPage(p: number): void {
    if (p < 1 || p > this.totalPages()) return;
    this.page.set(p);
  }

  addTemplate(): void {
    this.router.navigate(['/template-management/templates/add']);
  }

  openTemplate(template: DocTemplate): void {
    this.router.navigate(['/template-management/templates', template.id, 'edit']);
  }

  deleteTemplate(event: Event, id: string): void {
    event.stopPropagation();
    if (!confirm('Delete this template?')) return;
    this.templateService.deleteTemplate(id).subscribe(() => this.fetchTemplates());
  }
}

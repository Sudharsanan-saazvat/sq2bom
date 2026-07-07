import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterLinkActive } from '@angular/router';
import { NavItem } from '../../models/nav-item.model';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent {
  readonly collapsed = signal(false);

  readonly navItems = signal<NavItem[]>([
    { label: 'Dashboard', icon: 'grid', route: '/dashboard' },
    {
      label: 'Job Management',
      icon: 'job',
      expanded: false,
      children: [
        { label: 'New Job', icon: 'dot', route: '/jobs/new' },
        { label: 'Extraction', icon: 'dot', route: '/jobs/extraction' },
        { label: 'BOM', icon: 'dot', route: '/jobs/bom' }
      ]
    },
    { label: 'Job History', icon: 'history', route: '/job-history' },
    {
      label: 'Document Processing',
      icon: 'file',
      children: [{ label: 'Inbox', icon: 'dot', route: '/document-processing' }]
    },
    { label: 'BOM Generation', icon: 'bom', route: '/bom-generation' },
    { label: 'MISYS Lookup', icon: 'lookup', route: '/misys-lookup' },
    {
      label: 'Template Management',
      icon: 'template',
      expanded: true,
      children: [
        { label: 'Template List', icon: 'dot', route: '/template-management/templates' },
        { label: 'Add Template', icon: 'dot', route: '/template-management/templates/add' }
      ]
    },
    { label: 'Field Mapping', icon: 'map', route: '/field-mapping' },
    { label: 'Data Extraction Logs', icon: 'logs', route: '/data-extraction-logs' },
    { label: 'Users & Roles', icon: 'users', route: '/users-roles' },
    { label: 'Settings', icon: 'settings', route: '/settings' },
    { label: 'Audit Logs', icon: 'audit', route: '/audit-logs' }
  ]);

  toggleGroup(item: NavItem): void {
    if (!item.children) return;
    this.navItems.update(items =>
      items.map(i => (i === item ? { ...i, expanded: !i.expanded } : i))
    );
  }

  toggleCollapsed(): void {
    this.collapsed.update(v => !v);
  }
}

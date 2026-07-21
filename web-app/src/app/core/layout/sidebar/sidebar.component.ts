import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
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

  private readonly allNavItems: NavItem[] = [
    { label: 'Dashboard',       icon: 'grid',    route: '/dashboard' },
    {
      label: 'Job Creation',    icon: 'job',
      expanded: false,
      children: [
        { label: 'New Job',     icon: 'dot', route: '/jobs/new' },
      ]
    },
    { label: 'Quote History',   icon: 'history', route: '/quote-history' },

    // ADMIN only below
    {
      label: 'Template Management', icon: 'template', roles: ['ADMIN'],
      expanded: false,
      children: [
        { label: 'Template List', icon: 'dot', route: '/template-management/templates' },
        { label: 'Add Template',  icon: 'dot', route: '/template-management/templates/add' },
      ]
    },
    { label: 'Create User',     icon: 'users',   route: '/admin/create-user',   roles: ['ADMIN'] },
    { label: 'Rule Settings',   icon: 'settings', route: '/admin/rule-settings', roles: ['ADMIN'] },
  ];

  readonly navItems = computed<NavItem[]>(() => {
    const role = this.auth.userRole();
    return this.allNavItems.filter(item =>
      !item['roles'] || (role && item['roles'].includes(role))
    );
  });

  readonly expandedLabels = signal<Set<string>>(new Set());

  constructor(private auth: AuthService) {}

  isExpanded(item: NavItem): boolean {
    return this.expandedLabels().has(item.label);
  }

  toggleGroup(item: NavItem): void {
    this.expandedLabels.update(set => {
      const next = new Set(set);
      next.has(item.label) ? next.delete(item.label) : next.add(item.label);
      return next;
    });
  }

  toggleCollapsed(): void {
    this.collapsed.update(v => !v);
  }

  // Handle Logout
  onSignOut(): void {
    this.auth.logout();
  }
}
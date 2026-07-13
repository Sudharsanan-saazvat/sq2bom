import { Component, Input }  from '@angular/core';
import { CommonModule }       from '@angular/common';
import { RouterLink,
         RouterLinkActive }   from '@angular/router';

interface NavItem {
  label:    string;
  icon:     string;
  route?:   string;
  children?: NavItem[];
  expanded?: boolean;
}

@Component({
  selector:    'app-sidebar',
  standalone:  true,
  imports:     [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl:    './sidebar.component.scss'
})
export class SidebarComponent {

  @Input() collapsed = false;

  navItems: NavItem[] = [
    {
      label: 'Dashboard',
      icon:  'pi pi-home',
      route: '/dashboard'
    },
    {
      label: 'BOM Generator',
      icon:  'pi pi-cog',
      route: '/bom-generator'
    },
   
  ];

  toggleGroup(item: NavItem): void {
    item.expanded = !item.expanded;
  }
}
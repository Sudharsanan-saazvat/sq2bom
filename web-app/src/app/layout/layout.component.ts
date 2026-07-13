import { Component, signal }   from '@angular/core';
import { RouterOutlet }         from '@angular/router';
import { CommonModule }         from '@angular/common';
import { SidebarComponent }     from './sidebar/sidebar.component';
import { TopbarComponent }      from './topbar/topbar.component';

@Component({
  selector:    'app-layout',
  standalone:  true,
  imports:     [CommonModule, RouterOutlet, SidebarComponent, TopbarComponent],
  templateUrl: './layout.component.html',
  styleUrl:    './layout.component.scss'
})
export class LayoutComponent {
  sidebarCollapsed = signal<boolean>(false);

  toggleSidebar(): void {
    this.sidebarCollapsed.update(v => !v);
  }
}
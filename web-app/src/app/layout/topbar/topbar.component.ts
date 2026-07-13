import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule }                     from '@angular/common';
import { ButtonModule }                     from 'primeng/button';

@Component({
  selector:    'app-topbar',
  standalone:  true,
  imports:     [CommonModule, ButtonModule],
  templateUrl: './topbar.component.html',
  styleUrl:    './topbar.component.scss'
})
export class TopbarComponent {
  @Output() toggleSidebar = new EventEmitter<void>();
}
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BomDashboard } from './bom-dashboard';

describe('BomDashboard', () => {
  let component: BomDashboard;
  let fixture: ComponentFixture<BomDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BomDashboard],
    }).compileComponents();

    fixture = TestBed.createComponent(BomDashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

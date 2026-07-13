import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BomGeneratorComponent } from './bom-generator.component';

describe('BomGeneratorComponent', () => {
  let component: BomGeneratorComponent;
  let fixture: ComponentFixture<BomGeneratorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BomGeneratorComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BomGeneratorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { TestBed } from '@angular/core/testing';

import { BomGeneratorService } from './bom-generator.service';

describe('BomGeneratorService', () => {
  let service: BomGeneratorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BomGeneratorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

import { TestBed } from '@angular/core/testing';

import { BomConfigService } from './bom-config.service';

describe('BomConfigService', () => {
  let service: BomConfigService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BomConfigService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

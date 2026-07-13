import { TestBed } from '@angular/core/testing';

import { MisysPartNumberService } from './misys-part-number.service';

describe('MisysPartNumberService', () => {
  let service: MisysPartNumberService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MisysPartNumberService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

import { TestBed } from '@angular/core/testing';

import { NomenclatureRuleService } from './nomenclature-rule.service';

describe('NomenclatureRuleService', () => {
  let service: NomenclatureRuleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NomenclatureRuleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

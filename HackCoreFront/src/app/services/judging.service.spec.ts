import { TestBed } from '@angular/core/testing';

import { JudgingService } from './judging.service';

describe('JudgingService', () => {
  let service: JudgingService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(JudgingService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

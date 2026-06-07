import { TestBed } from '@angular/core/testing';

import { InfoHelpService } from './info-help.service';

describe('InfoHelpService', () => {
  let service: InfoHelpService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(InfoHelpService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

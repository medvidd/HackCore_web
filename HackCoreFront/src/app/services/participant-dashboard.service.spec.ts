import { TestBed } from '@angular/core/testing';

import { ParticipantDashboardService } from './participant-dashboard.service';

describe('ParticipantDashboardService', () => {
  let service: ParticipantDashboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ParticipantDashboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

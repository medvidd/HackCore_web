import { TestBed } from '@angular/core/testing';

import { TracksScheduleService } from './tracks-schedule.service';

describe('TracksScheduleService', () => {
  let service: TracksScheduleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TracksScheduleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

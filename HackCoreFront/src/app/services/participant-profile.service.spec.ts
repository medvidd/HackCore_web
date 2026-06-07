import { TestBed } from '@angular/core/testing';

import { ParticipantProfileService } from './participant-profile.service';

describe('ParticipantProfileService', () => {
  let service: ParticipantProfileService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ParticipantProfileService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

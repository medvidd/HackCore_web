import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TracksScheduleComponent } from './tracks-schedule.component';

describe('TracksScheduleComponent', () => {
  let component: TracksScheduleComponent;
  let fixture: ComponentFixture<TracksScheduleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TracksScheduleComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TracksScheduleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

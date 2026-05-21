import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HackathonDetailModalComponent } from './hackathon-detail-modal.component';

describe('HackathonDetailModalComponent', () => {
  let component: HackathonDetailModalComponent;
  let fixture: ComponentFixture<HackathonDetailModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HackathonDetailModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HackathonDetailModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

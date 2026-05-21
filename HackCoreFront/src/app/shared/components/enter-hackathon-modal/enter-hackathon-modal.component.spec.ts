import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EnterHackathonModalComponent } from './enter-hackathon-modal.component';

describe('EnterHackathonModalComponent', () => {
  let component: EnterHackathonModalComponent;
  let fixture: ComponentFixture<EnterHackathonModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EnterHackathonModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EnterHackathonModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateHackathonModalComponent } from './create-hackathon-modal.component';

describe('CreateHackathonModalComponent', () => {
  let component: CreateHackathonModalComponent;
  let fixture: ComponentFixture<CreateHackathonModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateHackathonModalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreateHackathonModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

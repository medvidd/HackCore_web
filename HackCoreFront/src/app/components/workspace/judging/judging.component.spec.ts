import { ComponentFixture, TestBed } from '@angular/core/testing';

import { JudgingComponent } from './judging.component';

describe('JudgingComponent', () => {
  let component: JudgingComponent;
  let fixture: ComponentFixture<JudgingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [JudgingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(JudgingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PeopleTeamsComponent } from './people-teams.component';

describe('PeopleTeamsComponent', () => {
  let component: PeopleTeamsComponent;
  let fixture: ComponentFixture<PeopleTeamsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PeopleTeamsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PeopleTeamsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SettingsCrewComponent } from './settings-crew.component';

describe('SettingsCrewComponent', () => {
  let component: SettingsCrewComponent;
  let fixture: ComponentFixture<SettingsCrewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsCrewComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SettingsCrewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

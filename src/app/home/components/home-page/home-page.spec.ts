import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HomePage } from './home-page';
import { Component } from '@angular/core';
import { SessionCalendar } from '../session-calendar/session-calendar';

@Component({
  selector: 'app-session-calendar',
  template: '<p>Calendar</p>',
})
class SessionCalendarMock {}

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomePage],
    })
      .overrideComponent(HomePage, {
        add: { imports: [SessionCalendarMock] },
        remove: { imports: [SessionCalendar] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(HomePage);
  });

  it('should create', () => expect(fixture.componentInstance).toBeDefined());
});

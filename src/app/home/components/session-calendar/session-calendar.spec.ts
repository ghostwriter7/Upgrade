import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SessionCalendar } from './session-calendar';
import { SessionCalendarService } from './session-calendar.service';
import { signal, WritableSignal } from '@angular/core';
import { CalendarCell } from './session-calendar.model';
import { Mock } from 'vitest';
import { EventService } from '@common/service/event/event.service';
import { Observable, Subject } from 'rxjs';
import { SwipedEvent } from '@common/events/swiped.event';

describe('SessionCalendar', () => {
  let component: SessionCalendar;
  let fixture: ComponentFixture<SessionCalendar>;
  let sessionCalendarService: {
    $firstDayOfMonth: WritableSignal<Temporal.PlainDate>;
    $calendarCells: WritableSignal<CalendarCell[]>;
    showNextMonth: Mock;
    showPreviousMonth: Mock;
  };
  let eventService: { listen: () => Observable<SwipedEvent> };
  let events: Subject<SwipedEvent>;

  const date = Temporal.PlainDate.from('1994-07-07');

  beforeEach(async () => {
    events = new Subject<SwipedEvent>();
    eventService = {
      listen: () => events.asObservable(),
    };

    sessionCalendarService = {
      $firstDayOfMonth: signal(date),
      $calendarCells: signal([]),
      showNextMonth: vi.fn(),
      showPreviousMonth: vi.fn(),
    };

    await TestBed.configureTestingModule({
      providers: [
        { provide: EventService, useValue: eventService },
        { provide: SessionCalendarService, useValue: sessionCalendarService },
      ],
      imports: [SessionCalendar],
    }).compileComponents();

    fixture = TestBed.createComponent(SessionCalendar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  test.each([
    { event: SwipedEvent.left(), getCallback: () => sessionCalendarService.showPreviousMonth },
    { event: SwipedEvent.right(), getCallback: () => sessionCalendarService.showNextMonth },
  ])('should delegate to the SessionCalendarService when the SwipedEvent occurs', ({ event, getCallback }) => {
    events.next(event);

    expect(getCallback()).toHaveBeenCalled();
  });
});

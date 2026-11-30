import { ComponentFixture, TestBed } from '@angular/core/testing';

import SessionPage from './session-page';
import { Component, input } from '@angular/core';
import { SessionList } from '../session-list/session-list';
import { SessionStore } from '@store/session/session.store';
import { Mock } from 'vitest';
import { Router } from '@angular/router';
import { EventService } from '@common/service/event/event.service';
import { SwipedEvent } from '@common/events/swiped.event';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-session-list',
  template: '<div>Session List</div>',
})
export class SessionListMock {
  public date = input();
}

describe('SessionPage', () => {
  let component: SessionPage;
  let fixture: ComponentFixture<SessionPage>;
  let sessionStoreMock: { setActiveDate: Mock };
  let routerMock: { navigate: Mock };
  let swipes: Subject<SwipedEvent>;
  const date = '1994-07-07';

  beforeEach(async () => {
    sessionStoreMock = { setActiveDate: vi.fn() };
    routerMock = { navigate: vi.fn() };
    swipes = new Subject<SwipedEvent>();

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: routerMock },
        { provide: SessionStore, useValue: sessionStoreMock },
        { provide: EventService, useValue: { listen: vi.fn().mockReturnValue(swipes) } },
      ],
      imports: [SessionPage],
    });

    TestBed.overrideComponent(SessionPage, {
      add: { imports: [SessionListMock] },
      remove: { imports: [SessionList] },
    });

    await TestBed.compileComponents();

    fixture = TestBed.createComponent(SessionPage);
    fixture.componentRef.setInput('date', date);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should set active date in the session store', () =>
    expect(sessionStoreMock.setActiveDate).toHaveBeenCalledWith('1994-07-07'));

  it('should render formatted date label', () => {
    const label = fixture.nativeElement.querySelector(
      '[data-testid="session-page-date-label"]',
    ) as HTMLElement;

    expect(label.textContent?.trim()).toBe('Thursday, 7 July 1994');
  });

  it('should navigate to the previous day on a left swipe', () => {
    swipes.next(SwipedEvent.left());

    expect(routerMock.navigate).toHaveBeenCalledWith(['/session', '1994-07-06']);
  });

  it('should navigate to the next day on a right swipe', () => {
    swipes.next(SwipedEvent.right());

    expect(routerMock.navigate).toHaveBeenCalledWith(['/session', '1994-07-08']);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HabitEntry } from './habit-entry';
import { HabitStore } from '@habits/store/habit.store';
import { Temporal } from '@js-temporal/polyfill';

describe('HabitEntry', () => {
  let component: HabitEntry;
  let fixture: ComponentFixture<HabitEntry>;
  const logSlip = vi.fn();

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HabitEntry],
      providers: [{ provide: HabitStore, useValue: { logSlip } }],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitEntry);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('habit', {
      id: 'habit-1',
      title: 'Read',
      createdAt: Temporal.Instant.from('2025-01-01T00:00:00Z'),
      failures: [],
      streak: 3,
      week: [],
      longestStreak: 5,
      totalSlips: 1,
      trackedForDays: 10,
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('logs a slip for the displayed habit', () => {
    fixture.nativeElement.querySelector('button').click();
    expect(logSlip).toHaveBeenCalledWith('habit-1');
  });
});

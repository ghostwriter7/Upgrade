import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HabitStats } from './habit-stats';
import { HabitStore } from '@habits/store/habit.store';
import { signal } from '@angular/core';

describe('HabitStats', () => {
  let component: HabitStats;
  let fixture: ComponentFixture<HabitStats>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HabitStats],
      providers: [
        {
          provide: HabitStore,
          useValue: {
            weekSlipCount: signal(2),
            bestStreak: signal({ streak: 7, name: 'Read' }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitStats);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('7 (Read)');
    expect(fixture.nativeElement.textContent).toContain('2');
  });
});

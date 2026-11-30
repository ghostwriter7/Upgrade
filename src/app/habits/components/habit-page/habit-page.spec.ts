import { ComponentFixture, TestBed } from '@angular/core/testing';

import HabitPage from './habit-page';
import { Mock } from 'vitest';
import { HabitStore } from '@habits/store/habit.store';
import { signal, WritableSignal } from '@angular/core';
import { Habit } from '@habits/model/habit.interface';

describe('HabitPage', () => {
  let component: HabitPage;
  let fixture: ComponentFixture<HabitPage>;
  let habitStore: {
    create: Mock;
    uiHabits: WritableSignal<Habit[]>;
    weekSlipCount: ReturnType<typeof signal<number>>;
    bestStreak: ReturnType<typeof signal<null>>;
  };

  beforeEach(async () => {
    habitStore = {
      create: vi.fn(),
      uiHabits: signal([]),
      weekSlipCount: signal(0),
      bestStreak: signal(null),
    };
    await TestBed.configureTestingModule({
      providers: [{ provide: HabitStore, useValue: habitStore }],
      imports: [HabitPage],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

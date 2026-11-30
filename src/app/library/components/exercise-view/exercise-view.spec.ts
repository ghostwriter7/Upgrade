import { ComponentFixture, TestBed } from '@angular/core/testing';

import ExerciseView from './exercise-view';
import { Mock } from 'vitest';
import { QueryBus } from '@common/routers/query/query-bus';
import { LibraryStore } from '@store/library.store';
import { ExerciseRemover } from '@library/services/exercise-remover';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';

describe('ExerciseView', () => {
  let component: ExerciseView;
  let fixture: ComponentFixture<ExerciseView>;
  let queryBus: { execute: Mock };

  beforeEach(async () => {
    queryBus = { execute: vi.fn().mockResolvedValue([]) };
    await TestBed.configureTestingModule({
      imports: [ExerciseView],
      providers: [
        provideRouter([]),
        { provide: QueryBus, useValue: queryBus },
        { provide: LibraryStore, useValue: { exerciseById: signal({}) } },
        { provide: ExerciseRemover, useValue: { removeById: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExerciseView);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', 'horse-stance-squat');
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(queryBus.execute).toHaveBeenCalled();
  });
});

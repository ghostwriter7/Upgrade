import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExercisesList } from './exercises-list';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HarnessLoader } from '@angular/cdk/testing';
import { MatActionListHarness } from '@angular/material/list/testing';
import { createLibraryStoreMock, LibraryStoreMock } from '@test/mocks/library-store.mock';
import { LibraryStore } from '@store/library.store';
import { signal } from '@angular/core';

describe('ExercisesList', () => {
  let component: ExercisesList;
  let fixture: ComponentFixture<ExercisesList>;
  let loader: HarnessLoader;

  let libraryStoreMock: LibraryStoreMock;

  beforeEach(async () => {
    libraryStoreMock = createLibraryStoreMock();

    await TestBed.configureTestingModule({
      imports: [ExercisesList],
      providers: [
        {
          provide: LibraryStore,
          useValue: {
            ...libraryStoreMock,
            activeExercises: libraryStoreMock.exercises,
            archivedExercises: signal([]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExercisesList);
    loader = TestbedHarnessEnvironment.loader(fixture);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => expect(component).toBeTruthy());

  it('should render a list of exercises', async () => {
    const harness = await loader.getHarness(MatActionListHarness);
    const items = await harness.getItems();

    expect(items).toHaveLength(5);
    const labels = await Promise.all(items.map((item) => item.getFullText()));
    expect(labels).toEqual(['Back Squats', 'Chin Ups', 'L-Sit', 'Pull Ups', 'Side Split']);
  });

  it('should emit exerciseSelected event upon clicking on an exercise', async () => {
    const harness = await loader.getHarness(MatActionListHarness);
    const items = await harness.getItems({ fullText: 'Pull Ups' });

    component.exerciseSelected.subscribe((value) => expect(value).toEqual('pull-ups'));

    await items[0].click();

    expect(items).toHaveLength(1);
    expect.assertions(2);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import ExerciseEditor from './exercise-editor';
import { LibraryStore } from '@store/library.store';
import { createLibraryStoreMock } from '@test/mocks/library-store.mock';
import { provideRouter } from '@angular/router';

describe('ExerciseEditor', () => {
  let component: ExerciseEditor;
  let fixture: ComponentFixture<ExerciseEditor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExerciseEditor],
      providers: [
        provideRouter([]),
        {
          provide: LibraryStore,
          useValue: {
            ...createLibraryStoreMock(),
            existsByName: vi.fn().mockReturnValue(false),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExerciseEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

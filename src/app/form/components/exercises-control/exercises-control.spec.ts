import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExercisesControl } from './exercises-control';
import { LibraryStore } from '@store/library.store';
import { createLibraryStoreMock } from '@test/mocks/library-store.mock';
import { computed } from '@angular/core';

describe('ExercisesControl', () => {
  let component: ExercisesControl;
  let fixture: ComponentFixture<ExercisesControl>;

  beforeEach(async () => {
    const store = createLibraryStoreMock();
    await TestBed.configureTestingModule({
      imports: [ExercisesControl],
      providers: [
        {
          provide: LibraryStore,
          useValue: store,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExercisesControl);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('updates and touches the form when selecting an exercise', () => {
    const change = vi.fn();
    const touched = vi.fn();
    component.registerOnChange(change);
    component.registerOnTouched(touched);
    const items = fixture.nativeElement.querySelectorAll('mat-action-list mat-list-item');

    items[0].click();

    expect(change).toHaveBeenCalledWith(['back-squats']);
    expect(touched).toHaveBeenCalledOnce();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import MorePage from './more-page';
import { Mock } from 'vitest';
import { FileService } from '@common/service/file/file.service';
import { provideRouter } from '@angular/router';

describe('MorePage', () => {
  let component: MorePage;
  let fixture: ComponentFixture<MorePage>;
  let fileService: { checkQuota: Mock };

  beforeEach(async () => {
    fileService = { checkQuota: vi.fn().mockResolvedValue({ usage: 0, quote: 1000 }) };
    await TestBed.configureTestingModule({
      providers: [{ provide: FileService, useValue: fileService }, provideRouter([])],
      imports: [MorePage],
    }).compileComponents();

    fixture = TestBed.createComponent(MorePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

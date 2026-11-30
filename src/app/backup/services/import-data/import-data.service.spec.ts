import { TestBed } from '@angular/core/testing';
import { Mock } from 'vitest';
import { ImportDataService } from './import-data.service';
import { ZipService } from '@common/service/zip/zip.service';
import { FileService } from '@common/service/file/file.service';
import { Database } from '@infrastructure/database';

describe('ImportDataService', () => {
  let importDataService: ImportDataService;

  let zipService: { unzip: Mock };
  let fileService: { exists: Mock; persist: Mock };
  let database: { import: Mock };

  beforeEach(async () => {
    zipService = { unzip: vi.fn() };
    fileService = { exists: vi.fn(), persist: vi.fn() };
    database = { import: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: ZipService, useValue: zipService },
        { provide: FileService, useValue: fileService },
        { provide: Database, useValue: database },
        ImportDataService,
      ],
    });

    importDataService = TestBed.inject(ImportDataService);
  });

  it('should import data from a file', async () => {
    const zip = new File([new Blob()], 'imported-data.zip', { type: 'application/zip' });
    vi.spyOn(window, 'showOpenFilePicker').mockResolvedValueOnce([
      {
        getFile: () => Promise.resolve(zip),
      } as unknown as FileSystemFileHandle,
    ]);
    const imageBytes = new Uint8Array(new ArrayBuffer(16));
    const content = {
      'upgradedb.sqlite3': { buffer: [] },
      'images/test.jpeg': imageBytes,
    };
    zipService.unzip.mockResolvedValueOnce(content);
    fileService.exists.mockResolvedValueOnce(false);

    await importDataService.importData();

    expect(database.import).toHaveBeenCalledExactlyOnceWith(content['upgradedb.sqlite3'].buffer);
    expect(fileService.exists).toHaveBeenCalledExactlyOnceWith('test.jpeg');
    expect(fileService.persist).toHaveBeenCalledExactlyOnceWith('test.jpeg', imageBytes);
  });
});

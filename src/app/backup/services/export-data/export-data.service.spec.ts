import { TestBed } from '@angular/core/testing';
import { Mock } from 'vitest';
import { ExportDataService } from './export-data.service';
import { Session } from '@domain/model/session/session.model';
import { SessionMapper } from '@persistence/mapper/session/session.mapper';
import { ExerciseLogMapper } from '@persistence/mapper/exercise-log/exercise-log.mapper';
import { ExerciseLog } from '@domain/model/exercise-log/exercise-log.model';
import { MediaRepository } from '@persistence/repository/media.repository';
import { ExerciseMedia } from '@domain/model/exercise-media.model';
import { AngleMeasurementMapper } from '@persistence/mapper/angle-measurement/angle-measurement.mapper';
import { ExerciseMediaMapper } from '@persistence/mapper/exercise-media.mapper';
import { ZipService } from '@common/service/zip/zip.service';
import { FileService } from '@common/service/file/file.service';
import { Database } from '@infrastructure/database';

describe('ExportDataService', async () => {
  let mediaRepository: { getAll: Mock };
  let zipService: { zip: Mock };
  let fileService: { getMany: Mock };
  let databaseConnection: { export: Mock };
  let exportDataService: ExportDataService;

  beforeEach(async () => {
    mediaRepository = { getAll: vi.fn() };
    zipService = { zip: vi.fn() };
    fileService = { getMany: vi.fn() };
    databaseConnection = { export: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: MediaRepository, useValue: mediaRepository },
        { provide: ZipService, useValue: zipService },
        { provide: FileService, useValue: fileService },
        { provide: Database, useValue: databaseConnection },
        ExportDataService,
      ],
    });

    exportDataService = TestBed.inject(ExportDataService);
  });
  const chinUpId = 'chin-ups';
  const pullUpId = 'pull-ups';
  const sessions = [Session.createEmpty(), Session.createEmpty()];

  const exerciseLog = new ExerciseLog(sessions[0].id, chinUpId);

  const media = [ExerciseMedia.newImage(chinUpId, exerciseLog.id, 3, 3)];

  it('should export data to a file', async () => {
    mediaRepository.getAll.mockResolvedValue(media);

    const writeMock = vi.fn();
    const closeMock = vi.fn();
    const handle = {
      createWritable: () =>
        Promise.resolve({
          write: writeMock,
          close: closeMock,
        }),
    } as unknown as FileSystemFileHandle;
    vi.spyOn(window, 'showSaveFilePicker').mockResolvedValueOnce(handle);
    const files = [new File([], `${chinUpId}-${exerciseLog.id}.jpeg`)];
    fileService.getMany.mockResolvedValueOnce(files);
    const db = new Uint8Array(new ArrayBuffer(16));
    databaseConnection.export.mockResolvedValueOnce(db);
    const zipFile = {};
    zipService.zip.mockReturnValueOnce(zipFile);

    await exportDataService.exportData();

    expect(closeMock).toHaveBeenCalledTimes(1);
    expect(writeMock).toHaveBeenCalledExactlyOnceWith(zipFile);
  });
});

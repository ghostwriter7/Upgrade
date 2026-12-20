import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Recorder } from './recorder';
import { vi } from 'vitest';

const mediaRecorders: FakeMediaRecorder[] = [];

class FakeMediaRecorder {
  public state: RecordingState = 'inactive';
  public onstop: ((this: MediaRecorder, ev: Event) => void) | null = null;
  public ondataavailable: ((this: MediaRecorder, ev: BlobEvent) => void) | null = null;
  public readonly start = vi.fn(() => {
    this.state = 'recording';
  });
  public readonly stop = vi.fn(() => {
    this.state = 'inactive';
    this.onstop?.call(this as unknown as MediaRecorder, new Event('stop'));
  });

  public constructor(_stream: MediaStream) {
    mediaRecorders.push(this);
  }

  public emitData(data: Blob): void {
    this.ondataavailable?.call(this as unknown as MediaRecorder, { data } as BlobEvent);
  }
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe('Recorder', () => {
  let track: MediaStreamTrack;
  let secondTrack: MediaStreamTrack;
  let stream: MediaStream;
  let getUserMedia: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mediaRecorders.length = 0;
    track = { stop: vi.fn() } as unknown as MediaStreamTrack;
    secondTrack = { stop: vi.fn() } as unknown as MediaStreamTrack;
    stream = { getTracks: vi.fn(() => [track, secondTrack]) } as unknown as MediaStream;
    getUserMedia = vi.fn().mockResolvedValue(stream);

    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function createRecorder(): Promise<ComponentFixture<Recorder>> {
    const fixture = TestBed.createComponent(Recorder);
    fixture.detectChanges();
    await vi.waitFor(() => expect(mediaRecorders).toHaveLength(1));
    return fixture;
  }

  it('stops tracks and detaches the video when destroyed while idle', async () => {
    const fixture = await createRecorder();
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;

    fixture.destroy();

    expect(track.stop).toHaveBeenCalledOnce();
    expect(secondTrack.stop).toHaveBeenCalledOnce();
    expect(video.pause).toHaveBeenCalledOnce();
    expect(video.srcObject).toBeNull();
    expect(mediaRecorders[0].stop).not.toHaveBeenCalled();
  });

  it('stops recording resources without emitting a capture when destroyed', async () => {
    const fixture = await createRecorder();
    const captured: unknown[] = [];
    fixture.componentInstance.videoCapture.subscribe((data) => captured.push(data));
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    const recorder = mediaRecorders[0];

    button.click();
    fixture.detectChanges();
    await vi.waitFor(() => expect(recorder.start).toHaveBeenCalledOnce());

    fixture.destroy();

    expect(recorder.stop).toHaveBeenCalledOnce();
    expect(track.stop).toHaveBeenCalledOnce();
    expect(secondTrack.stop).toHaveBeenCalledOnce();
    expect(video.srcObject).toBeNull();
    expect(captured).toEqual([]);
  });

  it('ignores recorder callbacks queued before destruction', async () => {
    const fixture = await createRecorder();
    const captured: unknown[] = [];
    fixture.componentInstance.videoCapture.subscribe((data) => captured.push(data));
    const recorder = mediaRecorders[0];
    const onstop = recorder.onstop;
    const ondataavailable = recorder.ondataavailable;

    fixture.destroy();
    ondataavailable?.call(recorder as unknown as MediaRecorder, {
      data: new Blob(['late data']),
    } as BlobEvent);
    onstop?.call(recorder as unknown as MediaRecorder, new Event('stop'));

    expect(captured).toEqual([]);
  });

  it('stops tracks when permission resolves after destruction', async () => {
    const permission = deferred<MediaStream>();
    getUserMedia.mockReturnValue(permission.promise);
    const fixture = TestBed.createComponent(Recorder);
    fixture.detectChanges();

    fixture.destroy();
    permission.resolve(stream);

    await vi.waitFor(() => expect(track.stop).toHaveBeenCalledOnce());
    expect(secondTrack.stop).toHaveBeenCalledOnce();
    expect(mediaRecorders).toHaveLength(0);
  });

  it('does not create a recorder when playback resolves after destruction', async () => {
    const playback = deferred<void>();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockReturnValue(playback.promise);
    const fixture = TestBed.createComponent(Recorder);
    fixture.detectChanges();
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;
    await vi.waitFor(() => expect(video.srcObject).toBe(stream));

    fixture.destroy();
    playback.resolve();
    await playback.promise;

    expect(track.stop).toHaveBeenCalledOnce();
    expect(secondTrack.stop).toHaveBeenCalledOnce();
    expect(video.srcObject).toBeNull();
    expect(mediaRecorders).toHaveLength(0);
  });

  it('releases the stream when video playback fails', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new Error('play failed'));
    const fixture = TestBed.createComponent(Recorder);
    fixture.detectChanges();
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;

    await vi.waitFor(() => expect(track.stop).toHaveBeenCalledOnce());

    expect(secondTrack.stop).toHaveBeenCalledOnce();
    expect(video.srcObject).toBeNull();
    expect(mediaRecorders).toHaveLength(0);
    fixture.destroy();
  });

  it('does not stop an inactive recorder during initialization', async () => {
    await createRecorder();

    expect(mediaRecorders[0].state).toBe('inactive');
    expect(mediaRecorders[0].stop).not.toHaveBeenCalled();
  });

  it('emits the recorded blob and video dimensions after a normal stop', async () => {
    const fixture = await createRecorder();
    const captured: Array<{ video: Blob; width: number; height: number }> = [];
    fixture.componentInstance.videoCapture.subscribe((data) => captured.push(data));
    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;
    Object.defineProperty(video, 'videoWidth', { configurable: true, value: 640 });
    Object.defineProperty(video, 'videoHeight', { configurable: true, value: 360 });

    const recorder = mediaRecorders[0];
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    await vi.waitFor(() => expect(recorder.start).toHaveBeenCalledOnce());
    recorder.emitData(new Blob(['recording data']));

    button.click();
    fixture.detectChanges();
    await vi.waitFor(() => expect(captured).toHaveLength(1));

    expect(captured[0]).toEqual({
      video: expect.objectContaining({ type: 'video/webm', size: 14 }),
      width: 640,
      height: 360,
    });
  });
});

import {
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatFabButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Timer } from '@session/components/timer/timer';
import { VideoData } from '@session/components/media/video-data.interface';

@Component({
  selector: 'app-recorder',
  imports: [MatIcon, MatFabButton, Timer],
  templateUrl: './recorder.html',
  styleUrl: './recorder.css',
})
export class Recorder implements OnInit {
  public videoCapture = output<VideoData>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly mediaRecorder = signal<MediaRecorder | null>(null);
  private stream: MediaStream | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private destroyed = false;

  protected readonly isRecording = signal(false);

  constructor() {
    effect(() => {
      if (this.destroyed) return;

      const isRecording = this.isRecording();
      const mediaRecorder = this.mediaRecorder();

      if (mediaRecorder) {
        if (isRecording) {
          if (mediaRecorder.state === 'inactive') mediaRecorder.start();
        } else if (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused') {
          mediaRecorder.stop();
        }
      }
    });

    this.destroyRef.onDestroy(() => this.releaseResources());
  }

  public ngOnInit(): void {
    void this.setupRecorder().catch(() => this.releaseResources());
  }

  protected toggleRecording(): void {
    this.isRecording.update((value) => !value);
  }

  private async setupRecorder(): Promise<void> {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    if (this.destroyed) {
      this.stopTracks(stream);
      return;
    }

    const video = this.video().nativeElement;
    this.stream = stream;
    this.videoElement = video;
    video.srcObject = stream;
    await video.play();
    if (this.destroyed) return;

    const chunks: Blob[] = [];
    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.onstop = () => {
      if (this.destroyed) return;

      video.pause();
      const blob = new Blob(chunks, { type: 'video/webm' });
      this.videoCapture.emit({ video: blob, width: video.videoWidth, height: video.videoHeight });
    };

    mediaRecorder.ondataavailable = (e) => {
      if (this.destroyed) return;

      chunks.push(e.data);
    };

    this.mediaRecorder.set(mediaRecorder);
  }

  private releaseResources(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    const mediaRecorder = this.mediaRecorder();
    if (mediaRecorder) {
      mediaRecorder.ondataavailable = null;
      mediaRecorder.onstop = null;
      if (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused') {
        mediaRecorder.stop();
      }
    }

    this.mediaRecorder.set(null);
    this.isRecording.set(false);
    if (this.stream) this.stopTracks(this.stream);
    this.videoElement?.pause();
    if (this.videoElement) this.videoElement.srcObject = null;
    this.stream = null;
    this.videoElement = null;
  }

  private stopTracks(stream: MediaStream): void {
    stream.getTracks().forEach((track) => track.stop());
  }
}

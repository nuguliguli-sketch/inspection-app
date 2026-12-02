/** 녹음(MediaRecorder)과 말로 입력(받아쓰기). */

export function canRecord(): boolean {
  return typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

function pickMime(): string {
  const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  for (const m of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      /* 다음 후보 */
    }
  }
  return '';
}

export interface Recording {
  /** 멈추고 녹음 파일을 받는다 */
  stop(): Promise<{ blob: Blob; mime: string; durationMs: number }>;
  /** 저장하지 않고 버린다 */
  cancel(): void;
  startedAt: number;
}

export class RecordError extends Error {}

export async function startRecording(): Promise<Recording> {
  if (!canRecord()) throw new RecordError('이 브라우저는 녹음을 지원하지 않아요. 크롬이나 사파리 최신 버전을 써 주세요.');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    const name = e instanceof DOMException ? e.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError')
      throw new RecordError('마이크 사용이 막혀 있어요. 주소창 옆 자물쇠(또는 설정)에서 마이크를 허용해 주세요.');
    if (name === 'NotFoundError') throw new RecordError('마이크를 찾을 수 없어요.');
    throw new RecordError('마이크를 켤 수 없어요. 다른 앱이 마이크를 쓰고 있는지 확인해 주세요.');
  }
  const mime = pickMime();
  const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  const startedAt = Date.now();
  // 1초마다 조각을 받는다. 조각은 메모리에만 있으므로, 화면이 숨겨지면 부르는 쪽(PinRecord)이 곧바로 멈추고 저장한다.
  recorder.start(1000);
  const stopTracks = () => stream.getTracks().forEach((t) => t.stop());
  let stopping: Promise<{ blob: Blob; mime: string; durationMs: number }> | null = null;
  return {
    startedAt,
    stop() {
      // 두 번 불러도 녹음 파일은 하나만
      stopping ??= new Promise((resolve) => {
        const finish = () => {
          stopTracks();
          const type = (recorder.mimeType || mime || 'audio/webm').split(';')[0];
          resolve({ blob: new Blob(chunks, { type }), mime: type, durationMs: Date.now() - startedAt });
        };
        if (recorder.state === 'inactive') return finish();
        recorder.onstop = finish;
        recorder.stop();
      });
      return stopping;
    },
    cancel() {
      recorder.onstop = null;
      if (recorder.state !== 'inactive') recorder.stop();
      stopTracks();
    },
  };
}

// ── 말로 입력(브라우저 받아쓰기) ──────────────────────────────
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SRCtor = new () => SpeechRecognitionLike;

function speechCtor(): SRCtor | null {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canDictate(): boolean {
  return typeof window !== 'undefined' && !!speechCtor();
}

export interface Dictation {
  stop(): void;
}

/** 한국어 받아쓰기. 확정된 글은 onFinal, 말하는 중의 글은 onInterim 으로 */
export function startDictation(handlers: {
  onInterim(text: string): void;
  onFinal(text: string): void;
  onError(message: string): void;
  onEnd(): void;
}): Dictation {
  const Ctor = speechCtor();
  if (!Ctor) {
    handlers.onError('이 브라우저는 말로 입력을 지원하지 않아요. 키보드의 마이크 버튼을 써 주세요.');
    handlers.onEnd();
    return { stop() {} };
  }
  const rec = new Ctor();
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;
  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) handlers.onFinal(r[0].transcript.trim());
      else interim += r[0].transcript;
    }
    handlers.onInterim(interim.trim());
  };
  rec.onerror = (e) => {
    const msg: Record<string, string> = {
      'not-allowed': '마이크 사용이 막혀 있어요. 브라우저 설정에서 마이크를 허용해 주세요.',
      'service-not-allowed': '이 브라우저에서는 말로 입력을 쓸 수 없어요. 키보드의 마이크 버튼을 써 주세요.',
      network: '말로 입력은 인터넷이 필요해요. 키보드의 마이크 버튼을 써 보세요.',
      'no-speech': '말소리가 들리지 않았어요. 다시 눌러 말해 주세요.',
      'audio-capture': '마이크를 찾을 수 없어요.',
    };
    if (e.error !== 'aborted') handlers.onError(msg[e.error] ?? '말로 입력이 멈췄어요. 다시 눌러 주세요.');
  };
  rec.onend = () => handlers.onEnd();
  try {
    rec.start();
  } catch {
    handlers.onError('말로 입력을 시작하지 못했어요. 다시 눌러 주세요.');
    handlers.onEnd();
  }
  return { stop: () => rec.stop() };
}

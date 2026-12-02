/** 점검 한 건(건물 한 곳의 한 번 방문). */
export interface Project {
  id: string;
  name: string;
  /** 점검일 YYYY-MM-DD */
  date: string;
  createdAt: number;
  updatedAt: number;
  /** 마지막으로 「PC로 보낼 파일」을 만든 시각 */
  lastExportedAt?: number;
}

/** 층 하나의 도면 그림. */
export interface Sheet {
  id: string;
  projectId: string;
  /** 층 이름 — 사진 파일 이름 앞에 붙는다(예: 1층, 지하1층, 옥상) */
  name: string;
  order: number;
  blob: Blob;
  mime: string;
  width: number;
  height: number;
  createdAt: number;
  updatedAt: number;
}

/** 도면 위 핀. 위치는 도면 크기에 대한 비율(0~1)이라 도면을 바꿔도 제자리. */
export interface Pin {
  id: string;
  projectId: string;
  sheetId: string;
  /** 층마다 1부터 */
  number: number;
  x: number;
  y: number;
  /** 위치 이름(예: 남자 화장실 천장) */
  location: string;
  memo: string;
  createdAt: number;
  updatedAt: number;
}

export interface Photo {
  id: string;
  projectId: string;
  pinId: string;
  /** 찍은 원본 그대로 */
  blob: Blob;
  /** 화면용 작은 그림 */
  thumb: Blob;
  mime: string;
  origName: string;
  size: number;
  takenAt: number;
  createdAt: number;
}

export interface AudioNote {
  id: string;
  projectId: string;
  pinId: string;
  blob: Blob;
  mime: string;
  durationMs: number;
  createdAt: number;
}

export type ItemKind = 'sheet' | 'pin' | 'photo' | 'audio';

/** 지운 기록 — 다른 기기에서 파일을 다시 열어도 지운 것이 되살아나지 않게. */
export interface Tombstone {
  id: string;
  projectId: string;
  kind: ItemKind;
  deletedAt: number;
}

export interface ProjectData {
  project: Project;
  sheets: Sheet[];
  pins: Pin[];
  photos: Photo[];
  audios: AudioNote[];
}

# AGENTS.md — 점검 기록 앱 작업 매뉴얼 (Claude·Codex 공용)

정기 점검 현장 기록 웹 앱. 사용법은 `README.md`, 설계·사장님 결정은 `docs/설계안.md`, 진행 상황은 `HANDOFF.md`(작업 끝에 갱신).

## 먼저 알 것

- **공개 저장소다(GitHub Pages 무료).** 고객 이름·주소·현장 사진·도면을 코드·문서·시험 파일에 넣지 않는다. 시험용 도면·사진은 `test-fixtures/`(깃 제외), 시험 결과는 `test-output/`(깃 제외). 예시 이름은 「한빛빌딩」처럼 지어낸 것만.
- 사용자(사장님)는 비개발자 — 화면 문구는 쉬운 한국어, 버튼은 동사로 끝나게. 디자인은 전역 규칙의 더보다 v2(미색 종이·남색 잉크, Pretendard, 375px 먼저, 본문 16px, 13px 미만 금지, 그림자·그라데이션 금지, 주 버튼 1개).
- 배포·push 는 사장님 승인 후에만. `main` push = 바로 배포된다.

## 구조

| 파일 | 하는 일 |
|---|---|
| `src/lib/types.ts` | 자료 모양(점검·층(도면)·핀·사진·녹음·지운 기록) |
| `src/lib/db.ts` | IndexedDB 저장(서버 없음). 바꿀 때마다 점검 `updatedAt` 올림 → "PC로 보내지 않은 변경" 판단 |
| `src/lib/zip.ts` | **압축 없이(STORE) 이어 붙이는 zip** 쓰기·읽기. 원본 Blob을 메모리에 복사하지 않음(사진 1GB 대비). 4GB 넘으면 오류 |
| `src/lib/pkg.ts` | 「PC로 보낼 파일」 내보내기·가져오기(합치기: id 기준, 늦게 고친 쪽, 지운 기록 반영, 번호 충돌은 그 층 맨 뒤로) |
| `src/lib/naming.ts` | 층 이름 짐작, 파일 이름 `층_번호_위치_순번` |
| `src/lib/numbering.ts` | 층마다 1부터, 다시 매기기, 가져올 때 충돌 정리 |
| `src/lib/report.ts` | 보고서 순서·경로, CSV, 복사용 표 |
| `src/lib/docx.ts` | 한글·워드용 .docx 직접 생성(합친 칸 없는 표, 맑은 고딕, 한글·숫자 자동 띄어쓰기 끔) |
| `src/lib/deliverables.ts` | 사무실 내려받기 묶음(핀이 있는 층만) |
| `src/lib/images.ts` | 작은 그림, PDF → PNG(긴 변 4,000px, pdf.js 지연 로드), 핀 평면도 그리기 |
| `src/lib/audio.ts` | 녹음(MediaRecorder), 말로 입력(Web Speech) |
| `src/components/PlanViewer.tsx` | 확대·축소·끌기·톡(포인터 이벤트 직접 처리) |
| `vite.config.ts` | 오프라인 서비스 워커 생성(`serviceWorker()`), 개발 전용 저장 창구(`devSaveEndpoint`, `npm run dev` 에서만) |

## 꼭 지킬 것 (깨면 현장 기록이 사라질 수 있음)

- 사진·녹음 **원본 Blob을 바꾸거나 다시 압축하지 않는다.** 화면용은 `thumb` 따로.
- 「PC로 보낼 파일」 안 경로는 **영문·숫자(id)만**(`inspection.json`, `sheets/`, `photos/`, `thumbs/`, `audio/`). 형식을 바꾸면 `PACKAGE_VERSION` 을 올리고 예전 판 읽기를 남긴다.
- 지울 때는 `tombstones` 에 남긴다(다른 기기에서 가져올 때 되살아나지 않게). 가져올 때는 **실제로 적용한 지운 기록만** 저장한다(이 기기에서 더 나중에 고친 것은 남기고 지운 기록도 받지 않음). 다른 점검(projectId)의 기록은 절대 건드리지 않는다.
- 가져오기는 **쓰기 전에** 모든 파일의 CRC를 확인하고, 목록(inspection.json)을 `normalize()` 로 검사한다(id·경로 형식, 그림·소리가 아닌 mime 은 `application/octet-stream`).
- 내보내기는 읽지 못한 파일만 빼고 나머지를 내보낸다(`missing`). 전부 아니면 전무로 만들지 않는다.
- 브라우저는 저장·공유가 끝났는지 알려 주지 않는다 → `lastExportedAt` 은 "파일을 만든 때"일 뿐 "PC에 도착"이 아니다. 화면 문구도 그렇게 쓰고, **이 기기에서 점검 지우기는 "PC에서 사진 N장 확인함" 체크가 있어야** 진행된다.
- 사진은 **원본을 먼저 저장**하고 작은 그림은 나중에(`setPhotoThumb`). 카메라를 열 때 `sessionStorage` 에 표시(`CAMERA_MARK`) → 브라우저가 꺼졌다 다시 열리면 안내.
- 화면이 숨겨지면(다른 앱·화면 꺼짐) 밀린 입력을 바로 저장하고 녹음은 멈춰 저장한다(녹음 조각은 메모리에만 있음). 녹음 중에는 사진 찍기를 막는다.
- 핀 수정은 `updatePin`(읽기·쓰기 한 거래) 으로만 — 위치·메모 동시 저장 시 덮어쓰기 방지.
- 서비스 워커는 **사용자가 「새 버전으로 다시 열기」를 눌렀을 때만** 새 판으로 바꾼다(녹음·입력 중 새로고침 금지).
- 저장은 입력을 멈추면 자동(`useDebouncedSave`), 닫을 때 `flush`. 녹음 중 닫으면 멈추고 저장.

## 확인 방법 (보고 전에 실제로 돌린다)

1. `npm test` (자동 시험) · `npx tsc --noEmit`
2. `npm run dev` → 브라우저를 375×812로 열고: 새 점검 → 도면 넣기 → 확대·축소 → 핀 → 사진·메모·녹음 → PC로 보내기.
   - 앱 안 브라우저 창에는 파일 고르기 도구가 없으므로 `test-fixtures/` 그림을 스크립트로 `input.files` 에 넣는다. 내려받기는 `/__dev_save?name=` 로 가로채 `test-output/` 에 저장해 바깥 프로그램으로 확인.
   - 다른 기기 흉내: `http://localhost:5180` 은 `127.0.0.1:5180` 과 저장소가 따로다.
3. `test-output/` 의 zip은 파이썬 `zipfile.testzip()`·윈도우 `Expand-Archive` 로, docx는 한컴오피스 2022로 열어 본다.
4. `npm run build && npm run preview` 후 `node scripts/offline-check.mjs` — 실제 Edge로 인터넷 끊고 다시 열기.

## 알게 된 함정

- 앱 안 브라우저 창(Claude 데스크톱)은 서비스 워커·클립보드 쓰기가 막혀 있다 → 오프라인은 Edge(Playwright)로, 복사는 예전 방식(execCommand)으로 되돌아가게 해 둠.
- 서버가 `Vary: Origin` 을 붙이면 모듈 스크립트가 오프라인 저장본과 안 맞는다 → `caches.match(..., { ignoreVary: true })`.
- 처음 설치 때 `controllerchange` 로 새로고침하면 첫 화면이 한 번 다시 뜬다 → 업데이트를 누른 경우에만 새로고침.
- 한글 2022는 .docx 를 직접 열지 않고 **한워드**로 넘긴다(표·사진은 그대로). 한글에서 바로 여는 건 .hwpx 가 필요.
- docx 에 `autoSpaceDE/DN` 을 끄지 않으면 한컴에서 "지하 1 층"처럼 벌어진다.
- 이 노트북의 `python3` 는 스토어 빈 바로가기(멈춤) — 파이썬은 `C:/work/modeling/.venv/Scripts/python.exe`.
- `sed` 로 두 번 빠르게 고치면 Vite 개발 서버가 두 번째 변경을 놓칠 수 있다 → `touch` 로 다시 알림.
- 안드로이드 크롬의 공유(Web Share)는 .zip 을 받지 않는다 → 「다른 앱으로 보내기」는 아이폰에서만 보이고, 안드로이드는 「파일로 저장하기」 뒤 내 파일에서 공유.
- CSV 칸이 `= + - @` 로 시작하면 엑셀이 수식으로 읽는다 → 앞에 빈칸 하나.
- PDF 도면의 글꼴·cMap·wasm 은 CDN에서 받으므로 PDF 넣기는 인터넷이 될 때 한다(스캔 PDF는 대부분 괜찮음).

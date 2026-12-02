import { describe, expect, it } from 'vitest';
import { cleanForFileName, floorSortKey, guessFloorName, makeUniquePaths, photoFileName, audioFileName, extFromMime } from '../src/lib/naming';

describe('guessFloorName', () => {
  it.each([
    ['check_B1.png', '지하1층'],
    ['check_B3.png', '지하3층'],
    ['check_F1.png', '1층'],
    ['check_F7.png', '7층'],
    ['check_R.png', '옥상'],
    ['지하2층 평면도.pdf', '지하2층'],
    ['3층평면도.png', '3층'],
    ['B1F.png', '지하1층'],
    ['1F.jpg', '1층'],
    ['12F_plan.png', '12층'],
    ['RF.png', '옥상'],
    ['옥탑 평면.png', '옥상'],
    ['평면도.png', '평면도'],
    ['floor.png', 'floor'],
  ])('%s → %s', (input, want) => {
    expect(guessFloorName(input)).toBe(want);
  });
});

describe('floorSortKey', () => {
  it('지하 → 지상 → 옥상 → 기타', () => {
    const names = ['옥상', '2층', '지하1층', '도면', '1층', '지하3층'];
    expect([...names].sort((a, b) => floorSortKey(a) - floorSortKey(b))).toEqual(['지하3층', '지하1층', '1층', '2층', '옥상', '도면']);
  });
});

describe('파일 이름', () => {
  it('금지 글자·빈칸 제거', () => {
    expect(cleanForFileName(' 남자 화장실/천장 : "누수"? ')).toBe('남자화장실천장누수');
  });
  it('사진 이름 = 층_번호_위치_순번', () => {
    expect(photoFileName('1층', 3, '남자 화장실 천장', 1, 'jpg')).toBe('1층_03_남자화장실천장_1.jpg');
    expect(photoFileName('지하1층', 12, '', 2, 'jpg')).toBe('지하1층_12_2.jpg');
    expect(photoFileName('1층', 105, '복도', 1, 'jpg')).toBe('1층_105_복도_1.jpg');
  });
  it('녹음 이름', () => {
    expect(audioFileName('옥상', 1, '방수층', 1, 'webm')).toBe('옥상_01_방수층_녹음1.webm');
  });
  it('겹치는 경로에 (2) 붙이기', () => {
    expect(makeUniquePaths(['a/x.jpg', 'a/x.jpg', 'a/X.jpg', 'b/x.jpg'])).toEqual(['a/x.jpg', 'a/x(2).jpg', 'a/X(3).jpg', 'b/x.jpg']);
  });
  it('확장자', () => {
    expect(extFromMime('image/jpeg')).toBe('jpg');
    expect(extFromMime('audio/webm;codecs=opus')).toBe('webm');
    expect(extFromMime('audio/mp4')).toBe('m4a');
    expect(extFromMime('', 'IMG_1.HEIC')).toBe('heic');
  });
});

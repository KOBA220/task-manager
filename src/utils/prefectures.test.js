import { PREFECTURES, normalizePrefectureCodes, getTaskPrefectureCodes, getPrefectureNames, summarizeTaskAreas } from './prefectures';

test('47都道府県をJIS順で持ち、北海道・東京・沖縄を正しく対応させる', () => {
  expect(PREFECTURES.map(({ code }) => code)).toEqual(Array.from({ length: 47 }, (_, index) => String(index + 1).padStart(2, '0')));
  expect(getPrefectureNames(['47', '13', '01'])).toEqual(['北海道', '東京都', '沖縄県']);
});

test('県コードを重複なしのJIS順にし、無効な値を混入させない', () => {
  const codes = ['47', 8, '13', '08', ' 13 ', null, {}, true, '99', '00', '東京都', 1.5];
  expect(normalizePrefectureCodes(codes)).toEqual(['08', '13', '47']);
  expect(codes[0]).toBe('47');
  expect(normalizePrefectureCodes('13')).toEqual([]);
  expect(normalizePrefectureCodes(null)).toEqual([]);
});

test('エリアを持たない旧タスクを未設定として扱う', () => {
  expect(getTaskPrefectureCodes({ id: 'legacy', title: '既存タスク' })).toEqual([]);
  expect(getTaskPrefectureCodes(null)).toEqual([]);
});

test('複数県のタスクは県別で各1件、全体では1件として集計する', () => {
  const result = summarizeTaskAreas([
    { id: 'a', prefectureCodes: ['08', '13', '08'] },
    { id: 'b', prefectureCodes: ['13'], completed: true },
    { id: 'c' },
    { id: 'd', prefectureCodes: ['invalid'] },
  ]);
  expect(result.counts['08']).toBe(1);
  expect(result.counts['13']).toBe(2);
  expect(result.counts['47']).toBe(0);
  expect(Object.keys(result.counts)).toHaveLength(47);
  expect(result).toMatchObject({ assignedTaskCount: 2, totalTaskCount: 4, unassignedCount: 2, activePrefectureCount: 2 });
});

test('空データの地図も全47県を0件として返す', () => {
  const result = summarizeTaskAreas([]);
  expect(Object.values(result.counts).every((value) => value === 0)).toBe(true);
  expect(result.totalTaskCount).toBe(0);
  expect(result.unassignedCount).toBe(0);
});

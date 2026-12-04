import { filterTasksForAreaMap, selectAreaTasks } from './areaFilters';
import { summarizeTaskAreas } from './prefectures';

const tasks = [
  { id: 'multi', title: '現地調査', project: '案件A', prefectureCodes: ['08', '13'], memo: '打合せ資料', completed: false },
  { id: 'done', title: '完了した準備', project: '案件A', prefectureCodes: ['13'], completed: true },
  { id: 'other', title: '出張手配', project: '案件B', prefectureCodes: ['47'], completed: false },
  { id: 'legacy', title: '以前のタスク', completed: false },
];

test('県選択は複数県のタスクを1件として返し、未設定の旧データも選べる', () => {
  expect(selectAreaTasks(tasks, '13').map(({ id }) => id)).toEqual(['multi', 'done']);
  expect(selectAreaTasks(tasks, '08').map(({ id }) => id)).toEqual(['multi']);
  expect(selectAreaTasks(tasks, 'unassigned').map(({ id }) => id)).toEqual(['legacy']);
  expect(selectAreaTasks(tasks, '01')).toEqual([]);
  expect(selectAreaTasks(tasks)).toEqual(tasks);
});

test('検索・案件・未完了状態を合わせて地図と一覧に反映する', () => {
  const filtered = filterTasksForAreaMap(tasks, { project: '案件A', status: 'active', search: '  東京 ' });
  expect(filtered.map(({ id }) => id)).toEqual(['multi']);
  const summary = summarizeTaskAreas(filtered);
  expect(summary).toMatchObject({ totalTaskCount: 1, assignedTaskCount: 1, activePrefectureCount: 2 });
  expect(summary.counts['08']).toBe(1);
  expect(summary.counts['13']).toBe(1);
  expect(summary.counts['47']).toBe(0);
  // Selecting one prefecture must not zero the counts in the rest of the map.
  expect(selectAreaTasks(filtered, '08')).toEqual(filtered);
  expect(summary.counts['13']).toBe(1);
});

test('メモ・案件・未分類を検索でき、完了状態だけにも絞れる', () => {
  expect(filterTasksForAreaMap(tasks, { search: '打合せ資料' }).map(({ id }) => id)).toEqual(['multi']);
  expect(filterTasksForAreaMap(tasks, { search: '案件b' }).map(({ id }) => id)).toEqual(['other']);
  expect(filterTasksForAreaMap(tasks, { project: '未分類', search: '未分類' }).map(({ id }) => id)).toEqual(['legacy']);
  expect(filterTasksForAreaMap(tasks, { status: 'completed' }).map(({ id }) => id)).toEqual(['done']);
});

test('エリアの変更・削除を次回の絞り込みと集計へ反映する', () => {
  const changed = tasks.filter(({ id }) => id !== 'done').map((task) => task.id === 'multi' ? { ...task, prefectureCodes: [] } : task);
  expect(selectAreaTasks(changed, '13')).toEqual([]);
  expect(selectAreaTasks(changed, 'unassigned').map(({ id }) => id)).toEqual(['multi', 'legacy']);
  expect(summarizeTaskAreas(changed).counts['13']).toBe(0);
  expect(tasks[0].prefectureCodes).toEqual(['08', '13']);
});

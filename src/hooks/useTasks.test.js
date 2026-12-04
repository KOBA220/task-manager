import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useTasks } from './useTasks';

let root;
let container;
let current;

function Harness() {
  current = useTasks();
  return null;
}

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
});

test('旧タスクのメモ・日程・チェックリストを保持してエリア未設定で読み込む', () => {
  const legacy = { id: 'legacy', title: '既存タスク', memo: '議事録', allDay: true, startAt: '2026-12-01T00:00', notes: [{ id: 'n1', text: '確認' }], checkedNoteIds: ['n1'] };
  localStorage.setItem('task-manager-tasks', JSON.stringify([legacy]));
  act(() => root.render(<Harness />));
  expect(current.tasks).toEqual([{ ...legacy, parentId: null, prefectureCodes: [] }]);
  expect(JSON.parse(localStorage.getItem('task-manager-tasks'))).toEqual([legacy]);
});

test('作成・更新・完了・一括メモ後も県情報を保持し、明示的な解除も保存する', () => {
  localStorage.setItem('task-manager-tasks', '[]');
  act(() => root.render(<Harness />));
  act(() => current.addTask({ title: '東京・茨城', parentId: 'parent', prefectureCodes: ['13', '08', '08'] }));
  const id = current.tasks[0].id;
  expect(current.tasks[0]).toMatchObject({ parentId: 'parent', prefectureCodes: ['08', '13'] });
  act(() => current.updateTask({ id, title: '更新' }));
  act(() => current.toggleComplete(id));
  act(() => current.bulkMemo([id], '会議からの追記', true));
  expect(JSON.parse(localStorage.getItem('task-manager-tasks'))[0]).toMatchObject({ title: '更新', completed: true, prefectureCodes: ['08', '13'], parentId: 'parent', memo: '会議からの追記' });
  act(() => current.updateTask({ id, prefectureCodes: [] }));
  expect(current.tasks[0]).toMatchObject({ prefectureCodes: [], completed: true, parentId: 'parent' });
});

test('エリアを持つ親を削除しても既存の連鎖削除と別タスクの保持が働く', () => {
  localStorage.setItem('task-manager-tasks', JSON.stringify([
    { id: 'parent', prefectureCodes: ['13'] },
    { id: 'child', parentId: 'parent', prefectureCodes: ['13'] },
    { id: 'grandchild', parentId: 'child', prefectureCodes: ['47'] },
    { id: 'other', prefectureCodes: ['08'] },
  ]));
  act(() => root.render(<Harness />));
  act(() => current.deleteTask('parent'));
  expect(current.tasks).toEqual([{ id: 'other', prefectureCodes: ['08'], parentId: null }]);
});

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import TaskModal from './TaskModal';

let container;
let root;

const getButton = (text) => Array.from(container.querySelectorAll('button')).find((button) => button.textContent.includes(text));
const getCheckbox = (name) => Array.from(container.querySelectorAll('.prefecture-picker-option')).find((label) => label.textContent === name).querySelector('input');
const getField = (name) => Array.from(container.querySelectorAll('label')).find((label) => label.textContent === name).control;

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

test('選択した複数県と入力メモを同じタスクの下書きから復元し、正式保存後に削除する', () => {
  const task = { id: 'draft-task', title: '出張準備', project: '案件A', priority: 'none', memo: '', notes: [], checkedNoteIds: [] };
  const onSave = jest.fn();
  const props = { task, draftScope: 'area-08', onSave, onClose: jest.fn() };
  act(() => root.render(<TaskModal {...props} />));
  expect(getField('タスク名').value).toBe('出張準備');
  act(() => getButton('都道府県を選択').click());
  act(() => getCheckbox('東京都').click());
  act(() => getCheckbox('茨城県').click());
  act(() => Simulate.change(getField('メモ'), { target: { value: '入力中の内容' } }));
  const key = 'task-manager-task-draft-draft-task';
  act(() => container.querySelector('[aria-label="タスク画面を閉じる"]').click());
  expect(props.onClose).toHaveBeenCalledTimes(1);
  expect(onSave).not.toHaveBeenCalled();
  expect(JSON.parse(localStorage.getItem(key))).toMatchObject({ prefectureCodes: ['08', '13'], memo: '入力中の内容' });

  act(() => root.unmount());
  root = createRoot(container);
  act(() => root.render(<TaskModal {...props} />));
  expect(getCheckbox('東京都').checked).toBe(true);
  expect(getCheckbox('茨城県').checked).toBe(true);
  expect(getField('メモ').value).toBe('入力中の内容');
  act(() => getButton('保存する').click());
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ id: task.id, prefectureCodes: ['08', '13'], memo: '入力中の内容' }));
  expect(localStorage.getItem(key)).toBeNull();
  expect(localStorage.getItem('task-manager-task-draft-new-area-08')).toBeNull();
});

test('子タスクの初期エリアを編集でき、検索と全解除も反映する', () => {
  const task = { parentId: 'parent', prefectureCodes: ['08'], title: '子タスク', project: '案件A', priority: 'none', notes: [], checkedNoteIds: [] };
  const onSave = jest.fn();
  act(() => root.render(<TaskModal task={task} draftScope="area-08" onSave={onSave} onClose={jest.fn()} />));
  expect(getCheckbox('茨城県').checked).toBe(true);
  act(() => getButton('都道府県を選択').click());
  act(() => Simulate.change(container.querySelector('[aria-label="都道府県を検索"]'), { target: { value: '沖縄' } }));
  expect(container.querySelectorAll('.prefecture-picker-option')).toHaveLength(1);
  act(() => getCheckbox('沖縄県').click());
  expect(JSON.parse(localStorage.getItem('task-manager-task-draft-new-parent'))).toMatchObject({ parentId: 'parent', prefectureCodes: ['08', '47'] });
  expect(localStorage.getItem('task-manager-task-draft-new-area-08')).toBeNull();
  act(() => getButton('すべて解除').click());
  act(() => getButton('保存する').click());
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'parent', prefectureCodes: [] }));
  expect(localStorage.getItem('task-manager-task-draft-new-parent')).toBeNull();
});

test('地図の県ごとの新規下書きを独立して復元し、従来の新規下書きを保持する', () => {
  const defaultDraft = { title: '従来の未保存タスク', project: '', priority: 'none', prefectureCodes: ['27'], memo: '従来のメモ' };
  const defaultKey = 'task-manager-task-draft-new-root';
  localStorage.setItem(defaultKey, JSON.stringify(defaultDraft));
  const makeTask = (code) => ({ title: '', project: '', priority: 'none', prefectureCodes: [code], memo: '', notes: [], checkedNoteIds: [] });
  const onSave = jest.fn();
  const reopen = (props) => {
    act(() => root.unmount());
    root = createRoot(container);
    act(() => root.render(<TaskModal onSave={onSave} onClose={jest.fn()} {...props} />));
  };

  act(() => root.render(<TaskModal task={makeTask('08')} draftScope="area-08" onSave={onSave} onClose={jest.fn()} />));
  expect(getField('タスク名').value).toBe('');
  expect(getCheckbox('茨城県').checked).toBe(true);
  expect(getCheckbox('大阪府').checked).toBe(false);
  act(() => Simulate.change(getField('タスク名'), { target: { value: '茨城の新規タスク' } }));
  act(() => Simulate.change(getField('メモ'), { target: { value: '茨城の下書き' } }));

  reopen({ task: makeTask('13'), draftScope: 'area-13' });
  expect(getField('タスク名').value).toBe('');
  expect(getCheckbox('東京都').checked).toBe(true);
  act(() => Simulate.change(getField('タスク名'), { target: { value: '東京の新規タスク' } }));
  act(() => Simulate.change(getField('メモ'), { target: { value: '東京の下書き' } }));

  reopen({ task: makeTask('08'), draftScope: 'area-08' });
  expect(getField('タスク名').value).toBe('茨城の新規タスク');
  expect(getField('メモ').value).toBe('茨城の下書き');
  expect(getCheckbox('茨城県').checked).toBe(true);
  act(() => getButton('保存する').click());
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ title: '茨城の新規タスク', prefectureCodes: ['08'] }));
  expect(localStorage.getItem('task-manager-task-draft-new-area-08')).toBeNull();
  expect(JSON.parse(localStorage.getItem('task-manager-task-draft-new-area-13'))).toMatchObject({ title: '東京の新規タスク', memo: '東京の下書き', prefectureCodes: ['13'] });
  expect(JSON.parse(localStorage.getItem(defaultKey))).toEqual(defaultDraft);

  reopen({ task: makeTask('13'), draftScope: 'area-13' });
  expect(getField('タスク名').value).toBe('東京の新規タスク');
  expect(getField('メモ').value).toBe('東京の下書き');
  expect(getCheckbox('東京都').checked).toBe(true);

  reopen({});
  expect(getField('タスク名').value).toBe('従来の未保存タスク');
  expect(getField('メモ').value).toBe('従来のメモ');
  expect(getCheckbox('大阪府').checked).toBe(true);
});

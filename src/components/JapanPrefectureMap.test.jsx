import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import JapanPrefectureMap from './JapanPrefectureMap';
import { PREFECTURES } from '../utils/prefectures';

let container;
let root;

const getPrefecture = (code) => container.querySelector(`[role="button"][data-prefecture-code="${code}"]`);
const getStatus = () => container.querySelector('[role="status"]');
const normalizedColor = (color) => {
  const element = document.createElement('span');
  element.style.color = color;
  return element.style.color;
};
const prefectureColor = (code) => normalizedColor(getPrefecture(code).querySelector('path').getAttribute('fill'));
const legendColor = (label) => {
  const item = Array.from(container.querySelector('[aria-label="色の凡例"]').children)
    .find((element) => element.textContent === label);
  return normalizedColor(item.querySelector('i').style.background);
};

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test('マスターの47都道府県すべてを、県名と件数を持つキーボード操作可能なボタンで表示する', () => {
  act(() => root.render(<JapanPrefectureMap counts={{}} onSelect={jest.fn()} />));

  const buttons = Array.from(container.querySelectorAll('[role="button"]'));
  expect(buttons).toHaveLength(47);
  expect(buttons.map((button) => button.getAttribute('data-prefecture-code')).sort())
    .toEqual(PREFECTURES.map(({ code }) => code).sort());
  PREFECTURES.forEach(({ code, name }) => {
    const button = getPrefecture(code);
    expect(button.getAttribute('aria-label')).toBe(`${name} 0件を表示`);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.tabIndex).toBe(0);
    expect(button.querySelector('title').textContent).toBe(`${name}：0件`);
    expect(button.querySelector('path').getAttribute('d')).toMatch(/^M.+Z$/);
  });

  const map = container.querySelector('svg[role="group"]');
  expect(document.getElementById(map.getAttribute('aria-labelledby')).textContent)
    .toContain('都道府県別タスク地図');
});

test('0件・1件・2〜4件・5件以上を凡例と一致する異なる色で示す', () => {
  const counts = { '01': 0, '08': 1, '13': 2, '14': 4, '27': 5, '47': 8 };
  act(() => root.render(<JapanPrefectureMap counts={counts} onSelect={jest.fn()} />));

  expect(prefectureColor('01')).toBe(legendColor('0件'));
  expect(prefectureColor('08')).toBe(legendColor('1件'));
  expect(prefectureColor('13')).toBe(legendColor('2〜4件'));
  expect(prefectureColor('14')).toBe(prefectureColor('13'));
  expect(prefectureColor('27')).toBe(legendColor('5件以上'));
  expect(prefectureColor('47')).toBe(prefectureColor('27'));
  expect(new Set(['01', '08', '13', '27'].map(prefectureColor)).size).toBe(4);
});

test('選択中の県だけに選択色とaria-pressedを反映し、選択変更時は件数の色に戻す', () => {
  const props = { counts: { '13': 2, '47': 0 }, onSelect: jest.fn() };
  act(() => root.render(<JapanPrefectureMap {...props} selectedCode="13" />));

  expect(getPrefecture('13').getAttribute('aria-pressed')).toBe('true');
  expect(prefectureColor('13')).toBe(legendColor('選択中'));
  expect(container.querySelectorAll('[role="button"][aria-pressed="true"]')).toHaveLength(1);
  expect(getStatus().textContent).toBe('東京都：2件');

  act(() => root.render(<JapanPrefectureMap {...props} selectedCode="47" />));
  expect(getPrefecture('13').getAttribute('aria-pressed')).toBe('false');
  expect(prefectureColor('13')).toBe(legendColor('2〜4件'));
  expect(getPrefecture('47').getAttribute('aria-pressed')).toBe('true');
  expect(prefectureColor('47')).toBe(legendColor('選択中'));
  expect(container.querySelectorAll('[role="button"][aria-pressed="true"]')).toHaveLength(1);
  expect(getStatus().textContent).toBe('沖縄県：0件');
});

test('クリック・Enter・Spaceで対応する県コードを通知し、別のキーでは選択しない', () => {
  const onSelect = jest.fn();
  act(() => root.render(<JapanPrefectureMap counts={{}} onSelect={onSelect} />));

  act(() => getPrefecture('08').dispatchEvent(new MouseEvent('click', { bubbles: true })));
  const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
  const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
  const arrow = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
  act(() => getPrefecture('13').dispatchEvent(enter));
  act(() => getPrefecture('47').dispatchEvent(space));
  act(() => getPrefecture('01').dispatchEvent(arrow));

  expect(onSelect.mock.calls).toEqual([['08'], ['13'], ['47']]);
  expect(enter.defaultPrevented).toBe(true);
  expect(space.defaultPrevented).toBe(true);
  expect(arrow.defaultPrevented).toBe(false);
});

test('件数更新後の再描画で色・読み上げラベル・タイトル・フォーカス中の案内を更新する', () => {
  const onSelect = jest.fn();
  act(() => root.render(<JapanPrefectureMap counts={{ '08': 1, '13': 2 }} onSelect={onSelect} />));
  act(() => Simulate.focus(getPrefecture('08')));
  expect(getStatus().textContent).toBe('茨城県：1件');

  act(() => root.render(<JapanPrefectureMap counts={{ '08': 5 }} onSelect={onSelect} />));
  expect(getPrefecture('08').getAttribute('aria-label')).toBe('茨城県 5件を表示');
  expect(getPrefecture('08').getAttribute('data-task-count')).toBe('5');
  expect(getPrefecture('08').querySelector('title').textContent).toBe('茨城県：5件');
  expect(prefectureColor('08')).toBe(legendColor('5件以上'));
  expect(getStatus().textContent).toBe('茨城県：5件');
  expect(getPrefecture('13').getAttribute('aria-label')).toBe('東京都 0件を表示');
  expect(prefectureColor('13')).toBe(legendColor('0件'));
  expect(onSelect).not.toHaveBeenCalled();

  act(() => Simulate.blur(getPrefecture('08')));
  expect(getStatus().textContent).toBe('県を選ぶと、そのエリアのタスクを表示します');
});

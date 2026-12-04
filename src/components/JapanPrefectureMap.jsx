import React, { useId, useState } from 'react';
import { JAPAN_MAP_VIEWBOX, JAPAN_MAP_INSETS, JAPAN_PREFECTURE_PATHS } from '../data/japanPrefecturePaths';
import { PREFECTURES } from '../utils/prefectures';

const COLORS = { empty: '#e4e1dc', one: '#c7bce8', few: '#9c83cd', many: '#6245a0', selected: '#f0b64c' };
const prefecturesByCode = Object.fromEntries(PREFECTURES.map((prefecture) => [prefecture.code, prefecture]));

function countColor(count) {
  if (!count) return COLORS.empty;
  if (count === 1) return COLORS.one;
  if (count < 5) return COLORS.few;
  return COLORS.many;
}

// Small prefectures use callouts so their names remain legible at desktop size.
const labelOffsets = {
  '08': [76, -25], '11': [108, -6], '12': [80, 30],
  '13': [112, 0], '14': [116, 13], '42': [-26, 0],
  '25': [8, -13], '26': [-8, -13], '27': [-23, 14],
  '29': [10, 20], '37': [-4, -5], '38': [-14, -4], '39': [6, 12],
};

export default function JapanPrefectureMap({ counts, selectedCode, onSelect }) {
  const titleId = useId();
  const [hoveredCode, setHoveredCode] = useState(null);
  const activeCode = hoveredCode || selectedCode;
  const activePrefecture = prefecturesByCode[activeCode];

  return (
    <div className="area-map-container">
      <div className="area-map-status" role="status">
        {activePrefecture ? `${activePrefecture.name}：${counts[activeCode] || 0}件` : '県を選ぶと、そのエリアのタスクを表示します'}
      </div>
      <svg className="area-map-svg" viewBox={JAPAN_MAP_VIEWBOX} role="group" aria-labelledby={titleId}>
        <title id={titleId}>都道府県別タスク地図。県を選択してタスクを絞り込み</title>
        {JAPAN_MAP_INSETS.map((inset) => (
          <g key={inset.id} aria-hidden="true" className="area-map-inset">
            <rect x={inset.x} y={inset.y} width={inset.width} height={inset.height} rx="8" fill="none" stroke="#ccc7dc" strokeDasharray="5 5" />
            <text x={inset.x + 10} y={inset.y + 20} fontSize={inset.width < 100 ? 10 : 13} fill="#746c87">{inset.label}</text>
          </g>
        ))}
        {JAPAN_PREFECTURE_PATHS.map(({ id, d }) => {
          const prefecture = prefecturesByCode[id];
          const count = counts[id] || 0;
          const selected = selectedCode === id;
          return (
            <g
              key={id}
              className="area-map-prefecture"
              data-prefecture-code={id}
              data-task-count={count}
              role="button"
              tabIndex={0}
              aria-label={`${prefecture.name} ${count}件を表示`}
              aria-pressed={selected}
              onClick={() => onSelect(id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(id);
                }
              }}
              onMouseEnter={() => setHoveredCode(id)}
              onMouseLeave={() => setHoveredCode(null)}
              onFocus={() => setHoveredCode(id)}
              onBlur={() => setHoveredCode(null)}
            >
              <title>{prefecture.name}：{count}件</title>
              <path d={d} fill={selected ? COLORS.selected : countColor(count)} />
            </g>
          );
        })}
        <g aria-hidden="true" className="area-map-labels">
          {JAPAN_PREFECTURE_PATHS.map(({ id, labelX, labelY }) => {
            const name = prefecturesByCode[id].name.replace(/[都府県]$/, '');
            const [dx, dy] = labelOffsets[id] || [0, 0];
            return (
              <g key={id}>
                {(dx || dy) && <path d={`M${labelX},${labelY}L${labelX + dx},${labelY + dy}`} fill="none" stroke="#8b829c" strokeWidth=".7" />}
                <text x={labelX + dx} y={labelY + dy} dy=".35em" className="area-map-label">{name}</text>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="area-map-legend" aria-label="色の凡例">
        {[[COLORS.empty, '0件'], [COLORS.one, '1件'], [COLORS.few, '2〜4件'], [COLORS.many, '5件以上'], [COLORS.selected, '選択中']].map(([color, label]) => (
          <span key={label}><i style={{ background: color }} aria-hidden="true" />{label}</span>
        ))}
      </div>
    </div>
  );
}

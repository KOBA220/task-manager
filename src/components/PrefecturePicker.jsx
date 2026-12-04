import React, { useId, useState } from 'react';
import { PREFECTURES, PREFECTURE_REGIONS, normalizePrefectureCodes } from '../utils/prefectures';
import './PrefecturePicker.css';

export default function PrefecturePicker({ value = [], onChange }) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const panelId = useId();
  const selectedCodes = normalizePrefectureCodes(value);
  const selected = PREFECTURES.filter(({ code }) => selectedCodes.includes(code));
  const keyword = query.trim();
  const prefectureMatches = PREFECTURES.filter(({ name, code }) =>
    !keyword || name.includes(keyword) || code === keyword.padStart(2, '0'));
  const matches = prefectureMatches.length ? prefectureMatches
    : PREFECTURES.filter(({ region }) => region.includes(keyword));

  const toggle = (code) => onChange(normalizePrefectureCodes(selectedCodes.includes(code)
    ? selectedCodes.filter((item) => item !== code)
    : [...selectedCodes, code]));

  return (
    <fieldset className="prefecture-picker">
      <legend>対象エリア（都道府県）</legend>
      <p className="prefecture-picker-hint">複数選択できます。未選択ならエリア未設定になります。</p>
      <div className="prefecture-picker-selected" aria-live="polite">
        {selected.length ? selected.map(({ code, name }) => (
          <button key={code} type="button" onClick={() => toggle(code)} className="prefecture-picker-chip" aria-label={`${name}の選択を解除`}>
            {name}<span aria-hidden="true">×</span>
          </button>
        )) : <span className="prefecture-picker-empty">エリア未設定</span>}
      </div>
      <div className="prefecture-picker-toolbar">
        <button type="button" className="prefecture-picker-toggle" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded((previous) => !previous)}>
          <i className="ti ti-map-pin" aria-hidden="true" />
          {expanded ? '選択欄を閉じる' : '都道府県を選択'}
          {selected.length > 0 && <span>（{selected.length}）</span>}
        </button>
        {selected.length > 0 && <button type="button" className="prefecture-picker-clear" onClick={() => onChange([])}>すべて解除</button>}
      </div>
      <div id={panelId} hidden={!expanded}>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="都道府県を検索"
          placeholder="都道府県・地方名で検索"
          className="prefecture-picker-search"
        />
        <div className="prefecture-picker-options">
          {!matches.length && <p className="prefecture-picker-hint">該当する都道府県がありません。</p>}
          {PREFECTURE_REGIONS.map((region) => {
            const prefectures = matches.filter((prefecture) => prefecture.region === region);
            if (!prefectures.length) return null;
            return (
              <fieldset key={region} className="prefecture-picker-region">
                <legend>{region}</legend>
                <div className="prefecture-picker-grid">
                  {prefectures.map(({ code, name }) => (
                    <label key={code} className={`prefecture-picker-option${selectedCodes.includes(code) ? ' is-selected' : ''}`}>
                      <input type="checkbox" checked={selectedCodes.includes(code)} onChange={() => toggle(code)} />
                      <span>{name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}

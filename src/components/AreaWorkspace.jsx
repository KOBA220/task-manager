import React, { useMemo, useState } from 'react';
import JapanPrefectureMap from './JapanPrefectureMap';
import { PREFECTURES, PREFECTURE_REGIONS, summarizeTaskAreas } from '../utils/prefectures';
import { filterTasksForAreaMap, selectAreaTasks } from '../utils/areaFilters';
import { projectColor, STATUS_META } from '../utils/helpers';
import './AreaWorkspace.css';

export default function AreaWorkspace({ tasks, projects, projectColors, onBackToTasks, onShowMeetings, onAdd, renderTasks }) {
  const [selectedArea, setSelectedArea] = useState('all');
  const [status, setStatus] = useState('all');
  const [project, setProject] = useState('all');
  const [search, setSearch] = useState('');

  const filteredTasks = useMemo(() => filterTasksForAreaMap(tasks, { status, project, search }), [tasks, status, project, search]);
  const summary = useMemo(() => summarizeTaskAreas(filteredTasks), [filteredTasks]);
  const selectedTasks = useMemo(() => selectAreaTasks(filteredTasks, selectedArea), [filteredTasks, selectedArea]);
  const selectedPrefecture = PREFECTURES.find((prefecture) => prefecture.code === selectedArea);
  const areaName = selectedPrefecture?.name || (selectedArea === 'unassigned' ? 'エリア未設定' : '全エリア');
  const taskGroups = useMemo(() => {
    const groups = new Map();
    [...selectedTasks].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).forEach((task) => {
      const name = task.project || '未分類';
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(task);
    });
    return [...groups.entries()];
  }, [selectedTasks]);

  const resetFilters = () => { setSelectedArea('all'); setStatus('all'); setProject('all'); setSearch(''); };
  const hasFilters = selectedArea !== 'all' || status !== 'all' || project !== 'all' || search.trim();
  const addInArea = () => onAdd(selectedPrefecture ? [selectedPrefecture.code] : []);

  return (
    <main className="area-workspace">
      <header className="area-header">
        <div>
          <h1>エリア別タスク</h1>
          <p>日本地図から、地域ごとの仕事を確認</p>
        </div>
        <nav className="area-nav" aria-label="画面の切り替え">
          <button type="button" onClick={onBackToTasks}><i className="ti ti-list-check" aria-hidden="true" /> タスク</button>
          <button type="button" onClick={onShowMeetings}><i className="ti ti-users" aria-hidden="true" /> 会議</button>
          <button type="button" aria-current="page"><i className="ti ti-map-2" aria-hidden="true" /> エリアマップ</button>
        </nav>
        <button type="button" className="area-button area-primary area-add" onClick={addInArea}>
          <i className="ti ti-plus" aria-hidden="true" /> {selectedPrefecture ? `${selectedPrefecture.name}にタスクを追加` : 'タスクを追加'}
        </button>
      </header>

      <section className="area-filters" aria-label="地図とタスクの絞り込み">
        <label className="area-search">キーワード
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="タスク名・案件名・都道府県を検索" />
        </label>
        <div className="area-filter-field">
          <label htmlFor="area-project-filter">案件</label>
          <select id="area-project-filter" value={project} onChange={(event) => setProject(event.target.value)}>
            <option value="all">全案件</option>
            {projects.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <div className="area-filter-field">
          <label htmlFor="area-status-filter">タスクの状態</label>
          <select id="area-status-filter" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">すべての状態</option>
            <option value="active">未完了すべて</option>
            {Object.entries(STATUS_META).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
          </select>
        </div>
        <button type="button" className="area-reset" onClick={resetFilters} disabled={!hasFilters}>絞り込みを解除</button>
      </section>

      <section className="area-summary" aria-label="絞り込み後のエリア集計">
        <div><span>対象タスク</span><strong>{summary.totalTaskCount}<small>件</small></strong></div>
        <div><span>タスクがある都道府県</span><strong>{summary.activePrefectureCount}<small>/ 47</small></strong></div>
        <div><span>エリア登録済み</span><strong>{summary.assignedTaskCount}<small>件</small></strong></div>
        <button type="button" onClick={() => setSelectedArea('unassigned')} aria-pressed={selectedArea === 'unassigned'}>
          <span>エリア未設定 <i className="ti ti-arrow-up-right" aria-hidden="true" /></span><strong>{summary.unassignedCount}<small>件</small></strong>
        </button>
      </section>

      <div className="area-columns">
        <section className="area-panel area-map-panel" aria-labelledby="area-map-heading">
          <div className="area-panel-heading">
            <div><h2 id="area-map-heading">日本地図</h2><p>色のついた県にタスクが登録されています</p></div>
            <span className="area-map-badge">47 都道府県</span>
          </div>
          <JapanPrefectureMap counts={summary.counts} selectedCode={selectedArea} onSelect={setSelectedArea} />
          <p className="area-map-note">地図の件数は上の検索条件を反映します。複数県に登録したタスクは、各県に1件ずつ表示します。</p>
          {summary.assignedTaskCount === 0 && (
            <div className="area-empty-map">
              <i className="ti ti-map-pin-plus" aria-hidden="true" />
              <div><strong>{tasks.length ? 'この条件ではエリア登録済みのタスクがありません' : '対象エリアを登録してみましょう'}</strong>
                <p>タスクの編集画面で都道府県を選ぶと、地図に色がつきます。</p>
                {summary.unassignedCount > 0 && <button type="button" onClick={() => setSelectedArea('unassigned')}>未設定のタスクを見る →</button>}
              </div>
            </div>
          )}
          <details className="area-prefecture-list">
            <summary>都道府県の一覧から選ぶ</summary>
            {PREFECTURE_REGIONS.map((region) => (
              <div className="area-region" key={region}>
                <h3>{region}</h3>
                <div>{PREFECTURES.filter((prefecture) => prefecture.region === region).map((prefecture) => (
                  <button type="button" key={prefecture.code} aria-pressed={selectedArea === prefecture.code} onClick={() => setSelectedArea(prefecture.code)}>
                    {prefecture.name}<span>{summary.counts[prefecture.code]}件</span>
                  </button>
                ))}</div>
              </div>
            ))}
          </details>
          <p className="area-map-credit">地図：<a href="https://github.com/miruky/nihonmap" target="_blank" rel="noreferrer">nihonmap</a> / Natural Earth（県境を簡略化）</p>
        </section>

        <section className="area-panel area-task-panel" aria-labelledby="area-results-heading">
          <div className="area-panel-heading area-result-heading">
            <div><p className="area-eyebrow">選択中のエリア</p><h2 id="area-results-heading">{areaName}<span className="area-result-count" aria-live="polite">{selectedTasks.length}件</span></h2></div>
            {selectedArea !== 'all' && <button type="button" className="area-reset" onClick={() => setSelectedArea('all')}>全エリアに戻す</button>}
          </div>
          <div className="area-select-label">
            <label htmlFor="area-selected-prefecture">表示エリア</label>
            <select id="area-selected-prefecture" value={selectedArea} onChange={(event) => setSelectedArea(event.target.value)}>
              <option value="all">全エリア（{summary.totalTaskCount}件）</option>
              <option value="unassigned">エリア未設定（{summary.unassignedCount}件）</option>
              {PREFECTURES.map((prefecture) => <option key={prefecture.code} value={prefecture.code}>{prefecture.name}（{summary.counts[prefecture.code]}件）</option>)}
            </select>
          </div>
          {selectedTasks.length === 0 ? (
            <div className="area-no-results">
              <i className="ti ti-map-search" aria-hidden="true" />
              <h3>{selectedPrefecture ? `${areaName}のタスクはありません` : '該当するタスクはありません'}</h3>
              <p>別のエリアを選ぶか、絞り込み条件を変更してください。</p>
              <button type="button" className="area-button area-primary" onClick={addInArea}>{selectedPrefecture ? `${areaName}に追加する` : 'タスクを追加する'}</button>
            </div>
          ) : (
            <div className="area-task-groups">
              {taskGroups.map(([name, items]) => (
                <section key={name} className="area-task-group" style={{ '--area-project-color': projectColor(name, projectColors) }}>
                  <h3><span />{name}<small>{items.length}件</small></h3>
                  {renderTasks(items)}
                </section>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

import React from 'react';
import { formatDate, formatDateTime, getTaskEnd, getTaskStatus, projectColor, STATUS_META, PRIORITIES, PRIORITY_COLORS } from '../utils/helpers';
import { getPrefectureNames, getTaskPrefectureCodes } from '../utils/prefectures';
import './TaskCard.css';

const styles = {
  card: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    padding: '14px 16px',
    marginBottom: 8,
    display: 'flex',
    gap: 12,
    alignItems: 'flex-start',
    transition: 'border-color 0.15s, box-shadow 0.15s',
    cursor: 'default',
    position: 'relative',
  },
};

export default function TaskCard({ task, depth = 0, projectColors, onAddChild, onEdit, onToggleComplete, onDelete, isSelected, onSelect, selectable = true }) {
  const status = getTaskStatus(task);
  const overdue = status === 'overdue';
  const soon = status === 'upcoming';
  const statusMeta = STATUS_META[status];
  const pc = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.none;
  const project = task.project || '未分類';
  const projectAccent = projectColor(project, projectColors);
  const endAt = getTaskEnd(task);
  const notesDone = (task.notes || []).filter((n) => (task.checkedNoteIds || []).includes(n.id)).length;
  const prefectureNames = getPrefectureNames(getTaskPrefectureCodes(task));

  return (
    <div
      className="task-card"
      style={{
        ...styles.card,
        '--task-depth': depth,
        borderLeft: overdue ? '3px solid var(--danger)' : soon ? '3px solid var(--warn)' : undefined,
        opacity: task.completed ? 0.6 : 1,
        cursor: 'pointer',
      }}
      role="button"
      tabIndex={0}
      onClick={() => onEdit(task)}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onEdit(task); } }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      {/* Checkbox */}
      {selectable && <input
        type="checkbox"
        aria-label={`${task.title}を選択`}
        checked={isSelected}
        onChange={() => onSelect(task.id)}
        style={{ marginTop: 2, width: 15, minWidth: 15, accentColor: 'var(--accent)', cursor: 'pointer' }}
        onClick={(e) => e.stopPropagation()}
      />}

      {/* Body */}
      <div className="task-card__body">
        <div className="task-card__heading" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99, color: projectAccent, background: `${projectAccent}14`, border: `1px solid ${projectAccent}40` }}>
            {project}
          </span>
          <span style={{
            fontWeight: 600, fontSize: 14,
            textDecoration: task.completed ? 'line-through' : 'none',
            color: task.completed ? 'var(--text3)' : 'var(--text1)',
          }}>
            {task.title}
          </span>
          <span style={{
            fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 99,
            background: pc.bg, color: pc.color, border: `1px solid ${pc.border}`,
          }}>
            {PRIORITIES[task.priority]}
          </span>
          <span style={{ fontSize: 10, fontWeight: 600, color: statusMeta.color, display: 'flex', alignItems: 'center', gap: 3 }}>
            <i className={`ti ${statusMeta.icon}`} /> {statusMeta.label}
          </span>
          {(task.startAt || endAt) && (
            <span style={{
              fontSize: 11,
              color: overdue ? 'var(--danger)' : soon ? 'var(--warn)' : 'var(--text3)',
              display: 'flex', alignItems: 'center', gap: 3,
            }}>
              <i className="ti ti-calendar-time" style={{ fontSize: 12 }} />
              {task.allDay ? (
                <>
                  {task.startAt ? formatDate(task.startAt) : '開始未設定'}
                  {endAt && (!task.startAt || task.startAt.slice(0, 10) !== endAt.slice(0, 10)) ? ` → ${formatDate(endAt)}` : ''}
                  {' · 終日'}
                </>
              ) : (
                <>
                  {task.startAt ? formatDateTime(task.startAt) : '開始未設定'}
                  {' → '}
                  {endAt ? formatDateTime(endAt) : '終了未設定'}
                </>
              )}
            </span>
          )}
        </div>

        <div className="task-card__areas" aria-label={`対象エリア: ${prefectureNames.join('、') || '未設定'}`} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 7, fontSize: 10, color: 'var(--text2)' }}>
          <i className="ti ti-map-pin" aria-hidden="true" />
          {prefectureNames.length ? (
            <>
              {prefectureNames.slice(0, 2).map((name) => <span key={name} style={{ padding: '2px 6px', borderRadius: 5, background: 'var(--accent-light)', color: 'var(--accent)' }}>{name}</span>)}
              {prefectureNames.length > 2 && <span title={prefectureNames.join('、')}>ほか{prefectureNames.length - 2}県</span>}
            </>
          ) : <span style={{ color: 'var(--text3)' }}>エリア未設定</span>}
        </div>

        {task.memo && (
          <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 5, whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.6 }}>
            {task.memo.length > 100 ? task.memo.slice(0, 100) + '…' : task.memo}
          </p>
        )}

        {task.notes?.length > 0 && (
          <div style={{ marginTop: 5, fontSize: 11, color: 'var(--text3)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <i className="ti ti-checklist" style={{ fontSize: 13 }} />
            {notesDone}/{task.notes.length} 完了
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="task-card__actions">
        {depth < 2 && <ActionBtn title={depth === 0 ? '子タスクを追加' : '孫タスクを追加'} icon="ti-plus" onClick={() => onAddChild(task)} />}
        <ActionBtn title="編集" icon="ti-edit" onClick={() => onEdit(task)} />
        <ActionBtn
          title={task.completed ? '未完了に戻す' : '完了にする'}
          icon={task.completed ? 'ti-refresh' : 'ti-circle-check'}
          onClick={() => onToggleComplete(task.id)}
          color={task.completed ? 'var(--success)' : undefined}
        />
        <ActionBtn title="削除" icon="ti-trash" onClick={() => onDelete(task.id)} color="var(--danger)" />
      </div>
    </div>
  );
}

function ActionBtn({ title, icon, onClick, color }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{
        padding: '5px 7px', borderRadius: 'var(--radius-sm)',
        background: 'none', border: '1px solid var(--border)',
        color: color || 'var(--text2)', cursor: 'pointer', fontSize: 13,
        transition: 'background 0.1s, color 0.1s',
        display: 'flex', alignItems: 'center',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface2)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; }}
    >
      <i className={`ti ${icon}`} />
    </button>
  );
}

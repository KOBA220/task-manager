import React, { useState, useEffect, useRef, useId } from 'react';
import { generateId, PRIORITIES, PRIORITY_ORDER } from '../utils/helpers';
import { getTaskPrefectureCodes } from '../utils/prefectures';
import PrefecturePicker from './PrefecturePicker';

const inputStyle = {
  width: '100%', padding: '8px 11px', border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)', fontSize: 14, background: 'var(--surface)',
  color: 'var(--text1)', outline: 'none', transition: 'border-color 0.15s',
};
const labelStyle = { fontSize: 11, fontWeight: 600, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5, display: 'block' };

const draftKey = (task, draftScope) => `task-manager-task-draft-${task?.id || `new-${task?.parentId || draftScope || 'root'}`}`;

const loadDraft = (task, initial, draftScope) => {
  try {
    const raw = localStorage.getItem(draftKey(task, draftScope));
    return raw ? { ...initial, ...JSON.parse(raw) } : initial;
  } catch {
    return initial;
  }
};

export default function TaskModal({ task, projects = [], draftScope, onSave, onClose }) {
  const formId = useId();
  const [form, setForm] = useState(() => {
    const initial = task || {
      title: '', project: '', priority: 'none', startAt: '', endAt: '', dueDate: '', allDay: false, memo: '', notes: [], checkedNoteIds: [], parentId: null,
    };
    const restored = loadDraft(task, initial, draftScope);
    return { ...restored, prefectureCodes: getTaskPrefectureCodes(restored) };
  });
  const [newNote, setNewNote] = useState('');
  const [dateError, setDateError] = useState('');
  const titleRef = useRef();

  useEffect(() => { setTimeout(() => titleRef.current?.focus(), 50); }, []);

  useEffect(() => {
    try { localStorage.setItem(draftKey(task, draftScope), JSON.stringify(form)); } catch {}
  }, [form, task, draftScope]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const addNote = () => {
    if (!newNote.trim()) return;
    set('notes', [...(form.notes || []), { id: generateId(), text: newNote.trim() }]);
    setNewNote('');
  };

  const removeNote = (id) => set('notes', form.notes.filter((n) => n.id !== id));

  const toggleCheck = (id) => {
    const checked = form.checkedNoteIds || [];
    set('checkedNoteIds', checked.includes(id) ? checked.filter((c) => c !== id) : [...checked, id]);
  };

  const handleSave = () => {
    if (!form.title.trim()) { titleRef.current?.focus(); return; }
    const startAt = form.allDay && form.startAt ? `${form.startAt.slice(0, 10)}T00:00` : form.startAt;
    const endAt = form.allDay && form.endAt ? `${form.endAt.slice(0, 10)}T23:59` : form.endAt;
    if (startAt && endAt && new Date(startAt) > new Date(endAt)) {
      setDateError('終了日時は開始日時より後にしてください。');
      return;
    }
    const dueDate = endAt ? endAt.slice(0, 10) : (form.dueDate || '');
    const savedTask = {
      ...form,
      prefectureCodes: getTaskPrefectureCodes(form),
      startAt,
      endAt,
      project: form.project.trim() || '未分類',
      dueDate,
      id: form.id || generateId(),
      completed: form.completed || false,
    };
    try { localStorage.removeItem(draftKey(task, draftScope)); } catch {}
    onSave(savedTask);
  };

  const handleKey = (e) => { if (e.key === 'Escape') onClose(); };

  return (
    <div
      onKeyDown={handleKey}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(20,18,14,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, padding: 16,
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={`${formId}-heading`} style={{
        background: 'var(--surface)', borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)',
        padding: '24px', width: '100%', maxWidth: 500,
        maxHeight: '90vh', overflowY: 'auto',
        animation: 'fadeSlide 0.18s ease',
      }}>
        <style>{`@keyframes fadeSlide { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }`}</style>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 id={`${formId}-heading`} style={{ fontSize: 16, fontWeight: 700 }}>{task?.id ? 'タスクを編集' : '新しいタスク'}</h2>
          <button type="button" aria-label="タスク画面を閉じる" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', fontSize: 20, lineHeight: 1, padding: '2px 6px', borderRadius: 'var(--radius-sm)' }}>
            <i className="ti ti-x" />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Title */}
          <div>
            <label htmlFor={`${formId}-title`} style={labelStyle}>タスク名</label>
            <input
              id={`${formId}-title`}
              ref={titleRef}
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              placeholder="タスクを入力…"
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = 'var(--accent)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
            />
          </div>

          <div>
            <label htmlFor={`${formId}-project`} style={labelStyle}>案件名</label>
            <input
              id={`${formId}-project`}
              list={`${formId}-project-options`}
              value={form.project || ''}
              onChange={(e) => set('project', e.target.value)}
              placeholder="例：Webサイトリニューアル"
              style={inputStyle}
            />
            <datalist id={`${formId}-project-options`}>
              {projects.map((project) => <option key={project} value={project} />)}
            </datalist>
          </div>

          <PrefecturePicker value={form.prefectureCodes} onChange={(codes) => set('prefectureCodes', codes)} />

          {/* Priority */}
          <div>
            <div>
              <label htmlFor={`${formId}-priority`} style={labelStyle}>優先度</label>
              <select
                id={`${formId}-priority`}
                value={form.priority}
                onChange={(e) => set('priority', e.target.value)}
                style={{ ...inputStyle, cursor: 'pointer' }}
                onFocus={(e) => (e.target.style.borderColor = 'var(--accent)')}
                onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
              >
                {PRIORITY_ORDER.map((p) => <option key={p} value={p}>{PRIORITIES[p]}</option>)}
              </select>
            </div>
          </div>

          {/* Schedule */}
          <div style={{ background: 'var(--surface2)', borderRadius: 'var(--radius-md)', padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text2)', fontSize: 12, fontWeight: 600 }}><i className="ti ti-calendar-time" /> 実施期間</span>
              <button
                type="button"
                aria-pressed={Boolean(form.allDay)}
                onClick={() => setForm((previous) => ({
                  ...previous,
                  allDay: !previous.allDay,
                  startAt: !previous.allDay && previous.startAt ? `${previous.startAt.slice(0, 10)}T00:00` : previous.startAt,
                  endAt: !previous.allDay && previous.endAt ? `${previous.endAt.slice(0, 10)}T23:59` : previous.endAt,
                }))}
                style={{ marginLeft: 'auto', padding: '5px 10px', border: `1px solid ${form.allDay ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 99, background: form.allDay ? 'var(--accent-light)' : 'var(--surface)', color: form.allDay ? 'var(--accent)' : 'var(--text3)', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}
              >
                <i className={`ti ${form.allDay ? 'ti-toggle-right' : 'ti-toggle-left'}`} /> 終日
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label htmlFor={`${formId}-start`} style={labelStyle}>{form.allDay ? '開始日' : '開始日時'}</label>
              <input
                id={`${formId}-start`}
                type={form.allDay ? 'date' : 'datetime-local'}
                value={form.allDay ? (form.startAt || '').slice(0, 10) : (form.startAt || '')}
                onChange={(e) => { set('startAt', form.allDay && e.target.value ? `${e.target.value}T00:00` : e.target.value); setDateError(''); }}
                style={inputStyle}
              />
            </div>
            <div>
              <label htmlFor={`${formId}-end`} style={labelStyle}>{form.allDay ? '終了日' : '終了日時'}</label>
              <input
                id={`${formId}-end`}
                type={form.allDay ? 'date' : 'datetime-local'}
                min={form.startAt ? (form.allDay ? form.startAt.slice(0, 10) : form.startAt) : undefined}
                value={form.allDay ? (form.endAt || '').slice(0, 10) : (form.endAt || '')}
                onChange={(e) => { set('endAt', form.allDay && e.target.value ? `${e.target.value}T23:59` : e.target.value); setDateError(''); }}
                style={inputStyle}
              />
            </div>
            </div>
            {dateError && <p style={{ color: 'var(--danger)', fontSize: 11, marginTop: 8 }}>{dateError}</p>}
          </div>

          {/* Memo */}
          <div>
            <label htmlFor={`${formId}-memo`} style={labelStyle}>メモ</label>
            <textarea
              id={`${formId}-memo`}
              value={form.memo || ''}
              onChange={(e) => set('memo', e.target.value)}
              rows={3}
              placeholder="自由にメモを書けます…"
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--accent)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
            />
          </div>

          {/* Checklist */}
          <div>
            <label htmlFor={`${formId}-new-note`} style={labelStyle}>チェックリスト</label>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <input
                id={`${formId}-new-note`}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addNote()}
                placeholder="項目を入力してEnter…"
                style={{ ...inputStyle }}
                onFocus={(e) => (e.target.style.borderColor = 'var(--accent)')}
                onBlur={(e) => (e.target.style.borderColor = 'var(--border)')}
              />
              <button
                aria-label="チェックリストに項目を追加"
                onClick={addNote}
                style={{ padding: '8px 14px', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: 600, fontSize: 18, flexShrink: 0 }}
              >
                <i className="ti ti-plus" />
              </button>
            </div>
            <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
              {(form.notes || []).length === 0 ? (
                <div style={{ padding: '12px 14px', fontSize: 12, color: 'var(--text3)', textAlign: 'center' }}>項目がありません</div>
              ) : (
                (form.notes || []).map((note, i) => {
                  const checked = (form.checkedNoteIds || []).includes(note.id);
                  return (
                    <div
                      key={note.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '9px 14px',
                        borderBottom: i < form.notes.length - 1 ? '1px solid var(--border)' : 'none',
                        background: checked ? 'var(--surface2)' : 'transparent',
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label={note.text}
                        checked={checked}
                        onChange={() => toggleCheck(note.id)}
                        style={{ width: 15, minWidth: 15, accentColor: 'var(--accent)', cursor: 'pointer' }}
                      />
                      <span style={{ flex: 1, fontSize: 13, textDecoration: checked ? 'line-through' : 'none', color: checked ? 'var(--text3)' : 'var(--text1)' }}>
                        {note.text}
                      </span>
                      <button
                        aria-label={`${note.text}を削除`}
                        onClick={() => removeNote(note.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', fontSize: 14, padding: '2px 4px', lineHeight: 1 }}
                      >
                        <i className="ti ti-x" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 24 }}>
          <button onClick={onClose} style={{ padding: '8px 18px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--surface)', cursor: 'pointer', fontSize: 13, color: 'var(--text2)' }}>
            キャンセル
          </button>
          <button
            onClick={handleSave}
            style={{ padding: '8px 22px', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: 600, fontSize: 13, transition: 'background 0.15s' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#3A2F7E')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
          >
            保存する
          </button>
        </div>
      </div>
    </div>
  );
}

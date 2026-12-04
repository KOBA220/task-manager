import { getTaskStatus } from './helpers';
import { getPrefectureNames, getTaskPrefectureCodes } from './prefectures';

// Apply the same conditions to the map counts and the task list. The selected
// prefecture is intentionally applied last, so other prefectures stay visible.
export function filterTasksForAreaMap(tasks, { status = 'all', project = 'all', search = '' } = {}) {
  const keyword = search.trim().toLocaleLowerCase('ja');
  return tasks.filter((task) => {
    const taskStatus = getTaskStatus(task);
    if (status === 'active' && taskStatus === 'completed') return false;
    if (!['all', 'active'].includes(status) && taskStatus !== status) return false;
    if (project !== 'all' && (task.project || '未分類') !== project) return false;
    if (!keyword) return true;
    return [task.title, task.project || '未分類', task.memo, ...getPrefectureNames(getTaskPrefectureCodes(task))]
      .some((value) => (value || '').toLocaleLowerCase('ja').includes(keyword));
  });
}

export function selectAreaTasks(tasks, area = 'all') {
  if (area === 'all') return tasks;
  return tasks.filter((task) => {
    const codes = getTaskPrefectureCodes(task);
    return area === 'unassigned' ? codes.length === 0 : codes.includes(area);
  });
}

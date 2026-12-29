import { globalOptions } from './globalOptions';
import type { GlobalOptions } from './globalOptions.types';

// 独立设置页保存后，已打开的活动页也要切换。旧配置缺少此项时沿用默认值。
if (typeof GM_addValueChangeListener === 'function') {
  GM_addValueChangeListener<Partial<GlobalOptions>>('globalOptions', (_key, _previous, next) => {
    globalOptions.other.recordTaskHistory = next?.other?.recordTaskHistory !== false;
  });
}

let revision = 0;
let paused = false;

/**
 * 社交客户端会整份保存任务列表。暂停时让旧客户端失效，避免恢复后补写暂停期间的任务。
 * 在读写处检查开关，兼容直接从当前页面保存设置且没有跨页监听的情况。
 */
export const getTaskHistoryRevision = (): number | null => {
  if (globalOptions.other.recordTaskHistory === false) {
    if (!paused) {
      revision += 1;
      paused = true;
    }
    return null;
  }
  paused = false;
  return revision;
};

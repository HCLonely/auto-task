import { taskWebsiteNames } from '../modules/website/websiteNames';
import type { GlobalOptions } from './globalOptions.types';
import __ from './tools/i18n';

const scopeSummary = (sites?: string[]): string => {
  return sites === undefined ? __('allWebsites') : __('selectedWebsiteCount', String(sites.length));
};

/** 每个任务行管理自己的草稿，只有保存整张设置表时才写入。 */
export const renderWebsitePicker = (option: string, sites?: string[], remembered?: string[]): string => {
  const previousSelection = sites ?? remembered;
  const choices = taskWebsiteNames.map((name) => {
    const label = name === 'History' ? __('historyPage') : name;
    const checked = previousSelection === undefined || previousSelection.includes(name);
    return `<label class="task-website-choice"><input type="checkbox" value="${name}"${checked ? ' checked' : ''}> ${label}</label>`;
  }).join('');
  return `<details class="task-website-picker" data-option="${option}"${previousSelection === undefined ? '' : ' data-has-selection'}>
    <summary>${scopeSummary(sites)}</summary>
    <div class="task-website-panel">
      <select aria-label="${__('enabledWebsites')}">
        <option value="all">${__('allWebsites')}</option>
        <option value="selected"${sites === undefined ? '' : ' selected'}>${__('onlySelectedWebsites')}</option>
      </select>
      <fieldset aria-label="${__('enabledWebsites')}"${sites === undefined ? ' hidden' : ''}>${choices}</fieldset>
    </div>
  </details>`;
};

const checkedSites = (picker: HTMLDetailsElement): string[] => {
  return Array.from(picker.querySelectorAll<HTMLInputElement>('input:checked'), (input) => {
    return input.value;
  });
};

export const bindWebsitePickers = (root: ParentNode): void => {
  root.querySelector('#globalOptionsForm')?.addEventListener('change', (event) => {
    const target = event.target as Element;
    const picker = target.closest<HTMLDetailsElement>('.task-website-picker');
    if (!picker) {
      return;
    }
    const selected = picker.querySelector('select')!.value === 'selected';
    if (selected) {
      picker.dataset.hasSelection = '';
    }
    picker.querySelector('fieldset')!.hidden = !selected;
    picker.querySelector('summary')!.textContent = scopeSummary(selected ? checkedSites(picker) : undefined);
  });
};

export const readWebsitePickers = (form: HTMLFormElement): Pick<GlobalOptions, 'taskWebsites' | 'rememberedTaskWebsites'> => {
  const taskWebsites: GlobalOptions['taskWebsites'] = {};
  const rememberedTaskWebsites: GlobalOptions['rememberedTaskWebsites'] = {};
  for (const picker of form.querySelectorAll<HTMLDetailsElement>('.task-website-picker')) {
    const key = picker.dataset.option!;
    if (picker.querySelector('select')!.value === 'selected') {
      taskWebsites[key] = checkedSites(picker);
    } else if (picker.hasAttribute('data-has-selection')) {
      rememberedTaskWebsites[key] = checkedSites(picker);
    }
  }
  return {
    taskWebsites,
    rememberedTaskWebsites
  };
};

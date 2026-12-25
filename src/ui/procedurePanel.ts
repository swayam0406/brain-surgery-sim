import { onLangChange, t } from '../config/i18n';
import { bus } from '../core/events';
import { STEPS, type Procedure } from '../procedure/procedure';

export function createProcedurePanels(root: HTMLElement, procedure: Procedure) {
  const list = document.createElement('section');
  list.className = 'checklist panel simulation-panel';
  const mentor = document.createElement('details');
  mentor.className = 'mentor panel simulation-panel';
  mentor.open = true;
  const summary = document.createElement('summary');
  const body = document.createElement('div');
  body.className = 'mentor-body';
  mentor.append(summary, body);
  root.append(list, mentor);

  function render() {
    const active = procedure.active;
    list.innerHTML = `<h2>${t('ui.checklist')}</h2><ol>${STEPS.map(({ title }, i) =>
      `<li class="${i < active ? 'done' : ''}" ${i === active ? 'aria-current="step"' : ''}>${t(title)}</li>`).join('')}</ol>`;
    summary.innerHTML = `${t('ui.mentor')} <span class="mono" data-mentor-progress>${procedure.percent}%</span>`;
    const step = STEPS[active];
    if (!step) {
      body.textContent = t('ui.complete');
      return;
    }
    body.innerHTML = `<h3>${t(step.title)}</h3>
      <ul>${step.tasks.map(task => `<li><label><input type="checkbox" disabled ${procedure.checked.has(task) ? 'checked' : ''}> ${t(task)}</label></li>`).join('')}</ul>
      ${active === 3 && !procedure.checked.has('task.bands') ? `<p>${t('ui.adhesionHint')}</p>` : ''}`;
  }

  onLangChange(render);
  bus.on('procedureChanged', render);
  render();
}

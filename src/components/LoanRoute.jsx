// The loan route (prototype component): chevron stages that echo the Letshego
// triangle. States: done, now (black with yellow, time left), back (returned), stop.

import s from '../features/apply/apply.module.css';
import { translate, useT } from '../i18n';
import { statusLabel } from '../lib/statuses';

const STAGE_STATUS = { credit: 'pending_credit', pcm: 'pending_pcm', hr: 'pending_hr', pc: 'pending_pc', ceo: 'pending_ceo' };

function hoursLeft(due) {
  if (!due) return null;
  const ms = new Date(due).getTime() - Date.now();
  if (ms <= 0) return translate('Overdue');
  return null;
}

/** route: { stages, stageLabels }; status, currentStage, closedAtStage, stageDueAt from the API. */
export function routeSteps({ route, status, closedAtStage }) {
  const revised = ['pending_reaccept', 'declined'].includes(status);
  const steps = [
    { key: 'submit', label: translate('Signed and submitted') },
    ...(route?.stages || []).map((k, i) => ({ key: k, label: translate(route.stageLabels?.[i] || k) })),
    ...(revised ? [{ key: 'reaccept', label: translate('Accept revised terms') }] : []),
    // "Disbursed" only once the money is out; until then the step is "Disbursement".
    { key: 'disburse', label: translate(status === 'disbursed' ? 'Disbursed' : 'Disbursement') },
  ];
  const idxOf = (k) => steps.findIndex((x) => x.key === k);
  const nowIdx = {
    pending_reaccept: idxOf('reaccept'),
    pending_booking: idxOf('disburse'), // D-107, retired by D-112: shown as Disbursement
    pending_disbursement: idxOf('disburse'),
    disbursed: steps.length,
    ...Object.fromEntries(Object.entries(STAGE_STATUS).map(([k, st]) => [st, idxOf(k)])),
  }[status];
  return steps.map((st, i) => {
    let cls = '';
    if (status === 'declined') cls = st.key === 'reaccept' ? 'stop' : i < idxOf('reaccept') ? 'done' : '';
    else if (status === 'rejected' || status === 'withdrawn') {
      const at = closedAtStage ? idxOf(closedAtStage) : 0;
      cls = i < at ? 'done' : i === Math.max(at, 0) ? 'stop' : '';
    } else if (status === 'returned') cls = i === 0 ? 'back' : '';
    else if (status === 'draft') cls = i === 0 ? 'now' : '';
    else cls = i < nowIdx ? 'done' : i === nowIdx ? 'now' : '';
    return { ...st, cls };
  });
}

const SUB = { done: 'Done', back: 'Returned to you' };

export default function LoanRoute({ app, compact }) {
  const t = useT();
  const steps = routeSteps(app);
  const sub = (st) => {
    if (st.cls === 'now') {
      // D-112: after final approval the loan waits in the Disbursement queue.
      if (st.key === 'disburse') return t('Waiting');
      if (st.key === 'reaccept') return t('Your action');
      if (st.key === 'submit') return t('Draft');
      return hoursLeft(app.stageDueAt) || t('In progress');
    }
    if (st.cls === 'stop') return statusLabel(app.status, app.statusLabel);
    return SUB[st.cls] ? t(SUB[st.cls]) : '';
  };
  return (
    <div className={`${s.route} ${compact ? s.compact : ''}`} role="list" aria-label={t('Application progress')}>
      {steps.map((st) => (
        <div key={st.key} className={`${s.st} ${st.cls ? s[st.cls] : ''}`} role="listitem" aria-current={st.cls === 'now' ? 'step' : undefined}>
          {st.label}
          <span>{sub(st)}</span>
        </div>
      ))}
    </div>
  );
}

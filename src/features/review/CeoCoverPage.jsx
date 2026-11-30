// CEO cover (D-116): People and Culture name a member of management who approves at the CEO
// stage on the CEO's behalf, for up to 30 days, without seeing pay details. The API enforces
// who can be chosen, the dates, one cover at a time, and what the cover sees.

import { useEffect, useState } from 'react';
import { Alert, Autocomplete, Button, Card, CardContent, Chip, Table, TableBody, TableCell, TableHead, TableRow, TextField } from '@mui/material';
import { ceoCoverApi } from '../../api/review';
import { apiError } from '../../api/client';
import { formatDate, formatDateTime } from '../../lib/format';
import { todayEat } from '../../lib/dates';
import s from '../apply/apply.module.css';
import { useT } from '../../i18n';
import DateField from '../../components/fields/DateField';
import WrapButton from '../../components/WrapButton';
import ConfirmDialog from '../../components/ConfirmDialog';

const MAX_DAYS = 30;
const DAY = 24 * 3600 * 1000;
const STATUS = { active: ['Active', 'success'], scheduled: ['Scheduled', 'default'], ended: ['Ended', 'default'] };
/** The last day a cover starting on `from` may run to: 30 days, counting both ends. */
const lastDay = (from) => (from ? todayEat(new Date(new Date(`${from}T12:00:00Z`).getTime() + (MAX_DAYS - 1) * DAY)) : '');

export default function CeoCoverPage() {
  const t = useT();
  const [data, setData] = useState(null);
  const [options, setOptions] = useState([]);
  const [q, setQ] = useState('');
  const [delegate, setDelegate] = useState(null);
  const [from, setFrom] = useState(todayEat());
  const [until, setUntil] = useState(todayEat(new Date(Date.now() + 6 * DAY)));
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [lookupError, setLookupError] = useState(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ending, setEnding] = useState(null);

  const load = () => ceoCoverApi.list().then(setData).catch((e) => setError(apiError(e).message));
  useEffect(() => {
    load();
  }, []);
  // Names for the text as typed; an answer for earlier text is dropped.
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => ceoCoverApi.candidates(q).then((o) => { if (current) { setOptions(o); setLookupError(null); } }).catch((err) => { if (current) { setOptions([]); setLookupError(apiError(err).message); } }), 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [q]);

  const tooLong = from && until && until > lastDay(from);
  const shortReason = reason.trim().length < 5;
  const problems = tried
    ? {
        delegate: !delegate ? t('Choose who covers for the CEO.') : null,
        until: (until && from && until < from && t('The end date must be after the start date.')) || (tooLong && t('Up to 30 days. Create a new cover to extend.')) || fieldErrors.until?.[0] || null,
        reason: shortReason ? t('Give the reason for the cover (5 to 300 characters).') : null,
      }
    : { until: tooLong ? t('Up to 30 days. Create a new cover to extend.') : fieldErrors.until?.[0] || null };

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    setError(null);
    setFieldErrors({});
    if (!delegate || shortReason || tooLong || until < from) return;
    setBusy(true);
    try {
      await ceoCoverApi.create({ delegateUserId: delegate.id, from, until, reason: reason.trim() });
      setToast(t('CEO cover set. {name} and the CEO have been notified.', { name: delegate.name }));
      setDelegate(null);
      setReason('');
      setTried(false);
      load();
    } catch (err) {
      const a = apiError(err);
      setError(a.message);
      setFieldErrors(a.details || {});
    }
    setBusy(false);
  };

  const end = async () => {
    const d = ending;
    setEnding(null);
    try {
      setError(null);
      await ceoCoverApi.end(d.id);
      setToast(t('CEO cover ended. {name} and the CEO have been notified.', { name: d.delegate?.name }));
      load();
    } catch (err) {
      setError(apiError(err).message);
    }
  };

  const current = data?.current;
  return (
    <div className="page">
      <div className="pagehead">
        <div>
          <h1>{t('CEO cover')}</h1>
          <p>{t('While the CEO is away, a member of management approves at the CEO stage on his behalf. They do not see payslips or salary details.')}</p>
        </div>
      </div>
      {toast && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setToast(null)}>{toast}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Card sx={{ mb: 2 }} data-testid="current-cover">
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--line-2)' }}><h3>{t('Current cover')}</h3></div>
        <CardContent sx={{ p: 3, display: 'grid', gap: 1 }}>
          {!current && <p className="muted small" style={{ margin: 0 }}>{t('No CEO cover in force. The CEO decides at the CEO stage.')}</p>}
          {current && (
            <>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <b>{current.delegate?.name}{current.delegate?.title ? `, ${current.delegate.title}` : ''}</b>
                <Chip size="small" color="success" label={t('Active')} />
              </div>
              <p className="small" style={{ margin: 0 }}>{t('{from} to {until}', { from: formatDate(current.from), until: formatDate(current.until) })}, {current.reason}</p>
              <p className="xs muted" style={{ margin: 0 }}>{t('Set by {name} on {date}', { name: current.setBy?.name || '—', date: formatDateTime(current.setAt) })}</p>
              <div className="row"><Button size="small" sx={{ color: 'var(--bad)' }} onClick={() => setEnding(current)}>{t('End cover')}</Button></div>
            </>
          )}
          {data?.scheduled?.map((d) => (
            <div key={d.id} className="small">
              {t('Scheduled: {name}, {from} to {until}', { name: d.delegate?.name, from: formatDate(d.from), until: formatDate(d.until) })}{' '}
              <Button size="small" sx={{ color: 'var(--bad)' }} onClick={() => setEnding(d)}>{t('Cancel')}</Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className={s.split}>
        <Card component="form" onSubmit={save} noValidate>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--line-2)' }}><h3>{t('Set CEO cover')}</h3></div>
          <CardContent sx={{ p: 3, display: 'grid', gap: 2 }}>
            {lookupError && <Alert severity="error">{lookupError}</Alert>}
            <Autocomplete
              options={options}
              value={delegate}
              onChange={(_, v) => setDelegate(v)}
              onInputChange={(_, v) => setQ(v)}
              filterOptions={(o) => o}
              getOptionLabel={(o) => `${o.name}, ${o.title || ''} (${o.staffNo})`}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              noOptionsText={t('No member of management found')}
              renderInput={(params) => <TextField {...params} label={t('Covers for the CEO')} required error={!!problems.delegate} helperText={problems.delegate || t('Members of management who may approve as the CEO. Not the CEO or you.')} />}
            />
            <div className={s.grid}>
              <DateField label={t('From')} required value={from} onChange={(e) => setFrom(e.target.value)} inputProps={{ min: todayEat() }} />
              <DateField label={t('Until')} required value={until} onChange={(e) => setUntil(e.target.value)} inputProps={{ min: from, max: lastDay(from) }} error={!!problems.until} helperText={problems.until || t('Up to 30 days.')} />
            </div>
            <TextField label={t('Reason')} required value={reason} onChange={(e) => setReason(e.target.value)} inputProps={{ maxLength: 300 }} error={!!problems.reason} helperText={problems.reason || t('For example, annual leave')} />
            <div className="row"><WrapButton type="submit" variant="contained" disabled={busy}>{t('Set CEO cover')}</WrapButton></div>
          </CardContent>
        </Card>
        <Card>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--line-2)' }}><h3>{t('History')}</h3></div>
          <CardContent sx={{ p: 0, overflowX: 'auto' }}>
            {data && !data.items.length && <p className="muted small" style={{ margin: 24 }}>{t('No CEO cover has been set.')}</p>}
            {data?.items.length > 0 && (
              <Table size="small" data-testid="cover-history">
                <TableHead>
                  <TableRow>
                    <TableCell>{t('Covers for the CEO')}</TableCell>
                    <TableCell>{t('Dates')}</TableCell>
                    <TableCell>{t('Reason')}</TableCell>
                    <TableCell>{t('Set by')}</TableCell>
                    <TableCell>{t('Status')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.items.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>{d.delegate?.name}</TableCell>
                      <TableCell>{t('{from} to {until}', { from: formatDate(d.from), until: formatDate(d.until) })}</TableCell>
                      <TableCell>{d.reason}</TableCell>
                      <TableCell>{d.setBy?.name}</TableCell>
                      <TableCell>
                        <Chip size="small" color={STATUS[d.status][1]} label={t(STATUS[d.status][0])} />
                        {d.endedBy && <div className="xs muted">{t('Ended by {name}', { name: d.endedBy.name })}</div>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
      {ending && (
        <ConfirmDialog
          title={t('End this CEO cover?')}
          body={t('{name} stops approving on behalf of the CEO now. Applications waiting at the CEO stage stay with the CEO.', { name: ending.delegate?.name })}
          action={t('End cover')}
          destructive
          onClose={() => setEnding(null)}
          onConfirm={end}
        />
      )}
    </div>
  );
}

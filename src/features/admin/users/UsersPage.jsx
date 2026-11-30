// "Users and roles" (prototype #/admin/users, FR-46, FR-49). List, search and actions
// ported from Ess-Frontend/src/pages/user/Users.js (fetchUsers, handleCreate,
// handleDeactivate, handleResetPassword); restyled to the prototype table. Adds
// unlock and MFA reset (prompt 3a.2, 3a.3).

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Menu, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TablePagination, TextField, Autocomplete } from '@mui/material';
import { rolesApi, usersApi } from '../../../api/admin';
import { apiError } from '../../../api/client';
import { failureShown, useServerErrors } from '../../../lib/validation';
import { formatDate } from '../../../lib/format';
import UserRolesDialog from './UserRolesDialog';
import { useT } from '../../../i18n';
import ConfirmDialog from '../../../components/ConfirmDialog';

const statusChip = (t) => ({
  active: <Chip size="small" color="success" label={t('Active')} />,
  locked: <Chip size="small" color="error" label={t('Locked')} />,
  deactivated: <Chip size="small" label={t('Inactive')} />,
});

/** A temporary password that meets the policy: 12 characters with lower case, capitals, numbers and a symbol. */
export function generatePassword() {
  const sets = ['abcdefghjkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '#$%&*+?!'];
  const pick = (chars) => chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length];
  const all = sets.join('');
  const out = [...sets.map(pick), ...Array.from({ length: 8 }, () => pick(all))];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join('');
}

/** Staff records without a sign-in, searched by name or staff number (Add user). */
function StaffPicker({ value, onChange, error, helperText }) {
  const t = useT();
  const [input, setInput] = useState('');
  const [options, setOptions] = useState([]);
  useEffect(() => {
    const timer = setTimeout(() => usersApi.candidates(input).then(setOptions).catch(() => setOptions([])), 200);
    return () => clearTimeout(timer);
  }, [input]);
  return (
    <Autocomplete
      options={options}
      value={value}
      onChange={(_, v) => onChange(v)}
      inputValue={input}
      onInputChange={(_, v) => setInput(v)}
      filterOptions={(x) => x}
      isOptionEqualToValue={(a, b) => a.staffNo === b.staffNo}
      getOptionLabel={(o) => `${o.name} (${o.staffNo})`}
      renderOption={(props, o) => (
        <li {...props} key={o.staffNo}>
          <span><b>{o.name}</b> <span className="small muted">{o.staffNo}{o.station ? `, ${o.station}` : ''}</span></span>
        </li>
      )}
      noOptionsText={t('No staff record without a sign-in matches.')}
      renderInput={(params) => <TextField {...params} label={t('Staff member')} required placeholder={t('Search by name or staff number')} error={error} helperText={helperText} />}
    />
  );
}

function TempPasswordDialog({ title, intro, staffNoField, onClose, onSubmit }) {
  const t = useT();
  const [picked, setPicked] = useState(null);
  const staffNo = picked?.staffNo || '';
  const [copied, setCopied] = useState(false);
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  // A field's error shows on the field until it is changed; the summary goes with them.
  const server = useServerErrors(errors, { staffNo, password });
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailure(null);
    try {
      await onSubmit({ staffNo: staffNo.trim().toUpperCase(), password });
    } catch (err) {
      const e2 = apiError(err);
      setErrors(e2.details || {});
      setFailure(e2);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={submit} noValidate>
        <DialogTitle sx={{ fontSize: 22, fontWeight: 700 }}>{title}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2 }}>
          <p className="small muted" style={{ margin: 0 }}>{intro}</p>
          {failureShown(failure, errors, server) && <Alert severity="error">{failure.message}</Alert>}
          {staffNoField && <StaffPicker value={picked} onChange={setPicked} error={!!server('staffNo')} helperText={server('staffNo') || t('Staff records People and Culture have added, without a sign-in yet.')} />}
          <TextField
            label={t('Temporary password')}
            required
            value={password}
            onChange={(e) => { setPassword(e.target.value); setCopied(false); }}
            error={!!server('password')}
            helperText={server('password') || t('At least 8 characters with three of: lower case, capitals, numbers, symbols. Give it to the person directly; they change it at first sign-in.')}
            autoComplete="off"
            inputProps={{ className: 'num' }}
          />
          <div className="row" style={{ gap: 8, marginTop: -8 }}>
            <Button size="small" onClick={() => { setPassword(generatePassword()); setCopied(false); }}>{t('Generate')}</Button>
            <Button size="small" disabled={!password} onClick={() => navigator.clipboard?.writeText(password).then(() => setCopied(true)).catch(() => {})}>{copied ? t('Copied') : t('Copy')}</Button>
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t('Cancel')}</Button>
          <Button type="submit" variant="contained" disabled={busy}>{t('Save')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function UsersPage() {
  const t = useT();
  const [q, setQ] = useState('');
  // ?status=locked (from Home's "accounts locked") opens the list on that status.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const setStatus = (v) => { setSearchParams(v ? { status: v } : {}); setPage(0); };
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [roles, setRoles] = useState([]);
  const [catalogue, setCatalogue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [menu, setMenu] = useState(null);
  const [dialog, setDialog] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      setResult(await usersApi.list({ q: q || undefined, status: status || undefined, page: page + 1, limit }));
      setError(null);
    } catch (err) {
      setError(apiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [q, status, page, limit]);

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 250);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  useEffect(() => {
    Promise.all([rolesApi.list(), rolesApi.catalogue()]).then(([r, c]) => {
      setRoles(r);
      setCatalogue(c);
    });
  }, []);

  const done = (message) => {
    setToast(message);
    setDialog(null);
    setMenu(null);
    fetchUsers();
  };

  const run = async (fn, message) => {
    try {
      await fn();
      done(message);
    } catch (err) {
      setDialog(null);
      setMenu(null);
      setError(apiError(err).message);
    }
  };

  const target = menu?.user;
  // MFA columns and actions only while one-time codes are switched on (the API says so).
  const mfaOn = result.mfaEnabled !== false;

  return (
    <div className="page">
      <div className="pagehead">
        <div>
          <h1>{t('Users and roles')}</h1>
          <p>{t('Give people the roles they need. Every staff member keeps Staff. Conflicting combinations are refused.')}</p>
        </div>
        <Button variant="contained" onClick={() => setDialog({ type: 'create' })}>{t('Add user')}</Button>
      </div>
      {toast && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setToast(null)}>{toast}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 24px', borderBottom: '1px solid var(--line-2)', flexWrap: 'wrap' }}>
          <TextField
            sx={{ maxWidth: 320 }}
            placeholder={t('Search by name, staff number or department')}
            inputProps={{ 'aria-label': t('Search users') }}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
          />
          <div className="row" style={{ gap: 6 }} role="group" aria-label={t('Status')}>
            {[['', 'All'], ['active', 'Active'], ['locked', 'Locked'], ['deactivated', 'Inactive']].map(([v, l]) => (
              <Chip key={l} label={t(l)} clickable color={status === v ? 'primary' : 'default'} variant={status === v ? 'filled' : 'outlined'} onClick={() => setStatus(v)} aria-pressed={status === v} />
            ))}
          </div>
          <span className="small muted" role="status">{loading ? t('Loading…') : t('{n} users', { n: result.total })}</span>
        </div>
        <div className="tablewrap">
          <Table aria-label={t('Users')}>
            <TableHead>
              <TableRow>
                <TableCell>{t('User')}</TableCell>
                <TableCell>{t('Roles')}</TableCell>
                {mfaOn && <TableCell>{t('Sign-in code')}</TableCell>}
                <TableCell>{t('Status')}</TableCell>
                <TableCell>{t('Last sign-in')}</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {result.items.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell>
                    <b>{u.fullName}</b>
                    <div className="xs muted">
                      {u.staffNo}
                      {u.title ? `, ${u.title}` : ''}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="row" style={{ gap: 4 }}>
                      {u.assignments.map((a) => (
                        <span key={a.assignmentId} className="tag">
                          {t(a.name)}
                          {a.endsOn ? ` ${t('until {date}', { date: formatDate(a.endsOn) })}` : ''}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  {mfaOn && (
                    <TableCell>
                      {u.mfa.required ? <Chip size="small" color={u.mfa.enabled ? 'success' : 'warning'} label={u.mfa.enabled ? t('Required, enrolled') : t('Required, not enrolled')} /> : <span className="small muted">{t('Not required')}</span>}
                    </TableCell>
                  )}
                  <TableCell>{statusChip(t)[u.status]}</TableCell>
                  <TableCell className="small">{formatDate(u.lastLoginAt)}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Button size="small" onClick={() => setEditing(u)} disabled={!catalogue}>{t('Edit roles')}</Button>{' '}
                    <Button size="small" aria-haspopup="menu" aria-label={t('More actions for {name}', { name: u.fullName })} onClick={(e) => setMenu({ anchor: e.currentTarget, user: u })}>{t('More')}</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <TablePagination
          component="div"
          count={result.total}
          page={page}
          rowsPerPage={limit}
          rowsPerPageOptions={[10, 25, 50]}
          onPageChange={(_, p) => setPage(p)}
          onRowsPerPageChange={(e) => {
            setLimit(Number(e.target.value));
            setPage(0);
          }}
        />
      </Card>

      <Menu anchorEl={menu?.anchor} open={!!menu} onClose={() => setMenu(null)}>
        {target?.status === 'locked' && <MenuItem onClick={() => setDialog({ type: 'unlock', user: target })}>{t('Unlock account')}</MenuItem>}
        {mfaOn && target?.mfa.enabled && <MenuItem onClick={() => setDialog({ type: 'mfa', user: target })}>{t('Reset sign-in code')}</MenuItem>}
        <MenuItem onClick={() => setDialog({ type: 'password', user: target })}>{t('Issue temporary password')}</MenuItem>
        {target?.status === 'deactivated' ? (
          <MenuItem onClick={() => run(() => usersApi.activate(target.id), t('{name} can sign in again.', { name: target.fullName }))}>{t('Activate')}</MenuItem>
        ) : (
          <MenuItem onClick={() => setDialog({ type: 'deactivate', user: target })}>{t('Deactivate')}</MenuItem>
        )}
      </Menu>

      {editing && catalogue && (
        <UserRolesDialog
          user={editing}
          roles={roles}
          catalogue={catalogue}
          onClose={() => setEditing(null)}
          onSaved={(u) => {
            setEditing(null);
            done(t('Roles saved for {name}', { name: u.fullName }));
          }}
        />
      )}
      {dialog?.type === 'create' && (
        <TempPasswordDialog
          title={t('Add a user')}
          intro={t('Creates a sign-in for a staff member who already has a staff record. They get the Staff role; add others afterwards.')}
          staffNoField
          onClose={() => setDialog(null)}
          onSubmit={async ({ staffNo, password }) => {
            const u = await usersApi.create(staffNo, password);
            done(t('User created for {name}. Give them the temporary password in person.', { name: u.fullName }));
          }}
        />
      )}
      {dialog?.type === 'password' && (
        <TempPasswordDialog
          title={t('Temporary password for {name}', { name: dialog.user.fullName })}
          intro={t('Signs them out everywhere. They must choose a new password at the next sign-in.')}
          onClose={() => setDialog(null)}
          onSubmit={async ({ password }) => {
            await usersApi.resetPassword(dialog.user.id, password);
            done(t('Temporary password set for {name}.', { name: dialog.user.fullName }));
          }}
        />
      )}
      {dialog?.type === 'unlock' && (
        <ConfirmDialog title={t('Unlock account')} body={t('Confirm who {name} is before unlocking. The unlock is recorded in the audit log.', { name: dialog.user.fullName })} action={t('Unlock')} onClose={() => setDialog(null)} onConfirm={() => run(() => usersApi.unlock(dialog.user.id), t('{name} is unlocked.', { name: dialog.user.fullName }))} />
      )}
      {dialog?.type === 'mfa' && (
        <ConfirmDialog title={t('Reset sign-in code')} body={t('{name} will be signed out and must set up their authenticator app again at the next sign-in.', { name: dialog.user.fullName })} action={t('Reset sign-in code')} onClose={() => setDialog(null)} onConfirm={() => run(() => usersApi.resetMfa(dialog.user.id), t('Sign-in code reset for {name}.', { name: dialog.user.fullName }))} />
      )}
      {dialog?.type === 'deactivate' && (
        <ConfirmDialog title={t('Deactivate user')} body={t('{name} is signed out and cannot sign in until reactivated. Their loan records stay.', { name: dialog.user.fullName })} destructive action={t('Deactivate')} onClose={() => setDialog(null)} onConfirm={() => run(() => usersApi.deactivate(dialog.user.id), t('{name} is deactivated.', { name: dialog.user.fullName }))} />
      )}
    </div>
  );
}

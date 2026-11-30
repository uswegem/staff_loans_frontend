// D-117: on a top-up, the unused insurance of the Staff Loans loan being settled is taken off
// the settlement. s is the API's topUpSettlement (apply and review) or the Disbursement
// topUp block: { outstanding, insuranceRefund, settlement, estimate, premium, monthsLeft,
// preSlas, insuranceNote }. For a loan from before Staff Loans the API sends the note, already
// in the reader's language, and no refund is taken off here.

import { Alert } from '@mui/material';
import FactList from './FactList';
import { useT } from '../i18n';
import { formatTzs } from '../lib/format';

export default function TopUpInsurance({ s, showSettlement = true }) {
  const t = useT();
  if (!s) return null;
  if (s.preSlas) {
    return <Alert severity="info" sx={{ mt: 1.5 }} data-testid="topup-insurance-note">{s.insuranceNote}</Alert>;
  }
  const refund = `${formatTzs(s.insuranceRefund || 0)}${s.estimate ? ` (${t('estimate; fixed when you sign')})` : ''}`;
  return (
    <div data-testid="topup-insurance">
      <FactList rows={[
        showSettlement && s.outstanding != null ? [t('Outstanding balance'), formatTzs(s.outstanding)] : null,
        [t('Less unused insurance'), refund],
        showSettlement && s.outstanding != null ? [t('Settlement payable'), formatTzs(s.settlement)] : null,
      ]}
      />
      {s.premium ? <p className="xs muted" style={{ margin: '4px 0 0' }}>{t('{n} of 12 months left on the previous premium of {premium}.', { n: s.monthsLeft ?? 0, premium: formatTzs(s.premium) })}</p> : null}
    </div>
  );
}

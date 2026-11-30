import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TopUpInsurance from './TopUpInsurance';
import DisbursementsPage from '../features/disburse/DisbursementsPage';
import { renderAt } from '../test/render';
import { stubHttp } from '../test/http';
import { facilitySpecs } from '../features/apply/facilitySpecs';

// D-117: one-off insurance; on a top-up, the unused insurance of the Staff Loans loan settled
// is taken off the settlement. A loan from before Staff Loans shows the API's note instead.

const NOTE = 'Unused insurance on the previous loan is not deducted here; the amount will be adjusted to include it when the loan is booked on the core banking system.';
const show = (s) => renderAt('/x', '/x', <TopUpInsurance s={s} />);

describe('unused insurance on a top-up (D-117)', () => {
  it('before signing: the refund is an estimate, with the months left', () => {
    show({ outstanding: null, insuranceRefund: 25000, settlement: 125000, estimate: true, premium: 60000, monthsLeft: 5, preSlas: false, insuranceNote: null });
    expect(screen.getByText('TZS 25,000 (estimate; fixed when you sign)')).toBeInTheDocument();
    expect(screen.getByText('5 of 12 months left on the previous premium of TZS 60,000.')).toBeInTheDocument();
    expect(screen.queryByText('Outstanding balance')).toBeNull();
  });

  it('once fixed, with a confirmed balance: outstanding, less unused insurance, settlement', () => {
    show({ outstanding: 900000, insuranceRefund: 25000, settlement: 875000, estimate: false, premium: 60000, monthsLeft: 5, preSlas: false });
    expect(screen.getByText('TZS 900,000')).toBeInTheDocument();
    expect(screen.getByText('TZS 25,000')).toBeInTheDocument();
    expect(screen.getByText('TZS 875,000')).toBeInTheDocument();
    expect(screen.queryByText(/estimate/)).toBeNull();
  });

  it('a loan from before Staff Loans: the note, no refund', () => {
    show({ outstanding: null, insuranceRefund: 0, settlement: 150000, estimate: false, preSlas: true, insuranceNote: NOTE });
    expect(screen.getByTestId('topup-insurance-note')).toHaveTextContent(NOTE);
    expect(screen.queryByText('Less unused insurance')).toBeNull();
  });

  it('the facility card shows insurance as one-off', () => {
    const rows = facilitySpecs({ maxAmount: 1000000 }, { insuranceBps: 60 });
    expect(rows.find((r) => r.key === 'insurance').value).toBe('0.6% one-off');
  });
});

describe('the Disbursement dialog for a top-up (D-117)', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
  });

  const row = {
    id: 'a1', ref: 'SL-2026-00040', staff: { name: 'Neema Mushi', staffNo: 'LFB0412', station: 'Mwanza Branch' }, product: 'Personal Loan', amount: 1000000, tenor: 12, instalment: 86100,
    processingFee: 5000, insuranceFee: 6000, fees: 11000, repayment: { method: 'payroll' }, approvedAt: '2026-11-30T09:00:00Z', daysWaiting: 0, outsideSla: false, blockedReason: null,
    canConfirm: true, canDownload: true, ownLoan: false, agreementId: 'g1', agreementNumber: 'MKT-2026-00040', booking: null,
  };
  const detail = (topUp) => ({ ...row, agreement: { id: 'g1', number: 'MKT-2026-00040', signedAt: '2026-11-30T08:00:00Z', effectiveAt: '2026-11-30T09:00:00Z' }, creditTo: { bank: 'Letshego Faidika Bank', accountNo: '0150123456' }, topUp, earliestDate: '2026-11-30', today: '2026-11-30' });
  const open = async (topUp) => {
    stubHttp({ 'GET /disbursements': () => [200, { data: { tab: 'ready', counts: { ready: 1, done: 0, outsideSla: 0 }, slaDays: 30, items: [row] } }], 'GET /disbursements/a1': () => [200, { data: detail(topUp) }] });
    renderAt('/disburse', '/disburse', <DisbursementsPage />, { permissions: ['disb.confirm'] });
    await userEvent.click(within((await screen.findByText('SL-2026-00040')).closest('tr')).getByRole('button', { name: /Mark as disbursed/ }));
    return screen.findByRole('dialog');
  };

  it('shows the outstanding balance, the unused insurance, the settlement, the fees and the net to credit', async () => {
    const dialog = await open({ loanRef: 'SL-2025-00007', payslipLine: { label: 'Staff Loan - Personal', amount: 150000 }, outstanding: 900000, insuranceRefund: 25000, settlement: 875000, fees: 11000, net: 114000, preSlas: false, insuranceNote: null });
    expect(within(dialog).getByText('TZS 900,000')).toBeInTheDocument();
    expect(within(dialog).getByText('TZS 25,000')).toBeInTheDocument();
    expect(within(dialog).getByText('TZS 875,000')).toBeInTheDocument();
    expect(within(dialog).getByText('TZS 114,000')).toBeInTheDocument();
  });

  it('a loan from before Staff Loans: no refund, and the note', async () => {
    const dialog = await open({ loanRef: null, payslipLine: { label: 'Staff Loan - Personal', amount: 150000 }, outstanding: null, insuranceRefund: 0, settlement: 150000, fees: 11000, net: 839000, preSlas: true, insuranceNote: NOTE });
    expect(within(dialog).getByTestId('topup-insurance-note')).toHaveTextContent(NOTE);
    expect(within(dialog).getByText('Confirm in core banking')).toBeInTheDocument();
  });
});

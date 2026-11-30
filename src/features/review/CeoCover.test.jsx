import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CeoCoverPage from './CeoCoverPage';
import DelegationPage from './DelegationPage';
import ReviewPage from './ReviewPage';
import { renderAt } from '../../test/render';
import { stubHttp } from '../../test/http';
import { visibleNav } from '../../components/nav';

// D-116: People and Culture set a CEO cover; the CEO sees it read-only and can end it; the
// cover reviews without pay details, with a banner. The API enforces all of it.

const salma = { id: 'u5', staffNo: 'LFB0377', name: 'Salma Hamisi', title: 'Senior Teller' };
const cover = {
  id: 'c1', kind: 'ceo_cover', ceo: { id: 'u2', name: 'Joseph Mwakalinga' }, delegate: salma, from: '2026-12-02', until: '2026-12-12',
  reason: 'Annual leave', setBy: { id: 'u3', name: 'Upendo Massawe' }, setAt: '2026-11-30T08:00:00Z', endedBy: null, endedAt: null, payHidden: true, status: 'active',
};

describe('CEO cover page (D-116)', () => {
  it('is in the People and Culture menu only for delegation.ceoCover', () => {
    const items = (perms) => visibleNav(perms).flatMap((g) => g.items.map((i) => i.to));
    expect(items(['delegation.ceoCover'])).toContain('/ceo-cover');
    expect(items(['review.ceo', 'review.delegate'])).not.toContain('/ceo-cover');
  });

  it('shows the current cover, its history, and ends it after confirming', async () => {
    const calls = stubHttp({
      'GET /delegations/ceo-cover': () => [200, { data: { current: cover, scheduled: [], items: [cover, { ...cover, id: 'c0', status: 'ended', endedBy: { name: 'Halima Mfano' } }] } }],
      'GET /delegations/ceo-cover/candidates': () => [200, { data: [salma] }],
      'POST /delegations/ceo-cover/c1/end': () => [200, { data: { ...cover, status: 'ended' } }],
    });
    renderAt('/ceo-cover', '/ceo-cover', <CeoCoverPage />, { permissions: ['delegation.ceoCover'] });
    const current = await screen.findByTestId('current-cover');
    expect(within(current).getByText('Salma Hamisi, Senior Teller')).toBeInTheDocument();
    expect(within(current).getByText(/Set by Upendo Massawe/)).toBeInTheDocument();
    expect(within(screen.getByTestId('cover-history')).getByText('Ended by Halima Mfano')).toBeInTheDocument();

    await userEvent.click(within(current).getByRole('button', { name: 'End cover' }));
    expect(screen.getByText(/Salma Hamisi stops approving on behalf of the CEO now/)).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'End cover' }));
    await waitFor(() => expect(calls.some((c) => c.key === 'POST /delegations/ceo-cover/c1/end')).toBe(true));
    expect(await screen.findByText('CEO cover ended. Salma Hamisi and the CEO have been notified.')).toBeInTheDocument();
  });

  it('asks for the person and a reason, and sends the cover', async () => {
    const calls = stubHttp({
      'GET /delegations/ceo-cover': () => [200, { data: { current: null, scheduled: [], items: [] } }],
      'GET /delegations/ceo-cover/candidates': () => [200, { data: [salma] }],
      'POST /delegations/ceo-cover': (config) => [201, { data: { ...cover, ...JSON.parse(config.data) } }],
    });
    renderAt('/ceo-cover', '/ceo-cover', <CeoCoverPage />, { permissions: ['delegation.ceoCover'] });
    expect(await screen.findByText('No CEO cover in force. The CEO decides at the CEO stage.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Set CEO cover' }));
    expect(screen.getByText('Choose who covers for the CEO.')).toBeInTheDocument();
    expect(screen.getByText('Give the reason for the cover (5 to 300 characters).')).toBeInTheDocument();
    expect(calls.some((c) => c.key === 'POST /delegations/ceo-cover')).toBe(false);

    await userEvent.click(screen.getByLabelText(/Covers for the CEO/));
    await userEvent.click(await screen.findByText('Salma Hamisi, Senior Teller (LFB0377)'));
    await userEvent.type(screen.getByLabelText(/Reason/), 'Annual leave');
    await userEvent.click(screen.getByRole('button', { name: 'Set CEO cover' }));
    await waitFor(() => expect(calls.some((c) => c.key === 'POST /delegations/ceo-cover')).toBe(true));
    const body = JSON.parse(calls.find((c) => c.key === 'POST /delegations/ceo-cover').config.data);
    expect(body).toMatchObject({ delegateUserId: 'u5', reason: 'Annual leave' });
    expect(await screen.findByText('CEO cover set. Salma Hamisi and the CEO have been notified.')).toBeInTheDocument();
  });

  it("shows the API's refusal (overlap)", async () => {
    stubHttp({
      'GET /delegations/ceo-cover': () => [200, { data: { current: null, scheduled: [], items: [] } }],
      'GET /delegations/ceo-cover/candidates': () => [200, { data: [salma] }],
      'POST /delegations/ceo-cover': () => [409, { code: 'OVERLAP', message: 'There is already a CEO cover or a CEO delegation for those dates. End it first.' }],
    });
    renderAt('/ceo-cover', '/ceo-cover', <CeoCoverPage />, { permissions: ['delegation.ceoCover'] });
    await userEvent.click(await screen.findByLabelText(/Covers for the CEO/));
    await userEvent.click(await screen.findByText('Salma Hamisi, Senior Teller (LFB0377)'));
    await userEvent.type(screen.getByLabelText(/Reason/), 'Annual leave');
    await userEvent.click(screen.getByRole('button', { name: 'Set CEO cover' }));
    expect(await screen.findByText('There is already a CEO cover or a CEO delegation for those dates. End it first.')).toBeInTheDocument();
  });
});

describe("the CEO's Delegations page (D-116)", () => {
  it('shows the cover People and Culture set, read-only, with End cover', async () => {
    const calls = stubHttp({
      'GET /delegations': () => [200, { data: { given: [cover], received: [] } }],
      'GET /delegations/candidates': () => [200, { data: [] }],
      'POST /delegations/c1/end': () => [200, { data: { ...cover, status: 'ended' } }],
    });
    renderAt('/delegation', '/delegation', <DelegationPage />, { permissions: ['review.ceo', 'review.delegate'] });
    const card = await screen.findByTestId('ceo-cover');
    expect(within(card).getByText('CEO cover: Salma Hamisi')).toBeInTheDocument();
    expect(within(card).getByText(/Set by Upendo Massawe\. They approve on your behalf/)).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'End delegation' })).toBeNull();
    await userEvent.click(within(card).getByRole('button', { name: 'End cover' }));
    await waitFor(() => expect(calls.some((c) => c.key === 'POST /delegations/c1/end')).toBe(true));
  });
});

describe('the cover reviewing (D-116)', () => {
  const app = {
    id: 'r9', ref: 'SL-2026-00040', limited: false, status: 'pending_ceo', statusLabel: 'Pending CEO Approval', currentStage: 'ceo', cycle: 1,
    due: { overdue: false, hoursLeft: 5, hoursOverdue: 0, targetHours: 8 },
    route: { key: 'nonmgmt', label: 'Non-management staff', stages: ['credit', 'pc', 'ceo'], stageLabels: ['Credit Underwriting', 'People and Culture', 'CEO'] },
    submittedAt: '2026-11-20T08:00:00Z', product: { name: 'Personal Loan', version: 1, fields: [] }, amount: 4500000, tenor: 36, purpose: 'Furniture', productFields: {},
    topUp: { on: false }, probation: { onProbation: false }, recommended: null, calcAtSubmission: null, checks: [], ruleFlags: [], crb: { outcome: 'Low Risk', reportDate: '2026-11-21' },
    applicant: { fullName: 'Neema Mushi', staffNo: 'LFB0412', title: 'Customer Service Officer', category: 'Non-management', nida: '19890712-14112-00004-21', mobile: '+255713448902', existingLfbLoans: [], runningLoans: [] },
    documents: [], payslip: null, deductions: null, payHidden: true, agreements: [],
    affordability: { instalment: 136900, room: 531850, remaining: 394950, fits: true, maxAmount: 34588000, maxTenor: 60 },
    cover: { until: '2026-12-12', onBehalfOf: 'Joseph Mwakalinga', payHidden: true },
    history: [{ action: 'approve', stage: 'pc', stageLabel: 'People and Culture', at: '2026-11-22T08:00:00Z', by: 'Grace Mollel', onBehalfOf: null, cover: null }],
    panel: { stage: 'ceo', stageLabel: 'CEO', actions: ['approve', 'return', 'reject'], isFinal: true, onBehalfOf: 'Joseph Mwakalinga', returnTargets: [], crbOutcomes: [] },
  };

  it('shows the banner and no payslip or pay figures', async () => {
    stubHttp({ 'GET /review/r9': () => [200, { data: app }] });
    renderAt('/review/r9', '/review/:id', <ReviewPage />, { permissions: ['loan.apply'] });
    expect(await screen.findByTestId('cover-banner')).toHaveTextContent('You are approving on behalf of the CEO until');
    expect(screen.getByTestId('cover-banner')).toHaveTextContent('Pay details are hidden.');
    expect(screen.getByText('Payslip and salary details are not shown to the CEO cover.')).toBeInTheDocument();
    expect(screen.queryByText('Basic Pay read')).toBeNull();
    expect(screen.queryByText('Staff loans declared')).toBeNull();
    expect(screen.getByText('On behalf of Joseph Mwakalinga')).toBeInTheDocument();
  });

  it('names a cover decision in the history', async () => {
    const decided = { ...app, cover: undefined, panel: null, history: [...app.history, { action: 'approve', stage: 'ceo', stageLabel: 'CEO', at: '2026-11-23T08:00:00Z', by: 'Salma Hamisi', onBehalfOf: 'Joseph Mwakalinga', cover: { setBy: 'Upendo Massawe' } }] };
    stubHttp({ 'GET /review/r9': () => [200, { data: decided }] });
    renderAt('/review/r9', '/review/:id', <ReviewPage />, { permissions: ['loan.apply'] });
    expect(await screen.findByText(/Salma Hamisi, on behalf of the CEO \(cover set by Upendo Massawe\)/)).toBeInTheDocument();
  });
});

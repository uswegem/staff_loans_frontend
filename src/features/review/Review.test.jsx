import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReviewPage from './ReviewPage';
import QueuePage from './QueuePage';
import { renderAt } from '../../test/render';
import { stubHttp } from '../../test/http';

const limited = {
  id: 'r1',
  ref: 'SL-2026-00028',
  limited: true,
  status: 'pending_credit',
  statusLabel: 'Pending Credit Review',
  currentStage: 'credit',
  due: { overdue: false, hoursLeft: 6.8, hoursOverdue: 0, targetHours: 8 },
  submittedAt: '2026-10-29T08:00:00Z',
  applicant: { firstName: 'Daniel', lastName: 'Mrema', mobile: '+255 754 067 390', nida: '19801211-10067-00007-27' },
  product: { name: 'Personal Loan' },
  amount: 5000000,
  tenor: 24,
  purpose: 'Roof repairs at Mbweni',
  affordability: { instalment: 236200, room: 812400, remaining: 576200, fits: true, maxAmount: 17200000, maxTenor: 60 },
  crb: null,
  myDecisions: [],
  panel: { stage: 'credit', stageLabel: 'Credit Underwriting', actions: ['return', 'recommend_approval', 'recommend_rejection'], isFinal: false, nextStageLabel: 'Head of HR', needsCrb: true, canRecommend: false, needsHrChecks: false, needsProbationCheck: false, crbOutcomes: ['Low Risk', 'Average Risk', 'High Risk', 'No Record Found'] },
};

// An application at the Head of HR, decided by Credit before D-99: an old outcome and both notes.
const full = {
  id: 'r2',
  ref: 'SL-2026-00031',
  limited: false,
  status: 'pending_hr',
  statusLabel: 'With the Head of People and Culture',
  currentStage: 'hr',
  due: { overdue: false, hoursLeft: 5, hoursOverdue: 0, targetHours: 8 },
  route: { key: 'nonmgmt', label: 'Non-management staff', stages: ['credit', 'hr', 'ceo'], stageLabels: ['Credit Analyst', 'Head of HR', 'CEO'], limitedCredit: false },
  cycle: 1,
  submittedAt: '2026-10-29T08:00:00Z',
  product: { name: 'Personal Loan', version: 1, fields: [] },
  amount: 4500000,
  tenor: 36,
  purpose: 'Furniture',
  productFields: {},
  topUp: { on: false },
  probation: { onProbation: false },
  recommended: null,
  calcAtSubmission: null,
  checks: [],
  ruleFlags: [],
  crb: { outcome: 'Adverse: minor', reportDate: '2026-10-28', fileId: null },
  appraisalNote: 'Stable repayment history.',
  arrearsNote: 'One month in arrears on the 2024 loan, now cleared.',
  hrChecks: null,
  applicant: { fullName: 'Neema Mushi', staffNo: 'LFB0412', title: 'Customer Service Officer', department: 'Branch Network', station: 'Mwanza Branch', category: 'Non-management', employmentType: null, dateJoined: '2019-03-04', retirementDate: '2049-07-12', nida: '19890712-14112-00004-21', mobile: '+255713448902', nextOfKin: null, existingLfbLoans: [], runningLoans: [] },
  documents: [],
  payslip: { fileId: 'f1', originalName: 'payslip.pdf', payDate: '2026-10-25', basic: 1850000, lfbDeductions: 0, lfbLines: [] },
  crbReport: null,
  agreements: [],
  history: [],
  panel: { stage: 'hr', stageLabel: 'Head of HR', actions: ['approve', 'return', 'reject'], isFinal: false, nextStageLabel: 'CEO', needsCrb: false, canRecommend: false, needsHrChecks: true, needsProbationCheck: false, crbOutcomes: ['Low Risk', 'Average Risk', 'High Risk', 'No Record Found'] },
};

describe('review screen', () => {
  it('the Credit Analyst sees identity, the request and affordability, but no pay (D-102)', async () => {
    stubHttp({ 'GET /review/r1': () => [200, { data: limited }] });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    expect(await screen.findByText('Details for the credit bureau check')).toBeInTheDocument();
    // D-99: no explanation card and no "not shared" list; the API still sends identity only.
    expect(screen.queryByText('Identity details for the credit bureau check')).toBeNull();
    expect(screen.queryByText('Not shared with the Credit Analyst')).toBeNull();
    expect(screen.getByText('Daniel')).toBeInTheDocument();
    expect(screen.getByText('Mrema')).toBeInTheDocument();
    expect(screen.queryByText(/route/i)).toBeNull();
    expect(screen.getByText('+255 754 067 390')).toBeInTheDocument();
    expect(screen.getByText('19801211-10067-00007-27')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Recommended amount/)).toBeNull();
    // D-102: product, requested terms, instalment and Room.
    expect(screen.getByText('Loan request')).toBeInTheDocument();
    expect(screen.getByText('Personal Loan')).toBeInTheDocument();
    expect(screen.getByText('TZS 5,000,000')).toBeInTheDocument();
    expect(screen.getByText('24 months')).toBeInTheDocument();
    expect(screen.getByText('Roof repairs at Mbweni')).toBeInTheDocument();
    expect(screen.getByText('Affordability at submission')).toBeInTheDocument();
    expect(screen.getByText('TZS 236,200')).toBeInTheDocument();
    expect(screen.getByText('TZS 812,400')).toBeInTheDocument();
    expect(screen.getByText('Within limit')).toBeInTheDocument();
    // Still no payslip or pay.
    expect(screen.queryByText('Payslip')).toBeNull();
    expect(screen.queryByText(/Basic Pay/)).toBeNull();
    expect(screen.queryByText(/Net Pay/)).toBeNull();
    expect(screen.queryByText('Step-by-step calculation')).toBeNull();
  });

  it('an Auditor sees the application with an affordability summary, without payslip or salary (D-102)', async () => {
    const audited = { ...full, panel: null, payHidden: true, payslip: null, calcAtSubmission: null, deductions: null, affordability: { instalment: 136900, room: 531850, remaining: 394950, fits: true, maxAmount: 34588000, maxTenor: 60 } };
    stubHttp({ 'GET /review/r2': () => [200, { data: audited }] });
    renderAt('/review/r2', '/review/:id', <ReviewPage />, { permissions: ['loan.viewAll'] });
    expect(await screen.findByText('Affordability at submission')).toBeInTheDocument();
    expect(screen.getByText('TZS 531,850')).toBeInTheDocument();
    expect(screen.getByText('Payslip and salary details are not shown to Auditors.')).toBeInTheDocument();
    expect(screen.queryByText('Payslip')).toBeNull();
    expect(screen.queryByText('Basic Pay read')).toBeNull();
    expect(screen.queryByText('Staff loans declared')).toBeNull();
    expect(screen.queryByText('Step-by-step calculation')).toBeNull();
  });

  it('the Credit Analyst can inspect supporting documents without seeing pay details', async () => {
    const withDocuments = {
      ...limited,
      documents: [{
        id: 'file-front', documentCode: 'front', label: 'Vehicle front photograph',
        originalName: 'vehicle-front.jpg', mime: 'image/jpeg', size: 1500,
        uploadedAt: '2026-10-29T08:00:00Z', uploadedBy: 'Daniel Mrema',
      }],
      documentChecklist: [{
        code: 'front', name: 'Vehicle front photograph',
        mandatory: true, minFiles: 1, uploaded: 1,
      }],
    };
    stubHttp({ 'GET /review/r1': () => [200, { data: withDocuments }] });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    expect(await screen.findByText('vehicle-front.jpg')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preview' })).toBeInTheDocument();
    expect(screen.getByText('Vehicle front photograph', { selector: 'td' })).toBeInTheDocument();
    expect(screen.queryByText('Payslip')).toBeNull();
    expect(screen.queryByText(/Basic Pay/)).toBeNull();
  });

  it('Credit Underwriting sees exactly three choices; a recommendation needs the bureau outcome and a report (D-113)', async () => {
    const calls = stubHttp({
      'GET /review/r1': () => [200, { data: limited }],
      'POST /review/r1/decision': () => [200, { data: { outcome: 'moved', application: limited } }],
      'POST /review/r1/crb-report': () => [201, { data: { id: 'c9', originalName: 'creditinfo.pdf' } }],
    });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    await screen.findByText('Your decision');
    const radios = within(screen.getByRole('radiogroup', { name: 'Decision' })).getAllByRole('radio');
    expect(radios.map((r) => r.closest('label').querySelector('b').textContent)).toEqual(['Return to applicant', 'Recommend approval', 'Recommend rejection']);
    expect(screen.queryByRole('radio', { name: /^Approve/ })).toBeNull();
    expect(screen.queryByRole('radio', { name: /^Reject/ })).toBeNull();
    await userEvent.click(screen.getByRole('radio', { name: /Return to applicant/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Return to Daniel' }));
    expect(screen.getByText('Add a comment so the applicant knows what to do.')).toHaveAttribute('role', 'alert');
    await userEvent.click(screen.getByRole('radio', { name: /^Recommend approval/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Recommend approval and send to Head of HR' }));
    expect(screen.getByText('Record the credit bureau outcome before making a recommendation.')).toHaveAttribute('role', 'alert');
    await userEvent.click(screen.getByRole('combobox', { name: /Outcome/ }));
    await userEvent.click(within(screen.getByRole('listbox')).getByText('Low Risk'));
    await userEvent.click(screen.getByRole('button', { name: 'Recommend approval and send to Head of HR' }));
    expect(screen.getByText('Attach at least one credit bureau report before making a recommendation.')).toHaveAttribute('role', 'alert');
    await userEvent.upload(screen.getByLabelText('Choose bureau report'), new File(['%PDF-1.4'], 'creditinfo.pdf', { type: 'application/pdf' }));
    expect(await screen.findByText('creditinfo.pdf')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Recommend approval and send to Head of HR' }));
    expect(await screen.findByText('Elsewhere')).toBeInTheDocument();
    const body = JSON.parse(calls.find((c) => c.key === 'POST /review/r1/decision').config.data);
    expect(body).toMatchObject({ action: 'recommend_approval', crb: { outcome: 'Low Risk' } });
  });

  it('recommending rejection needs a reason of at least 10 characters (D-113)', async () => {
    const calls = stubHttp({
      'GET /review/r1': () => [200, { data: { ...limited, crbReports: [{ id: 'c1', originalName: 'creditinfo.pdf', uploadedBy: 'Juma Kassim', uploadedById: 'u-juma' }] } }],
      'POST /review/r1/decision': () => [200, { data: { outcome: 'moved', application: limited } }],
    });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    await userEvent.click(await screen.findByRole('combobox', { name: /Outcome/ }));
    await userEvent.click(within(screen.getByRole('listbox')).getByText('High Risk'));
    await userEvent.click(screen.getByRole('radio', { name: /^Recommend rejection/ }));
    expect(screen.getByLabelText(/Reason for recommending rejection/)).toBeRequired();
    await userEvent.type(screen.getByLabelText(/Reason for recommending rejection/), 'Defaults');
    await userEvent.click(screen.getByRole('button', { name: 'Recommend rejection and send to Head of HR' }));
    expect(screen.getByText('Give the reason for recommending rejection.')).toHaveAttribute('role', 'alert');
    await userEvent.type(screen.getByLabelText(/Reason for recommending rejection/), ' on two other loans.');
    await userEvent.click(screen.getByRole('button', { name: 'Recommend rejection and send to Head of HR' }));
    await screen.findByText('Elsewhere');
    const body = JSON.parse(calls.find((c) => c.key === 'POST /review/r1/decision').config.data);
    expect(body).toMatchObject({ action: 'recommend_rejection', comment: 'Defaults on two other loans.', crb: { outcome: 'High Risk' } });
  });

  it('a deciding stage sees the recommendation; approving against it needs a reason (D-113)', async () => {
    const rec = { outcome: 'reject', reason: 'Bureau shows recent defaults.', crbOutcome: 'High Risk', by: 'Juma Kassim', onBehalfOf: null, at: '2026-10-30T09:00:00Z' };
    const calls = stubHttp({
      'GET /review/r2': () => [200, { data: { ...full, creditRecommendation: rec } }],
      'POST /review/r2/decision': () => [200, { data: { outcome: 'moved', application: full } }],
    });
    renderAt('/review/r2', '/review/:id', <ReviewPage />, { permissions: ['review.hr'] });
    const box = await screen.findByRole('note', { name: 'Credit recommendation' });
    expect(within(box).getByText('Credit recommends: Reject')).toBeInTheDocument();
    expect(within(box).getByText('Bureau shows recent defaults.')).toBeInTheDocument();
    expect(within(box).getByText(/Juma Kassim/)).toBeInTheDocument();
    expect(within(box).getByText('High Risk')).toBeInTheDocument();
    for (const name of ['Employment is active', 'Category is Non-management', /Basic Pay of/]) {
      // eslint-disable-next-line no-await-in-loop
      await userEvent.click(screen.getByRole('checkbox', { name }));
    }
    await userEvent.click(screen.getByRole('radio', { name: /^Approve/ }));
    const reason = screen.getByLabelText(/Reason for approving against Credit's recommendation/);
    expect(reason).toBeRequired();
    await userEvent.click(screen.getByRole('button', { name: 'Approve and send to CEO' }));
    expect(screen.getByText("Give the reason for approving against Credit's recommendation.")).toHaveAttribute('role', 'alert');
    await userEvent.type(reason, 'Defaults were settled; letters attached.');
    await userEvent.click(screen.getByRole('button', { name: 'Approve and send to CEO' }));
    await waitFor(() => expect(calls.some((c) => c.key === 'POST /review/r2/decision')).toBe(true));
    const body = JSON.parse(calls.find((c) => c.key === 'POST /review/r2/decision').config.data);
    expect(body).toMatchObject({ action: 'approve', comment: 'Defaults were settled; letters attached.' });
  });

  it('following the recommendation needs no extra reason; the history marks a decision against it (D-113)', async () => {
    const rec = { outcome: 'approve', reason: null, crbOutcome: 'Low Risk', by: 'Juma Kassim', onBehalfOf: null, at: '2026-10-30T09:00:00Z' };
    stubHttp({ 'GET /review/r2': () => [200, { data: { ...full, creditRecommendation: rec, history: [...(full.history || []), { action: 'reject', stage: 'pc', stageLabel: 'People and Culture', againstRecommendation: true, by: 'Grace Mollel', at: '2026-10-31T09:00:00Z', comment: 'Probation not complete.' }] } }] });
    renderAt('/review/r2', '/review/:id', <ReviewPage />, { permissions: ['review.hr'] });
    expect(await screen.findByText('Credit recommends: Approve')).toBeInTheDocument();
    expect(screen.getByText("Against Credit's recommendation")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /^Approve/ }));
    expect(screen.getByLabelText(/^Comment/)).not.toBeRequired();
    await userEvent.click(screen.getByRole('radio', { name: /^Reject/ }));
    expect(screen.getByLabelText(/Reason for rejecting against Credit's recommendation/)).toBeRequired();
  });

  it('a decision message follows the choices: it goes once what it asks for is done (reactive)', async () => {
    stubHttp({ 'GET /review/r1': () => [200, { data: limited }] });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    await screen.findByText('Your decision');
    await userEvent.click(screen.getByRole('radio', { name: /Return to applicant/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Return to Daniel' }));
    expect(screen.getByText('Add a comment so the applicant knows what to do.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Comment/), 'Attach a newer payslip.');
    expect(screen.queryByText('Add a comment so the applicant knows what to do.')).toBeNull();
    // A different choice brings up its own requirement straight away.
    await userEvent.click(screen.getByRole('radio', { name: /^Recommend approval/ }));
    expect(screen.getByText('Record the credit bureau outcome before making a recommendation.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: /Outcome/ }));
    await userEvent.click(within(screen.getByRole('listbox')).getByText('Low Risk'));
    expect(screen.queryByText('Record the credit bureau outcome before making a recommendation.')).toBeNull();
  });

  it('offers exactly the four outcomes and no appraisal or arrears note, and sends neither (D-99)', async () => {
    const calls = stubHttp({
      'GET /review/r1': () => [200, { data: { ...limited, crb: { outcome: 'Clear', reportDate: '2026-10-20' }, crbReports: [{ id: 'c1', originalName: 'creditinfo.pdf', uploadedBy: 'Juma Kassim', uploadedById: 'u-juma' }] } }],
      'POST /review/r1/decision': () => [200, { data: { outcome: 'moved', application: limited } }],
    });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    await screen.findByText('Your decision');
    expect(screen.queryByLabelText(/Appraisal note/)).toBeNull();
    expect(screen.queryByLabelText(/Arrears/)).toBeNull();
    expect(screen.getByText('Bureau reports (at least one)')).toBeInTheDocument();
    expect(screen.getByText('creditinfo.pdf')).toBeInTheDocument();
    expect(screen.getByLabelText(/Report date/)).toBeInTheDocument();
    // An outcome recorded before D-99 is not offered again.
    expect(screen.getByRole('combobox', { name: /Outcome/ })).not.toHaveTextContent('Clear');
    await userEvent.click(screen.getByRole('combobox', { name: /Outcome/ }));
    expect(within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent)).toEqual(['Low Risk', 'Average Risk', 'High Risk', 'No Record Found']);
    await userEvent.click(within(screen.getByRole('listbox')).getByText('High Risk'));
    await userEvent.click(screen.getByRole('radio', { name: /^Recommend approval/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Recommend approval and send to Head of HR' }));
    await screen.findByText('Elsewhere');
    const body = JSON.parse(calls.find((c) => c.key === 'POST /review/r1/decision').config.data);
    expect(body.crb.outcome).toBe('High Risk');
    expect(body).not.toHaveProperty('appraisalNote');
    expect(body).not.toHaveProperty('arrearsNote');
  });

  it('a later approver still sees an outcome and notes recorded before D-99, and confirms Basic Pay from the payslip (D-100)', async () => {
    stubHttp({ 'GET /review/r2': () => [200, { data: full }] });
    renderAt('/review/r2', '/review/:id', <ReviewPage />, { permissions: ['review.hr'] });
    expect(await screen.findByText('Adverse: minor, 28 Oct 2026')).toBeInTheDocument();
    expect(screen.getByText('Stable repayment history.')).toBeInTheDocument();
    expect(screen.getByText('One month in arrears on the 2024 loan, now cleared.')).toBeInTheDocument();
    expect(screen.getByLabelText('Basic Pay of TZS 1,850,000 confirmed from the attached payslip')).toBeInTheDocument();
    expect(screen.getByLabelText('Employment is active')).toBeInTheDocument();
    expect(screen.queryByText(/staff record:/)).toBeNull();
  });

  it('shows reviewers the Room steps and each payslip line with its matched product (D-101)', async () => {
    const calcAtSubmission = {
      payslip: { basic: 1850000, pension: 185000, taxable: 1665000, tax: 327500, totalDeductions: 512500, net: 1337500 },
      combined: { basis: 'payslip', cap: 668750, payslipDeductions: 170000, slasNotOnPayslip: 0, topUp: true, available: 498750, newInstalment: 136900, remaining: 361850 },
      rates: { interestBps: 600, affordabilityBps: 5000, pensionBps: 1000 },
      instalment: 136900,
      maxInstalment: 498750,
      pass: true,
      maxTenor: 60,
      maxAmount: 25000000,
    };
    const deductions = {
      lines: [
        { label: 'Staff Loan - Personal', amount: 150000, productId: 'pl', product: 'Personal Loan' },
        { label: 'Staff Loan', amount: 170000, productId: null, product: null },
      ],
      topUpLine: 0,
      slas: [],
    };
    stubHttp({ 'GET /review/r2': () => [200, { data: { ...full, calcAtSubmission, deductions, topUp: { on: true, payslipLine: { label: 'Staff Loan - Personal', amount: 150000 } } } }] });
    renderAt('/review/r2', '/review/:id', <ReviewPage />, { permissions: ['review.hr'] });
    expect(await screen.findByText('Less payslip deductions other than the product being topped up')).toBeInTheDocument();
    expect(screen.getByText('Less loans in this system not yet on the payslip')).toBeInTheDocument();
    expect(screen.getByText('Available each month: the instalment the applicant can afford')).toBeInTheDocument();
    expect(screen.getByText('(being topped up, not counted)')).toBeInTheDocument();
    expect(screen.getByText('(matches no product: counted, check with Payroll)')).toBeInTheDocument();
    expect(screen.getByText('Staff Loan - Personal, TZS 150,000 a month')).toBeInTheDocument();
  });

  it('explains when the reviewer is the applicant', async () => {
    stubHttp({ 'GET /review/r1': () => [403, { code: 'SELF_REVIEW', message: 'You cannot review your own application.' }] });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.ceo'] });
    expect(await screen.findByText('This is your own application')).toBeInTheDocument();
  });
});

describe('reopening an application that has moved on (D-113 fix)', () => {
  it('Credit Underwriting sees where it is now and its own recommendation, without crashing (no route, no panel)', async () => {
    const moved = { ...limited, status: 'pending_pc', statusLabel: 'With People and Culture', currentStage: 'pc', currentStageLabel: 'People and Culture', panel: null, myDecisions: [{ action: 'recommend_rejection', stage: 'credit', comment: 'Bureau shows recent defaults.', at: '2026-11-26T09:00:00Z' }], creditRecommendation: { outcome: 'reject', reason: 'Bureau shows recent defaults.', crbOutcome: 'High Risk', by: 'Juma Kassim', onBehalfOf: null, at: '2026-11-26T09:00:00Z' } };
    delete moved.route;
    stubHttp({ 'GET /review/r1': () => [200, { data: moved }] });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    expect(await screen.findByText('It is now with People and Culture.')).toBeInTheDocument();
    expect(screen.getByText(/^You recommended rejection on /)).toBeInTheDocument();
    expect(screen.getByText('Credit recommends: Reject')).toBeInTheDocument();
    expect(screen.queryByText('Your decision')).toBeNull();
  });

  it('a full view with no panel names the current stage from the API', async () => {
    const elsewhere = { ...full, panel: null, currentStage: 'ceo', currentStageLabel: 'CEO', route: undefined };
    stubHttp({ 'GET /review/r2': () => [200, { data: elsewhere }] });
    renderAt('/review/r2', '/review/:id', <ReviewPage />, { permissions: ['review.hr'] });
    expect(await screen.findByText('With CEO')).toBeInTheDocument();
    expect(screen.getByText('This application is not in your queue.')).toBeInTheDocument();
  });
});

describe('review queue', () => {
  it("the Credit Analyst's rows show the product and requested terms (D-102)", async () => {
    stubHttp({
      'GET /queue': () => [
        200,
        {
          data: {
            tab: 'waiting',
            counts: { waiting: 2, overdue: 1 },
            covering: [],
            items: [
              { id: 'r1', ref: 'SL-2026-00028', limited: true, stageLabel: 'Credit Analyst', applicant: { firstName: 'Daniel', lastName: 'Mrema' }, product: 'Personal Loan', amount: 5000000, tenor: 24, due: { overdue: false, hoursLeft: 6.8 } },
              { id: 'r2', ref: 'SL-2026-00030', limited: false, stageLabel: 'Credit Analyst', route: { key: 'nonmgmt', label: 'Non-management staff' }, applicant: { fullName: 'Salma Hamisi', title: 'Senior Teller', category: 'Non-management' }, product: 'Salary Advance', amount: 600000, tenor: 3, due: { overdue: true, hoursOverdue: 1.5 } },
            ],
          },
        },
      ],
    });
    renderAt('/queue', '/queue', <QueuePage />, { permissions: ['review.credit'] });
    const limitedRow = (await screen.findByText('SL-2026-00028')).closest('tr');
    expect(within(limitedRow).getByText('Limited details')).toBeInTheDocument();
    expect(within(limitedRow).getByText('Personal Loan')).toBeInTheDocument();
    expect(within(limitedRow).getByText('5,000,000')).toBeInTheDocument();
    expect(within(limitedRow).getByText('24 months')).toBeInTheDocument();
    // The short rows are explained once, and the Stage column (always your own stage) is gone.
    expect(screen.getByText('Limited details: management applicant; you see name, mobile and NIDA only.')).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Stage' })).toBeNull();
    const row = screen.getByText('SL-2026-00030').closest('tr');
    expect(within(row).getByText('600,000')).toBeInTheDocument();
    expect(within(row).getByText('Overdue by 1 h 30 min')).toBeInTheDocument();
  });
});

describe('review flow and reviewer wording', () => {
  it('after a decision, the next application waiting opens with what was done', async () => {
    stubHttp({
      'GET /review/r1': () => [200, { data: { ...limited, crbReports: [{ id: 'c1', originalName: 'creditinfo.pdf', uploadedBy: 'Juma Kassim', uploadedById: 'u-juma' }] } }],
      'GET /review/r9': () => [200, { data: { ...limited, id: 'r9', ref: 'SL-2026-00041' } }],
      'POST /review/r1/decision': () => [200, { data: { outcome: 'moved', application: limited } }],
      'GET /queue': () => [200, { data: { counts: { waiting: 2, overdue: 0 }, items: [{ id: 'r1' }, { id: 'r9' }] } }],
    });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    await userEvent.click(await screen.findByRole('combobox', { name: /Outcome/ }));
    await userEvent.click(within(screen.getByRole('listbox')).getByText('Low Risk'));
    await userEvent.click(screen.getByRole('radio', { name: /^Recommend approval/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Recommend approval and send to Head of HR' }));
    expect(await screen.findByText(/SL-2026-00028: recommendation recorded and sent to the next stage\. This is the next application waiting for you\./)).toBeInTheDocument();
    expect((await screen.findAllByText(/SL-2026-00041/)).length).toBeGreaterThan(0);
  });

  it('before a choice the button says to choose', async () => {
    stubHttp({ 'GET /review/r1': () => [200, { data: limited }] });
    renderAt('/review/r1', '/review/:id', <ReviewPage />, { permissions: ['review.credit'] });
    expect(await screen.findByRole('button', { name: 'Choose a decision' })).toBeInTheDocument();
  });

  it("speaks about the applicant, keeps applicant details one click away, and leaves out an empty documents card", async () => {
    const calcAtSubmission = { payslip: { basic: 1850000, pension: 185000, taxable: 1665000, tax: 327500, totalDeductions: 512500, net: 1337500 }, combined: { basis: 'payslip', cap: 668750, payslipDeductions: 0, slasNotOnPayslip: 0, topUp: false, available: 668750, newInstalment: 136900, remaining: 531850 }, rates: { interestBps: 600, affordabilityBps: 5000, pensionBps: 1000 }, instalment: 136900, maxInstalment: 668750, headroom: 531850, pass: true, maxTenor: 60, maxAmount: 25000000 };
    stubHttp({ 'GET /review/r2': () => [200, { data: { ...full, calcAtSubmission, documents: [], documentChecklist: [], crbReport: null } }] });
    renderAt('/review/r2', '/review/:id', <ReviewPage />, { permissions: ['review.hr'] });
    expect(await screen.findByText(/below the applicant's limit/)).toBeInTheDocument();
    expect(screen.queryByText(/below your limit/)).toBeNull();
    expect(screen.queryByText('Staff loans in this system')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(screen.getByText('Staff loans in this system')).toBeInTheDocument();
    expect(screen.getByText('+255 713 448 902')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Documents' })).toBeNull();
  });

  it('a return goes to the stage just before by default, or to any stage passed or the applicant (D-106)', async () => {
    const atCeo = { ...full, panel: { ...full.panel, stage: 'ceo', needsCrb: false, needsHrChecks: false, isFinal: true, returnTargets: [{ key: 'pc', label: 'People and Culture' }, { key: 'credit', label: 'Credit Analyst' }, { key: 'applicant', label: 'Applicant (for correction)' }] } };
    const calls = stubHttp({
      'GET /review/r2': () => [200, { data: atCeo }],
      'POST /review/r2/decision': () => [200, { data: { outcome: 'returned_to_stage' } }],
      'GET /queue': () => [200, { data: { counts: { waiting: 0, overdue: 0 }, items: [] } }],
    });
    renderAt('/review/r2', '/review/:id', <ReviewPage />, { permissions: ['review.ceo'] });
    await screen.findByText('Your decision');
    await userEvent.click(screen.getByRole('radio', { name: /^Return/ }));
    expect(screen.getByRole('combobox', { name: /Return to/ })).toHaveTextContent('People and Culture');
    await userEvent.click(screen.getByRole('combobox', { name: /Return to/ }));
    expect(within(screen.getByRole('listbox')).getAllByRole('option').map((o) => o.textContent)).toEqual(['People and Culture', 'Credit Analyst', 'Applicant (for correction)']);
    await userEvent.click(within(screen.getByRole('listbox')).getByText('Credit Analyst'));
    await userEvent.type(screen.getByLabelText(/Comment/), 'Attach the second bureau report.');
    await userEvent.click(screen.getByRole('button', { name: 'Return to Credit Analyst' }));
    await screen.findByText('Elsewhere');
    const body = JSON.parse(calls.find((c) => c.key === 'POST /review/r2/decision').config.data);
    expect(body).toMatchObject({ action: 'return', returnTo: 'credit', comment: 'Attach the second bureau report.' });
  });
});

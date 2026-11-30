// Application statuses (BRD 7.4) with prototype tones. Labels match the API and are
// shown in the chosen language (D-94).

import { translate } from '../i18n';

export const STATUS = {
  draft: ['Draft', 'default'],
  pending_credit: ['With Credit Underwriting', 'info'], // D-113
  pending_pcm: ['With the People and Culture Manager', 'info'],
  pending_hr: ['With the Head of People and Culture', 'info'],
  // D-103: the P&C Manager or the Head of P&C decides.
  pending_pc: ['With People and Culture', 'info'],
  pending_ceo: ['With the CEO', 'info'],
  returned: ['Sent back for changes', 'warning'],
  rejected: ['Rejected', 'error'],
  pending_reaccept: ['Approved: accept the new terms', 'warning'],
  declined: ['Declined by the applicant', 'error'],
  pending_booking: ['Waiting for disbursement', 'info'],
  pending_disbursement: ['Waiting for disbursement', 'info'],
  disbursed: ['Disbursed', 'success'],
  withdrawn: ['Withdrawn', 'default'],
};

export const OPEN = ['draft', 'pending_credit', 'pending_pcm', 'pending_hr', 'pending_pc', 'pending_ceo', 'returned', 'pending_reaccept', 'pending_booking', 'pending_disbursement'];

/** The label for a status key in the chosen language; the API's own label is the fallback. */
export const statusLabel = (s, fallback) => translate(STATUS[s]?.[0] || fallback || s);

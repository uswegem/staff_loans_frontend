# Changelog





## Unreleased – tracker's last step

- The last step of the loan tracker reads "Disbursement" while the loan waits to be paid out, with "Waiting" under it, and "Disbursed" / "Done" only once the loan is disbursed. It no longer reads "Disbursed" next to the "Waiting for disbursement" status.
- Swahili:
  - "Disbursement" is "Malipo ya mkopo".
  - "Disbursed" is "Umelipwa". This also changes the status chip and the Disbursement tab.
## Unreleased – plainer wording

Text only: no status, code or data changes, so applications in progress are unaffected.

- Statuses read as sentences: "With Credit Underwriting", "With People and Culture", "With the CEO", "Sent back for changes", "Approved: accept the new terms", "Waiting for disbursement", "Declined by the applicant".
- No internal terms on screen:
  - "Room" is now "Available each month".
  - "OPS" in sentences is now "Operations", or "paid out" for applicants.
  - "P&C" is written in full.
  - "Head of HR" is now "Head of People and Culture".
  - "MFA" is now "Sign-in code".
  - The loan's "journey" is no longer mentioned.
- Plain confirmations: "Application sent", "Decision saved", "Product approved. Taking you back to Products and pricing…".
- Shorter route, management and signing texts; the decision panel's final-approval lines no longer repeat the disbursement teams.
- Facility cards in sentence case ("Maximum amount", "Term (months)", "Reducing balance"); insurance "0.6% once".
- "For example" instead of "e.g."; the template help no longer mentions `{{schedule}}`, which agreements no longer use.
- Swahili:
  - "Mkurugenzi Mtendaji" throughout for the CEO.
  - "Uendeshaji" for Operations.
  - Unused prototype notes removed from the catalogue.
## Unreleased – one-off insurance; unused insurance on a top-up (D-117)

- Insurance is one premium, a percentage of the loan amount, covering 12 months from disbursement. Labels: "Insurance (one-off, % of loan amount, 12 months' cover)" on Products and pricing; "0.6% one-off" on the facility cards; "Insurance (0.6% once, 12 months' cover)" in the calculator. The calculator copy is regenerated from the API's (`npm run calc:sync`).
- Top-up of a Staff Loans loan: the apply summary shows the unused insurance taken off the settlement, "estimate; fixed when you sign", with the months left; reviewers see the fixed figure.
- Top-up of a loan from before Staff Loans: the API's note (English or Swahili) instead of a refund.
- Disbursement dialog for a top-up: outstanding balance (or "Confirm in core banking"), less unused insurance, settlement payable, fees deducted, net amount to credit, and the note where it applies.
- English and Swahili for every new text.
## Unreleased – CEO cover (D-116)

- New page People and Culture → **CEO cover** (`/ceo-cover`, `delegation.ceoCover`): the current cover (delegate, dates, reason, who set it, End cover with a confirmation), scheduled covers, a **Set CEO cover** form (search among the members of management the API allows, from and until with the 30-day limit, required reason) and the history of the last 50 covers.
- The CEO's Delegations page shows a cover People and Culture set, read-only, with **End cover**; a delegate sees "CEO cover for <CEO>, pay details hidden".
- A cover reviewing sees the banner "You are approving on behalf of the CEO until <date>. Pay details are hidden." and no payslip or pay figures (the API leaves them out). The history reads "<name>, on behalf of the CEO (cover set by <officer>)".
- English and Swahili for every new text.
## Unreleased – long button labels wrap

- The decision button ("Recommend approval and send to People and Culture", longer in Swahili) and other long action buttons (Mark as disbursed, accept or decline revised terms, Save delegation, the apply wizard's continue and sign buttons) wrap inside the button instead of spilling out. The decision panel's footer keeps its full height. Other buttons stay on one line.

## Unreleased – uploaded dates of birth need no verification (D-114)

- Staff upload: dates of birth in the file are stored as verified straight away; the screen says so and the result reports how many were set. Dates entered in a profile or on one staff record still go to Date of birth checks.

## Unreleased – Credit Underwriting (D-113)

- The credit stage is "Credit Underwriting" ("Tathmini ya Mikopo"); the status reads "Pending Credit Underwriting". The Credit Analyst, the Credit Manager (new role) and the Head of Credit each see it in the Review queue and decide there, with the identity-only view.
- "Credit Analyst sees" on the profile and workflow screens now reads "Credit Underwriting sees".
- Credit Underwriting recommends, People and Culture or the CEO decides: at the credit stage the choices are "Return to applicant", "Recommend approval" and "Recommend rejection" (reason of 10 to 1000 characters). The deciding stages see "Credit recommends: Approve/Reject" with who, when, the reason and the bureau result; approving or rejecting against it asks for a reason (at least 10 characters). The history marks decisions against the recommendation; the applicant sees only "Reviewed by Credit Underwriting". Swahili for every new string.

## Unreleased – one Disbursement queue (D-112)

- After final approval a loan goes to one queue, "Disbursement" ("Malipo ya Mkopo"), with two tabs: Ready to disburse and Disbursed. The booking tab, form and home-page line are gone; the loan route has no Booked step. Open to `disb.confirm` (OPS, Head of People and Culture, P&C Manager).
- Review and workflow screens say "then Disbursement (People and Culture or OPS)".
- Agreement and Loan summary downloads on every row of both tabs and in the dialogs; icons with labels on a phone; not shown on the person's own loan.
- "Mark as disbursed" replaces "Confirm disbursement": the comment is required (5 to 1000 characters) and no longer filled in; the date cannot be before final approval; a booking recorded before D-112 is shown read-only. The Disbursed tab and record show date, reference, comment and who marked it.

## Unreleased – payslip at most 30 days old

- The payslip hint and the workflow settings follow the 30-day limit: the settings field allows at most 30 days and says it is the policy maximum (D-111).
## Unreleased – sign-out fix

- Sign-out now really ends the session: the request body was the JSON `null`, which the API refused (400), so the session kept running and reloading the page signed the person back in. The body is now `{}`; a server error is retried once; if sign-out still fails the person stays signed in and is told so, instead of seeing the sign-in page while the session runs on.
## Unreleased – the agreement as a numbered contract (needs the API change D-110)

- The agreement on screen matches the PDF: LFB letterhead, section and clause numbers in their own column, lettered sub-clauses, the Loan Details as a table; no repayment schedule in new agreements (earlier ones keep theirs). The signed agreement page shows the blocks as signed.
- Operations and Credit get "Download repayment schedule" for approved and disbursed loans (review page, final approval queue); the applicant does not.
- Settings: a System Administrator can replace the agreement logo or go back to the default.
- Final approval queue: a slow answer for an earlier tab no longer switches the tab back.
## Unreleased – December 2026 release (needs the API release first)

- Review: the Credit Analyst attaches several bureau report files, sees and removes their own before deciding; approving needs at least one. Later reviewers see every file (D-105).
- Review: a return goes to the applicant or to any earlier stage passed in this cycle, the stage just before proposed first; history shows "Returned by X to Y" and marks cancelled approvals (D-106).
- Final approval queue (was Disbursements): People and Culture book each loan (loan account number, booking date, note), then OPS disburse it. Both see every step and act on their own; the loan route and statuses show Booked / Pending Booking (D-107).
- Signing: the data protection notice with its own unticked box; signing waits for it (D-108).
- One language at a time: the agreement, its statements and the acceptance line are shown in the agreement's language only, with the API's one-line note when the Swahili agreement is not yet approved; products choose a Swahili agreement; a CI check fails when interface text lacks Swahili (D-109).
## Unreleased – UAT readiness (7 Nov 2026)

- Every password field (sign-in, change password, signing an application, accepting revised terms) has an eye button to show or hide what was typed. Hidden by default, each field on its own, the value is kept, keyboard-accessible with a "Show password" / "Hide password" label.
- New browser icon from the Letshego mark: favicon.ico (16, 32, 48), PNG icons, Apple touch icon, a web app manifest with 192 and 512 icons, and the theme colour. The wide wordmark is no longer used as the tab icon.

## 0.14.0 – Room from the payslip (4 Nov 2026)

- The calculator works out Room: the combined limit, less the staff loan deductions on the payslip (for a top-up, those other than the line topped up), less the Staff Loans loans not yet on the payslip. It shows each payslip line with the product it matched, and the Staff Loans loans counted. Calculations saved before still show "Your other loans in Staff Loans" as they were (D-101).
- Top-up no longer asks for a loan recorded in Staff Loans: it tops up the product's deduction on the payslip, and asks which line when the payslip shows more than one. Review and disbursement name the payslip line, and the Staff Loans loan when there is one (D-101).
- Products have a "Payslip deduction label", required when top-ups are allowed (D-101).

## 0.13.0 – Credit review, staff details and staff upload (4 Nov 2026)

- Credit Analyst review: the explanation card and the "Not shared with the Credit Analyst" card are gone; Outcome offers Low Risk, Average Risk, High Risk and No Record Found; no appraisal or arrears note. Later approvers still see an outcome and notes recorded before (D-99).
- Staff details: the Salary card and its dialog are gone; a read-only "Worked out" card shows the probation end (date joined + probation months) and the retirement date (verified date of birth + retirement age, or that it is not available). The staff form and staff list have no salary or probation end date (D-100).
- HR review confirms Basic Pay from the attached payslip; My profile no longer shows a salary on record (D-100).
- Staff upload page lists the eight template columns and says how many dates of birth wait for verification after applying (D-100).

## Unreleased – Calmer loan details step (3 Nov 2026)

- Loan details opens without errors: a field's error shows once it has been left or Continue was pressed, and clears as soon as the value changes; Continue lists every missing field and focuses the first one. The rules are still the API's.
- Payslip: neutral "Upload your latest payslip…" with "PDF · From the Seamless HR System · Not older than 45 days"; after upload, the file name with a tick and Replace. Red only for a real upload problem, or a missing payslip after Continue.
- Retirement cutoff (D-82) as a neutral note; a tenor longer than allowed says "The longest tenor you can take is N months."
- "Your loan estimate" shows a short explanation instead of a dash and zeros until there is an amount, tenor and payslip. Calculations unchanged.
- "Fix this before you continue" always describes the values on screen: it shows the API's checks only for the values it last checked, marks them "Checking your changes…" while newer values are on their way, and goes when the answer has nothing left. A save that fails says so ("Your latest changes are not saved or checked yet", with Try again) instead of leaving old checks looking current. Answers that arrive out of order are dropped, and a payslip upload is no longer undone by a save that was still on its way.
- Same behaviour across the app: required fields wait until left or submitted, then follow every change (My profile, staff form phones); a server's field error goes when its field is changed, and "Check the highlighted fields" goes with the last of them (staff record, salary, product versions and new product, product change, workflow settings, temporary password); check messages that follow choices clear as soon as the choice is put right (sign-in, review decision, disbursement, delegation, date of birth and product rejections); double submits are blocked on those dialogs.
- Lists that load as you choose (districts and wards, delegate search, report filter, agreement preview) ignore answers for an earlier choice.

## 0.12.0 – Profile formats, address, language and theme (2 Nov 2026)

- One validation behaviour for every form: red only when empty-and-required or wrong, normal as soon as valid, a specific message for the format (D-93).
- Phone fields with a fixed +255; NIDA with hyphens added while typing; searchable country list (default Tanzania); Region → District → Ward → Street → House/Plot Number; P.O. Box removed.
- English/Kiswahili and light/dark switches on the sign-in screen and in the header, remembered after refresh and at the next sign-in (D-94).
- "You cannot apply for a loan yet" on My profile, Home and Apply lists what People and Culture still have to do; saving a complete profile only says "You can now apply" when nothing is in the way (D-97).
- The staff form no longer asks for a retirement date; profile and review screens show the one worked out from the verified date of birth (D-98).
- Sign-in panel: Letshego logo, "Staff Loan Application System", "Internal use only | Contact IT for Support" on a yellow and black gradient (D-96). Reports: "Report Filter".

## 0.11.0 – Salary deduction, combined cap, Legal and product approvals (2 Nov 2026)

- Apply: drag-and-drop payslip with "The PDF from the Seamless HR System, not older than 45 days. Your limit is worked out from your salary slip."; the repayment step is gone (salary deduction, D-84); top-up picks a running Staff Loans loan; the calculator shows the combined cap breakdown and remaining capacity (D-87).
- First Name and Surname for staff and next of kin on My profile, staff records and review screens (D-85).
- Credit Analyst: first name, surname, NIDA number and mobile only; no recommended amount or tenor; drag-and-drop bureau report; one appraisal note box (the doubled textarea outline is fixed) (D-86).
- Agreement templates: upload and edit (Legal Officer), review, approve or reject with a reason (Head of Legal); status Pending Legal Approval, Approved or Rejected (D-88).
- Products: approval stages and history on the version page; form without repayment methods, documents and disbursement conditions; "Minimum number of Months Before Applying for Topup" (D-89). Disbursement without the conditions checklist.

## 0.10.0 – Date of birth verification and retirement cutoff (2 Nov 2026)

- My profile and staff records show the verified date of birth and any change waiting for People and Culture; the submitter can withdraw it.
- Date of birth checks: People and Culture's queue with approve and reject (reason required).
- The application form shows the retirement cutoff and the longest tenor allowed; the tenor slider stops there.
- Workflow and calendar: retirement age, buffer days and the allowed age range for a date of birth.

## 0.9.1 – Staff numbers are employee codes (1 Nov 2026)

- Sign-in, Users and Staff records accept the employee code on the payslip (for example AT637) as the staff number (D-81).

## 0.9.0 – Affordability from the payslip (31 Oct 2026)

- Loan details: attach the latest payslip; see the Basic Pay and LFB deductions read from it, the new calculator steps, and the maximum amount over the longest tenor and the chosen one.
- Product cards and editor no longer use a salary multiple; the review screen shows the payslip; the HR check confirms its Basic Pay.
- Profile Pay tab keeps only existing staff loans; Workflow and calendar edits the payslip age limit and the labels the reader looks for.
- E2E runs attach a fictional payslip through the real upload control.

## 0.8.0 – Milestone 8: Hardening (30 Oct 2026)

- Playwright end-to-end runs: the guided journey, the management, CEO and Head of P&C routes, return and resubmit, revised terms, and product maker-checker.
- `safePath` keeps data-driven navigation inside the app (React Router advisory GHSA-wrjc-x8rr-h8h6).
- README: e2e runs and production headers.

## 0.7.0 – Milestone 7: Reports, admin screens and exports (30 Oct 2026)

- Reports: overview with time per stage and disbursed by product, report tabs with filters, CSV, Excel and PDF export, and notes when rows are limited.
- Workflow and calendar, Agreement templates (preview before loading, Legal approval) and Audit log (filters, paging, before and after values) screens.

## 0.6.0 – Milestone 6: Disbursement and notifications (30 Oct 2026)

- Disbursements for OPS: ready and disbursed tabs, Outside SLA flags, confirm dialog with the summary, checklist, date, reference and comment, details view, and the disbursed register export.
- Notifications inbox; the bell links to it.
- Application page shows the disbursement and the repayment schedule.

## 0.5.0 – Milestone 5: Review (30 Oct 2026)

- Review queue with waiting, overdue and handled tabs and the working-hours clock; limited rows show only the name.
- Review screen: full view (request, signed agreement, affordability steps, rule checks, applicant, documents, history) and the limited view for the Credit Analyst on management routes; decision panel per stage (bureau check, recommendation, staff-record checks, probation verification, CEO recommendations).
- My delegation; accept or decline revised terms with the revised agreement; revised-terms banner on the application page.

## 0.4.0 – Milestone 4: Apply (29 Oct 2026)

- Apply wizard in the prototype's five steps: product cards with limits and closure reasons, loan details with the live calculator (same module as the API), documents, review with the route, and read-and-sign with the scroll gate, Swahili consents and password.
- My applications, application page with route chevrons and history, agreement page with evidence and PDF download; Home lists open applications.

## 0.3.0 – Milestone 3: Staff records (29 Oct 2026)

- My profile in five tabs with the completeness meter, missing counts per tab, server messages next to fields, and the jump to the next incomplete tab.
- Home shows profile completeness and, per product, whether you can apply now or in how many days, including the top-up countdown (NS-03).
- Staff records: searchable and filterable list, detail page with employment form, salary history, status change, and profile summary; Add staff.
- Upload from Excel: template download, drop zone, checked-row preview with filters, error-row download, and apply valid rows.

## 0.2.0 – Milestone 2: Products and pricing (29 Oct 2026)

- Products and pricing screen in the prototype layout: pricing figures and PAYE bands, the sample-values banner, the products table with status and open changes, and the waiting-for-approval banner.
- Version page for maker and checker: full FR-57 editor (limits, eligibility, repayment, documents, application fields, OPS conditions), pricing editor in % with PAYE bands, comparison with the live version, and the maker-checker actions with a mandatory rejection reason.
- New product page and per-product version history.
- Money input (TZS, thousands separators, whole shillings) and the notification bell.

## 0.1.0 – Milestone 1: Foundation (29 Oct 2026)

- Vite + React 18 app with MUI 5 themed to the prototype tokens (Source Sans 3; Letshego yellow and black). App shell: top bar with yellow rule, black side navigation that becomes a drawer below 860 px, skip link, visible focus ring.
- Session code ported from ESS (`ApiFunction.js`, `authService`, `authSlice`/`userInfo`). The access token lives in memory only, the refresh cookie handles silent restore, refresh is single-flight, and CSRF is sent on refresh and logout.
- Sign-in in the prototype layout (login logic ported from ESS `Login.jsx`): staff-number validation, remaining attempts, locked screen, 6-digit code step, first-time authenticator enrolment with a QR code.
- Forced change of temporary passwords; Change password; inactivity sign-out with keep-alive (NFR-04); account menu ported from ESS (`UserProfileMenu`); My roles and permissions (FR-52).
- Users and roles (ported from ESS `Users.js` and `UserDetails.js`): search, paging, assign roles with end dates, live SoD preview and MFA flag, add user, unlock, MFA reset, temporary password, activate and deactivate.
- Roles and permissions: role-by-permission matrix with a live SoD check, roles list (create, rename, deactivate, delete custom), and the SoD rules tab.

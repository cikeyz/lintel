import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { VERIFIED_CHARGE_MAX } from '../../../contracts/zod/index.ts';
import { api, newIdempotencyKey, type ApiProblem } from '../api/client';
import { billingKeys, careKeys, useVerifiedCharge } from '../api/queries';
import type { DamageReport, Inspection, MutationResult, PostVerifiedCharge, VerifiedCharge } from '../api/types';
import { chargeableReports, EVIDENCE_REF, splitRefs } from '../lib/care';
import { formatCentavos, formatDateTime, parsePesos, plural } from '../lib/format';
import { useSession } from '../session/session';
import { Button, Checkbox, Dialog, DialogClose, DialogContent, Loading, Panel, ProblemNotice, TextArea, TextField, useToasts } from './ui';

/**
 * The verified damage charge of a move-out inspection (FR-018, FR-021,
 * ADR0023). Staff only: the route is admin and landlord, and the panel renders
 * nothing for any other role. A recorded charge shows its amount, the linked
 * report codes and the final bill it was posted on. Without one, staff record
 * it from the verified tenant-caused reports of this inspection that the API
 * returned; nothing else can be chosen.
 */
export function VerifiedChargePanel({ inspection, reports }: { inspection: Inspection; reports: DamageReport[] | undefined }) {
  const role = useSession(s => s.me?.user.role);
  const staff = role === 'admin' || role === 'landlord';
  const charge = useVerifiedCharge(inspection.inspectionCode, staff && inspection.kind === 'move_out');
  const [open, setOpen] = useState(false);
  if (!staff || inspection.kind !== 'move_out') return null;
  const chargeable = reports ? chargeableReports(reports, inspection) : [];
  const others = reports ? reports.filter(r => r.inspectionCode === inspection.inspectionCode).length - chargeable.length : 0;

  return (
    <Panel title="Damage charge">
      {charge.isPending ? <Loading label="Loading the damage charge" /> : null}
      {charge.error ? <ProblemNotice problem={charge.error as ApiProblem} /> : null}
      {charge.data ? <ChargeSummary charge={charge.data} /> : null}
      {charge.data === null ? <NoCharge inspection={inspection} reports={reports} chargeable={chargeable} onRecord={() => setOpen(true)} /> : null}
      {/* Mounted apart from the summary, so a 409 that refreshes the panel behind keeps the dialog and its message. */}
      <Dialog open={open} onOpenChange={setOpen}>
        {open ? <ChargeDialog inspection={inspection} chargeable={chargeable} others={others} onDone={() => setOpen(false)} /> : null}
      </Dialog>
    </Panel>
  );
}

function ChargeSummary({ charge }: { charge: VerifiedCharge }) {
  return (
    <div>
      <p className="text-sm text-ink-2">{charge.billNumber ? 'Charged on the final bill' : 'Verified charge, not yet on a bill'}</p>
      <p className="lt-display mt-2 text-2xl font-heavy tabular-nums text-ink">{formatCentavos(charge.amountCentavos)}</p>
      <dl className="mt-16 grid grid-cols-[max-content_1fr] gap-x-16 gap-y-8 text-md">
        <dt className="text-ink-2">Final bill</dt>
        <dd className="min-w-0">
          {charge.billNumber ? (
            <Link to={`/bills/${encodeURIComponent(charge.billNumber)}`} className="lt-link whitespace-nowrap">
              {charge.billNumber}
            </Link>
          ) : (
            'Not posted yet'
          )}
        </dd>
        <dt className="text-ink-2">{charge.reportCodes.length === 1 ? 'Report' : 'Reports'}</dt>
        <dd>
          {charge.reportCodes.length ? (
            <ul>
              {charge.reportCodes.map(code => (
                <li key={code} className="whitespace-nowrap">
                  {code}
                </li>
              ))}
            </ul>
          ) : (
            'None linked'
          )}
        </dd>
        <dt className="text-ink-2">Evidence</dt>
        <dd className="min-w-0">
          {charge.evidenceRefs.length ? (
            <ul className="text-xs leading-[22px]">
              {charge.evidenceRefs.map(ref => (
                <li key={ref} className="break-all">
                  {ref}
                </li>
              ))}
            </ul>
          ) : (
            'None recorded'
          )}
        </dd>
        <dt className="text-ink-2">Verified</dt>
        <dd className="tabular-nums">{formatDateTime(charge.verifiedAt)}</dd>
      </dl>
    </div>
  );
}

function NoCharge({ inspection, reports, chargeable, onRecord }: { inspection: Inspection; reports: DamageReport[] | undefined; chargeable: DamageReport[]; onRecord(): void }) {
  if (!reports) return <Loading label="Loading damage reports" />;
  if (inspection.status !== 'performed') {
    return (
      <div>
        <p className="text-md text-ink">No charge is recorded. A damage charge can be recorded once this move-out inspection is performed and its damage reports are verified.</p>
      </div>
    );
  }
  if (chargeable.length === 0) {
    return (
      <div>
        <p className="text-md text-ink">
          No charge is recorded. A charge needs at least one verified tenant-caused damage report from this inspection. Verify a report as tenant-caused, then record the charge here.
        </p>
      </div>
    );
  }
  return (
    <div>
      <p className="text-md text-ink">
        No charge is recorded yet. {plural(chargeable.length, 'verified tenant-caused report')} from this inspection can be charged. The charge is posted on the stay's final bill.
      </p>
      <Button variant="primary" className="mt-16" onClick={onRecord}>
        Record damage charge
      </Button>
    </div>
  );
}

interface Refusal {
  copy?: string;
  fix?: string;
  /** Shown on a field instead of the notice. */
  field?: 'reports' | 'amount' | 'evidence';
  message?: string;
  /** The report code the server named, to mark its checkbox. */
  code?: string;
}

/** The ADR0023 refusals (404, 400, 409, 422) in words, with the fix. The server detail is always shown too. */
export function chargeRefusal(problem: ApiProblem, sentCodes: string[]): Refusal {
  const path = problem.details[0]?.path ?? '';
  const d = problem.detail;
  switch (problem.code) {
    case 'NOT_FOUND':
      return { copy: 'This inspection is no longer in your properties.', fix: 'Go back to the inspection list. Your property access may have changed.' };
    case 'INVALID_INPUT':
      if (path === 'tenancyCode') return { copy: "The stay sent with the charge is not this inspection's stay.", fix: 'Reload the page so the form uses the stay of this inspection, then record the charge again.' };
      if (path === 'reportCodes') return { field: 'reports', message: 'A report is chosen more than once. Choose each report once.' };
      if (path === 'amountCentavos') return { field: 'amount', message: `Enter an amount from ₱0.01 to ${formatCentavos(VERIFIED_CHARGE_MAX)}.` };
      if (path.startsWith('evidenceRefs')) {
        const line = Number(path.split('.')[1]);
        return { field: 'evidence', message: `${Number.isInteger(line) ? `Reference ${line + 1}` : 'A reference'} is not an evidence reference. Use EV- followed by the UUID, one per line.` };
      }
      return {};
    case 'DUPLICATE_RESOURCE':
      return {
        copy: 'A damage charge is already recorded for this inspection.',
        fix: 'Someone recorded it while this form was open. A charge is recorded once per inspection, so view the recorded one instead.',
      };
    case 'UNPROCESSABLE': {
      if (problem.rule === 'FR-021') return { copy: 'The stay has no final bill yet.', fix: 'Close the stay with its billing cycle so the final bill is issued, then record the charge.' };
      if (path.startsWith('reportCodes.')) {
        const code = sentCodes[Number(path.split('.')[1])];
        const fix = /not verified/.test(d)
          ? `Verify ${code} first, or untick it.`
          : /tenant-caused/.test(d)
            ? `Only tenant-caused damage can be charged. Untick ${code}.`
            : `Untick ${code}; it is not a report of this inspection.`;
        return { field: 'reports', message: `${d} ${fix}`, code };
      }
      const fix = /move-in inspection;/.test(d)
        ? "Open the stay's move-out inspection and record the charge there."
        : /not performed/.test(d)
          ? 'Perform the move-out inspection first, then record the charge.'
          : /has not ended/.test(d)
            ? 'Close the stay first. The close adds the move-out inspection and the final bill.'
            : /baseline/.test(d)
              ? 'This stay has no performed move-in inspection to compare against, so no damage can be charged to it.'
              : /no verified tenant-caused/.test(d)
                ? 'Verify a damage report of this inspection as tenant-caused first.'
                : undefined;
      return { copy: 'The charge cannot be recorded for this inspection yet.', fix };
    }
    default:
      return {};
  }
}

/**
 * POST /v1/inspections/{inspectionCode}/verified-charge (contract 1.6.0). One
 * Idempotency-Key per dialog: a refusal writes and caches nothing (ADR0023
 * D10), so the corrected retry reuses it. A refusal keeps everything entered.
 */
function ChargeDialog({ inspection, chargeable, others, onDone }: { inspection: Inspection; chargeable: DamageReport[]; others: number; onDone(): void }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [amount, setAmount] = useState('');
  const [evidence, setEvidence] = useState('');
  const [local, setLocal] = useState<{ reports?: string; amount?: string; evidence?: string }>({});
  const [key] = useState(newIdempotencyKey);
  const [sent, setSent] = useState<string[]>([]);
  const queryClient = useQueryClient();
  const push = useToasts(s => s.push);
  const code = inspection.inspectionCode;

  const save = useMutation<MutationResult, ApiProblem, PostVerifiedCharge>({
    mutationFn: body => api.post(`/v1/inspections/${encodeURIComponent(code)}/verified-charge`, 'MutationResult', body, key),
    onSuccess: async (_result, body) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: careKeys.verifiedCharge(code) }),
        queryClient.invalidateQueries({ queryKey: ['bills'] }),
        queryClient.invalidateQueries({ queryKey: ['bill'] }),
        queryClient.invalidateQueries({ queryKey: ['statement'] }),
        queryClient.invalidateQueries({ queryKey: billingKeys.statements }),
      ]);
      const saved = queryClient.getQueryData<VerifiedCharge | null>(careKeys.verifiedCharge(code));
      push(
        'Damage charge recorded',
        saved?.billNumber
          ? `${formatCentavos(body.amountCentavos)} for ${code}, posted on final bill ${saved.billNumber}.`
          : `${formatCentavos(body.amountCentavos)} for ${code}.`,
      );
      onDone();
    },
    onError: async problem => {
      // Someone else recorded it: refresh the panel behind the dialog so closing shows the charge.
      if (problem.code === 'DUPLICATE_RESOURCE') await queryClient.invalidateQueries({ queryKey: careKeys.verifiedCharge(code) });
    },
  });

  const refusal = save.error ? chargeRefusal(save.error, sent) : null;
  const duplicate = save.error?.code === 'DUPLICATE_RESOURCE';
  const reportsError = local.reports ?? (refusal?.field === 'reports' ? refusal.message : undefined);
  const amountError = local.amount ?? (refusal?.field === 'amount' ? refusal.message : undefined);
  const evidenceError = local.evidence ?? (refusal?.field === 'evidence' ? refusal.message : undefined);

  function toggle(reportCode: string, on: boolean) {
    // Keep the order the reports are listed in; the first one sent is the charge's stored report (ADR0023 D1).
    const next = new Set(chosen);
    if (on) next.add(reportCode);
    else next.delete(reportCode);
    setChosen(chargeable.map(r => r.reportCode).filter(c => next.has(c)));
    setLocal(l => ({ ...l, reports: undefined }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (duplicate) return;
    const centavos = parsePesos(amount);
    const refs = splitRefs(evidence);
    const badRef = refs.findIndex(r => !EVIDENCE_REF.test(r));
    const next = {
      reports: chosen.length ? undefined : 'Choose at least one damage report to charge.',
      amount:
        centavos === null || centavos < 1
          ? 'Enter an amount in pesos, for example 1,500.00.'
          : centavos > VERIFIED_CHARGE_MAX
            ? `A damage charge can be at most ${formatCentavos(VERIFIED_CHARGE_MAX)}. Enter a lower amount.`
            : undefined,
      evidence: badRef >= 0 ? `Reference ${badRef + 1} is not an evidence reference. Use EV- followed by the UUID, one per line.` : undefined,
    };
    setLocal(next);
    if (next.reports || next.amount || next.evidence || centavos === null) return;
    setSent(chosen);
    save.mutate({ tenancyCode: inspection.tenancyCode, reportCodes: chosen, amountCentavos: centavos, currency: 'PHP', evidenceRefs: refs });
  }

  const notice =
    save.error && !refusal?.field ? (
      <ProblemNotice
        problem={save.error}
        copy={refusal?.copy}
        fix={refusal?.fix}
        action={
          duplicate ? (
            // A second charge can never be recorded on this inspection (ADR0023 D5): the next step is to see the first one.
            <Button variant="primary" size="sm" onClick={onDone}>
              View recorded charge
            </Button>
          ) : undefined
        }
      />
    ) : null;

  return (
    <DialogContent
      title="Record damage charge"
      description={
        <>
          Move-out inspection <span className="whitespace-nowrap">{code}</span> of stay <span className="whitespace-nowrap">{inspection.tenancyCode}</span>. The charge is
          posted as the damage line of the stay's final bill and cannot be changed afterwards.
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {notice}
        <fieldset aria-describedby="charge-reports-help">
          <legend className="text-sm font-label text-ink">Damage reports to charge</legend>
          <div className="mt-6 flex flex-col gap-2">
            {chargeable.map(r => (
              <Checkbox
                key={r.reportCode}
                label={r.reportCode}
                detail={`${r.description} (${r.assetCode ?? r.spaceCode ?? r.roomCode ?? r.unitCode})`}
                checked={chosen.includes(r.reportCode)}
                invalid={refusal?.code === r.reportCode}
                onChange={on => toggle(r.reportCode, on)}
              />
            ))}
          </div>
          {reportsError ? (
            <p className="mt-6 text-xs font-label text-danger" role="alert">
              {reportsError}
            </p>
          ) : (
            <p id="charge-reports-help" className="mt-6 text-xs text-ink-2">
              Only verified tenant-caused reports from this inspection are listed.
              {others > 0 ? ` ${plural(others, 'other report')} from this inspection ${others === 1 ? 'is' : 'are'} not chargeable.` : ''}
            </p>
          )}
        </fieldset>
        <TextField
          label="Amount in pesos"
          hint={`Up to ${formatCentavos(VERIFIED_CHARGE_MAX)}.`}
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          error={amountError}
          onChange={e => {
            setAmount(e.target.value);
            setLocal(l => ({ ...l, amount: undefined }));
          }}
        />
        <TextArea
          label="Evidence references"
          hint="Optional. One reference per line, in the form EV- followed by a UUID. References are stored as given."
          autoComplete="off"
          spellCheck={false}
          value={evidence}
          error={evidenceError}
          onChange={e => {
            setEvidence(e.target.value);
            setLocal(l => ({ ...l, evidence: undefined }));
          }}
        />
        {save.error && refusal?.field ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
        <div className="flex items-center justify-end gap-8 pt-8">
          {duplicate ? (
            <DialogClose asChild>
              <Button variant="quiet">Close</Button>
            </DialogClose>
          ) : (
            <>
              <DialogClose asChild>
                <Button variant="quiet">Cancel</Button>
              </DialogClose>
              <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Recording damage charge">
                Record damage charge
              </Button>
            </>
          )}
        </div>
      </form>
    </DialogContent>
  );
}

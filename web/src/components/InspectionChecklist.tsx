import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type FormEvent } from 'react';
import { api, newIdempotencyKey, type ApiProblem } from '../api/client';
import { careKeys, useStayAssets } from '../api/queries';
import type { Asset, CompleteInspection, ConditionRecord, CreateConditionRecord, Inspection, MutationResult } from '../api/types';
import { applicableAssets, conditionCodeFor, conditionText } from '../lib/care';
import { formatDayOf, plural } from '../lib/format';
import { useNarrow } from '../lib/media';
import { useSession } from '../session/session';
import { Button, Dialog, DialogClose, DialogContent, Loading, Panel, ProblemNotice, RowList, Table, Td, TextArea, TextField, Th, useToasts } from './ui';

/** States the fixtures and earlier checklists use; condition_state is free text (data dictionary), so these are suggestions only. */
const STATE_SUGGESTIONS = ['good', 'damaged'];

interface Row {
  assetCode: string;
  description: string | null;
  required: boolean;
  record: ConditionRecord | undefined;
  baseline: ConditionRecord | undefined;
}

/**
 * The checklist of a pending inspection and the perform write (FR-012,
 * ADR0024). Staff only: renders nothing for any other role. Each asset the
 * checklist must cover (applicableAssets, the database rule) shows its
 * recorded condition or a Record condition action (POST /v1/condition-records);
 * once every one is recorded, Mark inspection performed sends every condition
 * code of the inspection to POST /v1/inspections/{inspectionCode}/complete.
 * The server rechecks the checklist; its refusal is shown with the fix.
 */
/** Whether a refusal says another session performed the inspection while this page was open (ADR0024 D9). */
export function isOvertaken(problem: ApiProblem): boolean {
  return problem.code === 'UNPROCESSABLE' && /already performed/.test(problem.detail);
}

/**
 * onOvertaken: called before the refetch when a write is refused because the inspection was performed
 * meanwhile. The refetch turns the page into the performed view and unmounts this checklist with its
 * dialog, so the page keeps the explanation.
 */
export function InspectionChecklist({
  inspection,
  records,
  baselineCode,
  onOvertaken,
}: {
  inspection: Inspection;
  records: ConditionRecord[];
  baselineCode: string | undefined;
  onOvertaken?(problem: ApiProblem): void;
}) {
  const role = useSession(s => s.me?.user.role);
  const staff = role === 'admin' || role === 'landlord';
  const pending = inspection.status === 'pending';
  const stay = useStayAssets(inspection.tenancyCode, staff && pending);
  const narrow = useNarrow();
  const [recording, setRecording] = useState<Row | null>(null);
  const [performing, setPerforming] = useState(false);
  if (!staff || !pending) return null;

  const mine = records.filter(r => r.inspectionCode === inspection.inspectionCode);
  const baseline = records.filter(r => baselineCode !== undefined && r.inspectionCode === baselineCode);
  const moveOut = inspection.kind === 'move_out';
  let rows: Row[] = [];
  if (stay.data) {
    const required = applicableAssets(stay.data.assets, stay.data.leg, inspection.requestedAt);
    const byCode = new Map<string, Asset>(stay.data.assets.map(a => [a.assetCode, a]));
    const codes = [...required.map(a => a.assetCode), ...mine.map(r => r.assetCode).filter(c => !required.some(a => a.assetCode === c))];
    rows = codes.map(assetCode => ({
      assetCode,
      description: byCode.get(assetCode)?.description ?? null,
      required: required.some(a => a.assetCode === assetCode),
      record: mine.find(r => r.assetCode === assetCode),
      baseline: baseline.find(r => r.assetCode === assetCode),
    }));
  }
  const requiredRows = rows.filter(r => r.required);
  const done = requiredRows.filter(r => r.record).length;
  const complete = !!stay.data && done === requiredRows.length;

  const status = !stay.data
    ? null
    : requiredRows.length === 0
      ? 'No registered asset applies to this stay, so the checklist is empty. The inspection can be marked performed as it is.'
      : complete
        ? requiredRows.length === 1
          ? 'The 1 asset on the checklist has a recorded condition.'
          : `All ${plural(requiredRows.length, 'asset')} on the checklist have a recorded condition.`
        : `${done} of ${plural(requiredRows.length, 'asset')} recorded. Record the condition of each asset, then mark the inspection performed.`;

  const action = (r: Row) =>
    r.record ? null : (
      <Button size="sm" onClick={() => setRecording(r)}>
        Record condition
      </Button>
    );
  const condition = (r: Row) =>
    r.record ? (
      <span className={moveOut && r.baseline && r.baseline.conditionState !== r.record.conditionState ? 'font-label text-amber-ink' : undefined}>{conditionText(r.record.conditionState)}</span>
    ) : (
      <span className="text-ink-2">Not recorded</span>
    );
  const assetCell = (r: Row) => (
    <>
      <span className="whitespace-nowrap">{r.assetCode}</span>
      <span className="mt-2 block text-xs text-ink-2">{r.description ?? (r.required ? '' : 'Not required on this checklist')}</span>
    </>
  );
  const caption = `Checklist of ${inspection.inspectionCode}`;

  return (
    <Panel title="Checklist" flush>
      {stay.isPending ? <Loading label="Loading the stay's assets" /> : null}
      {stay.error ? (
        <div className="p-16">
          <ProblemNotice problem={stay.error as ApiProblem} />
        </div>
      ) : null}
      {stay.data ? (
        <>
          {rows.length ? (
            narrow ? (
              <RowList
                label={caption}
                items={rows.map(r => ({
                  key: r.assetCode,
                  title: assetCell(r),
                  facts: [
                    ...(moveOut ? ([['At move-in', r.baseline ? conditionText(r.baseline.conditionState) : <span className="text-ink-2">Not recorded</span>]] as [string, React.ReactNode][]) : []),
                    [moveOut ? 'At move-out' : 'Condition', condition(r)],
                    ['Notes', r.record?.notes ?? <span className="text-ink-2">None</span>],
                    ...(r.record ? [] : ([['', action(r)]] as [string, React.ReactNode][])),
                  ],
                }))}
              />
            ) : (
              <Table caption={caption}>
                <thead>
                  <tr>
                    <Th>Asset</Th>
                    {moveOut ? <Th>At move-in</Th> : null}
                    <Th>{moveOut ? 'At move-out' : 'Condition'}</Th>
                    <Th>Notes</Th>
                    <Th>
                      <span className="sr-only">Action</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.assetCode}>
                      <Td>{assetCell(r)}</Td>
                      {moveOut ? <Td>{r.baseline ? conditionText(r.baseline.conditionState) : <span className="text-ink-2">Not recorded</span>}</Td> : null}
                      <Td>{condition(r)}</Td>
                      <Td>{r.record?.notes ?? <span className="text-ink-2">None</span>}</Td>
                      <Td className="whitespace-nowrap text-right">{action(r)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )
          ) : null}
          <div className="flex flex-col gap-12 border-t border-concrete p-16 md:flex-row md:items-center md:justify-between">
            <p className="text-md text-ink">{status}</p>
            <Button variant="primary" disabled={!complete} onClick={() => setPerforming(true)}>
              Mark inspection performed
            </Button>
          </div>
        </>
      ) : null}
      <Dialog open={recording !== null} onOpenChange={open => (open ? null : setRecording(null))}>
        {recording ? <RecordDialog inspection={inspection} row={recording} onDone={() => setRecording(null)} onOvertaken={onOvertaken} /> : null}
      </Dialog>
      <Dialog open={performing} onOpenChange={setPerforming}>
        {performing ? <PerformDialog inspection={inspection} records={mine} onDone={() => setPerforming(false)} onOvertaken={onOvertaken} /> : null}
      </Dialog>
    </Panel>
  );
}

/** Refetch everything the inspection page reads after a write or a refusal that means the page is stale. */
function useRefreshInspection(inspection: Inspection) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: careKeys.inspection(inspection.inspectionCode) }),
      queryClient.invalidateQueries({ queryKey: ['inspections'] }),
      queryClient.invalidateQueries({ queryKey: careKeys.conditionRecords(inspection.tenancyCode) }),
      queryClient.invalidateQueries({ queryKey: careKeys.verifiedCharge(inspection.inspectionCode) }),
    ]);
}

/** ADR0024 D4 and the condition record refusals, in words. */
export function conditionRefusal(problem: ApiProblem): { copy?: string; fix?: string; field?: string } {
  const path = problem.details[0]?.path ?? '';
  switch (problem.code) {
    case 'DUPLICATE_RESOURCE':
      return { copy: 'This asset already has a condition recorded on this inspection.', fix: 'Someone recorded it while this form was open. Close the form; the checklist now shows the recorded condition.' };
    case 'UNPROCESSABLE':
      return { copy: 'This inspection is already performed, so its checklist is final.', fix: 'Close the form; the page now shows the performed inspection.' };
    case 'NOT_FOUND':
      return { copy: 'This inspection or asset is no longer in your properties.', fix: 'Go back to the inspection list. Your property access may have changed.' };
    case 'INVALID_INPUT':
      if (path === 'conditionState') return { field: 'Describe the condition, for example good or damaged.' };
      if (path === 'notes') return { field: 'Check the notes and try again.' };
      return { copy: 'The asset is not part of this stay.', fix: 'Reload the page; the checklist lists only the assets of this stay.' };
    default:
      return {};
  }
}

/** POST /v1/condition-records for one asset (ADR0024 D10). One Idempotency-Key per dialog; a refusal keeps the entry. */
function RecordDialog({ inspection, row, onDone, onOvertaken }: { inspection: Inspection; row: Row; onDone(): void; onOvertaken?(problem: ApiProblem): void }) {
  const [state, setState] = useState('');
  const [notes, setNotes] = useState('');
  const [local, setLocal] = useState<string | undefined>();
  const [key] = useState(newIdempotencyKey);
  const listId = useId();
  const refresh = useRefreshInspection(inspection);
  const push = useToasts(s => s.push);
  const save = useMutation<MutationResult, ApiProblem, CreateConditionRecord>({
    mutationFn: body => api.post('/v1/condition-records', 'MutationResult', body, key),
    onSuccess: async (_r, body) => {
      await refresh();
      push('Condition recorded', `${row.assetCode}: ${conditionText(body.conditionState)}.`);
      onDone();
    },
    onError: async problem => {
      if (isOvertaken(problem)) onOvertaken?.(problem);
      if (problem.code === 'DUPLICATE_RESOURCE' || problem.code === 'UNPROCESSABLE') await refresh();
    },
  });
  const refusal = save.error ? conditionRefusal(save.error) : null;
  const final = save.error?.code === 'DUPLICATE_RESOURCE' || save.error?.code === 'UNPROCESSABLE';

  function submit(event: FormEvent) {
    event.preventDefault();
    if (final) return;
    const trimmed = state.trim();
    if (!trimmed) {
      setLocal('Describe the condition, for example good or damaged.');
      return;
    }
    save.mutate({
      conditionCode: conditionCodeFor(inspection.inspectionCode, row.assetCode),
      assetCode: row.assetCode,
      inspectionCode: inspection.inspectionCode,
      conditionState: trimmed,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
  }

  return (
    <DialogContent
      title="Record condition"
      description={
        <>
          Asset <span className="whitespace-nowrap">{row.assetCode}</span> on {inspection.kind === 'move_in' ? 'move-in' : 'move-out'} inspection{' '}
          <span className="whitespace-nowrap">{inspection.inspectionCode}</span>. A recorded condition cannot be changed afterwards.
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !refusal?.field ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        {row.baseline ? (
          <p className="text-sm text-ink-2">
            At move-in: <span className="text-ink">{conditionText(row.baseline.conditionState)}</span>
            {row.baseline.notes ? `. ${row.baseline.notes}` : ''}
          </p>
        ) : null}
        <TextField
          label="Condition"
          hint="For example good or damaged."
          autoComplete="off"
          list={listId}
          // The suggestions open as the condition is typed; no select arrow, since any wording is accepted.
          className="[&::-webkit-calendar-picker-indicator]:hidden!"
          value={state}
          error={local ?? refusal?.field}
          onChange={e => {
            setState(e.target.value);
            setLocal(undefined);
          }}
        />
        <datalist id={listId}>
          {STATE_SUGGESTIONS.map(s => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <TextArea label="Notes" hint="Optional. What was seen, where." value={notes} onChange={e => setNotes(e.target.value)} />
        <div className="flex items-center justify-end gap-8 pt-8">
          <DialogClose asChild>
            <Button variant="quiet">{final ? 'Close' : 'Cancel'}</Button>
          </DialogClose>
          {final ? null : (
            <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Recording condition">
              Record condition
            </Button>
          )}
        </div>
      </form>
    </DialogContent>
  );
}

/** The ADR0024 perform refusals (404, 422) in words, with the fix. The server detail is always shown too. */
export function performRefusal(problem: ApiProblem): { copy?: string; fix?: string; missing: string[] } {
  const missing = problem.code === 'UNPROCESSABLE' && /incomplete/.test(problem.detail) ? problem.details.map(d => d.message) : [];
  switch (problem.code) {
    case 'NOT_FOUND':
      return { copy: 'This inspection is no longer in your properties.', fix: 'Go back to the inspection list. Your property access may have changed.', missing };
    case 'UNPROCESSABLE':
      if (/already performed/.test(problem.detail)) return { copy: 'This inspection is already performed.', fix: 'Someone marked it performed while this page was open. Close this; the page now shows the performed inspection.', missing };
      if (problem.rule === 'FR-020') return { copy: 'The stay has not ended yet.', fix: 'A move-out inspection is performed after the stay is closed. Close the stay first.', missing };
      if (missing.length) return { copy: `${plural(missing.length, 'asset')} still ${missing.length === 1 ? 'needs' : 'need'} a recorded condition: ${missing.join(', ')}.`, fix: 'Close this, record each listed asset, then mark the inspection performed.', missing };
      return { copy: 'The checklist changed while this page was open.', fix: 'Close this; the page now shows the current checklist. Check it, then mark the inspection performed again.', missing };
    default:
      return { missing };
  }
}

/** POST /v1/inspections/{inspectionCode}/complete with every condition code of the inspection (ADR0024 D3). */
function PerformDialog({
  inspection,
  records,
  onDone,
  onOvertaken,
}: {
  inspection: Inspection;
  records: ConditionRecord[];
  onDone(): void;
  onOvertaken?(problem: ApiProblem): void;
}) {
  const [key] = useState(newIdempotencyKey);
  const refresh = useRefreshInspection(inspection);
  const push = useToasts(s => s.push);
  const code = inspection.inspectionCode;
  const save = useMutation<MutationResult, ApiProblem, CompleteInspection>({
    mutationFn: body => api.post(`/v1/inspections/${encodeURIComponent(code)}/complete`, 'MutationResult', body, key),
    onSuccess: async () => {
      await refresh();
      push('Inspection performed', `${code} is performed with ${plural(records.length, 'condition record')}.`);
      onDone();
    },
    onError: async problem => {
      if (isOvertaken(problem)) onOvertaken?.(problem);
      if (problem.code === 'UNPROCESSABLE') await refresh();
    },
  });
  const refusal = save.error ? performRefusal(save.error) : null;
  // A refusal on the inspection itself is final for this dialog; a network or server error may be retried with the same key.
  const final = save.error?.code === 'UNPROCESSABLE' || save.error?.code === 'NOT_FOUND';
  const moveOut = inspection.kind === 'move_out';

  return (
    <DialogContent
      title="Mark inspection performed"
      description={
        <>
          {moveOut ? 'Move-out' : 'Move-in'} inspection <span className="whitespace-nowrap">{code}</span> of stay{' '}
          <span className="whitespace-nowrap">{inspection.tenancyCode}</span>, requested {formatDayOf(inspection.requestedAt)}. Its {plural(records.length, 'condition record')} {records.length === 1 ? 'becomes' : 'become'} final and
          cannot be changed afterwards.
        </>
      }
    >
      <div className="flex flex-col gap-16">
        {save.error ? <ProblemNotice problem={save.error} copy={refusal?.copy} fix={refusal?.fix} /> : null}
        <p className="text-md text-ink">
          {moveOut
            ? 'Once performed, verified tenant-caused damage reports of this inspection can be charged on the final bill.'
            : "Once performed, this checklist is the stay's move-in baseline for the move-out comparison."}
        </p>
        <div className="flex items-center justify-end gap-8 pt-8">
          <DialogClose asChild>
            <Button variant="quiet">{final ? 'Close' : 'Cancel'}</Button>
          </DialogClose>
          {final ? null : (
            <Button
              variant="primary"
              loading={save.isPending}
              loadingLabel="Marking performed"
              onClick={() => save.mutate({ conditionCodes: records.map(r => r.conditionCode) })}
            >
              Mark performed
            </Button>
          )}
        </div>
      </div>
    </DialogContent>
  );
}

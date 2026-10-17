import { useState } from 'react';
import { Link, useParams } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useInspection, useInspections, useStayConditionRecords, useStayDamageReports } from '../api/queries';
import type { ConditionRecord, DamageReport, Inspection } from '../api/types';
import { InspectionChecklist } from '../components/InspectionChecklist';
import { VerifiedChargePanel } from '../components/VerifiedChargePanel';
import { EmptyState, Loading, Panel, ProblemNotice, RowList, Table, Td, Th } from '../components/ui';
import { CLASSIFICATION, conditionText, INSPECTION_KIND, REPORT_STATUS } from '../lib/care';
import { formatDateTime, formatDayOf } from '../lib/format';
import { useNarrow } from '../lib/media';
import { useSession } from '../session/session';
import { PageHeader } from '../shell/PageHeader';

/**
 * One inspection (GET /v1/inspections/{code}, FR-012) with its condition
 * records and the damage reports filed on it. CareQuery has no inspectionCode
 * filter, so both lists are the stay's (tenancyCode filter) narrowed to this
 * inspection in the page; a move-out inspection also shows the stay's move-in
 * record of each asset beside it (the comparison) and the damage charge. A
 * pending inspection shows staff its checklist instead, with the record and
 * Mark inspection performed actions (ADR0024).
 */
export function InspectionDetailPage() {
  const { inspectionCode = '' } = useParams();
  const q = useInspection(inspectionCode);
  const tenancyCode = q.data?.tenancyCode;
  const records = useStayConditionRecords(tenancyCode);
  const reports = useStayDamageReports(tenancyCode);
  const stayInspections = useInspections({ tenancyCode }, !!tenancyCode && q.data?.kind === 'move_out');
  const crumbs = [{ to: '/inspections', label: 'Inspections' }];
  const role = useSession(s => s.me?.user.role);
  const staff = role === 'admin' || role === 'landlord';
  // Set when this page's record or perform was refused because the inspection was performed meanwhile.
  const [overtaken, setOvertaken] = useState<ApiProblem | null>(null);

  if (q.error) {
    const problem = q.error as ApiProblem;
    return (
      <>
        <PageHeader title={problem.code === 'NOT_FOUND' ? 'Inspection not found' : inspectionCode} crumbs={crumbs} />
        <ProblemNotice problem={problem} action={<Link to="/inspections" className="lt-link">Back to inspections</Link>} />
      </>
    );
  }
  if (!q.data) return <Loading label="Loading inspection" />;
  const i = q.data;
  const moveOut = i.kind === 'move_out';
  const summary = `${INSPECTION_KIND[i.kind]} inspection of stay ${i.tenancyCode}. ${
    i.performedAt ? `Performed ${formatDayOf(i.performedAt)}.` : `Requested ${formatDayOf(i.requestedAt)}, not performed yet.`
  }`;
  const baselineCode = stayInspections.data?.find(s => s.kind === 'move_in' && s.tenancyCode === i.tenancyCode)?.inspectionCode;
  const own = reports.data?.filter(r => r.inspectionCode === i.inspectionCode);

  // A pending inspection shows its checklist with the record and perform actions (ADR0024 D10); a performed one its records.
  const checklist = staff && i.status === 'pending';
  const conditions = checklist ? (
    <>
      {records.error ? <ProblemNotice problem={records.error as ApiProblem} /> : null}
      {records.isPending || (moveOut && stayInspections.isPending) ? <Loading label="Loading condition records" /> : null}
      {records.data && (!moveOut || stayInspections.data) ? <InspectionChecklist inspection={i} records={records.data} baselineCode={baselineCode} onOvertaken={setOvertaken} /> : null}
    </>
  ) : (
    <Panel title={moveOut ? 'Condition at move-in and move-out' : 'Condition recorded'} flush>
      {records.isPending || (moveOut && stayInspections.isPending) ? <Loading label="Loading condition records" /> : null}
      {records.error ? (
        <div className="p-16">
          <ProblemNotice problem={records.error as ApiProblem} />
        </div>
      ) : null}
      {records.data && (!moveOut || stayInspections.data) ? <Conditions inspection={i} records={records.data} baselineCode={baselineCode} /> : null}
    </Panel>
  );

  const reportPanel = (
    <Panel title="Damage reports from this inspection" flush>
      {reports.isPending ? <Loading label="Loading damage reports" /> : null}
      {reports.error ? (
        <div className="p-16">
          <ProblemNotice problem={reports.error as ApiProblem} />
        </div>
      ) : null}
      {own ? <Reports reports={own} inspection={i} /> : null}
    </Panel>
  );

  return (
    <>
      <PageHeader title={i.inspectionCode} crumbs={crumbs} summary={summary} />
      {overtaken && i.status === 'performed' ? (
        <div className="mb-24">
          <ProblemNotice
            problem={overtaken}
            copy="Your change was not saved: this inspection was marked performed while the page was open."
            fix="The page now shows the performed inspection and its final condition records."
          />
        </div>
      ) : null}
      {moveOut ? (
        <div className="grid grid-cols-1 items-start gap-24 lg:grid-cols-12">
          <div className="lg:col-span-5 xl:col-span-4">
            <VerifiedChargePanel inspection={i} reports={reports.data} />
          </div>
          <div className="flex min-w-0 flex-col gap-24 lg:col-span-7 xl:col-span-8">
            {conditions}
            {reportPanel}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-24">
          {conditions}
          {reportPanel}
        </div>
      )}
    </>
  );
}

const none = <span className="text-ink-2">None</span>;
const notRecorded = <span className="text-ink-2">Not recorded</span>;

function Conditions({ inspection, records, baselineCode }: { inspection: Inspection; records: ConditionRecord[]; baselineCode: string | undefined }) {
  const narrow = useNarrow();
  const mine = records.filter(r => r.inspectionCode === inspection.inspectionCode);
  if (inspection.kind === 'move_in') {
    if (!mine.length) {
      return <EmptyState title="No condition recorded" body="The checklist of this move-in inspection is empty. Condition records added to it appear here and become the baseline for move-out." />;
    }
    if (narrow) {
      return (
        <RowList
          label={`Condition records of ${inspection.inspectionCode}`}
          items={mine.map(r => ({
            key: r.conditionCode,
            title: r.assetCode,
            facts: [
              ['Condition', conditionText(r.conditionState)],
              ['Notes', r.notes ?? none],
              ['Recorded', <span className="tabular-nums">{formatDateTime(r.recordedAt)}</span>],
            ],
          }))}
        />
      );
    }
    return (
      <Table caption={`Condition records of ${inspection.inspectionCode}`}>
        <thead>
          <tr>
            <Th>Asset</Th>
            <Th>Condition</Th>
            <Th>Notes</Th>
            <Th>Recorded</Th>
          </tr>
        </thead>
        <tbody>
          {mine.map(r => (
            <tr key={r.conditionCode}>
              <Td className="whitespace-nowrap">{r.assetCode}</Td>
              <Td>{conditionText(r.conditionState)}</Td>
              <Td>{r.notes ?? none}</Td>
              <Td className="whitespace-nowrap tabular-nums">{formatDateTime(r.recordedAt)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    );
  }
  // Move-out: one row per asset in either checklist, move-in baseline beside the move-out record.
  const baseline = records.filter(r => baselineCode !== undefined && r.inspectionCode === baselineCode);
  const assets = [...new Set([...baseline, ...mine].map(r => r.assetCode))];
  if (!assets.length) {
    return <EmptyState title="No condition recorded" body="Neither this move-out inspection nor the stay's move-in inspection has condition records yet." />;
  }
  const rows = assets.map(asset => {
    const before = baseline.find(r => r.assetCode === asset);
    const after = mine.find(r => r.assetCode === asset);
    const changed = !!before && !!after && before.conditionState !== after.conditionState;
    return {
      asset,
      before: before ? conditionText(before.conditionState) : notRecorded,
      after: after ? <span className={changed ? 'font-label text-amber-ink' : undefined}>{conditionText(after.conditionState)}</span> : notRecorded,
      notes: after?.notes ?? none,
    };
  });
  const caption = `Condition of ${inspection.tenancyCode} at move-in and at move-out`;
  if (narrow) {
    return (
      <RowList
        label={caption}
        items={rows.map(r => ({ key: r.asset, title: r.asset, facts: [['At move-in', r.before], ['At move-out', r.after], ['Notes', r.notes]] }))}
      />
    );
  }
  return (
    <Table caption={caption}>
      <thead>
        <tr>
          <Th>Asset</Th>
          <Th>At move-in</Th>
          <Th>At move-out</Th>
          <Th>Move-out notes</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map(r => (
          <tr key={r.asset}>
            <Td className="whitespace-nowrap">{r.asset}</Td>
            <Td>{r.before}</Td>
            <Td>{r.after}</Td>
            <Td>{r.notes}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function Reports({ reports, inspection }: { reports: DamageReport[]; inspection: Inspection }) {
  const narrow = useNarrow();
  if (!reports.length) {
    return (
      <EmptyState
        title="No damage reports"
        body={
          inspection.kind === 'move_out'
            ? 'Reports filed during this move-out inspection appear here. A damage charge needs at least one of them verified as tenant-caused.'
            : 'Reports filed during this move-in inspection appear here.'
        }
      />
    );
  }
  const classification = (r: DamageReport) =>
    r.classification === 'undetermined' ? <span className="text-ink-2">{CLASSIFICATION[r.classification]}</span> : CLASSIFICATION[r.classification];
  const caption = `Damage reports of ${inspection.inspectionCode}`;
  if (narrow) {
    return (
      <RowList
        label={caption}
        items={reports.map(r => ({
          key: r.reportCode,
          title: r.reportCode,
          facts: [
            ['Found', r.description],
            ['Asset', r.assetCode ?? none],
            ['Classification', classification(r)],
            ['Status', REPORT_STATUS[r.status]],
          ],
        }))}
      />
    );
  }
  return (
    <Table caption={caption}>
      <thead>
        <tr>
          <Th>Report</Th>
          <Th>What was found</Th>
          <Th>Classification</Th>
          <Th>Status</Th>
        </tr>
      </thead>
      <tbody>
        {reports.map(r => (
          <tr key={r.reportCode}>
            <Td className="whitespace-nowrap">
              {r.reportCode}
              <span className="mt-2 block text-xs text-ink-2">{r.assetCode ?? 'No asset'}</span>
            </Td>
            <Td>{r.description}</Td>
            <Td className="whitespace-nowrap">{classification(r)}</Td>
            <Td className="whitespace-nowrap">{REPORT_STATUS[r.status]}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

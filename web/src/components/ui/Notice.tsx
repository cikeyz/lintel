import type { ApiProblem } from '../../api/client';
import { problemCopy } from '../../api/problems';

/** An API failure: what happened and how to fix it, with the server reason. */
export function ProblemNotice({ problem, action }: { problem: ApiProblem; action?: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-panel border border-danger/50 bg-danger-tint px-16 py-12">
      <p className="text-md font-strong text-danger">{problemCopy(problem)}</p>
      {problem.code !== 'NETWORK' && problem.code !== 'CONTRACT' ? <p className="mt-2 text-sm text-ink">Server reason: {problem.detail}</p> : null}
      {action ? <div className="mt-8">{action}</div> : null}
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <p role="status" className="px-16 py-24 text-md text-ink-2">
      {label}
    </p>
  );
}

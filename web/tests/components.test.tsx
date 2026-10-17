// @vitest-environment jsdom
// Shared component contract checks.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApiProblem } from '../src/api/client';
import { fieldErrors, problemCopy } from '../src/api/problems';
import { Availability } from '../src/components/Availability';
import { CapacityMeter } from '../src/components/CapacityMeter';
import { Button, ProblemNotice, TextField } from '../src/components/ui';

describe('CapacityMeter', () => {
  it('draws one cell per place with a text equivalent', () => {
    const { container } = render(<CapacityMeter capacity={4} occupants={3} />);
    expect(screen.getByRole('img', { name: '3 of 4 taken' })).toBeTruthy();
    expect(container.querySelectorAll('svg > rect')).toHaveLength(4);
  });
  it('names a restricted room', () => {
    render(<CapacityMeter capacity={2} occupants={0} restricted />);
    expect(screen.getByRole('img', { name: '0 of 2 taken, restricted' })).toBeTruthy();
  });
  it('switches to one bar above 12 places so the row never wraps', () => {
    const { container } = render(<CapacityMeter capacity={30} occupants={12} />);
    expect(container.querySelectorAll('svg > rect')).toHaveLength(2);
  });
});

describe('Availability', () => {
  it('uses the one badge only for restricted', () => {
    const { container, rerender } = render(<Availability value="occupied" />);
    expect(container.textContent).toBe('Occupied');
    rerender(<Availability value="restricted" />);
    expect(screen.getByText('Restricted').className).toContain('bg-amber-tint');
  });
});

describe('Button', () => {
  it('disables itself and keeps the verb while loading', () => {
    render(
      <Button variant="primary" loading loadingLabel="Recording payment">
        Record payment
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Recording payment' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });
});

describe('TextField', () => {
  it('wires the label and the error to the control', () => {
    render(<TextField label="Amount" error="Lower the amount." />);
    const input = screen.getByLabelText('Amount');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(input.getAttribute('aria-describedby') as string)?.textContent).toBe('Lower the amount.');
  });
});

describe('TC-NFR-USE-002-WEB-01 problems', () => {
  it('maps a 409 ALREADY_PAID to a fix and keeps the server reason', () => {
    const p = new ApiProblem(409, 'ALREADY_PAID', 'Payment exceeds the remaining due.', { details: [{ path: 'amountCentavos', message: 'too much' }] });
    render(<ProblemNotice problem={p} />);
    expect(screen.getByRole('alert').textContent).toContain('Lower the amount.');
    expect(screen.getByRole('alert').textContent).toContain('Payment exceeds the remaining due.');
    expect(fieldErrors(p)).toEqual({ amountCentavos: 'too much' });
  });
  it('has copy for every contract problem code', () => {
    const codes = ['INVALID_INPUT', 'INVALID_CREDENTIALS', 'SESSION_INVALID', 'FORBIDDEN', 'FORBIDDEN_ROLE', 'CSRF_ORIGIN', 'CSRF_TOKEN', 'NOT_FOUND', 'CAPACITY_EXCEEDED', 'OVERLAP_REJECTED', 'SPACE_RESTRICTED', 'ALREADY_ENDED', 'ALREADY_PAID', 'LAST_ADMIN', 'DUPLICATE_RESOURCE', 'UNPROCESSABLE', 'KEY_REUSE', 'RATE_LIMITED', 'ACCOUNT_LOCKED', 'INTERNAL'] as const;
    for (const code of codes) expect(problemCopy(new ApiProblem(400, code, 'x')).length).toBeGreaterThan(10);
  });
});

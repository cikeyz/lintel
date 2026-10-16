import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { parse } from 'yaml';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { schemas, jsonSchemas } from '../zod/index.ts';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('routes.json', root), 'utf8'));
const golden = JSON.parse(readFileSync(new URL('examples/1205-split.json', root), 'utf8'));
export function loadContract() { return parse(readFileSync(new URL('openapi.yaml', root), 'utf8')); }
const canonical = (value: any): any => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])])) : value;

export function checkContract(document: any) {
  const errors: string[] = [];
  const expected = jsonSchemas();
  const resolve = (value: any): any => value?.$ref?.startsWith('#/') ? value.$ref.slice(2).split('/').reduce((o: any, key: string) => o?.[key], document) : value;
  const wireParameter = (value: any) => {
    const { description, ...wire } = value || {};
    return wire;
  };
  const parameterSet = (values: any[]) => values.map(wireParameter).sort((a, b) => `${a.in}:${a.name}`.localeCompare(`${b.in}:${b.name}`));
  if (document.openapi !== '3.1.0') errors.push('OpenAPI version drift');
  if (document.info?.version !== manifest.version) errors.push('contract version drift');
  if (document['x-max-json-request-bytes'] !== 262144) errors.push('JSON body limit drift');
  for (const [key, name] of Object.entries({ Origin: 'Origin', CsrfToken: 'X-CSRF-Token', IdempotencyKey: 'Idempotency-Key' })) {
    const wanted = { name, in: 'header', required: true, schema: { type: 'string', minLength: 1 } };
    if (!isDeepStrictEqual(canonical(wireParameter(document.components?.parameters?.[key])), canonical(wanted))) errors.push(`header definition drift ${key}`);
  }
  for (const name of new Set([...Object.keys(expected), ...Object.keys(document.components?.schemas || {})])) {
    if (!isDeepStrictEqual(canonical(expected[name]), canonical(document.components?.schemas?.[name]))) errors.push(`schema drift ${name}`);
  }
  const pairs = Object.entries(document.paths || {}).flatMap(([path, methods]: any) => Object.keys(methods).filter(m => ['get', 'post', 'patch', 'delete', 'put'].includes(m)).map(m => `${m.toUpperCase()} ${path}`));
  const expectedPairs = manifest.routes.map((r: any) => `${r.method} ${r.path}`);
  if (new Set(expectedPairs).size !== expectedPairs.length) errors.push('duplicate manifest method/path');
  if (!isDeepStrictEqual([...pairs].sort(), [...expectedPairs].sort())) errors.push('method/path drift');
  for (const route of manifest.routes) {
    const op = document.paths?.[route.path]?.[route.method.toLowerCase()];
    if (!op) continue;
    const operation = `${route.method} ${route.path}`;
    const security = route.roles.length ? [{ SessionCookie: [] }, { DevelopmentSessionCookie: [] }] : [];
    if (!isDeepStrictEqual(op.security, security)) errors.push(`security drift ${operation}`);
    if (op.operationId !== route.operationId) errors.push(`operation ID drift ${operation}`);
    if (op['x-origin-required'] !== route.origin || op['x-idempotency'] !== (route.idempotent ? 'committed-domain-key' : 'auth-lifecycle-or-read')) errors.push(`mutation metadata drift ${operation}`);
    const pathParameters = [...route.path.matchAll(/\{([^}]+)\}/g)].map((match: any) => {
      const name = match[1];
      const schema = name === 'evidenceRef' ? { $ref: '#/components/schemas/EvidenceRef' }
        : route.path.startsWith('/v1/auth/users/') && name === 'id' ? { type: 'string', format: 'uuid' }
        : { $ref: '#/components/schemas/PublicCode' };
      return { name, in: 'path', required: true, schema };
    });
    if (!isDeepStrictEqual(canonical(parameterSet((op.parameters || []).filter((p: any) => p.in === 'path'))), canonical(parameterSet(pathParameters)))) errors.push(`path parameter drift ${operation}`);
    if (!isDeepStrictEqual(op['x-query-schema'], route.query ? { $ref: `#/components/schemas/${route.query}` } : undefined)) errors.push(`query schema drift ${operation}`);
    const query: any = route.query ? expected[route.query] : undefined;
    const alternatives: any[] = query ? query.anyOf || [query] : [];
    const properties = Object.assign({}, ...alternatives.map(s => s.properties || {}));
    const required = new Set<string>((alternatives[0]?.required || []).filter((name: string) => alternatives.every(s => s.required?.includes(name))));
    const queryParameters = Object.entries(properties).map(([name, schema]) => ({ name, in: 'query', required: required.has(name), schema }));
    if (!isDeepStrictEqual(canonical(parameterSet((op.parameters || []).filter((p: any) => p.in === 'query'))), canonical(parameterSet(queryParameters)))) errors.push(`query parameter drift ${operation}`);
    const refNames = (op.parameters || []).filter((p: any) => p.$ref).map((p: any) => p.$ref);
    const needed = [route.origin ? 'Origin' : null, route.csrf ? 'CsrfToken' : null, route.idempotent ? 'IdempotencyKey' : null].filter(Boolean).map(n => `#/components/parameters/${n}`);
    if (!isDeepStrictEqual(refNames.sort(), needed.sort())) errors.push(`header drift ${route.method} ${route.path}`);
    if (!isDeepStrictEqual(op['x-roles'], route.roles) || op['x-property-scope'] !== route.scope) errors.push(`role/scope drift ${route.method} ${route.path}`);
    if (!isDeepStrictEqual(op['x-requirements'], route.requirements)) errors.push(`requirement drift ${route.method} ${route.path}`);
    const body = op.requestBody?.content?.['application/json']?.schema?.$ref;
    if (body !== (route.body ? `#/components/schemas/${route.body}` : undefined)) errors.push(`request drift ${route.method} ${route.path}`);
    if (route.body && op.requestBody?.required !== true) errors.push(`required request body drift ${operation}`);
    const response = op.responses?.[String(route.success)]?.content?.['application/json']?.schema?.$ref;
    if (response !== (route.response ? `#/components/schemas/${route.response}` : undefined)) errors.push(`response drift ${route.method} ${route.path}`);
    if (route.roles.some((role: string) => !['admin', 'landlord', 'tenant'].includes(role))) errors.push(`unknown role ${route.path}`);
    if (route.method === 'GET' && (route.csrf || route.idempotent || route.body)) errors.push(`mutating GET metadata ${route.path}`);
    for (const [status, response] of Object.entries(op.responses || {}) as any) {
      const resp = resolve(response);
      if (!resp) { errors.push(`missing response definition ${route.path} ${status}`); continue; }
      if (!resp.headers?.['Cache-Control'] || !resp.headers?.['X-Content-Type-Options']) errors.push(`security response header drift ${route.path} ${status}`);
      if (Number(status) >= 400 && !resp.content?.['application/problem+json']) errors.push(`problem response drift ${route.path} ${status}`);
      if (Number(status) === 429 && !resp.headers?.['Retry-After']) errors.push(`retry header drift ${route.path}`);
    }
    // BR-AUTH-12 renewal rotation: every authenticated success may carry a fresh session cookie.
    if (route.roles.length && !op.responses?.[String(route.success)]?.headers?.['Set-Cookie']) errors.push(`session rotation Set-Cookie drift ${operation}`);
    if (route.response?.endsWith('Page') && (!op.responses?.[String(route.success)]?.headers?.Link || !op.responses?.[String(route.success)]?.headers?.['X-Total-Count'])) errors.push(`pagination header drift ${route.path}`);
  }
  for (const status of [400, 403, 404, 409, 422, 429, 500]) {
    if (!document.components?.responses?.[`Problem${status}`]?.headers?.['Set-Cookie']) errors.push(`session rotation Set-Cookie drift Problem${status}`);
  }
  for (const [key, name] of Object.entries({ SessionCookie: '__Host-rt_session', DevelopmentSessionCookie: 'rt_session_dev' })) {
    const scheme = document.components?.securitySchemes?.[key];
    if (scheme?.name !== name || scheme?.type !== 'apiKey' || scheme?.in !== 'cookie') errors.push(`cookie header lock drift ${key}`);
  }
  const serialized = JSON.stringify(document);
  if (/X-Service|X-Signature|X-Nonce|DORMCARE_HMAC|__stub/.test(serialized)) errors.push('retired service/stub surface present');
  function refs(value: any) {
    if (!value || typeof value !== 'object') return;
    if (value.$ref) {
      if (!value.$ref.startsWith('#/')) errors.push(`external/non-component ref ${value.$ref}`);
      else {
        const target = value.$ref.slice(2).split('/').reduce((o: any, k: string) => o?.[k], document);
        if (target === undefined) errors.push(`unresolved ref ${value.$ref}`);
      }
    }
    Object.values(value).forEach(refs);
  }
  refs(document);
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  let compiled = 0;
  for (const [name, schema] of Object.entries(document.components?.schemas || {})) {
    try { ajv.compile(schema as any); compiled++; } catch (err) { errors.push(`invalid JSON Schema ${name}: ${(err as Error).message}`); }
  }
  const parsed = schemas.GoldenScenario.safeParse(golden);
  if (!parsed.success) errors.push('golden Zod shape invalid');
  try { if (!ajv.compile(document.components.schemas.GoldenScenario)(golden)) errors.push('golden YAML JSON Schema invalid'); } catch { errors.push('golden JSON Schema could not compile'); }
  const allocations = golden.charges.flatMap((c: any) => c.allocations);
  if (golden.charges.length !== 5 || allocations.length !== 23) errors.push('golden charge/allocation count');
  for (const c of golden.charges) {
    if (c.allocations.reduce((n: number, a: any) => n + a.amountCentavos, 0) !== c.amountCentavos) errors.push(`golden variance ${c.chargeCode}`);
    if (new Set(c.allocations.map((a: any) => a.tenancyCode)).size !== c.allocations.length) errors.push(`golden duplicate recipient ${c.chargeCode}`);
  }
  const core = golden.charges.slice(0, 3);
  const perTenant = (code: string) => core.flatMap((c: any) => c.allocations).filter((a: any) => a.tenancyCode === code).reduce((n: number, a: any) => n + a.amountCentavos, 0);
  if (perTenant('TEN-1205-01') !== 110000 || perTenant('TEN-1205-05') !== 140000 || perTenant('TEN-1205-06') !== 50000 || core.reduce((n: number, c: any) => n + c.amountCentavos, 0) !== 630000) errors.push('golden A1/core sum drift');
  const s = golden.statement;
  if (s.items.length !== 5 || s.items.some((i: any) => i.amountCentavos === 0) || s.items.reduce((n: number, i: any) => n + i.amountCentavos, 0) !== 555000 || s.billedCentavos !== 555000 || s.previousBalanceCentavos !== 0 || s.totalDueCentavos !== 555000) errors.push('golden A2/five stored line drift');
  const m = golden.moveOut;
  if (m.damageCentavos !== 150000 || m.depositHeldCentavos !== 400000 || m.depositAppliedCentavos !== 150000 || m.depositRefundedCentavos !== 250000 || m.depositAppliedCentavos + m.depositRefundedCentavos !== m.depositHeldCentavos) errors.push('golden care/deposit drift');
  const prd = readFileSync(new URL('../../docs/01-requirements/prd.md', import.meta.url), 'utf8');
  const known = new Set([...prd.matchAll(/FR-\d{3}/g)].map(m => m[0]));
  const nfr = readFileSync(new URL('../../docs/01-requirements/nfr.md', import.meta.url), 'utf8');
  for (const route of manifest.routes) for (const req of route.requirements) if (!known.has(req) && !nfr.includes(req)) errors.push(`unknown route requirement ${req}`);
  return { errors, passed: errors.length === 0, metrics: { schemas: compiled, authoredMethodPathPairs: expectedPairs.length, sourceBaselinePairs: manifest.baselinePairs, goldenCharges: golden.charges.length, goldenAllocations: allocations.length, storedStatementLines: s.items.length }, limitation: 'Authored interface/shape/drift only; no Hono routes or PostgreSQL behavior executed.' };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = checkContract(loadContract());
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.passed ? 0 : 1;
}

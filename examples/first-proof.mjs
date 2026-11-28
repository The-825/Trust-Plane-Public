import { pathToFileURL } from 'node:url';

export const request = Object.freeze({
  skill: 'evidence.document_diff',
  input: Object.freeze({ before: 'Capacity: 24 ounces\nDelivery: not specified', after: 'Capacity: 24 ounces\nDelivery: overnight' }),
});

function originUrl(value) {
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
      !(url.protocol === 'https:' || (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)))) {
    throw new Error('Use an HTTPS origin, or HTTP on localhost, without a path, credentials or query.');
  }
  return url;
}

const REQUEST_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{7,63}$/;

// Default behavior is unchanged. Passing requestId (CLI: --request-id) is an explicit opt-in for the Test-only approved evidence claim: the same
// skill and input go to /customer/test-evidence/execute with the exact request ID, and the origin must be named, never defaulted. One attempt, no retries.
export async function firstProof({ origin, run = false, token, requestId, fetchImpl = fetch } = {}) {
  const claimMode = requestId !== undefined;
  if (claimMode) {
    if (typeof requestId !== 'string' || !REQUEST_ID.test(requestId)) throw new Error('Use the request ID shown for your approved Test request.');
    if (origin === undefined) throw new Error('Name the exact Test origin with --origin. It is never defaulted for an approved request.');
  }
  const url = new URL(claimMode ? '/customer/test-evidence/execute' : '/v1/execute', originUrl(origin === undefined ? 'https://trust.the825.co' : origin));
  const payload = claimMode ? { requestId, skill: request.skill, input: request.input } : request;
  if (!run) return {
    mode: 'preview_only', networkRequests: 0, endpoint: url.href, request: payload,
    expected: { changed: true, method: 'line_lcs_v1' },
    boundary: 'This previews a synthetic document comparison. No service ran and no claim was fact-checked.',
    next: claimMode
      ? 'To execute once, supply the claimed Test credential as TRUST_PLANE_TOKEN in the environment (never as an argument) and add --run. It works once, for 30 minutes. No automatic retries.'
      : 'To execute once, supply TRUST_PLANE_TOKEN in the environment and add --run. This may consume a governed operation. No automatic retries.',
  };
  if (typeof token !== 'string' || !token.trim() || /[\r\n]/.test(token)) throw new Error('Set TRUST_PLANE_TOKEN to a scoped credential with evidence:run.');
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(claimMode
      ? 'No confirmed response. The one attempt may already be used. Do not retry; the account owner can check the request status. This client did not retry.'
      : 'No confirmed response. Check the endpoint and account usage before retrying. This client did not retry.');
  }
  if (!response.ok) {
    await response.body?.cancel();
    const guidance = claimMode
      ? { 401: 'Check the credential. It works once, for 30 minutes.', 403: 'Check that --origin is the exact approved Test origin.', 404: 'Check the request ID and origin. Approved Test requests may be unavailable.',
        409: 'The attempt was already used or the credential expired. Do not retry; ask the account owner to check the request status.', 422: 'The request must be exactly the approved request, skill and input.',
        429: 'Check rate limits before retrying.' }
      : { 401: 'Check the credential.', 403: 'Check evidence:run permission.', 402: 'Check plan allowance.', 429: 'Check rate limits before retrying.' };
    throw new Error(`Request returned HTTP ${response.status}. ${guidance[response.status] || 'Check service status before retrying.'} No automatic retry.`);
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error('The service returned no response body.');
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 65_536) { await reader.cancel(); throw new Error('Response exceeded the example client limit.'); }
    chunks.push(value);
  }
  let result;
  try { result = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new Error('The service returned invalid JSON.'); }
  if (result.result?.changed !== true || result.verification?.method !== 'line_lcs_v1' ||
      !/^[a-f0-9]{64}$/.test(result.evidence?.inputDigest || '') || !/^[a-f0-9]{64}$/.test(result.evidence?.resultDigest || '')) {
    throw new Error('Response did not match the synthetic comparison contract.');
  }
  if (claimMode && result.binding?.requestId !== requestId) throw new Error('Response did not match the approved request.');
  return {
    mode: 'executed', ...(claimMode ? { requestId, completionEventId: result.binding.completionEventId } : {}), changed: true, method: result.verification.method,
    inputDigest: result.evidence.inputDigest, resultDigest: result.evidence.resultDigest,
    boundary: 'The service detected a text change. It did not verify delivery, factual truth, Copyworthy, or an agent recovery.',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    let run = false;
    let origin;
    let requestId;
    for (let i = 0; i < args.length; i += 1) {
      if (args[i] === '--run') run = true;
      else if (args[i] === '--origin' && args[i + 1]) origin = args[++i];
      else if (args[i] === '--request-id' && args[i + 1]) requestId = args[++i];
      else throw new Error('Usage: node first-proof.mjs [--origin https://your-host] [--request-id ID] [--run]');
    }
    process.stdout.write(`${JSON.stringify(await firstProof({ origin, run, token: process.env.TRUST_PLANE_TOKEN, requestId }), null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof TypeError ? 'Invalid origin or response. Check the documented example.' : error.message}\n`);
    process.exitCode = 1;
  }
}

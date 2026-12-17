import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAttemptServiceWorkerRegistration,
  isValidServiceWorkerScriptResponse,
} from './registerPwa';

test('canAttemptServiceWorkerRegistration blocks embedded iframes and unsupported browsers', () => {
  assert.equal(
    canAttemptServiceWorkerRegistration({hasServiceWorker: true, isEmbeddedIframe: false}),
    true
  );
  assert.equal(
    canAttemptServiceWorkerRegistration({hasServiceWorker: true, isEmbeddedIframe: true}),
    false
  );
  assert.equal(
    canAttemptServiceWorkerRegistration({hasServiceWorker: false, isEmbeddedIframe: false}),
    false
  );
});

test('isValidServiceWorkerScriptResponse rejects redirects, HTML fallback, and non-2xx responses', () => {
  assert.equal(
    isValidServiceWorkerScriptResponse({
      ok: true,
      redirected: false,
      type: 'basic',
      status: 200,
      contentType: 'text/javascript; charset=utf-8',
    }),
    true
  );

  // Cloud Run / AI Studio auth proxy 302 redirect (manual mode yields opaqueredirect, status 0)
  assert.equal(
    isValidServiceWorkerScriptResponse({
      ok: false,
      redirected: false,
      type: 'opaqueredirect',
      status: 0,
      contentType: null,
    }),
    false
  );

  assert.equal(
    isValidServiceWorkerScriptResponse({
      ok: true,
      redirected: true,
      type: 'basic',
      status: 200,
      contentType: 'application/javascript',
    }),
    false
  );

  assert.equal(
    isValidServiceWorkerScriptResponse({
      ok: true,
      redirected: false,
      type: 'basic',
      status: 200,
      contentType: 'text/html; charset=utf-8',
    }),
    false
  );
});

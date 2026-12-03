import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmail,
  isValidOtp,
  sanitizeRedirectPath,
  sanitizeProxySegments,
  validateUploadFile,
  extractBackendNextSteps,
  formatConfidencePercent,
  filterEditorialPlants,
  filterMasterCropCatalog,
  encryptSession,
  decryptSession,
  verifyCsrfRequest,
  buildSessionCookieHeader,
  isSecureRequest,
} from './session';
import { matchAllowedProxyRoute } from './serverApi';
import { resolveApiBaseUrl, buildApiUrl } from './api';
import { EDITORIAL_BOTANICAL_PLANTS } from './botanicalData';
import { cleanCropDisplayName, getLocalizedCatalogCropLabel } from './validation';

test('email and OTP validation enforce backend OpenAPI constraints', () => {
  assert.equal(isValidEmail('farmer@example.com'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail(''), false);

  assert.equal(isValidOtp('123456'), true);
  assert.equal(isValidOtp('12345'), false);
  assert.equal(isValidOtp('12a456'), false);
});

test('sanitizeRedirectPath blocks open redirects and allows internal app routes', () => {
  assert.equal(sanitizeRedirectPath('/app/diagnose'), '/app/diagnose');
  assert.equal(sanitizeRedirectPath('/app/crops?tab=active'), '/app/crops?tab=active');
  assert.equal(sanitizeRedirectPath('/onboarding'), '/onboarding');
  assert.equal(sanitizeRedirectPath('https://evil.example.com'), '/app');
  assert.equal(sanitizeRedirectPath('//evil.example.com/app'), '/app');
  assert.equal(sanitizeRedirectPath('/\\evil.com'), '/app');
  assert.equal(sanitizeRedirectPath('/admin'), '/app');
});

test('sanitizeProxySegments blocks traversal and allows clean segments', () => {
  assert.deepEqual(sanitizeProxySegments(['crops', 'catalog']), ['crops', 'catalog']);
  assert.equal(sanitizeProxySegments(['..', 'etc', 'passwd']), null);
  assert.equal(sanitizeProxySegments(['media', '..%2Fsecret']), null);
  assert.equal(sanitizeProxySegments([]), null);
});

test('matchAllowedProxyRoute permits only documented v1 OpenAPI endpoints', () => {
  assert.deepEqual(matchAllowedProxyRoute('GET', ['crops', 'catalog']), {
    allowed: true,
    requireAuth: false,
  });
  assert.equal(matchAllowedProxyRoute('POST', ['diagnoses']).allowed, true);
  assert.equal(matchAllowedProxyRoute('PATCH', ['diagnoses', 'diag-1']).allowed, true);
  assert.equal(matchAllowedProxyRoute('POST', ['assistant', 'message']).allowed, true);
  assert.equal(matchAllowedProxyRoute('POST', ['voice', 'tts']).binaryResponse, true);
  assert.equal(matchAllowedProxyRoute('GET', ['media', 'user-1', 'leaf.jpg']).binaryResponse, true);
  assert.equal(matchAllowedProxyRoute('DELETE', ['me']).allowed, false);
  assert.equal(matchAllowedProxyRoute('GET', ['admin', 'secrets']).allowed, false);
});

test('validateUploadFile enforces MIME allowlist and 10MB cap', () => {
  assert.equal(validateUploadFile('image/jpeg', 1024, 'image').valid, true);
  assert.equal(validateUploadFile('image/svg+xml', 1024, 'image').valid, false);
  assert.equal(validateUploadFile('image/png', 0, 'image').valid, false);
  assert.equal(validateUploadFile('image/png', 11 * 1024 * 1024, 'image').valid, false);
  assert.equal(validateUploadFile('audio/webm;codecs=opus', 4096, 'audio').valid, true);
  assert.equal(validateUploadFile('application/pdf', 2048, 'audio').valid, false);
});

test('extractBackendNextSteps only exposes backend-provided remedies and never invents them', () => {
  const emptySteps = extractBackendNextSteps({
    disease_name: 'Early Blight',
    crop: 'Tomato',
    resolved: false,
  });
  assert.equal(emptySteps.hasAny, false);

  const populated = extractBackendNextSteps({
    disease_name: 'Early Blight',
    crop: 'Tomato',
    resolved: false,
    organic_remedies: ['Apply neem oil spray', '   '],
    chemical_treatments: ['Mancozeb 75% WP'],
    preventive_measures: ['Avoid overhead irrigation'],
  });
  assert.equal(populated.hasAny, true);
  assert.deepEqual(populated.organic, ['Apply neem oil spray']);
  assert.deepEqual(populated.chemical, ['Mancozeb 75% WP']);
  assert.deepEqual(populated.preventive, ['Avoid overhead irrigation']);
});

test('formatConfidencePercent normalizes both 0..1 and 0..100 values', () => {
  assert.equal(formatConfidencePercent(0.87), '87%');
  assert.equal(formatConfidencePercent(92.4), '92%');
  assert.equal(formatConfidencePercent(null), null);
});

test('AES-256-GCM session encryption round-trips and rejects tampering', () => {
  const secret = 'unit-test-session-secret-key';
  const payload = {
    accessToken: 'jwt-access-token',
    refreshToken: 'jwt-refresh-token',
    user: { id: 'u-123', email: 'grower@example.com' },
    issuedAt: 1700000000000,
  };
  const sealed = encryptSession(payload, secret);
  assert.deepEqual(decryptSession(sealed, secret), payload);
  assert.equal(decryptSession(`${sealed.slice(0, -2)}AA`, secret), null);
  assert.equal(decryptSession(sealed, 'different-secret'), null);

  // Process-wide ephemeral key works consistently when SESSION_SECRET is unset
  const ephemeralSealed = encryptSession(payload);
  assert.deepEqual(decryptSession(ephemeralSealed), payload);
});

test('buildSessionCookieHeader and isSecureRequest adapt between HTTPS iframe and local HTTP', () => {
  const httpsReq = new Request('http://localhost:3000/api/auth/otp-verify', {
    method: 'POST',
    headers: { 'x-forwarded-proto': 'https' },
  });
  const cloudRunNginxReq = new Request('http://localhost:3000/api/auth/otp-verify', {
    method: 'POST',
    headers: {
      host: 'localhost:3000',
      'x-forwarded-proto': 'http',
      'x-forwarded-host': 'ais-dev-by6tsf2tn452hvrmr46oy5-87044125973.asia-east1.run.app',
      origin: 'https://ais-dev-by6tsf2tn452hvrmr46oy5-87044125973.asia-east1.run.app',
    },
  });
  const cloudRunGetReq = new Request('http://localhost:3000/api/auth/session', {
    method: 'GET',
    headers: {
      host: 'localhost:3000',
      'x-forwarded-proto': 'http',
      'x-forwarded-host': 'ais-dev-by6tsf2tn452hvrmr46oy5-87044125973.asia-east1.run.app',
    },
  });
  const httpReq = new Request('http://localhost:3000/api/auth/otp-verify', {
    method: 'POST',
    headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
  });

  assert.equal(isSecureRequest(httpsReq), true);
  assert.equal(isSecureRequest(cloudRunNginxReq), true);
  assert.equal(isSecureRequest(cloudRunGetReq), true);
  assert.equal(isSecureRequest(httpReq), false);

  const secureHeader = buildSessionCookieHeader('tok', false, true);
  assert.match(secureHeader, /HttpOnly/);
  assert.match(secureHeader, /Secure/);
  assert.match(secureHeader, /SameSite=None/);
  assert.match(secureHeader, /Partitioned/);

  const localHeader = buildSessionCookieHeader('tok', false, false);
  assert.match(localHeader, /HttpOnly/);
  assert.match(localHeader, /SameSite=Lax/);
  assert.doesNotMatch(localHeader, /Partitioned/);
});

test('verifyCsrfRequest enforces same-origin or X-Requested-With on mutations', () => {
  assert.equal(verifyCsrfRequest(new Request('https://app.example.com/api/me', { method: 'GET' })), true);
  assert.equal(
    verifyCsrfRequest(
      new Request('https://app.example.com/api/crops', {
        method: 'POST',
        headers: { origin: 'https://app.example.com', host: 'app.example.com' },
      })
    ),
    true
  );
  assert.equal(
    verifyCsrfRequest(
      new Request('https://app.example.com/api/crops', {
        method: 'POST',
        headers: { origin: 'https://attacker.example.com', host: 'app.example.com' },
      })
    ),
    false
  );
  assert.equal(
    verifyCsrfRequest(
      new Request('https://app.example.com/api/crops', {
        method: 'POST',
        headers: { 'x-requested-with': 'XMLHttpRequest' },
      })
    ),
    true
  );
});

test('explore catalog filters match scientific names, common names, and Hindi aliases', () => {
  const solanaceae = filterEditorialPlants(EDITORIAL_BOTANICAL_PLANTS, '', 'Solanaceae');
  assert.equal(solanaceae.length, 1);
  assert.equal(solanaceae[0].scientificName, 'Solanum lycopersicum');

  const byScientific = filterEditorialPlants(EDITORIAL_BOTANICAL_PLANTS, 'triticum', 'All');
  assert.equal(byScientific.length, 1);
  assert.equal(byScientific[0].commonName, 'Bread Wheat');

  const mockCatalog = [
    {
      id: 'crop-tomato',
      name: 'Tomato (Abhinav)',
      hindi_name: 'टमाटर (अभिनव)',
      marathi_name: 'टोमॅटो',
      variety: 'Syngenta Abhinav F1',
      category: 'Tomato',
      icon: '🍅',
      aliases: ['tamatar', 'tomato'],
    },
  ];
  assert.equal(filterMasterCropCatalog(mockCatalog, 'tamatar', 'All').length, 1);
  assert.equal(filterMasterCropCatalog(mockCatalog, 'wheat', 'All').length, 0);
});

test('resolveApiBaseUrl follows env priority order and NODE_ENV fallback', () => {
  const mutableEnv = process.env as Record<string, string | undefined>;
  const prevPublic = mutableEnv.NEXT_PUBLIC_API_URL;
  const prevServer = mutableEnv.PLANT_SCIENTIST_API_URL;
  const prevNodeEnv = mutableEnv.NODE_ENV;

  try {
    mutableEnv.NEXT_PUBLIC_API_URL = ' http://127.0.0.1:8000/ ';
    mutableEnv.PLANT_SCIENTIST_API_URL = 'https://staging.example.com';
    mutableEnv.NODE_ENV = 'production';
    assert.equal(resolveApiBaseUrl(), 'http://127.0.0.1:8000');

    delete mutableEnv.NEXT_PUBLIC_API_URL;
    mutableEnv.PLANT_SCIENTIST_API_URL = 'https://staging.example.com///';
    assert.equal(resolveApiBaseUrl(), 'https://staging.example.com');

    delete mutableEnv.PLANT_SCIENTIST_API_URL;
    mutableEnv.NODE_ENV = 'development';
    assert.equal(resolveApiBaseUrl(), 'http://127.0.0.1:8000');

    mutableEnv.NODE_ENV = 'production';
    assert.equal(resolveApiBaseUrl(), 'https://plant-scienctist.onrender.com');
    assert.equal(buildApiUrl('/api/proxy/crops'), '/api/proxy/crops');
    assert.equal(buildApiUrl('/v1/crops'), 'https://plant-scienctist.onrender.com/v1/crops');
  } finally {
    if (prevPublic === undefined) delete mutableEnv.NEXT_PUBLIC_API_URL;
    else mutableEnv.NEXT_PUBLIC_API_URL = prevPublic;
    if (prevServer === undefined) delete mutableEnv.PLANT_SCIENTIST_API_URL;
    else mutableEnv.PLANT_SCIENTIST_API_URL = prevServer;
    if (prevNodeEnv === undefined) delete mutableEnv.NODE_ENV;
    else mutableEnv.NODE_ENV = prevNodeEnv;
  }
});

test('cleanCropDisplayName removes parenthetical cultivar suffix and hides Hindi when language is en', () => {
  assert.equal(cleanCropDisplayName('Chilli (Teja)'), 'Chilli');
  assert.equal(cleanCropDisplayName('हरी मिर्च (तेजा)'), 'हरी मिर्च');
  assert.equal(cleanCropDisplayName('Paddy / Rice (Pusa 1121)'), 'Paddy / Rice');

  const sampleCrop = {
    name: 'Chilli (Teja)',
    hindi_name: 'हरी मिर्च (तेजा)',
    marathi_name: 'मिरची (तेजा)',
  };

  assert.deepEqual(getLocalizedCatalogCropLabel(sampleCrop, 'en'), {
    primaryName: 'Chilli',
    secondaryName: null,
  });
  assert.deepEqual(getLocalizedCatalogCropLabel(sampleCrop, 'hi'), {
    primaryName: 'Chilli',
    secondaryName: 'हरी मिर्च',
  });
  assert.deepEqual(getLocalizedCatalogCropLabel(sampleCrop, 'mr'), {
    primaryName: 'Chilli',
    secondaryName: 'मिरची',
  });
});

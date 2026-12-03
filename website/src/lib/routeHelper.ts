import { NextResponse } from 'next/server';
import { buildSessionCookieHeader, isSecureRequest, verifyCsrfRequest } from './session';
import type { UpstreamCallResult } from './serverApi';

export function csrfForbiddenResponse(): NextResponse {
  return NextResponse.json(
    { detail: 'Request origin could not be verified.' },
    { status: 403 }
  );
}

export function guardCsrf(request: Request): NextResponse | null {
  if (!verifyCsrfRequest(request)) {
    return csrfForbiddenResponse();
  }
  return null;
}

export function fromUpstreamResult<T>(
  result: UpstreamCallResult<T>,
  requestOrSecure: Request | boolean = true
): NextResponse {
  const response = result.ok
    ? NextResponse.json(result.data, { status: result.status })
    : NextResponse.json({ detail: result.error || 'Request failed' }, { status: result.status });

  if (result.refreshedSessionHeader) {
    response.headers.append('Set-Cookie', result.refreshedSessionHeader);
  } else if (result.sessionExpired) {
    const isSecure =
      typeof requestOrSecure === 'boolean' ? requestOrSecure : isSecureRequest(requestOrSecure);
    response.headers.append('Set-Cookie', buildSessionCookieHeader('', true, isSecure));
  }

  return response;
}

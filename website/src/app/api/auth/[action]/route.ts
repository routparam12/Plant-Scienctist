import { NextResponse } from 'next/server';
import { callBackendJson, getServerSession } from '@/lib/serverApi';
import {
  buildSessionCookieHeader,
  encryptSession,
  isSecureRequest,
  isValidEmail,
  isValidOtp,
  verifyCsrfRequest,
} from '@/lib/session';
import type { AuthSessionTokens, AuthUser, OtpVerifyResponse, ProfileResponse } from '@/lib/types';

export async function GET(
  request: Request,
  context: { params: Promise<{ action: string }> }
) {
  const { action } = await context.params;
  if (action !== 'session') {
    return NextResponse.json({ detail: 'Not found.' }, { status: 404 });
  }

  const secure = isSecureRequest(request);
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null, profile: null });
  }

  const authCheck = await callBackendJson<{ user: AuthUser }>('/v1/auth/me', {
    requireAuth: true,
    timeoutMs: 60000,
  });
  if (!authCheck.ok || !authCheck.data?.user) {
    const res = NextResponse.json({ authenticated: false, user: null, profile: null });
    if (authCheck.status === 401 || authCheck.sessionExpired) {
      res.headers.append('Set-Cookie', buildSessionCookieHeader('', true, secure));
    }
    return res;
  }

  const profileRes = await callBackendJson<ProfileResponse>('/v1/me', {
    requireAuth: true,
    timeoutMs: 60000,
  });
  const res = NextResponse.json({
    authenticated: true,
    user: authCheck.data.user,
    profile: profileRes.ok ? profileRes.data : null,
  });

  const refreshed = profileRes.refreshedSessionHeader || authCheck.refreshedSessionHeader;
  if (refreshed) res.headers.append('Set-Cookie', refreshed);
  return res;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ action: string }> }
) {
  if (!verifyCsrfRequest(request)) {
    return NextResponse.json({ detail: 'Request origin could not be verified.' }, { status: 403 });
  }

  const secure = isSecureRequest(request);
  const { action } = await context.params;

  if (action === 'logout') {
    const session = await getServerSession();
    if (session) {
      await callBackendJson('/v1/auth/logout', {
        method: 'POST',
        requireAuth: true,
        timeoutMs: 25000,
      });
    }
    const res = NextResponse.json({ success: true, message: 'Logged out successfully' });
    res.headers.append('Set-Cookie', buildSessionCookieHeader('', true, secure));
    return res;
  }

  if (action === 'refresh') {
    const session = await getServerSession();
    if (!session?.refreshToken) {
      return NextResponse.json({ detail: 'No active session to refresh.' }, { status: 401 });
    }
    const result = await callBackendJson<AuthSessionTokens>('/v1/auth/refresh', {
      method: 'POST',
      jsonBody: { refresh_token: session.refreshToken },
      timeoutMs: 60000,
    });
    if (!result.ok || !result.data?.access_token || !result.data?.refresh_token) {
      const res = NextResponse.json({ detail: result.error || 'Unable to refresh session.' }, { status: 401 });
      res.headers.append('Set-Cookie', buildSessionCookieHeader('', true, secure));
      return res;
    }
    const sealed = encryptSession({
      accessToken: result.data.access_token,
      refreshToken: result.data.refresh_token,
      user: session.user,
      issuedAt: Date.now(),
    });
    const res = NextResponse.json({ authenticated: true, user: session.user });
    res.headers.append('Set-Cookie', buildSessionCookieHeader(sealed, false, secure));
    return res;
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ detail: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (action === 'otp-request') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!isValidEmail(email)) {
      return NextResponse.json({ detail: 'Please enter a valid email address.' }, { status: 422 });
    }
    const result = await callBackendJson('/v1/auth/otp/request', {
      method: 'POST',
      jsonBody: { email },
      timeoutMs: 60000,
    });
    return result.ok
      ? NextResponse.json(result.data, { status: result.status })
      : NextResponse.json({ detail: result.error || 'Unable to send OTP.' }, { status: result.status });
  }

  if (action === 'otp-verify') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const token = typeof body.token === 'string' ? body.token.trim() : '';
    if (!isValidEmail(email)) {
      return NextResponse.json({ detail: 'Please enter a valid email address.' }, { status: 422 });
    }
    if (!isValidOtp(token)) {
      return NextResponse.json({ detail: 'Enter the 6-digit verification code sent to your email.' }, { status: 422 });
    }

    const result = await callBackendJson<OtpVerifyResponse>('/v1/auth/otp/verify', {
      method: 'POST',
      jsonBody: { email, token },
      timeoutMs: 60000,
    });
    if (!result.ok || !result.data?.session?.access_token || !result.data?.user?.id) {
      return NextResponse.json(
        { detail: result.error || 'Invalid or expired OTP.' },
        { status: result.status || 401 }
      );
    }

    const sealed = encryptSession({
      accessToken: result.data.session.access_token,
      refreshToken: result.data.session.refresh_token,
      user: result.data.user,
      issuedAt: Date.now(),
    });
    const res = NextResponse.json({
      user: result.data.user,
      is_new_user: Boolean(result.data.is_new_user),
      profile: result.data.profile ?? null,
    });
    res.headers.append('Set-Cookie', buildSessionCookieHeader(sealed, false, secure));
    return res;
  }

  if (action === 'oauth-callback') {
    const authCode = typeof body.auth_code === 'string' ? body.auth_code.trim() : '';
    if (!authCode) {
      return NextResponse.json({ detail: 'Authorization code is required.' }, { status: 422 });
    }
    const result = await callBackendJson<{ user: AuthUser; session: AuthSessionTokens }>(
      '/v1/auth/oauth/callback',
      { method: 'POST', jsonBody: { auth_code: authCode }, timeoutMs: 60000 }
    );
    if (!result.ok || !result.data?.session?.access_token || !result.data?.user?.id) {
      return NextResponse.json(
        { detail: result.error || 'OAuth exchange failed.' },
        { status: result.status || 400 }
      );
    }
    const sealed = encryptSession({
      accessToken: result.data.session.access_token,
      refreshToken: result.data.session.refresh_token,
      user: result.data.user,
      issuedAt: Date.now(),
    });
    const res = NextResponse.json({ user: result.data.user });
    res.headers.append('Set-Cookie', buildSessionCookieHeader(sealed, false, secure));
    return res;
  }

  return NextResponse.json({ detail: 'Unknown auth action.' }, { status: 404 });
}

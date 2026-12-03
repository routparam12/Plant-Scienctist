import { NextResponse } from 'next/server';
import { callBackendBinary, callBackendJson, matchAllowedProxyRoute } from '@/lib/serverApi';
import {
  buildSessionCookieHeader,
  isSecureRequest,
  sanitizeProxySegments,
  validateUploadFile,
  verifyCsrfRequest,
} from '@/lib/session';

async function handleProxy(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  if (!verifyCsrfRequest(request)) {
    return NextResponse.json({ detail: 'Request origin could not be verified.' }, { status: 403 });
  }

  const secure = isSecureRequest(request);

  const { path: rawSegments } = await context.params;
  const segments = sanitizeProxySegments(rawSegments);
  if (!segments) {
    return NextResponse.json({ detail: 'Invalid resource path.' }, { status: 400 });
  }

  const routePolicy = matchAllowedProxyRoute(request.method, segments);
  if (!routePolicy.allowed) {
    return NextResponse.json({ detail: 'Endpoint not permitted.' }, { status: 404 });
  }

  const upstreamPath = `/v1/${segments.map((s) => encodeURIComponent(s)).join('/')}`;
  const method = request.method.toUpperCase() as 'GET' | 'POST' | 'PATCH' | 'DELETE';

  // Binary streaming responses (GET /v1/media/{path}, POST /v1/voice/tts)
  if (routePolicy.binaryResponse) {
    let jsonBody: unknown = undefined;
    if (method === 'POST') {
      try {
        jsonBody = await request.json();
      } catch {
        return NextResponse.json({ detail: 'Invalid JSON request body.' }, { status: 400 });
      }
    }

    const binResult = await callBackendBinary(upstreamPath, {
      method: method === 'POST' ? 'POST' : 'GET',
      jsonBody,
      requireAuth: routePolicy.requireAuth,
    });

    if (!binResult.ok || !binResult.buffer) {
      const errRes = NextResponse.json(
        { detail: binResult.error || 'Media stream unavailable.' },
        { status: binResult.status }
      );
      if (binResult.sessionExpired) {
        errRes.headers.append('Set-Cookie', buildSessionCookieHeader('', true, secure));
      }
      return errRes;
    }

    const res = new NextResponse(binResult.buffer, {
      status: 200,
      headers: {
        'Content-Type': binResult.contentType || 'application/octet-stream',
        'Cache-Control': 'private, no-store',
      },
    });
    if (binResult.refreshedSessionHeader) {
      res.headers.append('Set-Cookie', binResult.refreshedSessionHeader);
    }
    return res;
  }

  // Handle multipart file uploads vs JSON bodies
  const contentType = request.headers.get('content-type') || '';
  let jsonBody: unknown = undefined;
  let formBody: FormData | undefined = undefined;

  if (method === 'POST' || method === 'PATCH') {
    if (contentType.includes('multipart/form-data')) {
      let incoming: FormData;
      try {
        incoming = await request.formData();
      } catch {
        return NextResponse.json({ detail: 'Invalid multipart upload.' }, { status: 400 });
      }

      const outbound = new FormData();
      for (const [key, value] of incoming.entries()) {
        if (value instanceof File) {
          if (value.size === 0) continue;
          const isAudioField =
            key === 'audio' ||
            key === 'audio_file' ||
            segments[0] === 'voice' ||
            (value.type || '').startsWith('audio/');
          const check = validateUploadFile(
            value.type || (isAudioField ? 'audio/webm' : 'image/jpeg'),
            value.size,
            isAudioField ? 'audio' : 'image'
          );
          if (!check.valid) {
            return NextResponse.json({ detail: check.error }, { status: 400 });
          }
          outbound.append(key, value, value.name || (isAudioField ? 'recording.webm' : 'specimen.jpg'));
        } else {
          outbound.append(key, value);
        }
      }
      formBody = outbound;
    } else {
      const rawText = await request.text();
      if (rawText.trim().length > 0) {
        try {
          jsonBody = JSON.parse(rawText);
        } catch {
          return NextResponse.json({ detail: 'Invalid JSON request body.' }, { status: 400 });
        }
      }
    }
  }

  const result = await callBackendJson(upstreamPath, {
    method,
    jsonBody,
    body: formBody,
    requireAuth: routePolicy.requireAuth,
    timeoutMs: segments[0] === 'diagnoses' || segments[0] === 'voice' || segments[0] === 'assistant' ? 60000 : 45000,
  });

  const res = result.ok
    ? NextResponse.json(result.data, { status: result.status })
    : NextResponse.json({ detail: result.error || 'Request failed.' }, { status: result.status });

  if (result.refreshedSessionHeader) {
    res.headers.append('Set-Cookie', result.refreshedSessionHeader);
  } else if (result.sessionExpired) {
    res.headers.append('Set-Cookie', buildSessionCookieHeader('', true, secure));
  }

  return res;
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handleProxy(request, context);
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handleProxy(request, context);
}

export async function PATCH(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handleProxy(request, context);
}

export async function DELETE(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return handleProxy(request, context);
}

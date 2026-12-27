import {
  getSmtpMailboxStatus,
  sendAdminSmtpTestEmail,
  validateAndSendSmtpNotification,
  verifyMailCallerFromToken,
} from '../src/utils/smtpMailerServer.js';

export const maxDuration = 30;

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function resolveRoute(request: Request): string {
  const url = new URL(request.url);
  const qRoute = url.searchParams.get('route')?.trim().replace(/^\/+|\/+$/g, '');
  if (qRoute) return qRoute;
  return url.pathname.replace(/^\/api\/mail\/?/, '').replace(/^\/+|\/+$/g, '');
}

function extractFirebaseIdToken(request: Request): string {
  const headerToken = String(request.headers.get('x-firebase-id-token') || '').trim();
  if (headerToken) return headerToken;
  const authHeader = String(request.headers.get('authorization') || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

export async function GET(request: Request): Promise<Response> {
  const route = resolveRoute(request);
  if (!route || route === 'status') {
    return jsonResponse({ success: true, ...getSmtpMailboxStatus() }, 200);
  }
  return jsonResponse({ success: false, error: 'Đường dẫn API hộp thư không tồn tại.' }, 404);
}

export async function POST(request: Request): Promise<Response> {
  const route = resolveRoute(request);
  if (route !== 'send' && route !== 'test') {
    return jsonResponse({ success: false, error: 'Đường dẫn API hộp thư không tồn tại.' }, 404);
  }

  let body: Record<string, any> = {};
  try {
    body = (await request.json()) || {};
  } catch {
    return jsonResponse({ success: false, error: 'Dữ liệu JSON gửi lên không hợp lệ.' }, 400);
  }

  const caller = await verifyMailCallerFromToken(extractFirebaseIdToken(request));
  if (!caller.ok) {
    return jsonResponse({ success: false, code: 'UNAUTHORIZED', error: caller.reason }, 401);
  }

  if (route === 'test') {
    const result = await sendAdminSmtpTestEmail({
      caller,
      targetEmail: typeof body.to === 'string' ? body.to : undefined,
    });
    return jsonResponse(
      {
        success: result.ok,
        code: result.code,
        messageId: result.messageId,
        fromEmail: result.fromEmail,
        toEmail: result.toEmail,
        error: result.error,
      },
      result.status
    );
  }

  const result = await validateAndSendSmtpNotification({
    caller,
    payload: {
      to: body.to,
      subject: body.subject,
      htmlBody: body.htmlBody,
      replyTo: body.replyTo,
      attachments: Array.isArray(body.attachments) ? body.attachments : undefined,
    },
  });

  return jsonResponse(
    {
      success: result.ok,
      code: result.code,
      id: result.messageId,
      fromEmail: result.fromEmail,
      error: result.error,
    },
    result.status
  );
}

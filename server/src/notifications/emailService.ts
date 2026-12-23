import type { NotificationItem } from '../../../shared/types';
import { getFirebaseMessaging, getFirestoreDb } from '../utils/firebaseAdmin';

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'skipped';
  id?: string;
  reason?: string;
}

/**
 * Sends transactional email via Resend REST API (server-side only).
 * Automatically skips real external delivery during test runs or when RESEND_API_KEY is unset.
 */
export async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailSendResult> {
  if (process.env.NODE_ENV === 'test' || process.env.DISABLE_EXTERNAL_NOTIFICATIONS === 'true') {
    return { sent: false, provider: 'skipped', reason: 'Skipped in test/disabled mode' };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === 're_your_resend_api_key') {
    return { sent: false, provider: 'skipped', reason: 'RESEND_API_KEY not configured' };
  }

  const from = process.env.RESEND_FROM_EMAIL || 'Yojana Mitra <notifications@yojanamitra.in>';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      return { sent: false, provider: 'resend', reason: `HTTP ${response.status}: ${errBody}` };
    }

    const data = (await response.json()) as { id?: string };
    return { sent: true, provider: 'resend', id: data.id };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      reason: err instanceof Error ? err.message : 'Unknown email error',
    };
  }
}

export async function dispatchDeduplicatedNotification(params: {
  userId: string;
  userEmail?: string;
  fcmToken?: string;
  emailOptIn: boolean;
  pushOptIn: boolean;
  type: NotificationItem['type'];
  title: string;
  body: string;
  dedupeKey: string;
  opportunityId?: string;
  opportunitySlug?: string;
  opportunityType?: NotificationItem['opportunityType'];
}): Promise<{ created: boolean; emailResult?: EmailSendResult }> {
  const db = getFirestoreDb();

  // Deduplication check
  const existing = await db
    .collection('notifications')
    .where('userId', '==', params.userId)
    .where('dedupeKey', '==', params.dedupeKey)
    .limit(1)
    .get();

  if (!existing.empty) {
    return { created: false };
  }

  const now = new Date().toISOString();
  await db.collection('notifications').add({
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body,
    opportunityId: params.opportunityId ?? null,
    opportunitySlug: params.opportunitySlug ?? null,
    opportunityType: params.opportunityType ?? null,
    channel: 'in_app',
    read: false,
    dedupeKey: params.dedupeKey,
    createdAt: now,
  });

  let emailResult: EmailSendResult | undefined;
  if (params.emailOptIn && params.userEmail) {
    emailResult = await sendResendEmail({
      to: params.userEmail,
      subject: `[Yojana Mitra] ${params.title}`,
      html: `<div style="font-family:Inter,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #E2E8F0;border-radius:12px;">
        <h2 style="color:#0F766E;margin-bottom:8px;">${params.title}</h2>
        <p style="color:#0F172A;line-height:1.6;">${params.body}</p>
        <hr style="border:none;border-top:1px solid #E2E8F0;margin:20px 0;"/>
        <p style="font-size:12px;color:#475569;">Yojana Mitra is an independent discovery platform. Manage notification preferences in your Dashboard Settings.</p>
      </div>`,
    });
  }

  if (
    params.pushOptIn &&
    params.fcmToken &&
    process.env.NODE_ENV !== 'test' &&
    process.env.DISABLE_EXTERNAL_NOTIFICATIONS !== 'true'
  ) {
    try {
      await getFirebaseMessaging().send({
        token: params.fcmToken,
        notification: {
          title: params.title,
          body: params.body,
        },
      });
    } catch {
      // Ignore invalid/stale FCM tokens
    }
  }

  return { created: true, emailResult };
}

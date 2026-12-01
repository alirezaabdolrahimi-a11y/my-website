'use strict';

const GRAPH_SCOPE = 'https://graph.microsoft.com/.default';
const RECIPIENT = 'info@niaznet.net';
const MAX_FIELDS = 20;
const MAX_VALUE_LENGTH = 5000;
const MAX_BODY_BYTES = 128 * 1024;

function reply(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(body);
}

function clean(value) {
  return String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, MAX_VALUE_LENGTH);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { success: false, code: 'method_not_allowed' });
  }

  const headers = req.headers || {};
  const origin = headers.origin;
  const allowedOrigin = process.env.CONTACT_ALLOWED_ORIGIN || 'https://www.niaznet.net';
  if (!origin || (origin !== allowedOrigin && origin !== 'https://niaznet.net')) {
    return reply(res, 403, { success: false, code: 'origin_not_allowed' });
  }

  const contentType = String(headers['content-type'] || '');
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return reply(res, 415, { success: false, code: 'unsupported_media_type' });
  }

  const rawBody = JSON.stringify(req.body && typeof req.body === 'object' ? req.body : {});
  if (Buffer.byteLength(rawBody || '', 'utf8') > MAX_BODY_BYTES) {
    return reply(res, 413, { success: false, code: 'payload_too_large' });
  }

  const payload = req.body && typeof req.body === 'object' ? req.body : {};
  if (clean(payload.website_url)) return reply(res, 200, { success: true });

  const fields = payload.fields && typeof payload.fields === 'object' && !Array.isArray(payload.fields)
    ? payload.fields
    : null;
  if (!fields || Object.keys(fields).length > MAX_FIELDS) {
    return reply(res, 400, { success: false, code: 'invalid_fields' });
  }

  const normalized = {};
  for (const [key, value] of Object.entries(fields)) {
    const safeKey = clean(key).slice(0, 120);
    if (!safeKey) continue;
    normalized[safeKey] = clean(value);
  }

  const email = Object.entries(normalized).find(([key]) => /email|e-mail|e-posta|correo|ایمیل/i.test(key));
  const name = Object.entries(normalized).find(([key]) => /full name|name|ad soyad|nombre|nom complet|نام/i.test(key));
  const message = Object.entries(normalized).find(([key]) => /details|detalles|détails|proposal|proposition|propuesta|öneri|ayrıntı|ayrinti|شرح درخواست|شرح|جزئیات|پیشنهاد/i.test(key));
  if (!name || !name[1] || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email[1]) || !message || !message[1]) {
    return reply(res, 400, { success: false, code: 'required_fields_missing' });
  }

  const tenant = process.env.MS_GRAPH_TENANT_ID;
  const clientId = process.env.MS_GRAPH_CLIENT_ID;
  const clientSecret = process.env.MS_GRAPH_CLIENT_SECRET;
  const sender = process.env.MS_GRAPH_SENDER || 'alireza@niaznet.net';
  if (!tenant || !clientId || !clientSecret) {
    return reply(res, 503, { success: false, code: 'email_service_not_configured' });
  }
  if (!/^[a-z0-9._%+-]+@niaznet\.net$/i.test(sender)) {
    return reply(res, 503, { success: false, code: 'email_sender_not_allowed' });
  }

  try {
    const tokenResponse = await fetch('https://login.microsoftonline.com/' + encodeURIComponent(tenant) + '/oauth2/v2.0/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        scope: GRAPH_SCOPE,
        grant_type: 'client_credentials'
      })
    });
    if (!tokenResponse.ok) return reply(res, 502, { success: false, code: 'email_authentication_failed' });
    const token = await tokenResponse.json();
    if (!token.access_token) return reply(res, 502, { success: false, code: 'email_authentication_failed' });

    const body = [
      'Website enquiry received by NIAZ NET',
      'Page: ' + clean(payload.page).slice(0, 500),
      'Locale: ' + clean(payload.locale).slice(0, 10),
      '',
      ...Object.entries(normalized).filter(([key]) => key !== 'website_url').map(([key, value]) => key + ': ' + value)
    ].join('\n');

    const messagePayload = {
      message: {
        subject: clean(payload.subject).slice(0, 120) || 'NIAZ NET Website Enquiry',
        body: { contentType: 'Text', content: body },
        toRecipients: [{ emailAddress: { address: RECIPIENT } }],
        replyTo: [{ emailAddress: { address: email[1] } }]
      },
      saveToSentItems: true
    };

    const sendResponse = await fetch('https://graph.microsoft.com/v1.0/users/' + encodeURIComponent(sender) + '/sendMail', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(messagePayload)
    });
    if (sendResponse.status !== 202) return reply(res, 502, { success: false, code: 'email_delivery_failed' });
    return reply(res, 200, { success: true });
  } catch (_) {
    return reply(res, 502, { success: false, code: 'email_service_error' });
  }
};

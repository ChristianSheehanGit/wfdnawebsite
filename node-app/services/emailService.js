/**
 * Email Service
 * Handles sending confirmation emails for inquiries and forwarding
 * inquiry data to an internal email address using Nodemailer via SMTP.
 */

const nodemailer = require('nodemailer');

// ---------------------------------------------------------------------------
// Configuration from environment variables (read lazily at send time so
// this module works regardless of when dotenv is loaded).
// ---------------------------------------------------------------------------
function getConfig() {
  const EMAIL_HOST = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const EMAIL_PORT = parseInt(process.env.EMAIL_PORT || '465', 10);
  const EMAIL_USER = process.env.EMAIL_USER || 'submissions@wolfpackdna.com';
  const EMAIL_APP_PASSWORD = process.env.EMAIL_APP_PASSWORD || '';
  const FROM_EMAIL = process.env.FROM_EMAIL || EMAIL_USER;
  const INTERNAL_EMAIL = process.env.INTERNAL_EMAIL || 'admin@wolfpackdna.com';

  return {
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    user: EMAIL_USER,
    appPassword: EMAIL_APP_PASSWORD,
    fromEmail: FROM_EMAIL,
    internalEmail: INTERNAL_EMAIL,
  };
}

let cachedTransporter = null;

/**
 * Get a nodemailer transporter. Uses a connection pool so multiple
 * sends (confirmation + internal forward) reuse the same SMTP connection.
 */
function getTransporter() {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const { host, port, user, appPassword } = getConfig();

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465, false for 587/STARTTLS
    auth: {
      user,
      pass: appPassword,
    },
  });

  return cachedTransporter;
}

function emailServiceEnabled() {
  return Boolean(getConfig().appPassword);
}

/**
 * Escape a value for safe inclusion in HTML email body.
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&#38;')
    .replace(/</g, '&#60;')
    .replace(/>/g, '&#62;')
    .replace(/"/g, '&#34;')
    .replace(/'/g, '&#39;');
}

/**
 * Convert an HTML message (from the inquiry summary) into a plain-text
 * fallback for email clients that do not render HTML.
 * @param {string} html
 * @returns {string}
 */
function htmlToText(html) {
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/u>/gi, '')
    .replace(/<u>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#38;/g, '&')
    .replace(/&#60;/g, '<')
    .replace(/&#62;/g, '>')
    .replace(/&#34;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

/**
 * Send a confirmation email to the person who submitted an inquiry.
 * @param {Object} inquiry - { name, email, phone, subject, message, ... }
 */
async function sendConfirmationEmail(inquiry) {
  if (!emailServiceEnabled()) {
    console.warn(
      '[Email] EMAIL_APP_PASSWORD not set. Skipping confirmation email to ' + inquiry.email
    );
    return { success: false, skipped: true, reason: 'EMAIL_APP_PASSWORD not configured' };
  }

  const { fromEmail } = getConfig();

  const subject = inquiry.subject
    ? `We received your inquiry: ${inquiry.subject}`
    : 'We received your inquiry';

  const messageHtml = inquiry.message || '';
  const messageText = htmlToText(inquiry.message || '');

  const html = [
    `<p>Hi ${htmlToText(inquiry.name)},</p>`,
    '<p>Thank you for contacting Wolfpack DNA. We have received your inquiry and will get back to you shortly.</p>',
    '<p><u>--- Your inquiry ---</u></p>',
    `<p>${messageHtml}</p>`,
    '<p>Best regards,<br>The Wolfpack DNA Team</p>',
  ].join('\n');

  const text = [
    `Hi ${inquiry.name},`,
    '',
    'Thank you for contacting Wolfpack DNA. We have received your inquiry and will get back to you shortly.',
    '',
    '--- Your inquiry ---',
    messageText,
    '',
    'Best regards,',
    'The Wolfpack DNA Team',
  ].join('\n');

  const info = await getTransporter().sendMail({
    from: `"Wolfpack DNA" <${fromEmail}>`,
    to: inquiry.email,
    subject,
    text,
    html,
  });

  console.log(`[Email] Confirmation sent to ${inquiry.email}: ${info.messageId}`);
  return { success: true, messageId: info.messageId };
}

/**
 * Forward inquiry details to the internal admin email.
 * @param {Object} inquiry
 */
async function forwardInquiryToAdmin(inquiry) {
  if (!emailServiceEnabled()) {
    console.warn('[Email] EMAIL_APP_PASSWORD not set. Skipping internal forward.');
    return { success: false, skipped: true, reason: 'EMAIL_APP_PASSWORD not configured' };
  }

  const { fromEmail, internalEmail } = getConfig();

  const subject = `[New Inquiry] ${inquiry.subject || 'No subject'} from ${inquiry.name}`;

  const messageHtml = inquiry.message || '';
  const messageText = htmlToText(inquiry.message || '');

  const html = [
    '<p>A new inquiry has been submitted on the Wolfpack DNA website:</p>',
    '<p>',
    `<p>${messageHtml}</p>`,
    `<p><u>Submitted:</u> ${new Date().toISOString()}</p>`,
  ].join('\n');

  const text = [
    'A new inquiry has been submitted on the Wolfpack DNA website:',
    '',
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    inquiry.phone ? `Phone: ${inquiry.phone}` : 'Phone: N/A',
    `Subject: ${inquiry.subject || 'N/A'}`,
    '',
    'Message:',
    messageText,
    '',
    `Submitted: ${new Date().toISOString()}`,
  ].join('\n');

  const info = await getTransporter().sendMail({
    from: `"Wolfpack DNA Website" <${fromEmail}>`,
    to: internalEmail,
    replyTo: inquiry.email,
    subject,
    text,
    html,
  });

  console.log(`[Email] Internal forward sent to ${internalEmail}: ${info.messageId}`);
  return { success: true, messageId: info.messageId };
}

/**
 * Send both the confirmation and the internal notification.
 *
 * Email delivery is treated as best-effort: each send is wrapped so a failure
 * on one (e.g. SMTP auth rejected, invalid recipient) is logged and captured
 * in the result instead of throwing. This guarantees a valid inquiry is never
 * rejected just because a notification email could not be sent.
 */
async function processInquiryEmails(inquiry) {
  const results = {};

  try {
    results.confirmation = await sendConfirmationEmail(inquiry);
  } catch (err) {
    console.error('[Email] Confirmation email failed:', err.message);
    results.confirmation = { success: false, error: err.message };
  }

  try {
    results.forward = await forwardInquiryToAdmin(inquiry);
  } catch (err) {
    console.error('[Email] Internal forward failed:', err.message);
    results.forward = { success: false, error: err.message };
  }

  return results;
}

module.exports = { sendConfirmationEmail, forwardInquiryToAdmin, processInquiryEmails, sendJobApplicationConfirmation, forwardJobApplicationToAdmin, processJobApplicationEmails };

/** ---------------------------------------------------------------------------
 * Job Application Email Functions
 * -------------------------------------------------------------------------- */

/**
 * Send a confirmation email to the job applicant.
 * @param {Object} application - { name, email, phone, address, positionName, ... }
 */
async function sendJobApplicationConfirmation(application) {
  if (!emailServiceEnabled()) {
    console.warn(
      '[Email] EMAIL_APP_PASSWORD not set. Skipping confirmation email to ' + application.email
    );
    return { success: false, skipped: true, reason: 'EMAIL_APP_PASSWORD not configured' };
  }

  const { fromEmail } = getConfig();

  const subject = `We received your application: ${application.positionName}`;

  const html = [
    `<p>Hi ${escapeHtml(application.name || '')},</p>`,
    `<p>Thank you for applying to <b>${escapeHtml(application.positionName || 'a position')}</b> at Wolfpack DNA. We have received your application and will review it carefully.</p>`,
    '<p><u>--- Your application summary ---</u></p>',
    `<p><u>Position:</u> ${escapeHtml(application.positionName || '')}</p>`,
    `<p><u>Email:</u> ${escapeHtml(application.email || '')}</p>`,
    `<p><u>Phone:</u> ${escapeHtml(application.phone || 'N/A')}</p>`,
    `<p><u>Address:</u> ${escapeHtml(application.address || 'N/A')}</p>`,
    `<p><u>Resume:</u> ${escapeHtml(application.resumeUrl || 'N/A')}</p>`,
    '<p>We will be in touch if we would like to move forward with your application.</p>',
    '<p>Best regards,<br>The Wolfpack DNA Team</p>',
  ].join('\n');

  const text = [
    `Hi ${application.name || ''},`,
    '',
    `Thank you for applying to ${application.positionName || 'a position'} at Wolfpack DNA. We have received your application and will review it carefully.`,
    '',
    '--- Your application summary ---',
    `Position: ${application.positionName || ''}`,
    `Email: ${application.email || ''}`,
    `Phone: ${application.phone || 'N/A'}`,
    `Address: ${application.address || 'N/A'}`,
    `Resume: ${application.resumeUrl || 'N/A'}`,
    '',
    'We will be in touch if we would like to move forward with your application.',
    '',
    'Best regards,',
    'The Wolfpack DNA Team',
  ].join('\n');

  const info = await getTransporter().sendMail({
    from: `"Wolfpack DNA" <${fromEmail}>`,
    to: application.email,
    subject,
    text,
    html,
  });

  console.log(`[Email] Job application confirmation sent to ${application.email}: ${info.messageId}`);
  return { success: true, messageId: info.messageId };
}

/**
 * Forward job application details to submissions@wolfpackdna.com.
 * @param {Object} application
 */
async function forwardJobApplicationToAdmin(application) {
  if (!emailServiceEnabled()) {
    console.warn('[Email] EMAIL_APP_PASSWORD not set. Skipping internal forward.');
    return { success: false, skipped: true, reason: 'EMAIL_APP_PASSWORD not configured' };
  }

  const { fromEmail, internalEmail } = getConfig();

  const subject = `[New Job Application] ${application.positionName || 'No position'} from ${application.name || 'Unknown'}`;

  const html = [
    '<p>A new job application has been submitted on the Wolfpack DNA website:</p>',
    `<p><u>Name:</u> ${escapeHtml(application.name || '')}</p>`,
    `<p><u>Email:</u> ${escapeHtml(application.email || '')}</p>`,
    `<p><u>Phone:</u> ${escapeHtml(application.phone || 'N/A')}</p>`,
    `<p><u>Address:</u> ${escapeHtml(application.address || 'N/A')}</p>`,
    `<p><u>Position:</u> ${escapeHtml(application.positionName || '')}</p>`,
    `<p><u>Resume:</u> ${escapeHtml(application.resumeUrl || 'N/A')}</p>`,
    `<p><u>Disability:</u> ${escapeHtml(application.disability || 'N/A')}</p>`,
    `<p><u>Work Authorization:</u> ${escapeHtml(application.workAuthorization || 'N/A')}</p>`,
    `<p><u>Veteran:</u> ${escapeHtml(application.veteran || 'N/A')}</p>`,
    `<p><u>Submitted:</u> ${new Date().toISOString()}</p>`,
  ].join('\n');

  const text = [
    'A new job application has been submitted on the Wolfpack DNA website:',
    '',
    `Name: ${application.name || ''}`,
    `Email: ${application.email || ''}`,
    `Phone: ${application.phone || 'N/A'}`,
    `Address: ${application.address || 'N/A'}`,
    `Position: ${application.positionName || ''}`,
    `Resume: ${application.resumeUrl || 'N/A'}`,
    `Disability: ${application.disability || 'N/A'}`,
    `Work Authorization: ${application.workAuthorization || 'N/A'}`,
    `Veteran: ${application.veteran || 'N/A'}`,
    '',
    `Submitted: ${new Date().toISOString()}`,
  ].join('\n');

  const info = await getTransporter().sendMail({
    from: `"Wolfpack DNA Website" <${fromEmail}>`,
    to: 'submissions@wolfpackdna.com',
    replyTo: application.email,
    subject,
    text,
    html,
  });

  console.log(`[Email] Job application forward sent to submissions@wolfpackdna.com: ${info.messageId}`);
  return { success: true, messageId: info.messageId };
}

/**
 * Send both the confirmation and the internal notification for a job application.
 */
async function processJobApplicationEmails(application) {
  const results = {};

  try {
    results.confirmation = await sendJobApplicationConfirmation(application);
  } catch (err) {
    console.error('[Email] Job application confirmation failed:', err.message);
    results.confirmation = { success: false, error: err.message };
  }

  try {
    results.forward = await forwardJobApplicationToAdmin(application);
  } catch (err) {
    console.error('[Email] Job application forward failed:', err.message);
    results.forward = { success: false, error: err.message };
  }

  return results;
}
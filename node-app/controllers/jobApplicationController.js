/**
 * Job Application Controller
 * Handles receiving job application form submissions and sending emails:
 *   - Confirmation email to the applicant
 *   - Forward of full application to submissions@wolfpackdna.com
 */

const emailService = require('../services/emailService');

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
 * POST /api/job-applications
 * Submit a job application.
 * Body: JSON with all form fields plus derived fields
 *       { name, email, phone, address, positionName, positionId,
 *         disability, workAuthorization, veteran, resumeUrl, questions }
 * Sends a confirmation email to the applicant and forwards the
 * application to submissions@wolfpackdna.com.
 */
async function submitJobApplication(req, res) {
  try {
    const data = req.body || {};

    const name = (data.name || '').trim();
    const email = (data.email || '').trim();
    const phone = data.phone || '';
    const address = data.address || '';
    const positionName = data.positionName || '';
    const positionId = data.positionId || '';
    const disability = data.disability || '';
    const workAuthorization = data.workAuthorization || '';
    const veteran = data.veteran || '';
    const resumeUrl = data.resumeUrl || '';
    const questions = data.questions || [];

    if (!name || !email || !positionName) {
      return res.status(400).json({
        success: false,
        error: 'Invalid application. Name, email, and position are required.',
      });
    }

    const application = {
      name,
      email,
      phone,
      address,
      positionName,
      positionId,
      disability,
      workAuthorization,
      veteran,
      resumeUrl,
      questions,
      submittedAt: new Date().toISOString(),
    };

    // Send emails (best-effort: failures are logged but don't reject the submission)
    let emailResults;
    try {
      emailResults = await emailService.processJobApplicationEmails(application);
    } catch (err) {
      console.error('[jobApplicationController] Email processing failed:', err.message);
      emailResults = { error: err.message };
    }

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: { application, emails: emailResults },
    });
  } catch (err) {
    console.error('[jobApplicationController] submitJobApplication error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to submit application' });
  }
}

module.exports = { submitJobApplication };

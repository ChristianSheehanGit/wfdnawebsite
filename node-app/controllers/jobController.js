/**
 * Job Controller - placeholder
 * Handles CRUD for job postings.
 */

const JobPosting = require('../models/JobPosting');
const db = require('../services/firestoreDbService');

const TABLE = 'job_postings';

/**
 * GET /api/jobs
 * List all job postings ordered by date posted (newest first).
 */
async function listJobs(req, res) {
  try {
    const jobs = await db.findAll(TABLE);
    res.json({ success: true, data: jobs });
  } catch (err) {
    console.error('[jobController] listJobs error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to list jobs' });
  }
}

/**
 * GET /api/jobs/:id
 * Get a single job posting by ID.
 */
async function getJob(req, res) {
  try {
    const job = await db.findById(TABLE, req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job posting not found' });
    }
    res.json({ success: true, data: job });
  } catch (err) {
    console.error('[jobController] getJob error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to get job' });
  }
}

/**
 * POST /api/jobs
 * Create a new job posting.
 * Body: { name, datePosted, description, questions: [...] }
 */
async function createJob(req, res) {
  try {
    const { name, datePosted, description, questions } = req.body;
    const job = new JobPosting({ name, datePosted, description, questions });

    if (!job.isValid()) {
      return res.status(400).json({ success: false, error: 'Invalid job data. Name, date posted, and description are required.' });
    }

    const id = await db.insert(TABLE, {
      name: job.name,
      datePosted: job.datePosted,
      description: job.description,
      questions: job.questions,
    });

    res.status(201).json({ success: true, data: { ...job, id } });
  } catch (err) {
    console.error('[jobController] createJob error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to create job' });
  }
}

/**
 * PUT /api/jobs/:id
 * Update an existing job posting.
 */
async function updateJob(req, res) {
  try {
    const { name, datePosted, description, questions } = req.body;
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (datePosted !== undefined) updateData.datePosted = datePosted;
    if (description !== undefined) updateData.description = description;
    if (questions !== undefined) updateData.questions = Array.isArray(questions) ? questions.slice(0, 4) : [];

    await db.update(TABLE, req.params.id, updateData);
    res.json({ success: true, message: 'Job updated' });
  } catch (err) {
    console.error('[jobController] updateJob error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to update job' });
  }
}

/**
 * DELETE /api/jobs/:id
 * Delete a job posting.
 */
async function deleteJob(req, res) {
  try {
    await db.remove(TABLE, req.params.id);
    res.json({ success: true, message: 'Job deleted' });
  } catch (err) {
    console.error('[jobController] deleteJob error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to delete job' });
  }
}

module.exports = { listJobs, getJob, createJob, updateJob, deleteJob };

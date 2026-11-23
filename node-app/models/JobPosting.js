/**
 * JobPosting model - placeholder
 * Represents a job posting with name (position title), date posted,
 * description, and up to 4 position-related questions.
 */
class JobPosting {
  constructor({ id, name, datePosted, description, questions } = {}) {
    this.id = id || null;
    this.name = name || '';       // Position title
    this.datePosted = datePosted || '';
    this.description = description || '';
    this.questions = Array.isArray(questions) ? questions.slice(0, 4) : []; // Max 4 questions
    this.createdAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }

  isValid() {
    return !!(this.name && this.datePosted && this.description);
  }
}

module.exports = JobPosting;

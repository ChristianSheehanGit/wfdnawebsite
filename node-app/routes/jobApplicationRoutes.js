const express = require('express');
const router = express.Router();
const jobApplicationController = require('../controllers/jobApplicationController');

router.post('/', jobApplicationController.submitJobApplication);

module.exports = router;

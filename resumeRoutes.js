const express = require('express');
const router = express.Router();
const multer = require('multer');
const { analyzeResume } = require('../controllers/resumeController');

// Configure multer for memory storage mapping
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB
    }
});

router.post('/analyze', upload.single('resume'), analyzeResume);

module.exports = router;

const asyncHandler = require('express-async-handler');
const pdfParse = require('pdf-parse');

// @desc    Analyze uploaded resume PDF
// @route   POST /api/resume/analyze
// @access  Public

const analyzeResume = asyncHandler(async (req, res) => {
    if (!req.file) {
        res.status(400);
        throw new Error('Please upload a file');
    }

    try {
        const dataBuffer = req.file.buffer;
        
        // Ensure pdfParse is called correctly
        const data = await pdfParse(dataBuffer);
        const text = data.text;

        // Match skills using keywords
        const skillsList = ["JavaScript","React","Node","Python","HTML","CSS","MongoDB"];

        const foundSkills = skillsList.filter(skill =>
            text.toLowerCase().includes(skill.toLowerCase())
        );

        return res.json({ skills: foundSkills });

    } catch (error) {
        res.status(500);
        throw new Error('Failed to parse resume PDF: ' + error.message);
    }
});

module.exports = { analyzeResume };


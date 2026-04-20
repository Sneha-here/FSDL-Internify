const express = require('express');
const router = express.Router();
const { getCourses, postCourse } = require('../controllers/courseController');

router.route('/')
    .get(getCourses)
    .post(postCourse);

module.exports = router;

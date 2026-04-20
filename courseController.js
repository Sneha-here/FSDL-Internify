const asyncHandler = require('express-async-handler');
const Course = require('../models/Course');

// @desc    Get all courses
// @route   GET /api/courses
// @access  Public
const getCourses = asyncHandler(async (req, res) => {
    let courses = await Course.find({});
    
    // Seed default courses if empty just in case
    if (courses.length === 0) {
        const defaultCourses = [
            { title: 'Web Development Bootcamp', image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=600&q=80', skills: ['HTML', 'CSS', 'React', 'Node.js'], duration: '12 Weeks', level: 'Beginner' },
            { title: 'Data Science with Python', image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80', skills: ['Python', 'Pandas', 'Machine Learning'], duration: '10 Weeks', level: 'Intermediate' },
            { title: 'Digital Marketing Mastery', image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80', skills: ['SEO', 'Content Marketing', 'Google Ads'], duration: '8 Weeks', level: 'Beginner' },
            { title: 'UI/UX Design Essentials', image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=600&q=80', skills: ['Figma', 'Prototyping', 'User Research'], duration: '6 Weeks', level: 'Beginner' },
            { title: 'HR Management Fundamentals', image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80', skills: ['Recruitment', 'Employee Relations', 'Payroll'], duration: '5 Weeks', level: 'Beginner' },
            { title: 'AI & Prompt Engineering', image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=600&q=80', skills: ['ChatGPT', 'Prompt Design', 'AI Tools'], duration: '4 Weeks', level: 'Intermediate' }
        ];
        courses = await Course.insertMany(defaultCourses);
    }
    
    res.json(courses);
});

// @desc    Post new course
// @route   POST /api/courses
// @access  Public
const postCourse = asyncHandler(async (req, res) => {
    const { title, image, skills, duration, level } = req.body;

    const course = await Course.create({
        title,
        image,
        skills,
        duration,
        level
    });

    res.status(201).json(course);
});

module.exports = { getCourses, postCourse };

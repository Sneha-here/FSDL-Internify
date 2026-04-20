// ========== BACKEND INTEGRATION ==========
const API_URL = "http://localhost:5000/api";
const BASE_URL = API_URL;
console.log("API URL:", API_URL);

const api = {
    async request(endpoint, options = {}) {
        console.log(`Sending request to: ${BASE_URL}${endpoint}`);
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` }),
            ...options.headers
        };

        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
            
            const rawText = await response.text();
            let data;
            try {
                data = rawText ? JSON.parse(rawText) : {};
            } catch (e) {
                console.error("API returned non-JSON:", rawText);
                throw new Error("API Connection Error. Please verify the endpoint is correct.");
            }

            if (!response.ok) throw new Error(data.message || `API failed: ${response.status}`);
            return data;
        } catch (error) {
            console.error('API Error:', error.message);
            if (!error.message.includes("Token expired")) {
                showToast(error.message, 'warning');
            }
            throw error;
        }
    },
    get: (endpoint) => api.request(endpoint),
    post: (endpoint, body) => api.request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    put: (endpoint, body) => api.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
    patch: (endpoint, body) => api.request(endpoint, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (endpoint) => api.request(endpoint, { method: 'DELETE' })
};

// Global data synchronization
async function syncData() {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) return;

    try {
        const dbInternships = await api.get('/internships');
        const applications = await api.get('/applications');
        const me = await api.get('/auth/me');

        // Merge: always keep defaultInternships + any recruiter-posted jobs from DB
        // that are NOT already in the defaults (matched by title+company)
        const defaultIds = defaultInternships.map(d => `${d.title}|${d.company}`);
        const recruiterPosted = Array.isArray(dbInternships)
            ? dbInternships.filter(d => !defaultIds.includes(`${d.title}|${d.company}`))
            : [];
        const merged = [...defaultInternships, ...recruiterPosted];

        // Update the live module-level variable so applyFilters() picks it up immediately
        internships.length = 0;
        merged.forEach(item => internships.push(item));

        localStorage.setItem('internships', JSON.stringify(merged));
        localStorage.setItem('applications', JSON.stringify(applications));
        localStorage.setItem('user', JSON.stringify(me));
        
        // Refresh UI if functions exist
        if (typeof populateListings === 'function') populateListings();
        if (typeof updateRecruiterDashboard === 'function') updateRecruiterDashboard();
        if (typeof loadApplications === 'function') loadApplications();
        if (typeof initAnalytics === 'function') initAnalytics();
    } catch (e) {
        console.error("Sync failed", e);
        // Even if sync fails, ensure defaults are shown
        if (internships.length === 0) {
            defaultInternships.forEach(item => internships.push(item));
        }
        if (typeof populateListings === 'function') populateListings();
    }
}

// ========== CORE DATA ==========
const defaultInternships = [
    {
        id: 1,
        title: "Frontend Development Intern",
        company: "TechStart Solutions",
        location: "Remote",
        stipend: 15000,
        skills: ["React", "JavaScript", "CSS"],
        description: "Join our dynamic team building next-gen web applications using React and modern CSS frameworks. You'll work on real production features and collaborate with senior developers.",
        requirements: ["Strong JS fundamentals", "React basics", "Passion for UI/UX"],
        postedBy: "recruiter@techstart.com",
        featured: true,
        verified: true
    },
    {
        id: 2,
        title: "Python Backend Intern",
        company: "DataFlow Systems",
        location: "Bangalore",
        stipend: 25000,
        skills: ["Python", "Django", "SQL"],
        description: "Work on scalable backend APIs and database optimizations for high-traffic data platforms serving millions of users daily.",
        requirements: ["Python proficiency", "Basic knowledge of SQL", "Understanding of REST APIs"],
        postedBy: "hr@dataflow.io",
        featured: false,
        verified: true
    },
    {
        id: 3,
        title: "UI/UX Design Intern",
        company: "Creative Studio",
        location: "Remote",
        stipend: 12000,
        skills: ["Figma", "Adobe XD", "UI Design"],
        description: "Translate complex requirements into beautiful, intuitive user interfaces for mobile and web applications used by global brands.",
        requirements: ["Figma portfolio", "Visual design sense", "Prototyping skills"],
        postedBy: "design@creativestudio.com",
        featured: true,
        verified: true
    },
    {
        id: 4,
        title: "Mobile App Intern",
        company: "AppMastery",
        location: "Delhi",
        stipend: 20000,
        skills: ["Flutter", "Dart", "Firebase"],
        description: "Help us build cross-platform mobile apps for millions of users worldwide. Ship features to production every sprint.",
        requirements: ["Dart knowledge", "Flutter widgets", "API integration"],
        postedBy: "recruiting@appmastery.com",
        featured: false,
        verified: true
    },
    {
        id: 5,
        title: "Data Science Intern",
        company: "AnalytiQ Labs",
        location: "Bangalore",
        stipend: 30000,
        skills: ["Python", "Machine Learning", "Data Analysis"],
        description: "Dive into large datasets, build predictive models, and generate actionable insights using cutting-edge ML techniques.",
        requirements: ["Statistics fundamentals", "Python for data science", "Jupyter Notebooks"],
        postedBy: "hr@analytiq.com",
        featured: true,
        verified: true
    },
    {
        id: 6,
        title: "DevOps Engineering Intern",
        company: "CloudNine Infra",
        location: "Remote",
        stipend: 22000,
        skills: ["Docker", "AWS", "Linux"],
        description: "Automate deployment pipelines, manage cloud infrastructure, and ensure 99.9% uptime for mission-critical services.",
        requirements: ["Basic Linux skills", "Understanding of CI/CD", "Cloud basics"],
        postedBy: "ops@cloudnine.io",
        featured: false,
        verified: true
    },
    {
        id: 7,
        title: "Marketing Intern",
        company: "GrowthBox Digital",
        location: "Mumbai",
        stipend: 10000,
        skills: ["Marketing", "SEO", "Content Writing"],
        description: "Drive organic growth through data-driven content strategies, SEO optimization, and creative social media campaigns.",
        requirements: ["Writing skills", "Social media savvy", "Basic analytics"],
        postedBy: "hiring@growthbox.in",
        featured: false,
        verified: true
    },
    {
        id: 8,
        title: "Full Stack Developer Intern",
        company: "NexGen Tech",
        location: "Delhi",
        stipend: 35000,
        skills: ["React", "Node.js", "MongoDB"],
        description: "Build end-to-end features across the full stack — from pixel-perfect UIs to robust APIs and database architectures.",
        requirements: ["MERN stack basics", "Git proficiency", "Problem solving"],
        postedBy: "careers@nexgen.dev",
        featured: true,
        verified: true
    },
    {
        id: 9,
        title: "Cybersecurity Intern",
        company: "ShieldWall Security",
        location: "Remote",
        stipend: 28000,
        skills: ["Networking", "Linux", "Python"],
        description: "Assist in vulnerability assessments, penetration testing, and developing security protocols for enterprise clients.",
        requirements: ["Networking fundamentals", "Basic scripting", "Interest in security"],
        postedBy: "recruit@shieldwall.com",
        featured: false,
        verified: true
    },
    {
        id: 10,
        title: "Content Writing Intern",
        company: "WordCraft Media",
        location: "Mumbai",
        stipend: 8000,
        skills: ["Content Writing", "SEO", "Research"],
        description: "Create compelling blog posts, social media content, and whitepapers for tech and lifestyle brands across India.",
        requirements: ["Excellent writing", "Basic SEO knowledge", "Research skills"],
        postedBy: "editor@wordcraft.in",
        featured: false,
        verified: true
    },
    {
        id: 11,
        title: "Cloud Engineering Intern",
        company: "SkyScale Systems",
        location: "Bangalore",
        stipend: 32000,
        skills: ["AWS", "Terraform", "Docker"],
        description: "Design and manage scalable cloud architectures using AWS services. Automate infrastructure provisioning with Terraform.",
        requirements: ["AWS basics", "Understanding of IaC", "Linux proficiency"],
        postedBy: "hr@skyscale.io",
        featured: true,
        verified: true
    },
    {
        id: 12,
        title: "Graphic Design Intern",
        company: "PixelPerfect Studio",
        location: "Remote",
        stipend: 14000,
        skills: ["Photoshop", "Illustrator", "UI Design"],
        description: "Create stunning visual assets for digital and print media. Work on brand identity projects for startup clients.",
        requirements: ["Adobe Creative Suite", "Color theory", "Typography basics"],
        postedBy: "creative@pixelperfect.co",
        featured: false,
        verified: true
    },
    {
        id: 13,
        title: "Machine Learning Intern",
        company: "DeepMind India",
        location: "Bangalore",
        stipend: 45000,
        skills: ["Python", "TensorFlow", "Machine Learning"],
        description: "Work on cutting-edge NLP and computer vision models. Contribute to research papers and production ML pipelines.",
        requirements: ["Strong math foundation", "ML frameworks", "Research mindset"],
        postedBy: "research@deepmind.in",
        featured: true,
        verified: true
    },
    {
        id: 14,
        title: "Business Analyst Intern",
        company: "ConsultEdge",
        location: "Mumbai",
        stipend: 18000,
        skills: ["Excel", "SQL", "Data Analysis"],
        description: "Analyze business processes, identify improvement opportunities, and create data-driven recommendations for Fortune 500 clients.",
        requirements: ["Analytical thinking", "Excel proficiency", "Communication skills"],
        postedBy: "careers@consultedge.com",
        featured: false,
        verified: true
    }
];

// Load from localStorage if available; always fall back to defaultInternships so the page
// is never empty when the backend hasn't seeded data yet.
const _storedInternships = JSON.parse(localStorage.getItem('internships'));
let internships = (_storedInternships && _storedInternships.length > 0)
    ? _storedInternships
    : [...defaultInternships];

// Seeding helper (global for accessibility)
window.seedInternships = function() {
    console.log("Seeding internships...");
    const stored = JSON.parse(localStorage.getItem('internships'));
    // Seed if missing OR empty (e.g., wiped by a failed DB sync)
    if (!stored || stored.length === 0) {
        localStorage.setItem('internships', JSON.stringify(defaultInternships));
        internships.length = 0;
        defaultInternships.forEach(item => internships.push(item));
    } else {
        const defaultKeys = defaultInternships.map(d => `${d.title}|${d.company}`);
        const recruiterPosted = stored.filter(s => !defaultKeys.includes(`${s.title}|${s.company}`));
        const merged = [...defaultInternships, ...recruiterPosted];
        localStorage.setItem('internships', JSON.stringify(merged));
        internships.length = 0;
        merged.forEach(item => internships.push(item));
    }
};
seedInternships();

// Shared Analytics state
let analyticsData = JSON.parse(localStorage.getItem('analyticsData')) || {
    viewed: 0,
    applied: 0,
    scores: [],
    dates: []
};

// ========== NAVIGATION & ROUTING ==========

function initNavigation() {
    const user = JSON.parse(localStorage.getItem('user'));
    const path = window.location.pathname;
    const page = path.split("/").pop();

    // 1. Update active link state
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        const target = link.getAttribute('href');
        if (target === page || (page === '' && target === 'index.html')) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // 2. Role-based nav visibility
    const userContainer = document.getElementById('nav-user-container');
    const loginBtn = document.getElementById('nav-login-btn');
    const recDashboardLink = document.getElementById('rec-dashboard-link');
    const studentLinks = ['nav-home', 'nav-listings', 'nav-apps', 'nav-analytics'];

    if (!user) {
        if (userContainer) userContainer.style.display = 'none';
        if (loginBtn) loginBtn.style.display = 'block';
        studentLinks.forEach(id => {
            const el = document.getElementById(id);
            if (el && id !== 'nav-home') el.style.display = 'none';
        });
        if (recDashboardLink) recDashboardLink.style.display = 'none';
    } else {
        if (userContainer) userContainer.style.display = 'flex';
        if (loginBtn) loginBtn.style.display = 'none';

        const nameEl = document.getElementById('nav-username');
        const avatarEl = document.getElementById('nav-avatar');
        if (nameEl) nameEl.textContent = `${user.name} (${user.role})`;
        if (avatarEl) {
            const initials = user.name.split(' ').map(n => n.trim()[0] || '').join('').toUpperCase().substring(0, 2);
            avatarEl.textContent = initials || 'U';
        }

        if (user.role === 'recruiter') {
            studentLinks.forEach(id => {
                const el = document.getElementById(id);
                if (el && id !== 'nav-home') el.style.display = 'none';
            });
            if (recDashboardLink) recDashboardLink.style.display = 'block';
        } else {
            studentLinks.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = 'block';
            });
            if (recDashboardLink) recDashboardLink.style.display = 'none';
        }

        // Add dropdown to userContainer if not exists
        if (userContainer && !document.getElementById('profile-dropdown')) {
            userContainer.style.position = 'relative';
            const dropdown = document.createElement('div');
            dropdown.id = 'profile-dropdown';
            dropdown.innerHTML = `
                <div style="padding: 1rem; border-bottom: 1px solid var(--border-color);">
                    <div style="font-weight: 600; color: var(--text-primary);">${user.name}</div>
                    <div style="font-size: 0.8rem; color: var(--text-secondary);">${user.email}</div>
                </div>
                <div style="padding: 0.5rem 0;">
                    <a href="profile.html" style="display: block; padding: 0.75rem 1rem; color: var(--text-secondary); text-decoration: none; transition: background 0.2s;"><i class="fas fa-user" style="width: 20px;"></i> My Profile</a>
                    <a href="#" style="display: block; padding: 0.75rem 1rem; color: var(--text-secondary); text-decoration: none; transition: background 0.2s;"><i class="fas fa-cog" style="width: 20px;"></i> Settings</a>
                    <a href="javascript:void(0)" onclick="logout()" style="display: block; padding: 0.75rem 1rem; color: #ef4444; font-weight: 500; text-decoration: none; transition: background 0.2s;"><i class="fas fa-sign-out-alt" style="width: 20px;"></i> Logout</a>
                </div>
            `;
            dropdown.style.cssText = 'position: absolute; top: 110%; right: 0; width: 220px; background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 12px; box-shadow: var(--card-shadow); display: none; flex-direction: column; z-index: 1000; overflow: hidden;';
            userContainer.appendChild(dropdown);

            userContainer.style.cursor = 'pointer';
            userContainer.onclick = function(e) {
                if (e.target.closest('button')) return; // ignore social btn click
                const dd = document.getElementById('profile-dropdown');
                if (dd) dd.style.display = dd.style.display === 'none' ? 'flex' : 'none';
            };

            // Close when clicking outside
            document.addEventListener('click', function(e) {
                if (!userContainer.contains(e.target)) {
                    const dd = document.getElementById('profile-dropdown');
                    if (dd) dd.style.display = 'none';
                }
            });
            
            // Hide the redundant social logout button since it's in the dropdown now
            const oldLogoutBtn = userContainer.querySelector('.social-btn');
            if (oldLogoutBtn) oldLogoutBtn.style.display = 'none';
        }
    }
}

// ========== AI MATCH RESUME LOGIC ==========
let uploadedResumeFile = null;

function handleResumeUpload() {
    const fileInput = document.getElementById('resume-file');
    if (fileInput && fileInput.files.length > 0) {
        uploadedResumeFile = fileInput.files[0];
        const statusDiv = document.getElementById('resume-upload-status');
        if (statusDiv) {
            statusDiv.innerHTML = `<div style="background: rgba(16, 185, 129, 0.1); color: #10b981; padding: 0.75rem 1rem; border-radius: 8px; font-size: 0.85rem;"><i class="fas fa-check-circle"></i> ${uploadedResumeFile.name} loaded. Ready for analysis.</div>`;
        }
    }
}
window.handleResumeUpload = handleResumeUpload;

async function analyzeMatch() {
    const btn = document.getElementById('analyze-btn');
    const manualSkills = document.getElementById('skills-input') ? document.getElementById('skills-input').value.trim() : '';

    if (!uploadedResumeFile && !manualSkills) {
        showToast("Please upload a resume or enter manual skills.", "warning");
        return;
    }

    if (btn) btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';

    try {
        let extractedSkills = manualSkills ? manualSkills.split(',').map(s=>s.trim()) : [];
        if (uploadedResumeFile) {
            const formData = new FormData();
            formData.append('resume', uploadedResumeFile);
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URL}/resume/analyze`, {
                method: 'POST',
                headers: { ...(token && { 'Authorization': `Bearer ${token}` }) },
                body: formData
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'File analysis failed');
            if (data.skills) {
                extractedSkills = [...new Set([...extractedSkills, ...data.skills])];
            }
        }

        // Simulate match score process 
        const matchScore = extractedSkills.length > 0 ? Math.min(Math.round(extractedSkills.length * 15 + 30), 98) : 0;

        document.getElementById('match-placeholder').style.display = 'none';
        document.getElementById('match-results-container').style.display = 'block';
        document.getElementById('match-results-listings').style.display = 'block';

        const reportHTML = `
            <div style="font-size: 2.5rem; color: ${matchScore>70?'#10b981':'#f59e0b'}; font-weight: 800; margin-bottom: 0.5rem;">${matchScore}%</div>
            <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">Overall Profile Match Score</p>
            <div>
                <strong style="color: var(--text-primary); display:block; margin-bottom:0.5rem;">Detected Skills:</strong>
                <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                    ${extractedSkills.length > 0 ? extractedSkills.map(s => `<span class="tag glass">${s}</span>`).join('') : '<span style="color:var(--text-secondary);">None detected</span>'}
                </div>
            </div>
            <div style="margin-top: 1.5rem; padding: 1rem; background: rgba(59, 130, 246, 0.1); border-radius: 8px; border-left: 3px solid var(--primary-color);">
                <p style="font-size: 0.85rem; color: var(--text-secondary);"><strong>Tip:</strong> Enhance your profile by adding more prominent keywords from your target role directly to your resume.</p>
            </div>
        `;
        document.getElementById('analysis-report-content').innerHTML = reportHTML;

        // Auto load recommendations based on these extracted skills
        localStorage.setItem("userSkills", JSON.stringify(extractedSkills));
        renderRecommendations();

    } catch (e) {
        showToast("Analysis failed: " + e.message, "warning");
        console.error(e);
    } finally {
        if (btn) btn.innerHTML = '<i class="fas fa-magic"></i> Run AI Analysis';
    }
}
window.analyzeMatch = analyzeMatch;

function checkAuthState() {
    const user = JSON.parse(localStorage.getItem('user'));
    const path = window.location.pathname.split("/").pop();
    const publicPages = ['', 'index.html', 'signup.html'];
    const recruiterOnly = ['recruiter-dashboard.html'];
    const studentOnly = ['internships.html', 'applications.html', 'analytics.html', 'home.html', 'onboarding.html', 'profile.html'];

    if (!user) {
        if (!publicPages.includes(path)) {
            window.location.href = 'index.html';
        }
    } else {
        if (path === 'index.html' || path === 'signup.html' || path === '') {
            if (user.role === 'recruiter') {
                window.location.href = 'recruiter-dashboard.html';
            } else {
                window.location.href = 'home.html';
            }
        }
        if (user.role === 'recruiter' && studentOnly.includes(path)) {
            window.location.href = 'recruiter-dashboard.html';
        }
        if (user.role === 'student' && recruiterOnly.includes(path)) {
            window.location.href = 'home.html';
        }
    }
}

// ========== AUTHENTICATION ==========

async function login() {
    console.log("Login button clicked");
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('login-error');

    if (!email || !password) {
        showErrorMessage(errorDiv, "Please fill in all fields");
        return;
    }

    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
    }

    try {
        const data = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        showToast('Login successful!', 'success');
        await syncData();
        
        setTimeout(() => {
            window.location.href = data.user.role === 'recruiter' ? 'recruiter-dashboard.html' : 'home.html';
        }, 800);
    } catch (error) {
        showErrorMessage(errorDiv, error.message);
        if (loginBtn) {
            loginBtn.disabled = false;
            loginBtn.innerHTML = 'Login';
        }
    }
}
window.login = login;

async function signup() {
    console.log("Signup button clicked");
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const roleEl = document.querySelector('input[name="role"]:checked');
    const role = roleEl ? roleEl.value : 'student';
    const errorDiv = document.getElementById('signup-error');

    if (!name || !email || !password) {
        showErrorMessage(errorDiv, "Please fill in all fields");
        return;
    }

    try {
        const data = await api.post('/auth/register', { name, email, password, role });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        showToast('Account created successfully!', 'success');
        await syncData();

        setTimeout(() => {
            if (role === 'recruiter') {
                window.location.href = 'recruiter-dashboard.html';
            } else {
                window.location.href = 'onboarding.html';
            }
        }, 1000);
    } catch (error) {
        showErrorMessage(errorDiv, error.message);
    }
}
window.signup = signup;

function logout() {
    console.log("Logout triggered");
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    showToast('Logged out successfully', 'info');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 500);
}
window.logout = logout;

function socialLogin(platform) {
    console.log(`Social Login clicked: ${platform}`);
    showToast(`Connecting to ${platform}...`, 'info');
    // For demo/prototype purposes, use a generic success login
    setTimeout(() => {
        showToast("Social login successful!", "success");
    }, 1000);
}
window.socialLogin = socialLogin;

function setLoginRole(role) {
    console.log(`Setting login role to: ${role}`);
    // This handles cases where UI has a pre-login role selector
    localStorage.setItem('target_role', role);
    const toggles = document.querySelectorAll('.role-toggle-btn');
    toggles.forEach(t => {
        if (t.getAttribute('data-role') === role) t.classList.add('active');
        else t.classList.remove('active');
    });
}
window.setLoginRole = setLoginRole;

// ========== THEME TOGGLE ==========

function toggleTheme() {
    console.log("Theme toggle clicked");
    const body = document.body;
    const isDark = body.getAttribute('data-theme') === 'dark';
    const newTheme = isDark ? 'light' : 'dark';

    body.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);

    const themeIcon = document.getElementById('theme-icon');
    const toggleSwitch = document.getElementById('theme-toggle');

    if (themeIcon) themeIcon.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    if (toggleSwitch) toggleSwitch.classList.toggle('active', newTheme === 'dark');
}
window.toggleTheme = toggleTheme;

function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.body.setAttribute('data-theme', savedTheme);

    const themeIcon = document.getElementById('theme-icon');
    const toggleSwitch = document.getElementById('theme-toggle');

    if (themeIcon) themeIcon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    if (toggleSwitch) toggleSwitch.classList.toggle('active', savedTheme === 'dark');
}

// ========== INTERNSHIP CARD RENDERING ==========

function createInternshipCard(internship) {
    const user = JSON.parse(localStorage.getItem('user')) || {};
    const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
    const fullUser = registeredUsers.find(u => u.email === user.email) || user;

    // Calculate match score based on user skills
    let matchScore = 0;
    const internSkills = internship.skills.map(s => s.toLowerCase());
    const rawSkills = fullUser.skills || user.skills || "";
    const userSkills = rawSkills.split(',').map(s => s.trim().toLowerCase()).filter(s => s !== "");

    if (userSkills.length > 0) {
        const matched = internSkills.filter(s => userSkills.includes(s));
        matchScore = Math.round((matched.length / Math.max(internSkills.length, 1)) * 100);
    } else {
        // Fallback demo scores when no skills entered
        matchScore = internship.featured ? 85 : Math.floor(Math.random() * 40) + 30;
    }

    const scoreColor = matchScore > 70 ? 'var(--primary-color)' : matchScore > 40 ? 'var(--accent-color)' : 'var(--text-secondary)';

    return `
        <div class="card" onclick="viewInternshipDetail(${internship.id})" style="cursor: pointer;">
            <div class="card-header">
                <div>
                    <div class="card-title">${internship.title}</div>
                    <div class="card-subtitle">${internship.company}</div>
                </div>
                <div style="position: relative; width: 48px; height: 48px; flex-shrink: 0;">
                    <svg viewBox="0 0 36 36" style="transform: rotate(-90deg); width: 48px; height: 48px;">
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--border-color)" stroke-width="3" />
                        <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="${scoreColor}" stroke-width="3" stroke-dasharray="${matchScore}, 100" />
                    </svg>
                    <span style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 0.7rem; font-weight: 800; color: var(--text-primary);">${matchScore}%</span>
                </div>
            </div>
            <div class="card-description" style="font-size: 0.9rem;">${internship.description.substring(0, 90)}...</div>
            <div style="display: flex; gap: 0.4rem; flex-wrap: wrap; margin-top: 0.75rem;">
                ${internship.skills.map(s => `<span class="tag" style="font-size: 0.75rem; padding: 0.25rem 0.6rem;">${s}</span>`).join('')}
            </div>
            <div class="card-footer">
                <div>
                    <span class="tag">📍 ${internship.location}</span>
                    <span class="tag">💰 ₹${internship.stipend.toLocaleString()}/mo</span>
                </div>
                <button class="btn btn-primary apply-btn" data-id="${internship.id || internship._id}" style="padding: 0.4rem 1rem; font-size: 0.8rem; border-radius: 8px;">Apply</button>
            </div>
        </div>
    `;
}

function renderRecommendations() {
    const list = document.getElementById('match-results-listings');
    if (!list) return;

    const userSkills = JSON.parse(localStorage.getItem("userSkills")) || [];
    let matches = [];
    
    if (userSkills.length > 0) {
        matches = internships.filter(job =>
            job.skills.some(skill => userSkills.map(s => s.toLowerCase()).includes(skill.toLowerCase()))
        ).slice(0, 3);
    } else {
        matches = internships.slice(0, 3);
    }
    
    list.innerHTML = `
        <h3 style="margin-bottom: 1.5rem; color: var(--text-primary); font-size: 1.25rem;">Best Matches for You</h3>
        ${matches.length > 0 ? matches.map(m => `
            <div class="card" style="margin-bottom: 1rem; cursor: pointer;" onclick="viewInternshipDetail('${m.id || m._id}')">
                <div class="card-header" style="margin-bottom: 0.5rem;">
                    <div>
                        <h4 style="font-size: 1.1rem; color: var(--text-primary); margin-bottom: 0.25rem;">${m.title}</h4>
                        <p style="font-size: 0.9rem; color: var(--text-secondary);">${m.company}</p>
                    </div>
                    <span class="badge badge-featured">Match</span>
                </div>
                <div style="font-size: 0.85rem; color: var(--text-secondary); display: flex; gap: 1rem;">
                    <span><i class="fas fa-map-marker-alt"></i> ${m.location}</span>
                    <span><i class="fas fa-rupee-sign"></i> ${m.stipend.toLocaleString()}/mo</span>
                </div>
                <div style="margin-top: 1rem;">
                    <button class="btn btn-primary btn-sm apply-btn" data-id="${m.id || m._id}" style="width: 100%;">View & Apply</button>
                </div>
            </div>
        `).join('') : '<p>No exact matches found. Try entering more skills.</p>'}
    `;
}

// ========== INTERNSHIP DETAIL MODAL ==========

function viewInternshipDetail(id) {
    console.log(`Viewing internship: ${id}`);
    const internship = internships.find(i => String(i.id) === String(id) || String(i._id) === String(id));
    if (!internship) return;
    
    document.querySelector('#detail-modal .modal-header h2').innerText = 'Internship Details';

    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <div style="margin-bottom: 1.5rem;">
            <h3 style="color: var(--primary-color); font-size: 1.4rem; margin-bottom: 0.2rem;">${internship.title}</h3>
            <h4 style="color: var(--text-primary); font-weight: 500;">${internship.company}</h4>
        </div>
        
        <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap;">
            <span class="tag">📍 ${internship.location}</span>
            <span class="tag">⏳ ${internship.duration || '3 Months'}</span>
            <span class="tag">💰 ₹${internship.stipend ? internship.stipend.toLocaleString() : 'Not specified'}/mo</span>
        </div>

        <div style="margin-bottom: 1.5rem; color: var(--text-secondary); line-height: 1.6;">
            <strong style="color: var(--text-primary); display:block; margin-bottom: 0.5rem;">Description:</strong>
            <p>${internship.description}</p>
        </div>

        <div style="margin-bottom: 2rem;">
            <strong style="color: var(--text-primary); display:block; margin-bottom: 0.5rem;">Skills Required:</strong>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                ${internship.skills.map(s => `<span class="tag" style="background: rgba(16, 185, 129, 0.1); border-color: rgba(16, 185, 129, 0.3); color: #10b981;">${s}</span>`).join('')}
            </div>
        </div>

        <button class="btn btn-primary" id="final-apply-btn" style="width: 100%; font-size: 1.1rem; padding: 0.75rem;" 
        onclick="processApplication('${internship.id || internship._id}', '${internship.title.replace(/'/g, "\\'")}', '${internship.company.replace(/'/g, "\\'")}', '${internship.stipend}', '${internship.postedBy}', this)">Apply Now</button>
    `;

    const modal = document.getElementById('detail-modal');
    if (modal) modal.style.display = 'flex';
}
window.viewInternshipDetail = viewInternshipDetail;

function closeModal() {
    const modal = document.getElementById('detail-modal');
    if (modal) modal.style.display = 'none';
}
window.closeModal = closeModal;

async function processApplication(internId, jobTitle, company, stipend, postedBy, btn) {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
        showToast("Please login to apply", "warning");
        setTimeout(() => window.location.href = 'index.html', 1500);
        return;
    }

    try {
        if (btn) {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            btn.disabled = true;
        }

        const res = await api.post('/applications', {
            internId: internId,
            jobTitle: jobTitle,
            company: company,
            postedBy: postedBy, // Use the actual recruiter's email from the internship document
            reason: '',
            resumeName: user.profile?.resumeOriginalName || 'Uploaded Resume',
            matchScore: 85
        });

        // Backup update to local storage to trigger fast UI response without waiting
        const applications = JSON.parse(localStorage.getItem("applications")) || [];
        applications.push({ 
            internId: internId,
            title: jobTitle,
            company: company,
            postedBy: postedBy,
            stipend: stipend || "Not Specified",
            status: "Applied",
            date: new Date().toISOString(),
            userEmail: user.email,
            matchScore: 85
        });
        localStorage.setItem("applications", JSON.stringify(applications));

        if (btn) {
            btn.innerText = "Applied Successfully";
            btn.classList.replace('btn-primary', 'btn-secondary');
        }
        showToast(`Successfully applied to ${jobTitle} at ${company}!`, 'success');
        
        // Refresh analytics arrays
        initAnalytics();
        
        setTimeout(() => {
            closeModal();
            // Mark the original card button as disabled if we're on internships page
            const originalBtn = document.querySelector(`.apply-btn[data-id="${internId}"]`);
            if (originalBtn) {
                originalBtn.innerText = "Applied";
                originalBtn.disabled = true;
                originalBtn.style.opacity = "0.7";
                originalBtn.style.cursor = "not-allowed";
                originalBtn.classList.replace('btn-primary', 'btn-secondary');
            }
        }, 1200);

    } catch (err) {
        if (btn) {
            btn.innerText = "Apply Now";
            btn.disabled = false;
        }
        showToast(err.response?.data?.message || err.message || "Failed to apply. You might have already applied.", "warning");
    }
}
window.processApplication = processApplication;

document.addEventListener("click", function (e) {
    if (e.target.closest(".apply-btn")) {
        e.stopPropagation();
        e.preventDefault();
        const btn = e.target.closest(".apply-btn");
        const actId = btn.getAttribute('data-id');
        
        if (actId) {
            viewInternshipDetail(actId);
        } else {
            // fallback if injected from somewhere without ID yet
            showToast("Cannot preview this internship. No ID provided.", "warning");
        }
    }
});

// ========== SEARCH FROM HOMEPAGE ==========

function searchInternshipsHero() {
    console.log("Hero search triggered");
    const input = document.getElementById('search-input-hero');
    if (input && input.value.trim()) {
        window.location.href = `internships.html?q=${encodeURIComponent(input.value.trim())}`;
    }
}
window.searchInternshipsHero = searchInternshipsHero;

// ========== UI HELPERS ==========

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: 'check-circle',
        info: 'info-circle',
        warning: 'exclamation-circle'
    };

    toast.innerHTML = `
        <div class="toast-icon"><i class="fas fa-${icons[type] || 'info-circle'}"></i></div>
        <div class="toast-content">${message}</div>
    `;

    container.appendChild(toast);
    setTimeout(() => toast.classList.add('active'), 100);

    setTimeout(() => {
        toast.classList.remove('active');
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

function showErrorMessage(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    setTimeout(() => el.style.display = 'none', 5000);
}

// ========== ENHANCED AI CHATBOT ==========

const chatbotState = {
    memory: JSON.parse(localStorage.getItem('chatbotMemory')) || { lastSearch: '', lastField: '', conversations: [] },
    awaitingFollowUp: null,
    proactiveShown: false
};

function saveChatMemory() {
    localStorage.setItem('chatbotMemory', JSON.stringify(chatbotState.memory));
}

function getCurrentPage() {
    const path = window.location.pathname.split('/').pop() || 'home.html';
    if (path.includes('home')) return 'home';
    if (path.includes('internship')) return 'internships';
    if (path.includes('application')) return 'applications';
    if (path.includes('analytics')) return 'analytics';
    if (path.includes('profile')) return 'profile';
    if (path.includes('recruiter')) return 'recruiter';
    return 'home';
}

function getChatUserName() {
    const user = JSON.parse(localStorage.getItem('user'));
    return user ? user.name.split(' ')[0] : 'there';
}

function toggleChatbot() {
    console.log("Chatbot toggle clicked");
    const bot = document.getElementById('chatbot');
    if (!bot) return;
    const isActive = bot.classList.toggle('active');

    if (isActive && !chatbotState.proactiveShown) {
        chatbotState.proactiveShown = true;
        setTimeout(() => showProactiveMessage(), 600);
    }
}
window.toggleChatbot = toggleChatbot;

function showProactiveMessage() {
    const container = document.getElementById('chatbot-messages');
    if (!container) return;

    const page = getCurrentPage();
    const name = getChatUserName();
    let msg = '';

    switch (page) {
        case 'home':
            msg = `Hey ${name}! 👋 Need help finding the perfect internship? I can search by skills, location, or company!`;
            break;
        case 'internships':
            msg = `Looking for something specific, ${name}? I can help you filter internships or check your match score! 🔍`;
            break;
        case 'applications':
            msg = `Hi ${name}! Want to track your application status or find more internships to apply to? 📋`;
            break;
        case 'analytics':
            msg = `Hey ${name}! I can help you understand your analytics and suggest ways to improve your scores! 📊`;
            break;
        case 'profile':
            msg = `Hi ${name}! Need tips on improving your profile to get better matches? 🎯`;
            break;
        default:
            msg = `Hey ${name}! 👋 I'm your AI assistant. How can I help you today?`;
    }

    // Clear default welcome message and show contextual one
    const existingMsgs = container.querySelectorAll('.message');
    if (existingMsgs.length === 1 && existingMsgs[0].classList.contains('bot')) {
        container.innerHTML = '';
    }

    appendBotMessage(msg);
    showQuickActions();
}

function showQuickActions(customActions) {
    const container = document.getElementById('chatbot-messages');
    if (!container) return;

    const page = getCurrentPage();
    let actions = customActions;

    if (!actions) {
        actions = [
            { label: '🔍 Find Internships', action: 'find_internships' },
            { label: '📄 Improve Resume', action: 'improve_resume' },
            { label: '🎯 Check Match Score', action: 'check_match' }
        ];

        // Context-specific extra actions
        if (page === 'applications') {
            actions.push({ label: '📊 Application Stats', action: 'app_stats' });
        }
        if (page === 'internships') {
            actions.push({ label: '⚡ Top Paying', action: 'top_paying' });
        }
        if (chatbotState.memory.lastSearch) {
            actions.unshift({ label: `🕐 Last: "${chatbotState.memory.lastSearch}"`, action: 'repeat_search' });
        }
    }

    const actionsHTML = `
        <div class="message bot">
            <div class="message-content chat-quick-actions">
                <p style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 0.5rem;">Quick actions:</p>
                <div class="quick-action-grid">
                    ${actions.map(a => `<button class="quick-action-btn" onclick="handleQuickAction('${a.action}')">${a.label}</button>`).join('')}
                </div>
            </div>
        </div>
    `;
    container.insertAdjacentHTML('beforeend', actionsHTML);
    scrollChatToBottom();
}

function handleQuickAction(action) {
    const container = document.getElementById('chatbot-messages');
    if (!container) return;

    // Remove quick action buttons after clicking
    const actionElements = container.querySelectorAll('.chat-quick-actions');
    actionElements.forEach(el => el.closest('.message').remove());

    switch (action) {
        case 'find_internships':
            appendUserMessage('Find Internships');
            showFieldSelection();
            break;

        case 'improve_resume':
            appendUserMessage('Improve Resume');
            showResumeAdvice();
            break;

        case 'check_match':
            appendUserMessage('Check Match Score');
            showMatchScoreInfo();
            break;

        case 'app_stats':
            appendUserMessage('Application Stats');
            showAppStats();
            break;

        case 'top_paying':
            appendUserMessage('Top Paying Internships');
            showTopPayingInternships();
            break;

        case 'repeat_search':
            appendUserMessage(`Search: "${chatbotState.memory.lastSearch}"`);
            searchAndShowResults(chatbotState.memory.lastSearch);
            break;

        case 'field_frontend':
            appendUserMessage('Frontend Development');
            chatbotState.memory.lastField = 'frontend';
            saveChatMemory();
            searchAndShowResults('React JavaScript CSS Frontend');
            break;

        case 'field_data':
            appendUserMessage('Data Science');
            chatbotState.memory.lastField = 'data';
            saveChatMemory();
            searchAndShowResults('Python Data Machine Learning');
            break;

        case 'field_uiux':
            appendUserMessage('UI/UX Design');
            chatbotState.memory.lastField = 'uiux';
            saveChatMemory();
            searchAndShowResults('Figma UI Design Adobe');
            break;

        case 'field_backend':
            appendUserMessage('Backend Development');
            chatbotState.memory.lastField = 'backend';
            saveChatMemory();
            searchAndShowResults('Python Node.js Django SQL');
            break;

        case 'field_devops':
            appendUserMessage('DevOps / Cloud');
            chatbotState.memory.lastField = 'devops';
            saveChatMemory();
            searchAndShowResults('Docker AWS Linux Cloud');
            break;

        case 'field_mobile':
            appendUserMessage('Mobile Development');
            chatbotState.memory.lastField = 'mobile';
            saveChatMemory();
            searchAndShowResults('Flutter Dart Firebase Mobile');
            break;

        default:
            appendBotMessage("I'm not sure what you mean. Let me show you some options!");
            showQuickActions();
    }
}

function showFieldSelection() {
    showTypingThenRespond(() => {
        const name = getChatUserName();
        appendBotMessage(`Great choice, ${name}! 🎉 What field are you interested in?`);
        showQuickActions([
            { label: '💻 Frontend Dev', action: 'field_frontend' },
            { label: '📊 Data Science', action: 'field_data' },
            { label: '🎨 UI/UX Design', action: 'field_uiux' },
            { label: '⚙️ Backend Dev', action: 'field_backend' },
            { label: '☁️ DevOps / Cloud', action: 'field_devops' },
            { label: '📱 Mobile Dev', action: 'field_mobile' }
        ]);
    });
}

function showResumeAdvice() {
    showTypingThenRespond(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        const resume = JSON.parse(localStorage.getItem('resume'));
        const name = getChatUserName();
        let advice = '';

        if (resume && resume.name) {
            advice = `${name}, your resume "<strong>${resume.name}</strong>" is uploaded! ✅ Here are some tips to improve your match scores:`;
        } else {
            advice = `${name}, you haven't uploaded a resume yet. Here's how to get started:`;
        }

        advice += `
            <div class="chat-advice-list">
                <div class="chat-advice-item">📌 <strong>Add relevant skills</strong> — Match them to internship requirements</div>
                <div class="chat-advice-item">📝 <strong>Highlight projects</strong> — Show practical experience</div>
                <div class="chat-advice-item">🎯 <strong>Tailor for each role</strong> — Customize for better match scores</div>
                <div class="chat-advice-item">📄 <strong>Keep it concise</strong> — 1 page works best for internships</div>
            </div>
        `;

        if (!resume || !resume.name) {
            advice += `<div style="margin-top: 0.75rem;"><a href="internships.html?ai=1" style="color: var(--primary-color); font-weight: 600;">📤 Upload your resume now →</a></div>`;
        }

        appendBotMessage(advice);
        showQuickActions();
    });
}

function showMatchScoreInfo() {
    showTypingThenRespond(() => {
        const user = JSON.parse(localStorage.getItem('user'));
        const name = getChatUserName();
        const userSkills = (user && user.skills) ? user.skills.split(',').map(s => s.trim()).filter(s => s) : [];

        if (userSkills.length === 0) {
            appendBotMessage(`${name}, I don't see any skills in your profile yet. Head to the <a href="internships.html?ai=1" style="color: var(--primary-color);">AI Match section</a> to enter your skills or upload a resume — then I can calculate your scores! 🎯`);
        } else {
            // Calculate top 3 matches
            const results = internships.map(intern => {
                const internSkills = intern.skills.map(s => s.toLowerCase());
                const matched = internSkills.filter(s => userSkills.map(us => us.toLowerCase()).includes(s));
                return { ...intern, matchScore: Math.round((matched.length / internSkills.length) * 100) };
            }).sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);

            let html = `Here are your top matches based on your skills (<strong>${userSkills.join(', ')}</strong>): 🎯`;
            results.forEach(r => {
                html += createChatInternshipCard(r);
            });
            appendBotMessage(html);
        }
        showQuickActions();
    });
}

function showAppStats() {
    showTypingThenRespond(() => {
        const apps = JSON.parse(localStorage.getItem('applications')) || [];
        const user = JSON.parse(localStorage.getItem('user'));
        const name = getChatUserName();
        const userApps = user ? apps.filter(a => a.userEmail === user.email) : [];

        if (userApps.length === 0) {
            appendBotMessage(`${name}, you haven't applied to any internships yet! 📋 Browse the <a href="internships.html" style="color: var(--primary-color);">Internships page</a> to find your first opportunity.`);
        } else {
            const statusCounts = {};
            userApps.forEach(a => { statusCounts[a.status] = (statusCounts[a.status] || 0) + 1; });

            let html = `📊 Here's your application summary, ${name}:
                <div class="chat-stats-grid">
                    <div class="chat-stat-item">
                        <span class="chat-stat-num">${userApps.length}</span>
                        <span class="chat-stat-label">Total</span>
                    </div>`;
            Object.entries(statusCounts).forEach(([status, count]) => {
                html += `<div class="chat-stat-item">
                    <span class="chat-stat-num">${count}</span>
                    <span class="chat-stat-label">${status}</span>
                </div>`;
            });
            html += `</div>
                <div style="margin-top: 0.5rem;"><a href="applications.html" style="color: var(--primary-color); font-weight: 600;">View all applications →</a></div>`;
            appendBotMessage(html);
        }
        showQuickActions();
    });
}

function showTopPayingInternships() {
    showTypingThenRespond(() => {
        const top = [...internships].sort((a, b) => b.stipend - a.stipend).slice(0, 3);
        let html = '💰 Here are the top paying internships:';
        top.forEach(intern => {
            html += createChatInternshipCard(intern);
        });
        appendBotMessage(html);
        showQuickActions();
    });
}

function searchAndShowResults(query) {
    // Save to memory
    chatbotState.memory.lastSearch = query;
    chatbotState.memory.conversations.push({ query, timestamp: Date.now() });
    if (chatbotState.memory.conversations.length > 20) chatbotState.memory.conversations.shift();
    saveChatMemory();

    showTypingThenRespond(() => {
        const keywords = query.toLowerCase().split(/[\s,]+/).filter(s => s);
        const results = internships.filter(intern => {
            const searchText = `${intern.title} ${intern.company} ${intern.skills.join(' ')} ${intern.location}`.toLowerCase();
            return keywords.some(kw => searchText.includes(kw));
        }).slice(0, 3);

        if (results.length === 0) {
            appendBotMessage(`No internships found for "<strong>${query}</strong>". Try a different search or browse all <a href="internships.html" style="color: var(--primary-color);">internships</a>! 🔍`);
        } else {
            let html = `Found <strong>${results.length}</strong> internship${results.length > 1 ? 's' : ''} matching your interest:`;
            results.forEach(intern => {
                html += createChatInternshipCard(intern);
            });
            if (internships.filter(intern => {
                const searchText = `${intern.title} ${intern.company} ${intern.skills.join(' ')} ${intern.location}`.toLowerCase();
                return keywords.some(kw => searchText.includes(kw));
            }).length > 3) {
                html += `<div style="margin-top: 0.5rem;"><a href="internships.html?q=${encodeURIComponent(query.split(' ')[0])}" style="color: var(--primary-color); font-weight: 600;">See all results →</a></div>`;
            }
            appendBotMessage(html);
        }
        showQuickActions();
    });
}

function createChatInternshipCard(intern) {
    const scoreColor = (intern.matchScore || 0) > 70 ? '#10b981' : (intern.matchScore || 0) > 40 ? '#f59e0b' : '#6b7280';
    return `
        <div class="chat-internship-card">
            <div class="chat-card-header">
                <div class="chat-card-info">
                    <strong>${intern.title}</strong>
                    <span>${intern.company} • ${intern.location}</span>
                </div>
                ${intern.matchScore !== undefined ? `<div class="chat-card-score" style="color: ${scoreColor};">${intern.matchScore}%</div>` : ''}
            </div>
            <div class="chat-card-meta">
                <span>💰 ₹${intern.stipend.toLocaleString()}/mo</span>
                <span>${intern.skills.slice(0, 2).join(', ')}</span>
            </div>
            <button class="chat-apply-btn" onclick="event.stopPropagation(); showApplicationForm(${intern.id})">
                <i class="fas fa-paper-plane"></i> Apply
            </button>
        </div>
    `;
}

// ========== SMART MESSAGE PROCESSING ==========

function sendChatMessage() {
    const input = document.getElementById('chatbot-input');
    if (!input || !input.value.trim()) return;
    const message = input.value.trim();
    input.value = '';
    appendUserMessage(message);
    if (chatbotState.awaitingFollowUp) {
        handleFollowUp(message);
    } else {
        processMessage(message);
    }
}
window.sendChatMessage = sendChatMessage;

function handleChatInput(event) {
    if (event.key === 'Enter') sendChatMessage();
}
window.handleChatInput = handleChatInput;

// ========== VOICE CHATBOT MIC (Feature 6) ==========
let chatMicRecognition = null;
let chatMicListening = false;

function toggleChatMic() {
    const btn = document.getElementById('chat-mic-btn');
    const input = document.getElementById('chatbot-input');
    
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
        showToast('Voice input not supported in this browser.', 'warning');
        return;
    }
    
    if (chatMicListening) {
        if (chatMicRecognition) chatMicRecognition.stop();
        return;
    }
    
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    chatMicRecognition = new SR();
    chatMicRecognition.lang = 'en-US';
    chatMicRecognition.interimResults = false;

    chatMicRecognition.onstart = () => {
        chatMicListening = true;
        if (btn) {
            btn.innerHTML = '<i class="fas fa-stop-circle"></i>';
            btn.classList.add('listening', 'recording');
        }
        showToast('Listening... speak now', 'info');
    };

    chatMicRecognition.onresult = async (e) => {
        const text = e.results[0][0].transcript;
        if (input) input.value = text;
        
        if (window.addMessageToChatTracker) {
            window.addMessageToChatTracker(text, 'user');
        }
        
        const reply = await generateAIResponse(text);
        
        if (window.addMessageToChatTracker) {
            window.addMessageToChatTracker(reply, 'ai');
        }
        speak(reply);
    };

    chatMicRecognition.onerror = () => {
        showToast('Could not understand. Try again.', 'warning');
    };

    chatMicRecognition.onend = () => {
        chatMicListening = false;
        if (btn) {
            btn.innerHTML = '<i class="fas fa-microphone"></i>';
            btn.classList.remove('listening', 'recording');
        }
    };
    
    chatMicRecognition.start();
}
window.toggleChatMic = toggleChatMic;
window.toggleChatMic = toggleChatMic;


function processMessage(message) {
    const lowerMsg = message.toLowerCase();
    const name = getChatUserName();

    showTypingThenRespond(() => {
        // Intent detection with multiple keyword patterns
        if (matchesIntent(lowerMsg, ['find', 'search', 'look', 'browse', 'show', 'list', 'want', 'need', 'get'])) {
            if (matchesIntent(lowerMsg, ['intern', 'job', 'role', 'position', 'work', 'opportunity'])) {
                // Check for specific fields
                if (matchesIntent(lowerMsg, ['frontend', 'react', 'css', 'html', 'web', 'javascript', 'js'])) {
                    searchAndShowResults('React JavaScript CSS Frontend');
                    return;
                }
                if (matchesIntent(lowerMsg, ['backend', 'server', 'api', 'node', 'django', 'python'])) {
                    searchAndShowResults('Python Node.js Django Backend');
                    return;
                }
                if (matchesIntent(lowerMsg, ['data', 'ml', 'machine learning', 'analytics', 'science'])) {
                    searchAndShowResults('Python Data Machine Learning');
                    return;
                }
                if (matchesIntent(lowerMsg, ['design', 'ui', 'ux', 'figma'])) {
                    searchAndShowResults('Figma UI Design Adobe');
                    return;
                }
                if (matchesIntent(lowerMsg, ['mobile', 'flutter', 'app', 'android', 'ios'])) {
                    searchAndShowResults('Flutter Dart Mobile Firebase');
                    return;
                }
                if (matchesIntent(lowerMsg, ['devops', 'cloud', 'aws', 'docker'])) {
                    searchAndShowResults('Docker AWS Cloud DevOps');
                    return;
                }
                // Generic internship search — show field selection
                showFieldSelection();
                return;
            }
        }

        // Direct skill/technology mentions
        const techKeywords = ['react', 'python', 'javascript', 'figma', 'flutter', 'docker', 'aws', 'node', 'mongodb', 'sql', 'tensorflow', 'machine learning'];
        const matchedTech = techKeywords.filter(t => lowerMsg.includes(t));
        if (matchedTech.length > 0) {
            searchAndShowResults(matchedTech.join(' '));
            return;
        }

        // Resume / Skills
        if (matchesIntent(lowerMsg, ['resume', 'cv', 'skill', 'profile', 'improve', 'better', 'tips'])) {
            showResumeAdvice();
            return;
        }

        // Match score
        if (matchesIntent(lowerMsg, ['match', 'score', 'compatibility', 'fit', 'percent'])) {
            showMatchScoreInfo();
            return;
        }

        // Application related
        if (matchesIntent(lowerMsg, ['apply', 'application', 'applied', 'status', 'track'])) {
            showAppStats();
            return;
        }

        // Stipend / salary
        if (matchesIntent(lowerMsg, ['pay', 'stipend', 'salary', 'money', 'earn', 'paid', 'highest', 'top paying'])) {
            showTopPayingInternships();
            return;
        }

        // Location queries
        if (matchesIntent(lowerMsg, ['remote', 'bangalore', 'mumbai', 'delhi', 'location', 'wfh', 'work from home'])) {
            const location = lowerMsg.includes('remote') ? 'Remote' :
                            lowerMsg.includes('bangalore') ? 'Bangalore' :
                            lowerMsg.includes('mumbai') ? 'Mumbai' :
                            lowerMsg.includes('delhi') ? 'Delhi' : 'Remote';
            const results = internships.filter(i => i.location === location).slice(0, 3);
            if (results.length > 0) {
                let html = `📍 Found <strong>${results.length}</strong> internship${results.length > 1 ? 's' : ''} in <strong>${location}</strong>:`;
                results.forEach(r => { html += createChatInternshipCard(r); });
                appendBotMessage(html);
            } else {
                appendBotMessage(`No internships found in ${location} right now. Try checking other locations!`);
            }
            showQuickActions();
            return;
        }

        // Greetings
        if (matchesIntent(lowerMsg, ['hi', 'hello', 'hey', 'hola', 'yo', 'sup', 'good morning', 'good evening'])) {
            appendBotMessage(`Hey ${name}! 👋 Great to see you! What can I help you with today?`);
            showQuickActions();
            return;
        }

        // Thanks
        if (matchesIntent(lowerMsg, ['thank', 'thanks', 'thx', 'appreciate', 'helpful'])) {
            appendBotMessage(`You're welcome, ${name}! 😊 Always happy to help. Anything else you need?`);
            showQuickActions();
            return;
        }

        // Help
        if (matchesIntent(lowerMsg, ['help', 'what can you', 'how to', 'guide', 'how do i'])) {
            appendBotMessage(`I can help you with a lot, ${name}! Here's what I can do:
                <div class="chat-advice-list">
                    <div class="chat-advice-item">🔍 <strong>Find internships</strong> by field, skill, or location</div>
                    <div class="chat-advice-item">🎯 <strong>Check match scores</strong> based on your skills</div>
                    <div class="chat-advice-item">📄 <strong>Resume tips</strong> to improve your profile</div>
                    <div class="chat-advice-item">📊 <strong>Application stats</strong> and tracking</div>
                    <div class="chat-advice-item">💰 <strong>Top paying</strong> opportunities</div>
                    <div class="chat-advice-item">📍 <strong>Location-based</strong> search (Remote, Bangalore, etc.)</div>
                </div>
                Just type naturally or use the quick actions below! 👇`);
            showQuickActions();
            return;
        }

        // Fallback — intelligent default
        appendBotMessage(`Hmm, I'm not quite sure about that, ${name}. 🤔 But I can help you with finding internships, checking match scores, resume tips, and more! Try one of these options:`);
        showQuickActions();
    });
}

// ========== OVERRIDES FOR EMBEDDED SCRIPTS ==========

/**
 * These functions override the global functions defined in HTML script tags
 * allowing them to work with the backend without modifying the HTML files.
 */

async function submitApplication(internId) {
    console.log(`Submitting application for: ${internId}`);
    const intern = internships.find(i => i.id === Number(internId)) || internships.find(i => i._id === internId);
    if (!intern) return;

    const user = JSON.parse(localStorage.getItem('user'));
    const reason = document.getElementById('app-reason') ? document.getElementById('app-reason').value : "I am interested in this role.";
    const resume = JSON.parse(localStorage.getItem('resume')) || { name: 'No resume uploaded' };

    try {
        await api.post('/applications', {
            internId: intern._id || intern.id,
            jobTitle: intern.title,
            company: intern.company,
            postedBy: intern.postedBy,
            reason: reason,
            resumeName: resume.name,
            matchScore: Math.floor(Math.random() * 30) + 65 // Simulated match score
        });

        showToast('🎉 Application submitted successfully!', 'success');
        await syncData();
        closeApplyModal();

        setTimeout(() => {
            window.location.href = 'applications.html';
        }, 1200);
    } catch (e) {
        console.error("Submission failed", e);
    }
}
window.submitApplication = submitApplication;

async function postInternship() {
    console.log("Posting internship");
    const title = document.getElementById('job-title').value;
    const companyName = document.getElementById('job-company').value; // Read company name
    const location = document.getElementById('job-location').value;
    const stipend = document.getElementById('job-stipend').value;
    const description = document.getElementById('job-description') ? document.getElementById('job-description').value : '';
    const skills = document.getElementById('job-skills').value;

    if (!title || !companyName || !location || !stipend || !skills || !description) {
        showToast('Please fill all required fields, including description', 'warning');
        return;
    }

    try {
        const response = await api.post('/internships', {
            title,
            company: companyName,     // Send as both to ensure compatibility
            companyName: companyName, 
            location,
            stipend: parseInt(stipend),
            description,
            skills: skills.split(',').map(s => s.trim()).filter(s => s),
            requirements: ["Excellent communication", "Problem-solving skills", "Team player"]
        });

        // Update local state if internships array exists
        if (typeof internships !== 'undefined' && Array.isArray(internships)) {
            internships.unshift(response);
        }

        showToast('Internship posted successfully!', 'success');
        await syncData();
        
        // Clear inputs
        ['job-title', 'job-company', 'job-location', 'job-stipend', 'job-description', 'job-skills'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });

        if (window.location.pathname.includes('recruiter-dashboard.html')) {
            updateRecruiterDashboard();
        }
    } catch (e) {
        console.error("Post failed", e);
    }
}
window.postInternship = postInternship;

async function deleteJob(id) {
    if (!confirm('Are you sure you want to delete this internship?')) return;
    console.log(`Deleting internship: ${id}`);
    try {
        await api.delete(`/internships/${id}`);
        showToast('Internship deleted', 'info');
        await syncData();
        if (window.location.pathname.includes('recruiter-dashboard.html')) {
            updateRecruiterDashboard();
        }
    } catch (e) {}
}
window.deleteJob = deleteJob;

async function reviewApp(appId, status) {
    console.log(`Reviewing application ${appId} with status ${status}`);
    try {
        await api.patch(`/applications/${appId}`, { status });
        showToast(`Application ${status}!`, status === 'Shortlisted' ? 'success' : 'info');
        await syncData();
        if (window.location.pathname.includes('recruiter-dashboard.html')) {
            updateRecruiterDashboard();
        }
    } catch (e) {}
}
window.reviewApp = reviewApp;

// ========== PAGE SPECIFIC INITIALIZERS ==========

function initPage() {
    const path = window.location.pathname;
    const user = JSON.parse(localStorage.getItem('user'));

    if (path.includes('internships.html')) {
        populateListings();
        renderRecommendations();
        const urlParams = new URLSearchParams(window.location.search);
        const applyId = urlParams.get('apply');
        if (applyId) setTimeout(() => showApplicationForm(applyId), 500);
    } 
    else if (path.includes('applications.html')) {
        if (!user) {
            window.location.href = 'index.html';
            return;
        }
        renderApplications();
    }
    else if (path.includes('recruiter-dashboard.html')) {
        if (!user || user.role !== 'recruiter') {
            window.location.href = 'home.html';
            return;
        }
        updateRecruiterDashboard();
    }
    else if (path.includes('courses.html') || path.includes('home.html') || path === '/' || path.includes('index.html')) {
        if (document.getElementById('courses-grid')) {
            renderCourses();
        }
    }
    else if (path.includes('analytics.html')) {
        if (!user) {
            window.location.href = 'index.html';
            return;
        }
        initAnalytics();
    }
}

// ========== MY APPLICATIONS PAGE ==========
async function renderApplications() {
    const container = document.getElementById("applications-list") || document.getElementById("applicationsContainer");
    if (!container) return;

    try {
        // Show loading state
        container.innerHTML = '<div style="text-align:center; width: 100%; padding: 2rem;"><i class="fas fa-spinner fa-spin"></i> Syncing applications...</div>';
        
        const apps = await api.get('/applications');
        
        if (!apps || apps.length === 0) {
            container.innerHTML = '<p style="text-align:center; color: var(--text-secondary); width: 100%;">No applications found. <a href="internships.html" style="color:var(--primary-color);">Browse internships</a></p>';
            return;
        }

        container.innerHTML = apps.map(app => `
            <div class="card app-card status-${(app.status || 'applied').toLowerCase()}">
                <div class="app-card-top">
                    <div class="app-card-info">
                        <h3>${app.title || app.jobTitle}</h3>
                        <p style="color: var(--primary-color); font-weight: 600; margin-bottom: 0.5rem;">${app.company}</p>
                        <p style="font-size: 0.85rem; color: var(--text-secondary);"><i class="fas fa-rupee-sign"></i> ${app.stipend || 'Not Specified'}</p>
                    </div>
                    <span class="app-status ${app.status ? app.status.toLowerCase() : 'applied'}">${app.status || 'Applied'}</span>
                </div>
                <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 1rem; border-top: 1px solid var(--border-color); padding-top: 0.75rem; display: flex; justify-content: space-between;">
                    <span>Applied on: ${app.date || new Date(app.createdAt).toLocaleDateString()}</span>
                    <span>Score: <b style="color: ${app.matchScore > 70 ? '#10b981' : '#f59e0b'}">${app.matchScore || 0}%</b></span>
                </div>
            </div>
        `).join("");
    } catch (err) {
        console.error("Failed to fetch applications", err);
        container.innerHTML = '<p style="text-align:center; color: #ef4444; width: 100%;">Failed to load applications. Please try again.</p>';
    }
}
window.renderApplications = renderApplications;

async function renderCourses() {
    console.log("Rendering courses...");
    try {
        const response = await api.get('/courses');
        const courses = Array.isArray(response) ? response : response.data || [];
        const grid = document.getElementById('courses-grid');
        
        if (!grid) return; // not on courses page

        window.coursesCache = courses; // Cache for billing logic

        if (courses.length === 0) {
            grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;"><p>No courses available at the moment.</p></div>';
            return;
        }

        grid.innerHTML = courses.map(course => `
            <div class="course-card">
                <img src="${course.image}" alt="${course.title}" class="course-image">
                <div class="course-content">
                    <h3 class="course-title">${course.title}</h3>
                    <div class="course-meta">
                        <span><i class="far fa-clock"></i> ${course.duration}</span>
                        <span><i class="fas fa-layer-group"></i> ${course.level}</span>
                    </div>
                    <div class="course-skills">
                        ${course.skills.map(s => `<span class="tag glass">${s}</span>`).join('')}
                    </div>
                    <div class="course-footer">
                        <span class="level-badge">${course.level}</span>
                        <button class="btn btn-outline btn-sm" onclick="viewCourseDetail('${course._id || course.id}')">View Details</button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error("Failed to fetch courses", error);
    }
}
async function viewCourseDetail(id) {
    const courses = window.coursesCache || [];
    const course = courses.find(c => String(c._id || c.id) === String(id));
    if (!course) return;

    document.querySelector('#detail-modal .modal-header h2').innerText = 'Course Details';
    
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <div style="margin-bottom: 1.5rem;">
            <img src="${course.image}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 12px; margin-bottom: 1rem;">
            <h3 style="color: var(--primary-color); font-size: 1.4rem; margin-bottom: 0.2rem;">${course.title}</h3>
            <div style="display: flex; gap: 1rem; margin-top: 0.5rem;">
                <span class="tag">⏳ ${course.duration}</span>
                <span class="tag">📶 ${course.level}</span>
            </div>
        </div>

        <div style="margin-bottom: 1.5rem; color: var(--text-secondary); line-height: 1.6;">
            <strong style="color: var(--text-primary); display:block; margin-bottom: 0.5rem;">About this Course:</strong>
            <p>${course.description || 'Gain hands-on experience and master industry-standard tools with this comprehensive course.'}</p>
        </div>

        <div style="margin-bottom: 1.5rem;">
            <strong style="color: var(--text-primary); display:block; margin-bottom: 0.5rem;">What you will learn:</strong>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                ${course.skills ? course.skills.map(s => `<span class="tag" style="background: rgba(59, 130, 246, 0.1); border-color: rgba(59, 130, 246, 0.3); color: #3b82f6;">${s}</span>`).join('') : ''}
            </div>
        </div>

        <div style="margin-bottom: 2rem; background: rgba(16, 185, 129, 0.05); padding: 1rem; border-radius: 12px; border: 1px dashed #10b981;">
            <strong style="color: #10b981; display:block; margin-bottom: 0.5rem;"><i class="fas fa-gift"></i> Enrollment Benefits:</strong>
            <ul style="margin: 0; padding-left: 1.2rem; color: var(--text-secondary); font-size: 0.9rem;">
                <li>Verified Certificate of Completion</li>
                <li>Lifetime Access to Course Materials</li>
                <li>Exclusive Access to Community Forums</li>
            </ul>
        </div>

        <button class="btn btn-primary" style="width: 100%; font-size: 1.1rem; padding: 0.75rem;" onclick="enrollCourse('${course._id || course.id}')">Enroll Now - ₹${course.price || 2000}+GST</button>
    `;

    const modal = document.getElementById('detail-modal');
    if (modal) modal.style.display = 'flex';
}
window.viewCourseDetail = viewCourseDetail;

function enrollCourse(courseId) {
    const courses = window.coursesCache || [];
    const course = courses.find(c => (c.id || c._id).toString() === courseId.toString());
    
    if (!course) {
        showToast("Course not found", "warning");
        return;
    }

    const price = course.price || 2000;
    const gst = Math.round(price * 0.18);
    const total = price + gst;

    const user = JSON.parse(localStorage.getItem('user')) || { name: 'Guest User', email: 'guest@internify.local' };
    const date = new Date().toLocaleDateString();

    const enrollments = JSON.parse(localStorage.getItem('enrollments')) || [];
    enrollments.push({
        userName: user.name,
        userEmail: user.email,
        courseName: course.title,
        price, gst, total, date
    });
    localStorage.setItem('enrollments', JSON.stringify(enrollments));

    showToast("Enrollment successful. Invoice downloaded.", "success");
    closeModal(); // Close detail modal if open

    const invoiceHTML = `
        <html>
        <body style="font-family: Arial, sans-serif; padding: 40px; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; border: 1px solid #eee; padding: 30px;">
                <h1 style="color: #10b981; margin-bottom: 0;">Internify</h1>
                <p style="color: #666; margin-top: 5px;">Official Invoice / Receipt</p>
                <hr style="border: 1px solid #10b981; margin: 20px 0;">
                
                <div style="margin-bottom: 30px;">
                    <strong>Billed To:</strong><br>
                    ${user.name}<br>
                    ${user.email}
                </div>
                
                <div style="margin-bottom: 20px;">
                    <strong>Date:</strong> ${date}
                </div>

                <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
                    <tr style="background: #f8fafc; text-align: left;">
                        <th style="padding: 10px; border-bottom: 2px solid #ddd;">Course Description</th>
                        <th style="padding: 10px; border-bottom: 2px solid #ddd; text-align: right;">Amount</th>
                    </tr>
                    <tr>
                        <td style="padding: 10px; border-bottom: 1px solid #eee;">${course.title}</td>
                        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">₹${price}</td>
                    </tr>
                </table>

                <div style="text-align: right; margin-bottom: 10px;">
                    <strong>Base Price:</strong> ₹${price}<br>
                    <strong>GST (18%):</strong> ₹${gst}<br>
                    <h2 style="color: #10b981; margin-top: 10px;">Total: ₹${total}</h2>
                </div>

                <p style="text-align: center; color: #888; font-size: 12px; margin-top: 50px;">Thank you for learning with Internify!</p>
            </div>
        </body>
        </html>
    `;

    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'absolute';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = 'none';
    document.body.appendChild(printFrame);

    printFrame.contentWindow.document.open();
    printFrame.contentWindow.document.write(invoiceHTML);
    printFrame.contentWindow.document.close();

    printFrame.contentWindow.focus();
    setTimeout(() => {
        printFrame.contentWindow.print();
        setTimeout(() => document.body.removeChild(printFrame), 500);
    }, 250);
}
window.enrollCourse = enrollCourse;

// ========== ANALYTICS SYNC ==========
async function initAnalytics() {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) return;

    try {
        const apps = await api.get('/applications');
        const userApps = apps.filter(a => a.userEmail === user.email);
        
        // Update stats nodes if they exist in DOM
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        const analytics = JSON.parse(localStorage.getItem('analyticsData')) || { viewed: 0, scores: [], dates: [] };
        
        setVal('stat-viewed', analytics.viewed || 0);
        setVal('stat-applied', userApps.length);
        
        const avgScore = userApps.length > 0 
            ? Math.round(userApps.reduce((acc, a) => acc + (a.matchScore || 0), 0) / userApps.length)
            : 0;
        setVal('stat-match', avgScore + '%');
        
        const shortlisted = userApps.filter(a => ['Shortlisted', 'Accepted'].includes(a.status)).length;
        setVal('stat-shortlisted', shortlisted);

        // Update script-level state if we are on analytics.html to redraw charts
        if (typeof updateAnalytics === 'function') {
            updateAnalytics(); 
        }
    } catch (e) {
        console.error("Analytics sync failed", e);
    }
}
window.initAnalytics = initAnalytics;

function updateRecruiterDashboard() {
    console.log("Updating recruiter dashboard");
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) return;

    const allInternships = JSON.parse(localStorage.getItem('internships')) || [];
    const allApps = JSON.parse(localStorage.getItem('applications')) || [];

    const recInternships = allInternships.filter(i => i.postedBy === user.email);
    const recApps = allApps.filter(a => a.postedBy === user.email);

    // Update stats
    const setStat = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    setStat('rec-stat-posted', recInternships.length);
    setStat('rec-stat-apps', recApps.length);
    setStat('rec-stat-pending', recApps.filter(a => a.status === 'Applied').length);
    setStat('rec-stat-shortlisted', recApps.filter(a => a.status === 'Shortlisted').length);

    // Job List
    const jobListContainer = document.getElementById('posted-internships-list');
    if (jobListContainer) {
        if (recInternships.length === 0) {
            jobListContainer.innerHTML = '<div class="empty-state">No internships posted yet.</div>';
        } else {
            jobListContainer.innerHTML = recInternships.map(job => {
                // Incorporate Smart Screening: sort applicants by matchScore
                let jobApps = allApps.filter(a => String(a.internId) === String(job._id || job.id));
                jobApps.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

                return `
                <div class="posted-job" id="job-${job._id || job.id}">
                    <div class="posted-job-header" onclick="toggleJob('${job._id || job.id}')">
                        <div>
                            <h4>${job.title}</h4>
                            <p>${job.location} • ₹${job.stipend.toLocaleString()}</p>
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <span class="posted-job-badge">${jobApps.length} applicants</span>
                            <button class="delete-job-btn" onclick="event.stopPropagation(); deleteJob('${job._id || job.id}')">
                                <i class="fas fa-trash-alt"></i>
                            </button>
                        </div>
                    </div>
                    <div class="posted-job-body">
                        ${jobApps.length === 0 
                            ? '<p style="text-align: center; color: var(--text-secondary); padding: 1rem;">No applicants yet.</p>'
                            : jobApps.map((app, index) => {
                                const score = app.matchScore || 0;
                                const isTopMatch = index < 3 && score > 60;
                                const matchColor = score > 80 ? '#10b981' : score > 50 ? '#f59e0b' : '#ef4444';
                                
                                return `
                                <div class="applicant-row" style="${isTopMatch ? 'background: rgba(16, 185, 129, 0.05); border-left: 3px solid #10b981;' : ''}">
                                    <div class="applicant-info">
                                        <div class="applicant-name">
                                            ${app.name} 
                                            ${isTopMatch ? '<span style="font-size: 0.7rem; background: #10b981; color: white; padding: 2px 6px; border-radius: 4px; margin-left: 6px;">Top Choice</span>' : ''}
                                        </div>
                                        <div class="applicant-email">${app.userEmail}</div>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 1rem;">
                                        <div style="text-align: right;">
                                            <div style="font-weight: 700; color: ${matchColor}; font-size: 0.9rem;">${score}% Match</div>
                                            <div style="font-size: 0.75rem; color: var(--text-secondary);">Score</div>
                                        </div>
                                        <div class="applicant-actions">
                                            <button class="btn btn-outline btn-sm" onclick="reviewApp('${app._id || app.id}', 'Shortlisted')">Shortlist</button>
                                            <button class="btn btn-outline btn-sm" style="color: #ef4444;" onclick="reviewApp('${app._id || app.id}', 'Rejected')">Reject</button>
                                        </div>
                                    </div>
                                </div>
                                `
                            }).join('')}
                    </div>
                </div>`;
            }).join('');
        }
    }
}

function toggleJob(id) {
    const el = document.getElementById(`job-${id}`);
    if (el) el.classList.toggle('open');
}
window.toggleJob = toggleJob;

// Search & Filtering (Global)
function populateListings() {
    console.log("Populating listings grid");
    const container = document.getElementById('listings-grid');
    if (container) {
        container.innerHTML = internships.map(intern => createInternshipCard(intern)).join('');
        applyFilters();
    }
}
window.populateListings = populateListings;

function applyFilters() {
    console.log("Applying filters");
    const searchEl = document.getElementById('listing-search');
    const skillEl = document.getElementById('skill-filter');
    const locEl = document.getElementById('location-filter');
    const stipendEl = document.getElementById('stipend-filter');

    const searchQuery = searchEl ? searchEl.value.toLowerCase() : '';
    const skillFilter = skillEl ? skillEl.value : '';
    const locationFilter = locEl ? locEl.value : '';
    const stipendFilter = stipendEl ? stipendEl.value : '';

    const filtered = internships.filter(intern => {
        const matchesSearch = !searchQuery ||
            intern.title.toLowerCase().includes(searchQuery) ||
            intern.company.toLowerCase().includes(searchQuery) ||
            intern.skills.some(s => s.toLowerCase().includes(searchQuery));

        const matchesSkill = !skillFilter || intern.skills.some(s => s.toLowerCase() === skillFilter.toLowerCase());
        const matchesLocation = !locationFilter || intern.location === locationFilter;

        let matchesStipend = true;
        if (stipendFilter === '0-15000') matchesStipend = intern.stipend <= 15000;
        else if (stipendFilter === '15000-25000') matchesStipend = intern.stipend > 15000 && intern.stipend <= 25000;
        else if (stipendFilter === '25000+') matchesStipend = intern.stipend > 25000;

        return matchesSearch && matchesSkill && matchesLocation && matchesStipend;
    });

    const container = document.getElementById('listings-grid');
    const countEl = document.getElementById('results-count');

    if (container) {
        if (filtered.length === 0) {
            container.innerHTML = `<div class="empty-state">No matching internships found</div>`;
        } else {
            container.innerHTML = filtered.map(intern => createInternshipCard(intern)).join('');
        }
    }
    if (countEl) countEl.textContent = `${filtered.length} internships found`;
}
window.applyFilters = applyFilters;

function handleFollowUp(message) {
    chatbotState.awaitingFollowUp = null;
    processMessage(message);
}

function matchesIntent(text, keywords) {
    return keywords.some(kw => text.includes(kw));
}

// ========== CHAT UI HELPERS ==========

function appendUserMessage(text) {
    const container = document.getElementById('chatbot-messages');
    if (!container) return;
    container.insertAdjacentHTML('beforeend', `
        <div class="message user"><div class="message-content">${text}</div></div>
    `);
    scrollChatToBottom();
}

function appendBotMessage(html) {
    const container = document.getElementById('chatbot-messages');
    if (!container) return;
    container.insertAdjacentHTML('beforeend', `
        <div class="message bot"><div class="message-content">${html}</div></div>
    `);
    scrollChatToBottom();
}

function showTypingThenRespond(callback, delay = 1200) {
    const container = document.getElementById('chatbot-messages');
    if (!container) return;
    const typingId = 'typing-' + Date.now();
    container.insertAdjacentHTML('beforeend', `
        <div class="message bot" id="${typingId}">
            <div class="message-content">
                <span class="typing-dots"><span>.</span><span>.</span><span>.</span></span>
            </div>
        </div>
    `);
    scrollChatToBottom();

    setTimeout(() => {
        const el = document.getElementById(typingId);
        if (el) el.remove();
        callback();
    }, delay);
}

function scrollChatToBottom() {
    const container = document.getElementById('chatbot-messages');
    if (container) {
        setTimeout(() => { container.scrollTop = container.scrollHeight; }, 50);
    }
}

// Voice Agent is now handled inside toggleChatMic() logic directly

async function generateAIResponse(text) {
    if (!text) return "I didn't catch that.";
    text = text.toLowerCase();

    if (text.includes("internship") || text.includes("job") || text.includes("work")) {
        return "I found some internships matching your profile! Would you like me to apply for them or filter by location?";
    }

    if (text.includes("resume") || text.includes("cv")) {
        return "Your resume looks good. I can analyze and improve it further to boost your match scores. Would you like me to do that?";
    }

    if (text.includes("course") || text.includes("learn") || text.includes("study")) {
        return "I recommend some top-rated courses to boost your profile skills. Would you like to enroll and upgrade your capabilities?";
    }

    if (text.includes("apply")) {
        return "I can help you apply quickly. Please select one of the highlighted internships on your dashboard.";
    }

    return "I'm your Internify AI assistant. How can I help you today?";
}
window.generateAIResponse = generateAIResponse;

function speak(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel(); // clear queue
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-US";
    speech.rate = 1;
    speech.pitch = 1;
    window.speechSynthesis.speak(speech);
}
window.speak = speak;

// Helper to inject bot responses visibly if the user is in the chatbot modal
window.addMessageToChatTracker = function(text, sender) {
    const chatBox = document.getElementById('ai-chat-messages');
    if (!chatBox) return; // if not initialized
    
    const div = document.createElement('div');
    div.className = `chat-msg ${sender}-msg`;
    div.innerHTML = `
        <div class="msg-bubble ${sender === 'ai' ? 'glass' : ''}">${text}</div>
    `;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// ========== LOGIN VALIDATION (Fix 4) ==========
function initLoginValidation() {
    const emailEl = document.getElementById('email');
    const passEl = document.getElementById('password');
    const btn = document.getElementById('loginBtn');
    if (!emailEl || !passEl || !btn) return;

    // Start disabled
    btn.disabled = true;

    function validate() {
        const emailOk = emailEl.value.trim().length > 0 && emailEl.value.includes('@');
        const passOk = passEl.value.length >= 4;
        btn.disabled = !(emailOk && passOk);
    }
    emailEl.addEventListener('input', validate);
    passEl.addEventListener('input', validate);
}

// ========== MOCK INTERVIEW QUESTION BANK (Feature 8) ==========
window.INTERVIEW_QUESTIONS = {
    Frontend: [
        'What is the difference between let, const, and var in JavaScript?',
        'Explain the concept of closures in JavaScript.',
        'What is the Virtual DOM in React and why is it used?',
        'How does CSS specificity work? Give an example.',
        'What are React hooks? Name 3 commonly used hooks.',
        'Describe the CSS Box Model.',
        'What is the difference between == and === in JavaScript?',
        'Explain event delegation in JavaScript.',
        'What is a Promise in JavaScript? How does async/await work?',
        'What is Flexbox? How would you center an element horizontally and vertically?'
    ],
    Backend: [
        'What is REST API? What are the HTTP methods and their uses?',
        'Explain the difference between SQL and NoSQL databases.',
        'What is middleware in Express.js?',
        'How does JWT authentication work?',
        'What is database indexing and why is it important?',
        'Explain the MVC architecture pattern.',
        'What is CORS and how do you handle it in Node.js?',
        'What is the difference between synchronous and asynchronous code?',
        'How do you handle errors in an Express application?',
        'What is connection pooling and when would you use it?'
    ],
    'Data Science': [
        'What is the difference between supervised and unsupervised learning?',
        'Explain overfitting and how to prevent it.',
        'What is the bias-variance tradeoff?',
        'How does a decision tree work?',
        'What is cross-validation and why is it used?',
        'Explain the difference between precision and recall.',
        'What is gradient descent?',
        'What are the steps in a typical data science project?',
        'What is feature engineering?',
        'Explain the difference between correlation and causation.'
    ],
    'UI/UX': [
        'What is the difference between UI and UX design?',
        'Explain the concept of design thinking.',
        'What are design heuristics? Name 3 Nielsen heuristics.',
        'How do you conduct user research?',
        'What is a wireframe vs a prototype?',
        'Explain the importance of accessibility in design.',
        'What is a user journey map?',
        'How do you measure the success of a UX design?',
        'What tools do you use for UI design?',
        'Describe the iterative design process.'
    ],
    DevOps: [
        'What is CI/CD and why is it important?',
        'Explain the difference between Docker containers and virtual machines.',
        'What is Kubernetes and what problem does it solve?',
        'What is Infrastructure as Code (IaC)?',
        'Explain blue-green deployment.',
        'What is a Dockerfile? What are common instructions?',
        'What is the difference between Continuous Delivery and Continuous Deployment?',
        'How do you monitor applications in production?',
        'What is a reverse proxy and how does nginx work?',
        'Explain the concept of microservices architecture.'
    ],
    Mobile: [
        'What is the difference between native and cross-platform mobile development?',
        'Explain the Flutter widget tree.',
        'What is state management in mobile apps?',
        'How does push notification work on mobile?',
        'What is the difference between hot reload and hot restart in Flutter?',
        'Explain the Android Activity lifecycle.',
        'What is React Native and how does it bridge to native code?',
        'How do you handle offline data in mobile apps?',
        'What is APK vs AAB in Android?',
        'Explain how you would optimize mobile app performance.'
    ]
};

// ========== INITIALIZATION ==========

document.addEventListener('DOMContentLoaded', async () => {
    initTheme();
    
    // Check Auth State first
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    const path = window.location.pathname.split("/").pop();
    const publicPages = ['', 'index.html', 'signup.html'];

    if (!token && !publicPages.includes(path)) {
        window.location.href = 'index.html';
        return;
    }

    // Initialize UI
    initNavigation();
    
    // Login validation (only on login page)
    if (path === 'index.html' || path === '') {
        initLoginValidation();
    }
    
    // Initial data sync
    if (token) {
        await syncData();
    }

    // Chat FAB visibility
    const chatFab = document.getElementById('chat-fab');
    if (chatFab) {
        chatFab.style.display = (user && user.role === 'student') ? 'flex' : 'none';
    }

    // Page Specific Initializer
    initPage();

    const applyModal = document.getElementById('apply-modal');
    if (applyModal) {
        applyModal.addEventListener('click', (e) => {
            if (e.target === applyModal) closeApplyModal();
        });
    }
});

// ========== VOICE ASSISTANT ==========
let recognition;
let isListening = false;

function initVoiceAssistant() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = 'en-US';
        recognition.interimResults = false;

        recognition.onstart = function() {
            isListening = true;
            document.querySelectorAll('#voice-icon').forEach(icon => {
                icon.style.color = '#ef4444'; // Red when listening
                icon.classList.add('fa-beat-fade');
            });
            showToast("Listening...", "info");
        };

        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript.toLowerCase();
            console.log("Voice Input:", transcript);
            processVoiceCommand(transcript);
        };

        recognition.onerror = function(event) {
            console.error("Speech recognition error", event.error);
            showToast("Voice recognition failed", "warning");
            stopListeningAnimation();
        };

        recognition.onend = function() {
            isListening = false;
            stopListeningAnimation();
        };
    } else {
        console.log("Speech Recognition API not supported in this browser.");
    }
}

function stopListeningAnimation() {
    document.querySelectorAll('#voice-icon').forEach(icon => {
        icon.style.color = 'var(--primary-color)';
        icon.classList.remove('fa-beat-fade');
    });
}

function toggleVoiceAssistant() {
    if (!recognition) {
        initVoiceAssistant();
    }
    if (isListening) {
        recognition.stop();
    } else {
        if (recognition) {
            recognition.start();
        } else {
            showToast("Voice feature not supported in this browser.", "warning");
        }
    }
}
window.toggleVoiceAssistant = toggleVoiceAssistant;

function speakResponse(text) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }
}

function processVoiceCommand(command) {
    // Examples: "Find frontend internships in Pune", "Show high paying internships", "Recommend internships for me", "What courses should I take?"
    
    if (command.includes('course')) {
        speakResponse("Navigating you to our skill development courses.");
        setTimeout(() => { window.location.href = 'courses.html'; }, 1500);
        return;
    }

    if (command.includes('recommend') && command.includes('internship')) {
        speakResponse("Here are some internships tailored just for you based on your skills.");
        if (!window.location.pathname.includes('internships.html')) {
            setTimeout(() => { window.location.href = 'internships.html'; }, 1500);
        } else {
            // Already on internships page, show recommendations
            setTimeout(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, 1500);
        }
        return;
    }

    if (command.includes('high paying')) {
        speakResponse("Finding high paying internships for you.");
        if (window.location.pathname.includes('internships.html')) {
            const el = document.getElementById('search-input');
            if (el) {
                el.value = "high paying";
                applyFilters();
            }
        } else {
            setTimeout(() => { window.location.href = 'internships.html?q=high+paying'; }, 1500);
        }
        return;
    }

    if (command.includes('find') || command.includes('search') || command.includes('show')) {
        const query = command.replace(/(find|search|show|me|internships|internship|in|for)/gi, '').trim();
        speakResponse(`Searching for ${query} internships.`);
        if (window.location.pathname.includes('internships.html')) {
            const el = document.getElementById('search-input');
            if (el) {
                el.value = query;
                applyFilters();
            }
        } else {
            setTimeout(() => { window.location.href = `internships.html?q=${encodeURIComponent(query)}`; }, 1500);
        }
        return;
    }

    speakResponse("I'm sorry, I didn't catch that. Could you please repeat?");
}


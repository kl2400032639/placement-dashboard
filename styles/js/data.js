// ─── Data Layer ───────────────────────────────────────────────────────────────
// Helpers
const getData = (key) => JSON.parse(localStorage.getItem(key) || 'null');
const saveData = (key, val) => localStorage.setItem(key, JSON.stringify(val));
const generateId = () => '_' + Math.random().toString(36).substr(2, 9);

// ─── Seed Data ────────────────────────────────────────────────────────────────
const SEED_USERS = [
  { id: 'u1', role: 'admin',   name: 'Admin User',       email: 'admin@place.io',   password: 'admin123',   active: true },
  { id: 'u2', role: 'student', name: 'Arjun Sharma',     email: 'arjun@college.edu', password: 'student1',  active: true, branch: 'Computer Science', cgpa: 8.7, skills: ['Python', 'ML', 'React'], year: 2024 },
  { id: 'u3', role: 'student', name: 'Priya Mehta',      email: 'priya@college.edu', password: 'student2',  active: true, branch: 'Electronics',      cgpa: 9.1, skills: ['VLSI', 'Embedded C', 'IoT'], year: 2024 },
  { id: 'u4', role: 'student', name: 'Rahul Kumar',      email: 'rahul@college.edu', password: 'student3',  active: true, branch: 'Mechanical',       cgpa: 7.8, skills: ['AutoCAD', 'SolidWorks', 'MATLAB'], year: 2024 },
  { id: 'u5', role: 'employer',name: 'TechNova Solutions', email: 'hr@technova.com',  password: 'employer1', active: true, company: 'TechNova Solutions', industry: 'Software', logo: '🚀' },
  { id: 'u6', role: 'employer',name: 'Quantum Systems',  email: 'hr@quantum.io',    password: 'employer2', active: true, company: 'Quantum Systems',   industry: 'Hardware', logo: '⚡' },
  { id: 'u7', role: 'officer', name: 'Dr. Kavitha Nair', email: 'officer@college.edu', password: 'officer1', active: true, department: 'Training & Placement' },
];

const SEED_JOBS = [
  { id: 'j1', employerId: 'u5', company: 'TechNova Solutions', logo: '🚀', title: 'Software Engineer', domain: 'Software', package: '18 LPA', deadline: '2024-03-15', openings: 5, description: 'Build scalable web applications using React and Node.js.', eligibility: 'CS/IT, CGPA ≥ 8.0', skills: ['React', 'Node.js', 'MongoDB'], status: 'active', postedOn: '2024-02-01' },
  { id: 'j2', employerId: 'u5', company: 'TechNova Solutions', logo: '🚀', title: 'ML Engineer',        domain: 'AI/ML',    package: '22 LPA', deadline: '2024-03-20', openings: 3, description: 'Develop ML pipelines and deploy AI models at scale.', eligibility: 'CS/IT/ECE, CGPA ≥ 8.5', skills: ['Python', 'TensorFlow', 'AWS'], status: 'active', postedOn: '2024-02-05' },
  { id: 'j3', employerId: 'u6', company: 'Quantum Systems',   logo: '⚡', title: 'VLSI Design Engineer', domain: 'Hardware',  package: '15 LPA', deadline: '2024-03-10', openings: 4, description: 'Design and verify VLSI chips for next-gen processors.', eligibility: 'ECE, CGPA ≥ 7.5', skills: ['VLSI', 'Verilog', 'SPICE'], status: 'active', postedOn: '2024-02-08' },
  { id: 'j4', employerId: 'u6', company: 'Quantum Systems',   logo: '⚡', title: 'Embedded Systems Dev', domain: 'Embedded',  package: '12 LPA', deadline: '2024-03-25', openings: 6, description: 'Develop firmware for embedded IoT devices.', eligibility: 'ECE/ME, CGPA ≥ 7.0', skills: ['Embedded C', 'RTOS', 'IoT'], status: 'active', postedOn: '2024-02-10' },
  { id: 'j5', employerId: 'u5', company: 'TechNova Solutions', logo: '🚀', title: 'DevOps Engineer',    domain: 'Software', package: '16 LPA', deadline: '2024-04-01', openings: 2, description: 'Manage CI/CD pipelines, cloud infra, and monitoring.', eligibility: 'CS/IT, CGPA ≥ 7.5', skills: ['Docker', 'Kubernetes', 'AWS'], status: 'active', postedOn: '2024-02-12' },
  { id: 'j6', employerId: 'u6', company: 'Quantum Systems',   logo: '⚡', title: 'Product Manager',    domain: 'Management',package: '20 LPA', deadline: '2024-03-30', openings: 2, description: 'Drive product strategy and roadmap for hardware products.', eligibility: 'Any branch, CGPA ≥ 8.0', skills: ['Agile', 'Roadmapping', 'SQL'], status: 'active', postedOn: '2024-02-14' },
];

const SEED_APPLICATIONS = [
  { id: 'a1', studentId: 'u2', jobId: 'j1', studentName: 'Arjun Sharma',  company: 'TechNova Solutions', jobTitle: 'Software Engineer',    appliedOn: '2024-02-10', status: 'Shortlisted', coverLetter: 'I am a passionate full-stack developer...' },
  { id: 'a2', studentId: 'u2', jobId: 'j2', studentName: 'Arjun Sharma',  company: 'TechNova Solutions', jobTitle: 'ML Engineer',           appliedOn: '2024-02-11', status: 'Pending',     coverLetter: 'ML is my passion and I have 2 years of experience...' },
  { id: 'a3', studentId: 'u3', jobId: 'j3', studentName: 'Priya Mehta',   company: 'Quantum Systems',    jobTitle: 'VLSI Design Engineer',  appliedOn: '2024-02-12', status: 'Placed',      coverLetter: 'I specialize in VLSI design and verification...' },
  { id: 'a4', studentId: 'u3', jobId: 'j4', studentName: 'Priya Mehta',   company: 'Quantum Systems',    jobTitle: 'Embedded Systems Dev', appliedOn: '2024-02-13', status: 'Rejected',    coverLetter: 'I have worked on IoT devices extensively...' },
  { id: 'a5', studentId: 'u4', jobId: 'j4', studentName: 'Rahul Kumar',   company: 'Quantum Systems',    jobTitle: 'Embedded Systems Dev', appliedOn: '2024-02-14', status: 'Pending',     coverLetter: 'I have experience with RTOS and embedded systems...' },
  { id: 'a6', studentId: 'u4', jobId: 'j6', studentName: 'Rahul Kumar',   company: 'Quantum Systems',    jobTitle: 'Product Manager',      appliedOn: '2024-02-15', status: 'Shortlisted', coverLetter: 'I have led multiple product initiatives during internship...' },
];

// ─── Initialise if first load ─────────────────────────────────────────────────
function initData() {
  if (!getData('ps_initialized')) {
    saveData('ps_users',        SEED_USERS);
    saveData('ps_jobs',         SEED_JOBS);
    saveData('ps_applications', SEED_APPLICATIONS);
    saveData('ps_initialized',  true);
  }
}

// ─── Getters / Mutators ───────────────────────────────────────────────────────
function getUsers()        { return getData('ps_users')        || []; }
function getJobs()         { return getData('ps_jobs')         || []; }
function getApplications() { return getData('ps_applications') || []; }

function getUserById(id)   { return getUsers().find(u => u.id === id); }
function getJobById(id)    { return getJobs().find(j => j.id === id); }

function saveUsers(arr)        { saveData('ps_users', arr); }
function saveJobs(arr)         { saveData('ps_jobs', arr); }
function saveApplications(arr) { saveData('ps_applications', arr); }

function addJob(job) {
  const jobs = getJobs();
  job.id = generateId();
  jobs.push(job);
  saveJobs(jobs);
  return job;
}

function addApplication(app) {
  const apps = getApplications();
  app.id = generateId();
  apps.push(app);
  saveApplications(apps);
  return app;
}

function updateApplicationStatus(appId, status) {
  const apps = getApplications().map(a => a.id === appId ? { ...a, status } : a);
  saveApplications(apps);
}

function updateUserStatus(userId, active) {
  const users = getUsers().map(u => u.id === userId ? { ...u, active } : u);
  saveUsers(users);
}

initData();

// ─── Student Dashboard Logic ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const session = PSAuth.requireAuth('student');
    if (!session) return;

    const user = getUserById(session.id);

    // Update sidebar
    document.getElementById('sidebarName').textContent = user.name;
    document.getElementById('sidebarAvatar').textContent = user.name.split(' ').map(n => n[0]).join('').substr(0, 2);
    document.getElementById('cgpaBadge').textContent = `CGPA: ${user.cgpa}`;

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', e => { e.preventDefault(); PSAuth.logout(); });

    // Toast
    const toast = document.getElementById('toast');
    function showToast(msg, err = false) {
        toast.textContent = msg;
        toast.className = 'show' + (err ? ' error' : '');
        setTimeout(() => toast.className = '', 3000);
    }

    // Section nav
    const navLinks = document.querySelectorAll('.sidebar-nav a[data-section]');
    const sections = document.querySelectorAll('[id^="sec-"]');
    const pageTitle = document.getElementById('pageTitle');
    const pageSub = document.getElementById('pageSubtitle');

    const titles = {
        jobs: ['Job Listings', 'Explore available opportunities'],
        applications: ['My Applications', 'Track your application statuses'],
        profile: ['My Profile', 'Your personal & academic details'],
    };

    function showSection(key) {
        sections.forEach(s => s.classList.add('hidden'));
        navLinks.forEach(l => l.classList.remove('active'));
        document.getElementById('sec-' + key).classList.remove('hidden');
        document.querySelector(`[data-section="${key}"]`).classList.add('active');
        [pageTitle.textContent, pageSub.textContent] = titles[key];
        if (key === 'jobs') renderJobs();
        if (key === 'applications') renderApplications();
        if (key === 'profile') renderProfile();
    }

    navLinks.forEach(l => l.addEventListener('click', e => {
        e.preventDefault();
        showSection(l.dataset.section);
    }));

    // ─── Render Jobs ───
    let applyingJobId = null;

    function renderJobs() {
        const search = (document.getElementById('jobSearch').value || '').toLowerCase();
        const domain = document.getElementById('domainFilter').value;
        const apps = getApplications().filter(a => a.studentId === session.id).map(a => a.jobId);
        const jobs = getJobs().filter(j => {
            if (domain && j.domain !== domain) return false;
            if (search && !j.title.toLowerCase().includes(search) && !j.company.toLowerCase().includes(search)) return false;
            return j.status === 'active';
        });

        const list = document.getElementById('jobsList');
        if (!jobs.length) {
            list.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="icon">🔍</div><p>No jobs match your search</p></div>`;
            return;
        }
        list.innerHTML = jobs.map(j => {
            const applied = apps.includes(j.id);
            return `
      <div class="job-card fade-in">
        <div class="job-card-header">
          <div class="job-logo">${j.logo}</div>
          <div>
            <h3>${j.title}</h3>
            <div class="company">${j.company}</div>
          </div>
        </div>
        <div class="job-meta">
          <span>💰 ${j.package}</span>
          <span>📅 ${j.deadline}</span>
          <span>👥 ${j.openings} openings</span>
        </div>
        <p style="font-size:.82rem;color:var(--text-secondary)">${j.description}</p>
        <div class="job-skills">${j.skills.map(s => `<span class="skill-chip">${s}</span>`).join('')}</div>
        <div style="font-size:.78rem;color:var(--text-muted)">Eligibility: ${j.eligibility}</div>
        <div class="job-card-footer">
          <span class="job-package">${j.package}</span>
          ${applied
                    ? `<button class="btn btn-secondary btn-sm" disabled>✅ Applied</button>`
                    : `<button class="btn btn-primary btn-sm" onclick="openApplyModal('${j.id}')">Apply Now</button>`}
        </div>
      </div>`;
        }).join('');
    }

    document.getElementById('jobSearch').addEventListener('input', renderJobs);
    document.getElementById('domainFilter').addEventListener('change', renderJobs);

    // ─── Apply Modal ───
    const applyModal = document.getElementById('applyModal');
    const closeBtn = document.getElementById('closeApplyModal');
    const cancelBtn = document.getElementById('cancelApply');
    const submitBtn = document.getElementById('submitApply');
    const coverLetter = document.getElementById('coverLetter');

    window.openApplyModal = (jobId) => {
        applyingJobId = jobId;
        const job = getJobById(jobId);
        document.getElementById('applyModalTitle').textContent = `Apply — ${job.title}`;
        document.getElementById('applyJobDetails').innerHTML = `
      <div style="background:var(--bg-secondary);border-radius:var(--radius-sm);padding:1rem;border:1px solid var(--border)">
        <div style="font-weight:700;margin-bottom:.4rem">${job.logo} ${job.title} @ ${job.company}</div>
        <div style="display:flex;gap:.75rem;flex-wrap:wrap;font-size:.8rem;color:var(--text-muted)">
          <span>💰 ${job.package}</span><span>📅 Deadline: ${job.deadline}</span><span>🎓 ${job.eligibility}</span>
        </div>
      </div>`;
        coverLetter.value = '';
        applyModal.classList.add('open');
    };

    const closeModal = () => { applyModal.classList.remove('open'); applyingJobId = null; };
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    applyModal.addEventListener('click', e => { if (e.target === applyModal) closeModal(); });

    submitBtn.addEventListener('click', () => {
        if (!applyingJobId) return;
        if (!coverLetter.value.trim()) { showToast('Please write a brief cover letter.', true); return; }
        const job = getJobById(applyingJobId);
        addApplication({
            studentId: session.id,
            jobId: applyingJobId,
            studentName: user.name,
            company: job.company,
            jobTitle: job.title,
            appliedOn: new Date().toISOString().slice(0, 10),
            status: 'Pending',
            coverLetter: coverLetter.value.trim(),
        });
        closeModal();
        showToast('Application submitted! 🎉');
        renderJobs();
    });

    // ─── Render Applications ───
    function renderApplications() {
        const filter = document.getElementById('statusFilter').value;
        let apps = getApplications().filter(a => a.studentId === session.id);
        if (filter) apps = apps.filter(a => a.status === filter);
        const tbody = document.getElementById('appTableBody');
        if (!apps.length) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:3rem;color:var(--text-muted)">No applications yet. Start exploring jobs!</td></tr>`;
            return;
        }
        tbody.innerHTML = apps.map(a => {
            const job = getJobById(a.jobId) || {};
            return `<tr class="fade-in">
        <td><div style="font-weight:600">${a.company}</div></td>
        <td>${a.jobTitle}</td>
        <td>${job.package || '—'}</td>
        <td>${a.appliedOn}</td>
        <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
      </tr>`;
        }).join('');
    }
    document.getElementById('statusFilter').addEventListener('change', renderApplications);

    // ─── Render Profile ───
    function renderProfile() {
        document.getElementById('profileCard').innerHTML = `
      <div style="display:flex;align-items:center;gap:1.25rem;margin-bottom:1.5rem">
        <div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--cyan));display:flex;align-items:center;justify-content:center;font-size:1.6rem;font-weight:800;color:#fff">
          ${user.name.split(' ').map(n => n[0]).join('')}
        </div>
        <div>
          <h2 style="font-size:1.3rem">${user.name}</h2>
          <p style="color:var(--text-muted);font-size:.85rem">${user.email}</p>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem">
        <div style="background:var(--bg-secondary);padding:1rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:.25rem;text-transform:uppercase;letter-spacing:.05em">Branch</div>
          <div style="font-weight:600">${user.branch}</div>
        </div>
        <div style="background:var(--bg-secondary);padding:1rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:.25rem;text-transform:uppercase;letter-spacing:.05em">CGPA</div>
          <div style="font-weight:600;color:var(--green)">${user.cgpa}</div>
        </div>
        <div style="background:var(--bg-secondary);padding:1rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:.25rem;text-transform:uppercase;letter-spacing:.05em">Graduation Year</div>
          <div style="font-weight:600">${user.year}</div>
        </div>
        <div style="background:var(--bg-secondary);padding:1rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:.25rem;text-transform:uppercase;letter-spacing:.05em">Applications</div>
          <div style="font-weight:600;color:var(--cyan)">${getApplications().filter(a => a.studentId === session.id).length}</div>
        </div>
      </div>
      <div style="background:var(--bg-secondary);padding:1rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
        <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:.75rem;text-transform:uppercase;letter-spacing:.05em">Skills</div>
        <div style="display:flex;flex-wrap:wrap;gap:.4rem">
          ${user.skills.map(s => `<span class="skill-chip">${s}</span>`).join('')}
        </div>
      </div>`;
    }

    // Initial render
    showSection('jobs');
});

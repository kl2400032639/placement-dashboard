// ─── Employer Dashboard Logic ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const session = PSAuth.requireAuth('employer');
    if (!session) return;

    const user = getUserById(session.id);
    document.getElementById('sidebarName').textContent = user.company || user.name;
    document.getElementById('sidebarAvatar').textContent = (user.company || user.name).split(' ').map(n => n[0]).join('').substr(0, 2).toUpperCase();

    document.getElementById('logoutBtn').addEventListener('click', e => { e.preventDefault(); PSAuth.logout(); });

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
        overview: ['Dashboard', 'Manage your recruitment pipeline'],
        'post-job': ['Post a Job', 'Create a new job listing'],
        'my-jobs': ['My Job Listings', 'View and manage your postings'],
        applicants: ['Applicants', 'Review candidates who applied'],
    };

    function showSection(key) {
        sections.forEach(s => s.classList.add('hidden'));
        navLinks.forEach(l => l.classList.remove('active'));
        document.getElementById('sec-' + key).classList.remove('hidden');
        document.querySelector(`[data-section="${key}"]`).classList.add('active');
        [pageTitle.textContent, pageSub.textContent] = titles[key];
        renderMap[key]?.();
    }
    navLinks.forEach(l => l.addEventListener('click', e => { e.preventDefault(); showSection(l.dataset.section); }));

    const myJobs = () => getJobs().filter(j => j.employerId === session.id);
    const myApps = () => {
        const ids = new Set(myJobs().map(j => j.id));
        return getApplications().filter(a => ids.has(a.jobId));
    };

    // ─── Overview ───
    function renderOverview() {
        const jobs = myJobs(), apps = myApps();
        const shortlisted = apps.filter(a => a.status === 'Shortlisted');
        const placed = apps.filter(a => a.status === 'Placed');
        document.getElementById('empStats').innerHTML = `
      <div class="stat-card fade-in"><div class="stat-icon purple">💼</div><div class="stat-info"><div class="value">${jobs.length}</div><div class="label">Active Jobs</div></div></div>
      <div class="stat-card fade-in-delay-1"><div class="stat-icon cyan">📄</div><div class="stat-info"><div class="value">${apps.length}</div><div class="label">Total Applicants</div></div></div>
      <div class="stat-card fade-in-delay-2"><div class="stat-icon orange">⭐</div><div class="stat-info"><div class="value">${shortlisted.length}</div><div class="label">Shortlisted</div></div></div>
      <div class="stat-card fade-in-delay-3"><div class="stat-icon green">🏆</div><div class="stat-info"><div class="value">${placed.length}</div><div class="label">Placed</div></div></div>`;

        const tbody = document.getElementById('recentAppsBody');
        const recent = apps.slice(-10).reverse();
        tbody.innerHTML = recent.length ? recent.map(a => `
      <tr class="fade-in">
        <td><span style="font-weight:600">${a.studentName}</span></td>
        <td>${a.jobTitle}</td>
        <td style="color:var(--text-muted)">${a.appliedOn}</td>
        <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
        <td>
          <button class="btn btn-sm btn-secondary" onclick="openApplicantModal('${a.id}')">View</button>
        </td>
      </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">No applications yet</td></tr>`;
    }

    // ─── Post Job ───
    const postJobForm = document.getElementById('postJobForm');
    document.getElementById('resetJobForm').addEventListener('click', () => postJobForm.reset());

    postJobForm.addEventListener('submit', e => {
        e.preventDefault();
        const deadline = document.getElementById('jDeadline').value;
        if (!deadline) { showToast('Please set a deadline.', true); return; }
        const rawSkills = document.getElementById('jSkills').value;
        addJob({
            employerId: session.id,
            company: user.company || user.name,
            logo: user.logo || '🏢',
            title: document.getElementById('jTitle').value.trim(),
            domain: document.getElementById('jDomain').value,
            package: document.getElementById('jPackage').value.trim(),
            openings: parseInt(document.getElementById('jOpenings').value) || 1,
            deadline,
            eligibility: document.getElementById('jEligibility').value.trim() || 'Open to all',
            skills: rawSkills ? rawSkills.split(',').map(s => s.trim()).filter(Boolean) : [],
            description: document.getElementById('jDesc').value.trim(),
            status: 'active',
            postedOn: new Date().toISOString().slice(0, 10),
        });
        showToast('Job posted successfully! 🚀');
        postJobForm.reset();
        showSection('my-jobs');
    });

    // ─── My Jobs ───
    function renderMyJobs() {
        const jobs = myJobs();
        const apps = getApplications();
        const list = document.getElementById('myJobsList');
        if (!jobs.length) {
            list.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="icon">📭</div><p>No jobs posted yet. Post your first job!</p></div>`;
            return;
        }
        list.innerHTML = jobs.map(j => {
            const count = apps.filter(a => a.jobId === j.id).length;
            return `<div class="job-card fade-in">
        <div class="job-card-header">
          <div class="job-logo">${j.logo}</div>
          <div><h3>${j.title}</h3><div class="company">${j.company}</div></div>
        </div>
        <div class="job-meta">
          <span>💰 ${j.package}</span>
          <span>📅 ${j.deadline}</span>
          <span>👥 ${j.openings} openings</span>
        </div>
        <div class="job-skills">${j.skills.map(s => `<span class="skill-chip">${s}</span>`).join('')}</div>
        <div class="job-card-footer">
          <span style="font-size:.85rem;color:var(--cyan">📄 ${count} Applicant${count !== 1 ? 's' : ''}</span>
          <button class="btn btn-primary btn-sm" onclick="viewJobApplicants('${j.id}')">View Applicants</button>
        </div>
      </div>`;
        }).join('');
    }

    window.viewJobApplicants = (jobId) => {
        document.getElementById('jobFilter').value = jobId;
        showSection('applicants');
    };

    // ─── Applicants ───
    function renderApplicants() {
        // Populate job filter
        const jobFilter = document.getElementById('jobFilter');
        const jobs = myJobs();
        const prevVal = jobFilter.value;
        jobFilter.innerHTML = `<option value="">All Jobs</option>` +
            jobs.map(j => `<option value="${j.id}" ${prevVal === j.id ? 'selected' : ''}>${j.title}</option>`).join('');

        const jobId = jobFilter.value;
        const statusF = document.getElementById('applicantStatusFilter').value;
        let apps = myApps();
        if (jobId) apps = apps.filter(a => a.jobId === jobId);
        if (statusF) apps = apps.filter(a => a.status === statusF);

        const tbody = document.getElementById('applicantsTableBody');
        tbody.innerHTML = apps.length ? apps.map(a => `
      <tr class="fade-in">
        <td><span style="font-weight:600">${a.studentName}</span></td>
        <td>${a.jobTitle}</td>
        <td style="color:var(--text-muted)">${a.appliedOn}</td>
        <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
        <td style="display:flex;gap:.4rem;flex-wrap:wrap">
          <button class="btn btn-sm btn-secondary" onclick="openApplicantModal('${a.id}')">View</button>
          ${a.status === 'Pending' ? `
            <button class="btn btn-sm btn-success" onclick="changeStatus('${a.id}','Shortlisted')">Shortlist</button>
            <button class="btn btn-sm btn-danger"  onclick="changeStatus('${a.id}','Rejected')">Reject</button>` : ''}
          ${a.status === 'Shortlisted' ? `
            <button class="btn btn-sm btn-primary" onclick="changeStatus('${a.id}','Placed')">Mark Placed</button>
            <button class="btn btn-sm btn-danger"  onclick="changeStatus('${a.id}','Rejected')">Reject</button>` : ''}
        </td>
      </tr>`).join('') :
            `<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">No applicants found</td></tr>`;
    }

    document.getElementById('jobFilter').addEventListener('change', renderApplicants);
    document.getElementById('applicantStatusFilter').addEventListener('change', renderApplicants);

    window.changeStatus = (appId, status) => {
        updateApplicationStatus(appId, status);
        showToast(`Candidate ${status.toLowerCase()}`);
        renderApplicants();
        renderOverview();
    };

    // ─── Applicant Modal ───
    const applicantModal = document.getElementById('applicantModal');
    document.getElementById('closeApplicantModal').addEventListener('click', () => applicantModal.classList.remove('open'));
    applicantModal.addEventListener('click', e => { if (e.target === applicantModal) applicantModal.classList.remove('open'); });

    window.openApplicantModal = (appId) => {
        const app = getApplications().find(a => a.id === appId);
        const student = getUserById(app.studentId) || {};
        document.getElementById('applicantDetails').innerHTML = `
      <div style="background:var(--bg-secondary);border-radius:var(--radius-sm);padding:1rem;border:1px solid var(--border);margin-bottom:1rem">
        <div style="font-weight:700;font-size:1.1rem;margin-bottom:.5rem">${app.studentName}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem;font-size:.83rem;color:var(--text-secondary)">
          <span>📧 ${student.email || '—'}</span>
          <span>🎓 ${student.branch || '—'}</span>
          <span>📊 CGPA: ${student.cgpa || '—'}</span>
          <span>📅 ${student.year || '—'}</span>
        </div>
        ${student.skills ? `<div style="display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.75rem">${student.skills.map(s => `<span class="skill-chip">${s}</span>`).join('')}</div>` : ''}
      </div>
      <div style="background:var(--bg-secondary);border-radius:var(--radius-sm);padding:.85rem;border:1px solid var(--border);margin-bottom:1rem">
        <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:.4rem;text-transform:uppercase">Cover Letter</div>
        <p style="font-size:.85rem;color:var(--text-secondary);line-height:1.6">${app.coverLetter || 'No cover letter provided.'}</p>
      </div>
      <div>Status: <span class="badge badge-${app.status.toLowerCase()}">${app.status}</span></div>`;

        const actions = document.getElementById('applicantActions');
        actions.innerHTML = '';
        if (app.status === 'Pending') {
            actions.innerHTML = `
        <button class="btn btn-success" onclick="changeStatus('${app.id}','Shortlisted');document.getElementById('applicantModal').classList.remove('open')">✅ Shortlist</button>
        <button class="btn btn-danger" onclick="changeStatus('${app.id}','Rejected');document.getElementById('applicantModal').classList.remove('open')">❌ Reject</button>`;
        } else if (app.status === 'Shortlisted') {
            actions.innerHTML = `
        <button class="btn btn-primary" onclick="changeStatus('${app.id}','Placed');document.getElementById('applicantModal').classList.remove('open')">🏆 Mark as Placed</button>
        <button class="btn btn-danger" onclick="changeStatus('${app.id}','Rejected');document.getElementById('applicantModal').classList.remove('open')">❌ Reject</button>`;
        }
        applicantModal.classList.add('open');
    };

    const renderMap = { overview: renderOverview, 'my-jobs': renderMyJobs, applicants: renderApplicants };
    showSection('overview');
});

// ─── Admin Dashboard Logic ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const session = PSAuth.requireAuth('admin');
    if (!session) return;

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
        overview: ['Dashboard Overview', 'System-wide statistics and management'],
        users: ['User Management', 'View and manage all accounts'],
        jobs: ['Job Listings', 'All posted job opportunities'],
        placements: ['All Applications', 'Track student applications and statuses'],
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

    // ─── Overview ───
    function renderOverview() {
        const users = getUsers();
        const jobs = getJobs();
        const apps = getApplications();
        const placed = apps.filter(a => a.status === 'Placed');

        document.getElementById('adminStats').innerHTML = `
      <div class="stat-card fade-in"><div class="stat-icon purple">👥</div><div class="stat-info"><div class="value">${users.filter(u => u.role === 'student').length}</div><div class="label">Students</div></div></div>
      <div class="stat-card fade-in-delay-1"><div class="stat-icon cyan">🏢</div><div class="stat-info"><div class="value">${users.filter(u => u.role === 'employer').length}</div><div class="label">Employers</div></div></div>
      <div class="stat-card fade-in-delay-2"><div class="stat-icon green">💼</div><div class="stat-info"><div class="value">${jobs.length}</div><div class="label">Total Jobs</div></div></div>
      <div class="stat-card fade-in-delay-3"><div class="stat-icon orange">🏆</div><div class="stat-info"><div class="value">${placed.length}</div><div class="label">Placed</div></div></div>`;

        const tbody = document.getElementById('recentPlacementsBody');
        const recent = apps.slice(-8).reverse();
        tbody.innerHTML = recent.length ? recent.map(a => `
      <tr class="fade-in">
        <td><span style="font-weight:600">${a.studentName}</span></td>
        <td>${a.company}</td>
        <td>${a.jobTitle}</td>
        <td style="color:var(--green);font-weight:700">${getJobById(a.jobId)?.package || '—'}</td>
        <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
      </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">No records</td></tr>`;
    }

    // ─── Users ───
    function renderUsers() {
        const roleFilter = document.getElementById('roleFilter').value;
        let users = getUsers();
        if (roleFilter) users = users.filter(u => u.role === roleFilter);
        const tbody = document.getElementById('usersTableBody');
        tbody.innerHTML = users.map(u => `
      <tr class="fade-in">
        <td><div style="font-weight:600">${u.name}</div></td>
        <td style="color:var(--text-muted)">${u.email}</td>
        <td><span class="badge badge-domain">${u.role}</span></td>
        <td><span class="badge badge-${u.active ? 'active' : 'inactive'}">${u.active ? 'Active' : 'Inactive'}</span></td>
        <td>
          <button class="btn btn-sm ${u.active ? 'btn-danger' : 'btn-success'}" onclick="toggleUser('${u.id}',${!u.active})">
            ${u.active ? 'Deactivate' : 'Activate'}
          </button>
        </td>
      </tr>`).join('');
    }
    document.getElementById('roleFilter').addEventListener('change', renderUsers);

    window.toggleUser = (userId, newActive) => {
        updateUserStatus(userId, newActive);
        showToast(`User ${newActive ? 'activated' : 'deactivated'}`);
        renderUsers();
    };

    // ─── All Jobs ───
    function renderAllJobs() {
        const jobs = getJobs();
        document.getElementById('jobsTableBody').innerHTML = jobs.map(j => `
      <tr class="fade-in">
        <td><span style="font-weight:600">${j.logo} ${j.title}</span></td>
        <td>${j.company}</td>
        <td><span class="badge badge-domain">${j.domain}</span></td>
        <td style="color:var(--green);font-weight:700">${j.package}</td>
        <td>${j.openings}</td>
        <td style="color:var(--text-muted)">${j.deadline}</td>
        <td><span class="badge badge-${j.status === 'active' ? 'active' : 'inactive'}">${j.status}</span></td>
      </tr>`).join('');
    }

    // ─── All Applications ───
    function renderAllApps() {
        const statusFilter = document.getElementById('appStatusFilter').value;
        let apps = getApplications();
        if (statusFilter) apps = apps.filter(a => a.status === statusFilter);
        const tbody = document.getElementById('placementsTableBody');
        tbody.innerHTML = apps.map(a => `
      <tr class="fade-in">
        <td><span style="font-weight:600">${a.studentName}</span></td>
        <td>${a.company}</td>
        <td>${a.jobTitle}</td>
        <td style="color:var(--text-muted)">${a.appliedOn}</td>
        <td><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
        <td>
          <select class="admin-status-sel" data-id="${a.id}" style="width:130px;padding:.3rem .5rem;font-size:.78rem">
            ${['Pending', 'Shortlisted', 'Placed', 'Rejected'].map(s => `<option ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </td>
      </tr>`).join('');

        document.querySelectorAll('.admin-status-sel').forEach(sel => {
            sel.addEventListener('change', () => {
                updateApplicationStatus(sel.dataset.id, sel.value);
                showToast('Status updated');
                renderAllApps();
            });
        });
    }
    document.getElementById('appStatusFilter').addEventListener('change', renderAllApps);

    const renderMap = { overview: renderOverview, users: renderUsers, jobs: renderAllJobs, placements: renderAllApps };
    showSection('overview');
});

// ─── Placement Officer Dashboard Logic ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const session = PSAuth.requireAuth('officer');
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
        overview: ['Dashboard', 'Overview of all placement activities'],
        placements: ['Placement Records', 'Detailed records of placed students'],
        pipeline: ['Application Pipeline', 'Visual pipeline of all applications'],
        analytics: ['Analytics & Insights', 'Charts and statistics'],
        report: ['Generate Report', 'Export and print placement data'],
    };

    let activeCharts = {};
    function destroyCharts() {
        Object.values(activeCharts).forEach(c => c.destroy());
        activeCharts = {};
    }

    function showSection(key) {
        sections.forEach(s => s.classList.add('hidden'));
        navLinks.forEach(l => l.classList.remove('active'));
        document.getElementById('sec-' + key).classList.remove('hidden');
        document.querySelector(`[data-section="${key}"]`).classList.add('active');
        [pageTitle.textContent, pageSub.textContent] = titles[key];
        if (key !== 'analytics') destroyCharts();
        renderMap[key]?.();
    }
    navLinks.forEach(l => l.addEventListener('click', e => { e.preventDefault(); showSection(l.dataset.section); }));

    // ─── Overview ───
    function renderOverview() {
        const apps = getApplications();
        const placed = apps.filter(a => a.status === 'Placed');
        const short = apps.filter(a => a.status === 'Shortlisted');
        const pending = apps.filter(a => a.status === 'Pending');
        const students = getUsers().filter(u => u.role === 'student');

        document.getElementById('officerStats').innerHTML = `
      <div class="stat-card fade-in"><div class="stat-icon green">🏆</div><div class="stat-info"><div class="value">${placed.length}</div><div class="label">Total Placed</div><div class="change">↑ This Season</div></div></div>
      <div class="stat-card fade-in-delay-1"><div class="stat-icon cyan">⭐</div><div class="stat-info"><div class="value">${short.length}</div><div class="label">Shortlisted</div></div></div>
      <div class="stat-card fade-in-delay-2"><div class="stat-icon orange">⏳</div><div class="stat-info"><div class="value">${pending.length}</div><div class="label">Pending</div></div></div>
      <div class="stat-card fade-in-delay-3"><div class="stat-icon purple">📊</div><div class="stat-info"><div class="value">${students.length > 0 ? Math.round(placed.length / students.length * 100) : 0}%</div><div class="label">Placement Rate</div></div></div>`;

        const tbody = document.getElementById('highlightsBody');
        tbody.innerHTML = placed.slice(-8).reverse().map(a => {
            const student = getUserById(a.studentId) || {};
            const job = getJobById(a.jobId) || {};
            return `<tr class="fade-in">
        <td><span style="font-weight:600">${a.studentName}</span></td>
        <td style="color:var(--text-muted)">${student.branch || '—'}</td>
        <td>${a.company}</td>
        <td>${a.jobTitle}</td>
        <td style="color:var(--green);font-weight:700">${job.package || '—'}</td>
        <td style="color:var(--text-muted)">${a.appliedOn}</td>
      </tr>`;
        }).join('') || `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--text-muted)">No placed students yet</td></tr>`;
    }

    // ─── Placement Records ───
    function renderPlacementRecords() {
        const search = (document.getElementById('recordSearch').value || '').toLowerCase();
        let apps = getApplications().filter(a => a.status === 'Placed');
        if (search) apps = apps.filter(a => a.studentName.toLowerCase().includes(search) || a.company.toLowerCase().includes(search));
        const tbody = document.getElementById('placementRecordsBody');
        tbody.innerHTML = apps.length ? apps.map(a => {
            const student = getUserById(a.studentId) || {};
            const job = getJobById(a.jobId) || {};
            return `<tr class="fade-in">
        <td><span style="font-weight:600">${a.studentName}</span></td>
        <td>${student.branch || '—'}</td>
        <td style="color:var(--cyan)">${student.cgpa || '—'}</td>
        <td>${a.company}</td>
        <td>${a.jobTitle}</td>
        <td style="color:var(--green);font-weight:700">${job.package || '—'}</td>
        <td style="color:var(--text-muted)">${a.appliedOn}</td>
      </tr>`;
        }).join('') :
            `<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted)">No placement records found</td></tr>`;
    }
    document.getElementById('recordSearch').addEventListener('input', renderPlacementRecords);

    // ─── Pipeline ───
    function renderPipeline() {
        const apps = getApplications();
        const statuses = ['Pending', 'Shortlisted', 'Placed', 'Rejected'];
        const colors = { Pending: 'var(--orange)', Shortlisted: 'var(--cyan)', Placed: 'var(--green)', Rejected: 'var(--red)' };
        document.getElementById('pipelineGrid').innerHTML = statuses.map(status => {
            const filtered = apps.filter(a => a.status === status);
            return `<div class="pipeline-col fade-in">
        <div class="pipeline-col-header">
          <h3 style="color:${colors[status]}">${status}</h3>
          <span class="pipeline-count">${filtered.length}</span>
        </div>
        ${filtered.length ? filtered.map(a => `
          <div class="pipeline-item">
            <div class="p-name">${a.studentName}</div>
            <div class="p-sub">${a.jobTitle}</div>
            <div class="p-sub" style="margin-top:.2rem;font-size:.75rem">${a.company}</div>
          </div>`).join('') :
                    `<div style="padding:1rem;text-align:center;color:var(--text-muted);font-size:.82rem">No applications</div>`}
      </div>`;
        }).join('');
    }

    // ─── Analytics ───
    function renderAnalytics() {
        const apps = getApplications();
        const jobs = getJobs();
        const placed = apps.filter(a => a.status === 'Placed');

        // Domain chart (bar)
        const domainMap = {};
        placed.forEach(a => {
            const job = getJobById(a.jobId);
            if (job) domainMap[job.domain] = (domainMap[job.domain] || 0) + 1;
        });
        const dCtx = document.getElementById('domainChart').getContext('2d');
        activeCharts.domain = drawBarChart(dCtx, Object.keys(domainMap), Object.values(domainMap),
            ['#6c63ff', '#22d3ee', '#10b981', '#f59e0b', '#ec4899']);

        // Status pie chart
        const statusCounts = ['Pending', 'Shortlisted', 'Placed', 'Rejected'].map(s => apps.filter(a => a.status === s).length);
        const sCtx = document.getElementById('statusChart').getContext('2d');
        activeCharts.status = drawPieChart(sCtx, ['Pending', 'Shortlisted', 'Placed', 'Rejected'], statusCounts,
            ['#f59e0b', '#22d3ee', '#10b981', '#ef4444']);

        // Monthly trend (bar)
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
        const monthCounts = months.map((_, i) => apps.filter(a => parseInt(a.appliedOn.split('-')[1]) === i + 1).length);
        const tCtx = document.getElementById('trendChart').getContext('2d');
        activeCharts.trend = drawBarChart(tCtx, months, monthCounts, ['#6c63ff']);

        // Company chart (bar)
        const companyMap = {};
        placed.forEach(a => companyMap[a.company] = (companyMap[a.company] || 0) + 1);
        const cCtx = document.getElementById('companyChart').getContext('2d');
        activeCharts.company = drawBarChart(cCtx, Object.keys(companyMap), Object.values(companyMap),
            ['#22d3ee', '#10b981']);
    }

    // ─── Report ───
    function renderReport() {
        const apps = getApplications();
        const placed = apps.filter(a => a.status === 'Placed');
        document.getElementById('reportStats').innerHTML = `
      <div class="stat-card"><div class="stat-icon green">🏆</div><div class="stat-info"><div class="value">${placed.length}</div><div class="label">Total Placed</div></div></div>
      <div class="stat-card"><div class="stat-icon purple">📄</div><div class="stat-info"><div class="value">${apps.length}</div><div class="label">Total Applications</div></div></div>`;
        const tbody = document.getElementById('reportTableBody');
        tbody.innerHTML = placed.map(a => {
            const student = getUserById(a.studentId) || {};
            const job = getJobById(a.jobId) || {};
            return `<tr><td>${a.studentName}</td><td>${student.branch || '—'}</td><td>${a.company}</td><td>${a.jobTitle}</td><td>${job.package || '—'}</td><td>${a.appliedOn}</td></tr>`;
        }).join('');
    }

    // Export
    document.getElementById('exportCsvBtn').addEventListener('click', downloadCSV);
    document.getElementById('downloadCsv').addEventListener('click', downloadCSV);
    document.getElementById('printReport').addEventListener('click', () => window.print());

    function downloadCSV() {
        const placed = getApplications().filter(a => a.status === 'Placed');
        const rows = [['Student', 'Email', 'Branch', 'CGPA', 'Company', 'Job Title', 'Package', 'Date']];
        placed.forEach(a => {
            const s = getUserById(a.studentId) || {};
            const j = getJobById(a.jobId) || {};
            rows.push([a.studentName, s.email || '', s.branch || '', s.cgpa || '', a.company, a.jobTitle, j.package || '', a.appliedOn]);
        });
        const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url; link.download = 'placement_report.csv';
        link.click(); URL.revokeObjectURL(url);
        showToast('CSV downloaded successfully');
    }

    // ─── Chart Helpers ───
    function drawBarChart(ctx, labels, data, colors) {
        const W = ctx.canvas.width = ctx.canvas.parentElement.clientWidth - 48;
        const H = ctx.canvas.height = 200;
        ctx.fillStyle = 'transparent';
        ctx.fillRect(0, 0, W, H);
        if (!data.length || data.every(d => d === 0)) {
            ctx.fillStyle = '#475569'; ctx.font = '14px Inter'; ctx.textAlign = 'center';
            ctx.fillText('No data available', W / 2, H / 2); return { destroy: () => { } };
        }
        const max = Math.max(...data) || 1;
        const bW = Math.max(20, (W - 60) / data.length - 8);
        const bGap = (W - 60) / data.length;
        data.forEach((v, i) => {
            const bH = ((v / max) * (H - 50));
            const bX = 30 + i * bGap + (bGap - bW) / 2;
            const bY = H - 30 - bH;
            const grd = ctx.createLinearGradient(bX, bY, bX, H - 30);
            grd.addColorStop(0, colors[i % colors.length]);
            grd.addColorStop(1, colors[i % colors.length] + '44');
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(bX, bY, bW, bH, 4) : ctx.rect(bX, bY, bW, bH);
            ctx.fill();
            ctx.fillStyle = '#94a3b8'; ctx.font = '11px Inter'; ctx.textAlign = 'center';
            ctx.fillText(v, bX + bW / 2, bY - 6);
            const lbl = labels[i].length > 8 ? labels[i].substr(0, 8) + '…' : labels[i];
            ctx.fillText(lbl, bX + bW / 2, H - 8);
        });
        return { destroy: () => ctx.clearRect(0, 0, W, H) };
    }

    function drawPieChart(ctx, labels, data, colors) {
        const W = ctx.canvas.width = ctx.canvas.parentElement.clientWidth - 48;
        const H = ctx.canvas.height = 200;
        const total = data.reduce((a, b) => a + b, 0);
        if (!total) {
            ctx.fillStyle = '#475569'; ctx.font = '14px Inter'; ctx.textAlign = 'center';
            ctx.fillText('No data available', W / 2, H / 2); return { destroy: () => { } };
        }
        const cx = (W - 120) / 2; const cy = H / 2; const r = Math.min(cx, cy) - 10;
        let start = -Math.PI / 2;
        data.forEach((v, i) => {
            const slice = (v / total) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, start, start + slice);
            ctx.fillStyle = colors[i % colors.length];
            ctx.fill();
            ctx.strokeStyle = '#0a0d16'; ctx.lineWidth = 2;
            ctx.stroke();
            start += slice;
        });
        // Legend
        labels.forEach((l, i) => {
            const ly = 30 + i * 30;
            ctx.fillStyle = colors[i % colors.length];
            ctx.fillRect(W - 110, ly, 14, 14);
            ctx.fillStyle = '#94a3b8'; ctx.font = '11px Inter'; ctx.textAlign = 'left';
            ctx.fillText(`${l} (${data[i]})`, W - 92, ly + 11);
        });
        return { destroy: () => ctx.clearRect(0, 0, W, H) };
    }

    const renderMap = { overview: renderOverview, placements: renderPlacementRecords, pipeline: renderPipeline, analytics: renderAnalytics, report: renderReport };
    showSection('overview');
});

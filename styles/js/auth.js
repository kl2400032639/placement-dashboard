// ─── Auth Module ──────────────────────────────────────────────────────────────
const ROLE_REDIRECTS = {
    admin: 'admin-dashboard.html',
    student: 'student-dashboard.html',
    employer: 'employer-dashboard.html',
    officer: 'placement-officer.html',
};

function login(email, password) {
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) return { ok: false, msg: 'Invalid email or password.' };
    if (!user.active) return { ok: false, msg: 'Your account has been deactivated. Contact admin.' };
    sessionStorage.setItem('ps_session', JSON.stringify({ id: user.id, role: user.role, name: user.name }));
    return { ok: true, role: user.role };
}

function logout() {
    sessionStorage.removeItem('ps_session');
    window.location.href = 'index.html';
}

function getSession() {
    return JSON.parse(sessionStorage.getItem('ps_session') || 'null');
}

function requireAuth(expectedRole) {
    const session = getSession();
    if (!session) {
        window.location.href = 'index.html';
        return null;
    }
    if (expectedRole && session.role !== expectedRole) {
        window.location.href = 'index.html';
        return null;
    }
    return session;
}

function redirectAfterLogin(role) {
    window.location.href = ROLE_REDIRECTS[role] || 'index.html';
}

// Expose globally
window.PSAuth = { login, logout, getSession, requireAuth, redirectAfterLogin };

// ============================================================
//  CRM Pro — Core App Logic
// ============================================================

// --- SUPABASE CONFIG ---
const SU_URL = 'https://yohkaklpwuspnxslldva.supabase.co';
const SU_KEY = 'sb_publishable_q43HfD2S3tvieUWMhw3eRQ_-3RyanPp';
const db = window.supabase.createClient(SU_URL, SU_KEY);

// --- GLOBAL STATE ---
const State = {
    activeTab: 'dashboard',
    clients: [],
    products: [],
    quotes: [],
    installations: [],
    leads: [],
    settings: JSON.parse(localStorage.getItem('crm-settings') || '{}'),
};

// Default settings
State.settings = Object.assign({
    businessName: 'Tecnología y Seguridad del Caribe',
    phone: '',
    address: '',
    email: '',
    taxRate: 16,
    logo: null,
}, State.settings);

// --- TOAST ---
function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    const icons = { success: 'check-circle', error: 'alert-circle', info: 'info' };
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<i data-lucide="${icons[type] || 'info'}"></i> <span>${msg}</span>`;
    container.appendChild(t);
    if (window.lucide) lucide.createIcons({ nodes: [t] });
    setTimeout(() => t.remove(), 3500);
}

// --- SUPABASE HELPERS ---
async function dbFetch(table, extra = '') {
    const { data, error } = await db.from(table).select('*').order('created_at', { ascending: false });
    if (error) { showToast('Error al cargar ' + table, 'error'); return []; }
    return data || [];
}
async function dbInsert(table, item) {
    const { id, ...rest } = item;
    const { data, error } = await db.from(table).insert([rest]).select();
    if (error) { showToast('Error al guardar: ' + error.message, 'error'); return null; }
    showToast('Guardado correctamente ✓');
    return data[0];
}
async function dbUpdate(table, id, changes) {
    const { error } = await db.from(table).update(changes).eq('id', id);
    if (error) { showToast('Error al actualizar: ' + error.message, 'error'); return false; }
    showToast('Actualizado ✓');
    return true;
}
async function dbDelete(table, id) {
    const { error } = await db.from(table).delete().eq('id', id);
    if (error) { showToast('Error al eliminar: ' + error.message, 'error'); return false; }
    showToast('Eliminado correctamente');
    return true;
}

// --- CUSTOM CONFIRM DIALOG (replaces native confirm() which is blocked on file://) ---
function confirmDialog(message, onConfirm) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = '2000';
    overlay.innerHTML = `
        <div class="modal" style="max-width:380px;text-align:center">
            <div style="width:52px;height:52px;border-radius:50%;background:var(--danger-glow);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">
                <i data-lucide="alert-triangle" style="color:var(--danger);width:26px;height:26px"></i>
            </div>
            <h3 style="margin-bottom:10px">¿Confirmar acción?</h3>
            <p style="color:var(--text-secondary);font-size:14px;margin-bottom:24px">${message}</p>
            <div style="display:flex;gap:12px;justify-content:center">
                <button class="btn btn-ghost" id="confirm-no">Cancelar</button>
                <button class="btn btn-danger" id="confirm-yes"><i data-lucide="trash-2"></i> Eliminar</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    if (window.lucide) lucide.createIcons();
    document.getElementById('confirm-no').onclick = () => overlay.remove();
    document.getElementById('confirm-yes').onclick = () => { overlay.remove(); onConfirm(); };
}


// --- LOAD ALL DATA ---
async function loadAll() {
    const [clients, products, quotes, installations, leads] = await Promise.all([
        dbFetch('customers'),
        dbFetch('products'),
        dbFetch('quotes'),
        dbFetch('installations'),
        dbFetch('leads').catch(() => []),
    ]);
    State.clients = clients;
    State.products = products;
    State.quotes = quotes;
    State.installations = installations;
    State.leads = leads;
}

// --- ROUTER ---
function navigate(tab) {
    State.activeTab = tab;
    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.toggle('active', el.dataset.tab === tab);
    });
    document.querySelectorAll('.mobile-nav-item').forEach(el => {
        el.classList.toggle('active', el.dataset.tab === tab);
    });
    renderPage(tab);
}

function renderPage(tab) {
    const el = document.getElementById('page-content');
    const titles = {
        dashboard: ['Panel de Control', 'Resumen de tu negocio'],
        clients: ['Clientes', 'Gestiona tu cartera de clientes'],
        leads: ['Pipeline de Ventas', 'Prospectos y oportunidades'],
        quotes: ['Cotizaciones', 'Genera y administra cotizaciones'],
        installations: ['Instalaciones', 'Registro de servicios instalados'],
        products: ['Catálogo', 'Productos y equipos de tu inventario'],
        settings: ['Configuración', 'Datos de tu empresa'],
    };
    const [title, sub] = titles[tab] || ['', ''];
    document.querySelector('.topbar-title').textContent = title;
    document.querySelector('.topbar-sub').textContent = sub;

    const pages = {
        dashboard: renderDashboard,
        clients: renderClients,
        leads: renderLeads,
        quotes: renderQuotes,
        installations: renderInstallations,
        products: renderProducts,
        settings: renderSettings,
    };
    if (pages[tab]) {
        el.innerHTML = '';
        pages[tab](el);
        if (window.lucide) lucide.createIcons();
    }
}

// --- MODAL HELPERS ---
function openModal(html, onClose) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'modal-overlay';
    overlay.innerHTML = `<div class="modal" id="modal-box">${html}</div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    if (window.lucide) lucide.createIcons();
    return overlay;
}
function closeModal() {
    const o = document.getElementById('modal-overlay');
    if (o) o.remove();
}
function openLargeModal(html) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'modal-overlay';
    overlay.innerHTML = `<div class="modal modal-lg" id="modal-box">${html}</div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    if (window.lucide) lucide.createIcons();
    return overlay;
}

// --- UTILS ---
function fmt(n) { return Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 0 }); }
function fmtDate(d) { return d ? new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'; }
function initials(name) { return (name || '?').split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase(); }
function avatarColor(name) {
    const colors = ['#6c63ff', '#00e5a0', '#ff4d6d', '#ffb830', '#38bdf8', '#a78bfa', '#fb923c'];
    let h = 0; for (const c of (name || '')) h = c.charCodeAt(0) + ((h << 5) - h);
    return colors[Math.abs(h) % colors.length];
}
function avatar(name, size = '') {
    const col = avatarColor(name);
    return `<div class="avatar ${size}" style="background:linear-gradient(135deg,${col},${col}99)">${initials(name)}</div>`;
}

// --- PIPELINE STAGES ---
const PIPELINE_STAGES = [
    { id: 'new', label: 'Nuevo', color: '#38bdf8' },
    { id: 'contacted', label: 'Contactado', color: '#a78bfa' },
    { id: 'visit', label: 'Visita', color: '#ffb830' },
    { id: 'quoted', label: 'Cotizado', color: '#6c63ff' },
    { id: 'won', label: 'Ganado', color: '#00e5a0' },
    { id: 'lost', label: 'Perdido', color: '#ff4d6d' },
];

// --- FORM LINK HELPER ---
function copyFormLink() {
    // Build the absolute path to form.html relative to index.html
    const base = window.location.href.replace('index.html', '').replace(/\/$/, '');
    const url = base + '/form.html';
    if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => showToast('Link copiado al portapapeles ✓'));
    } else {
        // Fallback for file:// protocol
        const el = document.createElement('textarea');
        el.value = url;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        el.remove();
        showToast('Link copiado ✓');
    }
}

// --- REFRESH BRANDING ---
function updateBranding() {
    const s = State.settings;
    const biz = s.businessName || 'CRM Pro';

    // Update Sidebar
    const sideName = document.getElementById('sidebar-biz-name');
    if (sideName) sideName.textContent = biz;

    // Update Topbar
    const topName = document.getElementById('topbar-biz-name');
    if (topName) {
        topName.textContent = biz;
        topName.style.display = 'inline'; // Show on desktop, CSS will handle mobile if needed
    }

    const avatarEl = document.getElementById('topbar-avatar');
    if (avatarEl) {
        if (s.logo) {
            avatarEl.innerHTML = `<img src="${s.logo}" style="width:100%;height:100%;object-fit:contain;border-radius:50%;background:white;padding:2px">`;
            avatarEl.style.background = 'white';
        } else {
            const col = avatarColor(biz);
            avatarEl.style.background = `linear-gradient(135deg,${col},${col}99)`;
            avatarEl.textContent = initials(biz);
        }
    }
}

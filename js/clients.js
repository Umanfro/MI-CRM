// ============================================================
//  CRM Pro — Dashboard & Clients Modules
// ============================================================

// ========== DASHBOARD ==========
function renderDashboard(el) {
  const totalRevenue = State.quotes.reduce((a, q) => a + Number(q.total || 0), 0);
  const pendingInst = State.installations.filter(i => i.status !== 'done').length;
  const activeGuaranties = State.installations.filter(i => i.guaranty_date && new Date(i.guaranty_date) >= new Date()).length;

  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card" style="--card-color:var(--primary);--card-color-glow:var(--primary-glow)">
        <div class="stat-icon"><i data-lucide="users"></i></div>
        <div class="stat-value">${State.clients.length}</div>
        <div class="stat-label">Clientes Activos</div>
      </div>
      <div class="stat-card" style="--card-color:var(--accent);--card-color-glow:var(--accent-glow)">
        <div class="stat-icon"><i data-lucide="file-text"></i></div>
        <div class="stat-value">${State.quotes.length}</div>
        <div class="stat-label">Cotizaciones</div>
      </div>
      <div class="stat-card" style="--card-color:var(--warning);--card-color-glow:var(--warning-glow)">
        <div class="stat-icon"><i data-lucide="wrench"></i></div>
        <div class="stat-value">${pendingInst}</div>
        <div class="stat-label">Instalaciones Pendientes</div>
      </div>
      <div class="stat-card" style="--card-color:#00e5a0;--card-color-glow:var(--accent-glow)">
        <div class="stat-icon"><i data-lucide="shield-check"></i></div>
        <div class="stat-value">${activeGuaranties}</div>
        <div class="stat-label">Garantías Vigentes</div>
      </div>
    </div>

    <div class="grid-2 mb-4" style="gap:20px">
      <div class="card" style="min-height:300px">
        <h3 class="mb-4">Ventas por Mes</h3>
        <canvas id="chart-revenue"></canvas>
      </div>
      <div class="card" style="min-height:300px">
        <h3 class="mb-4">Estado de Prospectos</h3>
        <canvas id="chart-leads"></canvas>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="section-header mb-3">
          <h3>Cotizaciones Recientes</h3>
          <button class="btn btn-sm btn-ghost" onclick="navigate('quotes')">Ver todas</button>
        </div>
        ${State.quotes.slice(0, 5).map(q => {
    const client = State.clients.find(c => c.id == q.client_id);
    return `<div class="flex items-center gap-3 mb-3">
            ${avatar(client?.name || 'N/A', 'avatar-sm')}
            <div style="flex:1;min-width:0">
              <div class="font-semibold truncate" style="font-size:13px">${client?.name || 'Cliente #' + q.client_id}</div>
              <div class="text-xs text-muted">${fmtDate(q.created_at)}</div>
            </div>
            <div class="font-bold" style="color:var(--accent);font-size:13px">$${fmt(q.total)}</div>
          </div>`;
  }).join('') || '<div class="empty-state" style="padding:30px"><i data-lucide="file-text"></i><p>Sin cotizaciones aún</p></div>'}
      </div>

      <div class="card">
        <div class="section-header mb-3">
          <h3>Clientes Recientes</h3>
          <button class="btn btn-sm btn-ghost" onclick="navigate('clients')">Ver todos</button>
        </div>
        ${State.clients.slice(0, 5).map(c => `
          <div class="flex items-center gap-3 mb-3">
            ${avatar(c.name, 'avatar-sm')}
            <div style="flex:1;min-width:0">
              <div class="font-semibold truncate" style="font-size:13px">${c.name}</div>
              <div class="text-xs text-muted">${c.phone || c.email || '—'}</div>
            </div>
            <span class="badge badge-gray">${c.type || 'residencial'}</span>
          </div>
        `).join('') || '<div class="empty-state" style="padding:30px"><i data-lucide="users"></i><p>Sin clientes aún</p></div>'}
      </div>
    </div>
  `;

  // Initialize charts after a small delay to ensure DOM is ready
  setTimeout(initDashboardCharts, 50);
}

function initDashboardCharts() {
  const ctxRev = document.getElementById('chart-revenue');
  const ctxLeads = document.getElementById('chart-leads');
  if (!ctxRev || !ctxLeads) return;

  // Revenue by Month
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const revenueData = new Array(12).fill(0);

  State.quotes.forEach(q => {
    const d = new Date(q.created_at);
    if (d.getFullYear() === new Date().getFullYear()) {
      revenueData[d.getMonth()] += Number(q.total || 0);
    }
  });

  new Chart(ctxRev, {
    type: 'line',
    data: {
      labels: months,
      datasets: [{
        label: 'Ventas ($)',
        data: revenueData,
        borderColor: '#6c63ff',
        backgroundColor: '#6c63ff20',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#6c63ff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: '#ffffff08' }, ticks: { color: '#6b7280', font: { size: 10 } } },
        x: { grid: { display: false }, ticks: { color: '#6b7280', font: { size: 10 } } }
      }
    }
  });

  // Leads by Stage
  const leadStages = PIPELINE_STAGES.map(s => s.label);
  const leadCounts = PIPELINE_STAGES.map(s => (State.leads || []).filter(l => l.stage === s.id).length);
  const leadColors = PIPELINE_STAGES.map(s => s.color);

  new Chart(ctxLeads, {
    type: 'doughnut',
    data: {
      labels: leadStages,
      datasets: [{
        data: leadCounts,
        backgroundColor: leadColors,
        borderWidth: 0,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: '#6b7280', font: { size: 11 }, usePointStyle: true, padding: 15 }
        }
      },
      cutout: '70%'
    }
  });
}

// ========== CLIENTS ==========
let clientSearch = '';

function renderClients(el) {
  const filtered = State.clients.filter(c =>
    !clientSearch ||
    c.name?.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.phone?.includes(clientSearch) ||
    c.email?.toLowerCase().includes(clientSearch.toLowerCase())
  );

  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Clientes <span class="badge badge-primary" style="vertical-align:middle;margin-left:8px">${State.clients.length}</span></h2>
        <p>Gestiona tu cartera de clientes</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-ghost" onclick="exportClientsCSV()"><i data-lucide="download"></i> Exportar CSV</button>
        <button class="btn btn-primary" id="btn-new-client"><i data-lucide="user-plus"></i> Nuevo Cliente</button>
      </div>
    </div>

    <div class="card mb-4" style="padding:12px 16px">
      <div class="searchbar">
        <i data-lucide="search"></i>
        <input class="input" id="client-search" placeholder="Buscar por nombre, teléfono o email..." value="${clientSearch}">
      </div>
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Teléfono</th>
              <th>Dirección</th>
              <th>Tipo</th>
              <th>Registro</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map(c => `
              <tr>
                <td>
                  <div class="flex items-center gap-3">
                    ${avatar(c.name, 'avatar-sm')}
                    <div>
                      <div class="font-semibold">${c.name}</div>
                      <div class="text-xs text-muted">${c.email || ''}</div>
                    </div>
                  </div>
                </td>
                <td>${c.phone ? `<a href="tel:${c.phone}" style="color:var(--primary)">${c.phone}</a>` : '—'}</td>
                <td><span class="truncate" style="max-width:180px;display:block">${c.address || '—'}</span></td>
                <td><span class="badge badge-gray">${c.type || 'residencial'}</span></td>
                <td class="text-muted text-sm">${fmtDate(c.created_at)}</td>
                <td>
                  <div class="flex gap-2">
                    ${c.phone ? `<button class="btn btn-sm btn-ghost btn-icon" title="WhatsApp" onclick="window.open('https://wa.me/${c.phone.replace(/\\D/g, '')}','_blank')"><i data-lucide="message-circle"></i></button>` : ''}
                    <button class="btn btn-sm btn-ghost btn-icon" title="Editar" onclick="editClient(${c.id})"><i data-lucide="pencil"></i></button>
                    <button class="btn btn-sm btn-danger btn-icon" title="Eliminar" onclick="deleteClient(${c.id})"><i data-lucide="trash-2"></i></button>
                  </div>
                </td>
              </tr>
            `).join('') || `<tr><td colspan="6"><div class="empty-state"><i data-lucide="users"></i><h3>Sin clientes</h3><p>Agrega tu primer cliente</p></div></td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById('btn-new-client').onclick = () => openClientModal();
  document.getElementById('client-search').addEventListener('input', e => {
    clientSearch = e.target.value;
    renderClients(el);
    if (window.lucide) lucide.createIcons();
  });
}

function clientModalHTML(c = {}) {
  return `
    <div class="modal-header">
      <h3>${c.id ? 'Editar Cliente' : 'Nuevo Cliente'}</h3>
      <button class="btn btn-icon btn-ghost" onclick="closeModal()"><i data-lucide="x"></i></button>
    </div>
    <form id="client-form">
      <div class="grid-2" style="gap:12px">
        <div class="form-group w-full" style="grid-column:1/-1">
          <label class="form-label">Nombre Completo *</label>
          <input class="input" name="name" placeholder="Ej. Juan Pérez García" value="${c.name || ''}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Teléfono / WhatsApp</label>
          <input class="input" name="phone" type="tel" placeholder="+52 55 1234 5678" value="${c.phone || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input class="input" name="email" type="email" placeholder="correo@ejemplo.com" value="${c.email || ''}">
        </div>
        <div class="form-group w-full" style="grid-column:1/-1">
          <label class="form-label">Dirección</label>
          <input class="input" name="address" placeholder="Calle, Número, Colonia, Ciudad" value="${c.address || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Tipo de Cliente</label>
          <select class="select" name="type">
            <option value="residencial" ${(c.type || 'residencial') === 'residencial' ? 'selected' : ''}>Residencial</option>
            <option value="comercial" ${c.type === 'comercial' ? 'selected' : ''}>Comercial</option>
            <option value="industrial" ${c.type === 'industrial' ? 'selected' : ''}>Industrial</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Notas</label>
          <input class="input" name="notes" placeholder="Observaciones..." value="${c.notes || ''}">
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i data-lucide="save"></i> Guardar</button>
      </div>
    </form>
  `;
}

function openClientModal(existing = null) {
  openModal(clientModalHTML(existing || {}));
  document.getElementById('client-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    if (existing) {
      const ok = await dbUpdate('customers', existing.id, data);
      if (ok) { Object.assign(existing, data); closeModal(); navigate('clients'); }
    } else {
      const row = await dbInsert('customers', data);
      if (row) { State.clients.unshift(row); closeModal(); navigate('clients'); }
    }
  };
}

async function editClient(id) {
  const c = State.clients.find(x => x.id === id);
  if (c) openClientModal(c);
}

function deleteClient(id) {
  const client = State.clients.find(c => c.id === id);
  confirmDialog(`¿Eliminar a <strong>${client?.name || 'este cliente'}</strong>? No se puede deshacer.`, async () => {
    const ok = await dbDelete('customers', id);
    if (ok) { State.clients = State.clients.filter(c => c.id !== id); navigate('clients'); }
  });
}

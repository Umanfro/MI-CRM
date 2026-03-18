// ============================================================
//  CRM Pro — Leads Pipeline Module
// ============================================================

function renderLeads(el) {
  const leads = State.leads || [];
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Pipeline de Ventas</h2>
        <p>Gestiona tus prospectos y oportunidades</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" onclick="openLeadModal()"><i data-lucide="plus"></i> Nuevo Prospecto</button>
      </div>
    </div>

    <div class="pipeline-container" id="pipeline">
      ${PIPELINE_STAGES.map(stage => {
    const cards = leads.filter(l => l.stage === stage.id);
    return `
          <div class="pipeline-col" data-stage="${stage.id}">
            <div class="pipeline-col-header">
              <span class="col-title" style="color:${stage.color}">
                <span style="width:8px;height:8px;border-radius:50%;background:${stage.color};display:inline-block"></span>
                ${stage.label}
              </span>
              <span class="col-count">${cards.length}</span>
            </div>
            ${cards.map(lead => `
              <div class="pipeline-card" onclick="openLeadDetail(${lead.id})">
                <div class="flex justify-between items-start gap-2">
                  <h4 style="flex:1;min-width:0" class="truncate">${lead.name}</h4>
                  <button class="btn btn-sm btn-ghost btn-icon text-muted" style="margin:-4px -4px 0 0" onclick="event.stopPropagation(); deleteLead(${lead.id})">
                    <i data-lucide="trash-2" style="width:14px;height:14px"></i>
                  </button>
                </div>
                <p>${lead.company || lead.phone || ''}</p>
                <div class="card-meta">
                  <span class="text-xs text-muted">${fmtDate(lead.created_at)}</span>
                  ${lead.value ? `<span class="text-xs font-bold" style="color:var(--accent)">$${fmt(lead.value)}</span>` : ''}
                </div>
              </div>
            `).join('')}
            <button class="btn btn-ghost w-full mt-2" style="font-size:12px;justify-content:center" onclick="openLeadModal('${stage.id}')">
              <i data-lucide="plus"></i> Agregar
            </button>
          </div>
        `;
  }).join('')}
    </div>
  `;
}

function deleteLead(id) {
  const lead = State.leads.find(l => l.id === id);
  confirmDialog(`¿Eliminar a <strong>${lead?.name || 'este prospecto'}</strong>?`, async () => {
    const ok = await dbDelete('leads', id);
    if (ok) {
      State.leads = State.leads.filter(l => l.id !== id);
      navigate('leads');
    }
  });
}


function openLeadModal(defaultStage = 'new', existing = null) {
  const l = existing || {};
  openModal(`
    <div class="modal-header">
      <h3>${l.id ? 'Editar Prospecto' : 'Nuevo Prospecto'}</h3>
      <button class="btn btn-icon btn-ghost" onclick="closeModal()"><i data-lucide="x"></i></button>
    </div>
    <form id="lead-form">
      <div class="grid-2" style="gap:12px">
        <div class="form-group w-full" style="grid-column:1/-1">
          <label class="form-label">Nombre / Contacto *</label>
          <input class="input" name="name" placeholder="Ej. María González" value="${l.name || ''}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Empresa / Propiedad</label>
          <input class="input" name="company" placeholder="Nombre del negocio o propiedad" value="${l.company || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Teléfono</label>
          <input class="input" name="phone" type="tel" placeholder="+52 55 1234 5678" value="${l.phone || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input class="input" name="email" type="email" placeholder="correo@ejemplo.com" value="${l.email || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Valor Estimado ($)</label>
          <input class="input" name="value" type="number" placeholder="0" value="${l.value || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Etapa</label>
          <select class="select" name="stage">
            ${PIPELINE_STAGES.map(s => `<option value="${s.id}" ${(l.stage || defaultStage) === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
          </select>
        </div>
        <div class="form-group w-full" style="grid-column:1/-1">
          <label class="form-label">Notas / Descripción</label>
          <textarea class="textarea" name="notes" placeholder="Detalles del prospecto...">${l.notes || ''}</textarea>
        </div>
      </div>
      <div class="modal-footer">
        <div>
          ${l.id ? `<button type="button" class="btn btn-ghost btn-icon text-muted" onclick="closeModal(); deleteLead(${l.id})"><i data-lucide="trash-2"></i></button>` : ''}
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
          ${l.id ? `<button type="button" class="btn btn-accent" onclick="convertLeadToClient(${l.id})"><i data-lucide="user-check"></i> Convertir a Cliente</button>` : ''}
          <button type="submit" class="btn btn-primary"><i data-lucide="save"></i> Guardar</button>
        </div>
      </div>
    </form>
  `);

  document.getElementById('lead-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());

    // Clean numeric field
    if (data.value === '') data.value = null;

    if (l.id) {
      const ok = await dbUpdate('leads', l.id, data);
      if (ok) { Object.assign(l, data); closeModal(); navigate('leads'); }
    } else {
      const row = await dbInsert('leads', data);
      if (row) { State.leads.unshift(row); closeModal(); navigate('leads'); }
    }
  };
}

function openLeadDetail(id) {
  const lead = State.leads.find(l => l.id === id);
  if (lead) openLeadModal(lead.stage, lead);
}

function convertLeadToClient(leadId) {
  const lead = State.leads.find(l => l.id === leadId);
  if (!lead) return;
  confirmDialog(`¿Convertir a <strong>${lead.name}</strong> en cliente?`, async () => {
    const newClient = {
      name: lead.name, phone: lead.phone || '', email: lead.email || '',
      address: lead.company || '', type: 'comercial', notes: lead.notes || '',
    };
    const row = await dbInsert('customers', newClient);
    if (row) {
      State.clients.unshift(row);
      await dbUpdate('leads', leadId, { stage: 'won' });
      lead.stage = 'won';
      closeModal();
      showToast(`${lead.name} convertido a cliente ✓`, 'success');
      navigate('leads');
    }
  });
}


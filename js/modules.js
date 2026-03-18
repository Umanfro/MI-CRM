// ============================================================
//  CRM Pro — Products, Installations, Settings Modules
// ============================================================

// ========== PRODUCTS ==========
function renderProducts(el) {
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Catálogo <span class="badge badge-primary" style="vertical-align:middle;margin-left:8px">${State.products.length}</span></h2>
        <p>Gestiona tus productos y equipos</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" onclick="openProductModal()"><i data-lucide="plus"></i> Nuevo Producto</button>
      </div>
    </div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Descripción</th><th></th></tr>
          </thead>
          <tbody>
            ${State.products.map(p => `
              <tr>
                <td class="font-semibold">${p.name}</td>
                <td><span class="badge badge-gray">${p.category || 'otro'}</span></td>
                <td class="font-bold" style="color:var(--accent)">$${fmt(p.price)}</td>
                <td class="text-muted text-sm">${p.description || '—'}</td>
                <td>
                  <div class="flex gap-2">
                    <button class="btn btn-sm btn-ghost btn-icon" onclick="openProductModal(${p.id})"><i data-lucide="pencil"></i></button>
                    <button class="btn btn-sm btn-danger btn-icon" onclick="deleteProduct(${p.id})"><i data-lucide="trash-2"></i></button>
                  </div>
                </td>
              </tr>
            `).join('') || `<tr><td colspan="5"><div class="empty-state"><i data-lucide="package"></i><h3>Sin productos</h3><p>Agrega tu primer producto</p></div></td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openProductModal(id = null) {
  const p = id ? State.products.find(x => x.id === id) : {};
  openModal(`
    <div class="modal-header">
      <h3>${p?.id ? 'Editar Producto' : 'Nuevo Producto'}</h3>
      <button class="btn btn-icon btn-ghost" onclick="closeModal()"><i data-lucide="x"></i></button>
    </div>
    <form id="product-form">
      <div class="form-group">
        <label class="form-label">Nombre del Producto *</label>
        <input class="input" name="name" placeholder="Ej. Cámara IP Hikvision 4MP" value="${p?.name || ''}" required>
      </div>
      <div class="grid-2" style="gap:12px">
        <div class="form-group">
          <label class="form-label">Precio Unitario *</label>
          <input class="input" name="price" type="number" placeholder="0.00" value="${p?.price || ''}" step="0.01" required>
        </div>
        <div class="form-group">
          <label class="form-label">Categoría</label>
          <select class="select" name="category">
            <option value="camara" ${(p?.category || 'camara') === 'camara' ? 'selected' : ''}>📷 Cámara</option>
            <option value="grabador" ${p?.category === 'grabador' ? 'selected' : ''}>📼 Grabador / DVR / NVR</option>
            <option value="accesorio" ${p?.category === 'accesorio' ? 'selected' : ''}>🔧 Accesorio</option>
            <option value="instalacion" ${p?.category === 'instalacion' ? 'selected' : ''}>🛠 Instalación / Servicio</option>
            <option value="alarma" ${p?.category === 'alarma' ? 'selected' : ''}>🚨 Alarma / Sensor</option>
            <option value="otro" ${p?.category === 'otro' ? 'selected' : ''}>📦 Otro</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Descripción</label>
        <textarea class="textarea" name="description" placeholder="Especificaciones, resolución, marca...">${p?.description || ''}</textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i data-lucide="save"></i> Guardar</button>
      </div>
    </form>
  `);
  document.getElementById('product-form').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());

    // Clean numeric field: avoid blank inputs for numeric types
    if (data.price === '') data.price = 0;

    if (p?.id) {
      const ok = await dbUpdate('products', p.id, data);
      if (ok) { Object.assign(p, data); closeModal(); navigate('products'); }
    } else {
      const row = await dbInsert('products', data);
      if (row) { State.products.unshift(row); closeModal(); navigate('products'); }
    }
  };
}

function deleteProduct(id) {
  const prod = State.products.find(p => p.id === id);
  confirmDialog(`¿Eliminar <strong>${prod?.name || 'este producto'}</strong>?`, async () => {
    const ok = await dbDelete('products', id);
    if (ok) { State.products = State.products.filter(p => p.id !== id); navigate('products'); }
  });
}

// ========== INSTALLATIONS ==========
function renderInstallations(el) {
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Instalaciones <span class="badge badge-primary" style="vertical-align:middle;margin-left:8px">${State.installations.length}</span></h2>
        <p>Registro y seguimiento técnico de servicios</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" onclick="openInstModal()"><i data-lucide="plus"></i> Registrar Instalación</button>
      </div>
    </div>
    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Cliente</th><th>Equipo / Servicio</th><th>Fecha Inst.</th><th>Garantía Hasta</th><th>Estado</th><th>Detalles</th><th></th></tr>
          </thead>
          <tbody>
            ${State.installations.map(i => {
    const c = State.clients.find(cl => cl.id == i.client_id);
    const statusMap = { active: 'badge-accent', pending: 'badge-warning', done: 'badge-primary' };
    const hasDetails = i.notes || i.check_list || i.photo_url;

    return `<tr>
                <td>
                  <div class="flex items-center gap-2">
                    ${avatar(c?.name || '?', 'avatar-sm')}
                    <span class="font-semibold">${c?.name || 'Cliente #' + i.client_id}</span>
                  </div>
                </td>
                <td class="text-sm">
                  <div class="font-medium">${i.equipment || '—'}</div>
                  ${i.photo_url ? `<a href="${i.photo_url}" target="_blank" class="text-xs tip-link" style="color:var(--primary)"><i data-lucide="image" style="width:12px;height:12px"></i> Ver Foto</a>` : ''}
                </td>
                <td class="text-muted text-sm">${fmtDate(i.date_installed)}</td>
                <td class="text-sm">
                  <span style="${new Date(i.guaranty_date) < new Date() ? 'color:var(--danger);font-weight:600' : ''}">
                    ${i.guaranty_date ? fmtDate(i.guaranty_date) : '—'}
                  </span>
                </td>
                <td><span class="badge ${statusMap[i.status] || 'badge-gray'}">${i.status || 'activo'}</span></td>
                <td>
                  ${hasDetails ? `<button class="btn btn-sm btn-ghost btn-icon" title="Ver detalles" onclick="viewInstDetails(${i.id})"><i data-lucide="eye"></i></button>` : '—'}
                </td>
                <td>
                  <div class="flex gap-2">
                    <button class="btn btn-sm btn-ghost btn-icon" onclick="openInstModal(${i.id})"><i data-lucide="pencil"></i></button>
                    <button class="btn btn-sm btn-danger btn-icon" onclick="deleteInstallation(${i.id})"><i data-lucide="trash-2"></i></button>
                  </div>
                </td>
              </tr>`;
  }).join('') || `<tr><td colspan="7"><div class="empty-state"><i data-lucide="wrench"></i><h3>Sin instalaciones</h3><p>Registra tu primer servicio</p></div></td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openInstModal(id = null) {
  const i = id ? State.installations.find(x => x.id === id) : {};
  const today = new Date().toISOString().split('T')[0];

  // Default warranty 1 year after installation or today
  let defaultGuaranty = i.guaranty_date;
  if (!defaultGuaranty) {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    defaultGuaranty = d.toISOString().split('T')[0];
  }

  openModal(`
    <div class="modal-header">
      <h3>${i.id ? 'Editar Instalación' : 'Registrar Instalación'}</h3>
      <button class="btn btn-icon btn-ghost" onclick="closeModal()"><i data-lucide="x"></i></button>
    </div>
    <form id="inst-form">
      <div class="form-group">
        <label class="form-label">Cliente *</label>
        <select class="select" name="client_id" required>
          <option value="">— Seleccionar cliente —</option>
          ${State.clients.map(c => `<option value="${c.id}" ${i.client_id == c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Equipo Instalado / Servicio *</label>
        <input class="input" name="equipment" placeholder="Ej. 4 cámaras IP + DVR Hikvision" value="${i.equipment || ''}" required>
      </div>
      
      <div class="grid-2" style="gap:12px">
        <div class="form-group">
          <label class="form-label">Fecha de Instalación</label>
          <input class="input" name="date_installed" type="date" value="${i.date_installed || today}">
        </div>
        <div class="form-group">
          <label class="form-label">Fin de Garantía</label>
          <input class="input" name="guaranty_date" type="date" value="${defaultGuaranty}">
        </div>
      </div>

      <div class="grid-2" style="gap:12px">
        <div class="form-group">
          <label class="form-label">Estado</label>
          <select class="select" name="status">
            <option value="active" ${i.status === 'active' ? 'selected' : ''}>✅ Activo</option>
            <option value="pending" ${i.status === 'pending' ? 'selected' : ''}>⏳ Pendiente</option>
            <option value="done" ${i.status === 'done' ? 'selected' : ''}>🏁 Completado</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">URL de Foto / Evidencia (opcional)</label>
          <input class="input" name="photo_url" placeholder="https://..." value="${i.photo_url || ''}">
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Check-list / Equipos Específicos</label>
        <textarea class="textarea" name="check_list" placeholder="Ej: 
- 1 DVR 8 Ch
- 4 Cámaras 2MP
- Disco Duro 1TB..." style="min-height:80px">${i.check_list || ''}</textarea>
      </div>

      <div class="form-group">
        <label class="form-label">Notas Técnicas / Ubicación / Passwords</label>
        <textarea class="textarea" name="notes" placeholder="Ubicación de cámaras, contraseñas configuradas, detalles adicionales...">${i.notes || ''}</textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i data-lucide="save"></i> ${i.id ? 'Actualizar' : 'Registrar'}</button>
      </div>
    </form>
  `);

  document.getElementById('inst-form').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());

    if (i.id) {
      const ok = await dbUpdate('installations', i.id, data);
      if (ok) { Object.assign(i, data); closeModal(); navigate('installations'); }
    } else {
      const row = await dbInsert('installations', data);
      if (row) { State.installations.unshift(row); closeModal(); navigate('installations'); }
    }
  };
}

function viewInstDetails(id) {
  const i = State.installations.find(x => x.id === id);
  const c = State.clients.find(cl => cl.id == i.client_id);

  openModal(`
    <div class="modal-header">
      <h3>Detalles de Instalación</h3>
      <button class="btn btn-icon btn-ghost" onclick="closeModal()"><i data-lucide="x"></i></button>
    </div>
    <div style="display:flex;flex-direction:column;gap:16px">
      <div class="flex items-center gap-3">
        ${avatar(c?.name || '?', 'avatar-md')}
        <div>
          <div class="font-bold" style="font-size:16px">${c?.name || 'N/A'}</div>
          <div class="text-sm text-muted">${c?.phone || ''}</div>
        </div>
      </div>

      <div class="grid-2" style="background:var(--bg-base);padding:16px;border-radius:var(--radius-sm);gap:20px">
        <div>
          <div class="text-xs text-muted font-bold uppercase mb-1">Equipo principal</div>
          <div class="font-semibold">${i.equipment || '—'}</div>
        </div>
        <div>
          <div class="text-xs text-muted font-bold uppercase mb-1">Estado</div>
          <td><span class="badge ${i.status === 'done' ? 'badge-primary' : i.status === 'pending' ? 'badge-warning' : 'badge-accent'}">${i.status || 'activo'}</span></td>
        </div>
        <div>
          <div class="text-xs text-muted font-bold uppercase mb-1">Instalación</div>
          <div>${fmtDate(i.date_installed)}</div>
        </div>
        <div>
          <div class="text-xs text-muted font-bold uppercase mb-1">Garantía</div>
          <div style="${new Date(i.guaranty_date) < new Date() ? 'color:var(--danger)' : ''}">${fmtDate(i.guaranty_date)}</div>
        </div>
      </div>

      ${i.check_list ? `
        <div>
          <div class="text-xs text-muted font-bold uppercase mb-2">Check-list de Equipos</div>
          <pre style="font-family:inherit;font-size:14px;background:var(--bg-base);padding:12px;border-radius:var(--radius-sm);white-space:pre-wrap;border-left:3px solid var(--primary)">${i.check_list}</pre>
        </div>
      ` : ''}

      ${i.notes ? `
        <div>
          <div class="text-xs text-muted font-bold uppercase mb-2">Notas Técnicas</div>
          <div style="font-size:14px;color:var(--text-secondary)">${i.notes}</div>
        </div>
      ` : ''}

      ${i.photo_url ? `
        <div>
          <div class="text-xs text-muted font-bold uppercase mb-2">Evidencia Fotográfica</div>
          <img src="${i.photo_url}" style="max-width:100%;border-radius:var(--radius-sm);border:1px solid var(--border)">
        </div>
      ` : ''}
    </div>
    <div class="modal-footer">
      <button class="btn btn-primary w-full" onclick="openInstModal(${i.id})"><i data-lucide="pencil"></i> Editar Información</button>
    </div>
  `);
}

function deleteInstallation(id) {
  confirmDialog('¿Eliminar este registro de instalación?', async () => {
    const ok = await dbDelete('installations', id);
    if (ok) { State.installations = State.installations.filter(i => i.id !== id); navigate('installations'); }
  });
}


// ========== SETTINGS ==========
function renderSettings(el) {
  const s = State.settings;
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Configuración</h2><p>Datos de tu empresa</p></div>
    </div>
    <div class="grid-2" style="gap:20px;align-items:start">
      <div class="card">
        <h3 class="mb-4">Información de la Empresa</h3>
        <form id="settings-form">
          <div class="form-group"><label class="form-label">Nombre del Negocio</label><input class="input" name="businessName" value="${s.businessName || ''}"></div>
          <div class="form-group"><label class="form-label">Teléfono</label><input class="input" name="phone" type="tel" value="${s.phone || ''}"></div>
          <div class="form-group"><label class="form-label">Email</label><input class="input" name="email" type="email" value="${s.email || ''}"></div>
          <div class="form-group"><label class="form-label">Dirección</label><textarea class="textarea" name="address">${s.address || ''}</textarea></div>
          <div class="form-group"><label class="form-label">IVA %</label><input class="input" name="taxRate" type="number" value="${s.taxRate || 16}" min="0" max="100"></div>
          <button type="submit" class="btn btn-primary w-full mt-2"><i data-lucide="save"></i> Guardar Cambios</button>
        </form>
      </div>
      <div class="card">
        <h3 class="mb-4">Logo de la Empresa</h3>
        ${s.logo ? `<img src="${s.logo}" style="max-width:180px;border-radius:var(--radius);margin-bottom:12px;display:block">` : `<div class="empty-state" style="padding:30px"><i data-lucide="image"></i><p>Sin logo cargado</p></div>`}
        <label class="btn btn-ghost w-full" style="justify-content:center;cursor:pointer">
          <i data-lucide="upload"></i> Cargar Logo
          <input type="file" accept="image/*" style="display:none" onchange="handleLogoUpload(this)">
        </label>
        <hr>
        <h3 class="mb-2 mt-2">Formulario de Registro</h3>
        <p class="text-sm text-muted mb-3">Comparte este link con tus prospectos. Cuando lo llenen, sus datos aparecen automáticamente en tu <strong style="color:var(--text-primary)">Pipeline</strong>.</p>
        <div class="card" style="padding:12px;background:var(--bg-base);margin-bottom:10px">
          <code class="text-xs" style="color:var(--primary);word-break:break-all" id="form-url-display">Abre el formulario para obtener el link</code>
        </div>
        <div class="flex gap-2">
          <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="window.open('form.html','_blank')">
            <i data-lucide="external-link"></i> Abrir Formulario
          </button>
          <button class="btn btn-ghost" style="flex:1;justify-content:center" onclick="copyFormLink()">
            <i data-lucide="copy"></i> Copiar Link
          </button>
        </div>
      </div>
    </div>

  `;

  document.getElementById('settings-form').onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    Object.assign(State.settings, data);
    localStorage.setItem('crm-settings', JSON.stringify(State.settings));
    updateBranding();
    showToast('Configuración guardada ✓');
  };
}

function handleLogoUpload(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onloadend = () => {
    State.settings.logo = reader.result;
    localStorage.setItem('crm-settings', JSON.stringify(State.settings));
    showToast('Logo actualizado ✓');
    navigate('settings');
  };
  reader.readAsDataURL(file);
}

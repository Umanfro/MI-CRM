// ============================================================
//  CRM Pro — Quotes Module (Wizard & PDF)
// ============================================================

function renderQuotes(el) {
  const qList = State.quotes.filter(q => {
    const c = State.clients.find(cl => cl.id == q.client_id);
    const searchMatch = !window._quoteSearch || (c?.name || '').toLowerCase().includes(window._quoteSearch.toLowerCase());
    const dateFromMatch = !window._quoteDateFrom || new Date(q.created_at) >= new Date(window._quoteDateFrom);
    const dateToMatch = !window._quoteDateTo || new Date(q.created_at) <= new Date(window._quoteDateTo + 'T23:59:59');
    return searchMatch && dateFromMatch && dateToMatch;
  });

  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Cotizaciones <span class="badge badge-accent" style="vertical-align:middle;margin-left:8px">${qList.length}</span></h2>
        <p>Generación y seguimiento de presupuestos</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" onclick="openQuoteWizard()"><i data-lucide="plus"></i> Nueva Cotización</button>
      </div>
    </div>

    <div class="card mb-4" style="padding:16px">
      <div class="grid-3" style="gap:16px;align-items:flex-end">
        <div class="form-group mb-0">
          <label class="form-label">Buscar por Cliente</label>
          <div class="searchbar"><i data-lucide="search"></i><input class="input" id="quote-search" placeholder="Nombre del cliente..." value="${window._quoteSearch || ''}"></div>
        </div>
        <div class="form-group mb-0">
          <label class="form-label">Desde</label>
          <input type="date" class="input" id="quote-date-from" value="${window._quoteDateFrom || ''}">
        </div>
        <div class="form-group mb-0">
          <label class="form-label">Hasta</label>
          <input type="date" class="input" id="quote-date-to" value="${window._quoteDateTo || ''}">
        </div>
      </div>
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Cliente</th><th>Productos</th><th>Subtotal</th><th>Total</th><th>Fecha</th><th></th></tr>
          </thead>
          <tbody>
            ${qList.map(q => {
    const client = State.clients.find(c => c.id == q.client_id);
    const items = Array.isArray(q.items) ? q.items : (typeof q.items === 'string' ? JSON.parse(q.items || '[]') : []);
    return `<tr>
                <td>
                  <div class="flex items-center gap-2">
                    ${avatar(client?.name || 'N/A', 'avatar-sm')}
                    <span class="font-semibold">${client?.name || 'Cliente #' + q.client_id}</span>
                  </div>
                </td>
                <td class="text-muted text-sm">${items.length} artículo${items.length !== 1 ? 's' : ''}</td>
                <td>$${fmt(q.subtotal)}</td>
                <td class="font-bold" style="color:var(--accent)">$${fmt(q.total)}</td>
                <td class="text-muted text-sm">${fmtDate(q.created_at)}</td>
                <td>
                  <div class="flex gap-2">
                    <button class="btn btn-sm btn-ghost btn-icon" title="Generar PDF" onclick="generateQuotePDF(${q.id})"><i data-lucide="file-down"></i></button>
                    ${client?.phone ? `<button class="btn btn-sm btn-ghost btn-icon" title="Enviar por WhatsApp" onclick="sendQuoteWhatsApp(${q.id})"><i data-lucide="message-circle"></i></button>` : ''}
                    <button class="btn btn-sm btn-danger btn-icon" onclick="deleteQuote(${q.id})"><i data-lucide="trash-2"></i></button>
                  </div>
                </td>
              </tr>`;
  }).join('') || '<tr><td colspan="6"><div class="empty-state"><i data-lucide="file-text"></i><h3>Sin cotizaciones</h3><p>Crea tu primera cotización</p></div></td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Event Listeners
  document.getElementById('quote-search').addEventListener('input', e => {
    window._quoteSearch = e.target.value;
    renderQuotes(el);
    if (window.lucide) lucide.createIcons();
  });
  document.getElementById('quote-date-from').addEventListener('change', e => {
    window._quoteDateFrom = e.target.value;
    renderQuotes(el);
    if (window.lucide) lucide.createIcons();
  });
  document.getElementById('quote-date-to').addEventListener('change', e => {
    window._quoteDateTo = e.target.value;
    renderQuotes(el);
    if (window.lucide) lucide.createIcons();
  });
}

// ---- Quote Wizard ----
let _qCart = [];
let _qClient = null;
let _qApplyTax = false;
let _qNote = '';

function openQuoteWizard() {
  _qCart = []; _qClient = null; _qApplyTax = false; _qNote = '';
  renderQuoteWizardModal(1);
}

function renderQuoteWizardModal(step) {
  const totalItems = _qCart.reduce((a, i) => a + i.qty, 0);
  const subtotal = _qCart.reduce((a, i) => a + i.price * i.qty, 0);
  const tax = _qApplyTax ? subtotal * (State.settings.taxRate || 16) / 100 : 0;
  const total = subtotal + tax;

  const stepsBar = `
    <div class="flex gap-2 mb-4" style="align-items:center">
      ${['Cliente', 'Productos', 'Resumen'].map((s, i) => `
        <div style="display:flex;align-items:center;gap:6px">
          <div style="width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;
            background:${step > i + 1 ? 'var(--accent)' : step === i + 1 ? 'var(--primary)' : 'var(--bg-base)'};
            color:${step >= i + 1 ? 'white' : 'var(--text-muted)'};border:2px solid ${step >= i + 1 ? step > i + 1 ? 'var(--accent)' : 'var(--primary)' : 'var(--border)'}">
            ${step > i + 1 ? '✓' : i + 1}
          </div>
          <span style="font-size:12px;font-weight:${step === i + 1 ? '700' : '400'};color:${step === i + 1 ? 'var(--text-primary)' : 'var(--text-muted)'}">${s}</span>
        </div>
        ${i < 2 ? '<div style="flex:1;height:1px;background:var(--border)"></div>' : ''}
      `).join('')}
    </div>
  `;

  let body = '';

  if (step === 1) {
    body = `
      <div class="form-group">
        <label class="form-label">Seleccionar Cliente *</label>
        <div class="searchbar mb-2"><i data-lucide="search"></i><input class="input" id="qz-client-search" placeholder="Buscar cliente..." oninput="filterWizardClients(this.value)"></div>
        <div id="qz-client-list" style="max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:8px">
          ${renderClientChoices('')}
        </div>
      </div>
      <hr>
      <button class="btn btn-ghost w-full" onclick="openInlineClientForm()" style="justify-content:center">
        <i data-lucide="user-plus"></i> Crear nuevo cliente
      </button>
    `;
  } else if (step === 2) {
    body = `
      <div class="grid-2" style="gap:16px">
        <div>
          <h4 class="mb-2">Catálogo de Productos</h4>
          <div class="searchbar mb-2"><i data-lucide="search"></i><input class="input" id="qz-prod-search" placeholder="Buscar producto..." oninput="filterWizardProducts(this.value)"></div>
          <div id="qz-product-list" style="max-height:300px;overflow-y:auto;display:flex;flex-direction:column;gap:8px">
            ${renderProductChoices('')}
          </div>
          <hr>
          <button class="btn btn-ghost w-full mt-2" onclick="openInlineProductForm()" style="justify-content:center">
            <i data-lucide="package-plus"></i> Crear nuevo producto
          </button>
        </div>
        <div>
          <h4 class="mb-2">Carrito <span class="badge badge-primary">${totalItems}</span></h4>
          <div id="qz-cart" style="max-height:220px;overflow-y:auto">
            ${renderCart()}
          </div>
          <hr>
          <div class="flex items-center gap-2 mb-2">
            <input type="checkbox" id="qz-tax" ${_qApplyTax ? 'checked' : ''} onchange="_qApplyTax=this.checked;renderQuoteWizardModal(2)">
            <label for="qz-tax" class="text-sm">Aplicar IVA (${State.settings.taxRate || 16}%)</label>
          </div>
          <div class="card" style="padding:12px;background:var(--bg-base)">
            <div class="flex justify-between text-sm mb-1"><span>Subtotal</span><span>$${fmt(subtotal)}</span></div>
            ${_qApplyTax ? `<div class="flex justify-between text-sm mb-1"><span>IVA ${State.settings.taxRate || 16}%</span><span>$${fmt(tax)}</span></div>` : ''}
            <div class="flex justify-between font-bold" style="color:var(--accent);font-size:15px"><span>Total</span><span>$${fmt(total)}</span></div>
          </div>
        </div>
      </div>
    `;
  } else if (step === 3) {
    body = `
      <div class="card mb-3" style="padding:14px;background:var(--bg-base)">
        <div class="flex items-center gap-3 mb-3">
          ${avatar(_qClient?.name, 'avatar-sm')}
          <div><div class="font-semibold">${_qClient?.name}</div><div class="text-xs text-muted">${_qClient?.phone || _qClient?.email || ''}</div></div>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:10px">
          ${_qCart.map(i => `<div class="flex justify-between text-sm mb-1"><span>${i.name} x${i.qty}</span><span>$${fmt(i.price * i.qty)}</span></div>`).join('')}
          <div class="flex justify-between font-bold mt-2" style="color:var(--accent)"><span>Total</span><span>$${fmt(total)}</span></div>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Notas para el cliente</label>
        <textarea class="textarea" id="qz-note" placeholder="Condiciones, garantía, tiempo de instalación...">${_qNote}</textarea>
      </div>
    `;
  }

  const footerBtns = step === 1
    ? `<button class="btn btn-ghost" onclick="closeModal()">Cancelar</button>
       <button class="btn btn-primary" onclick="goWizardStep2()" ${!_qClient ? 'disabled' : ''}>Siguiente <i data-lucide="arrow-right"></i></button>`
    : step === 2
      ? `<button class="btn btn-ghost" onclick="renderQuoteWizardModal(1)"><i data-lucide="arrow-left"></i> Anterior</button>
         <button class="btn btn-primary" onclick="renderQuoteWizardModal(3)" ${!_qCart.length ? 'disabled' : ''}>Siguiente <i data-lucide="arrow-right"></i></button>`
      : `<button class="btn btn-ghost" onclick="renderQuoteWizardModal(2)"><i data-lucide="arrow-left"></i> Anterior</button>
         <button class="btn btn-ghost" onclick="saveAndPrintQuote()"><i data-lucide="printer"></i> Guardar y PDF</button>
         <button class="btn btn-primary" onclick="saveQuoteOnly()"><i data-lucide="save"></i> Guardar</button>`;

  const html = `
    <div class="modal-header">
      <h3>Nueva Cotización</h3>
      <button class="btn btn-icon btn-ghost" onclick="closeModal()"><i data-lucide="x"></i></button>
    </div>
    ${stepsBar}
    <div id="qz-body">${body}</div>
    <div class="modal-footer">${footerBtns}</div>
  `;

  const existing = document.getElementById('modal-overlay');
  if (existing) {
    document.getElementById('modal-box').innerHTML = html;
  } else {
    openLargeModal(html);
  }
  if (window.lucide) lucide.createIcons();
}

function renderClientChoices(search) {
  return State.clients.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || (c.phone || '').includes(search))
    .map(c => `
      <div class="pipeline-card flex items-center gap-3" onclick="selectWizardClient(${c.id})" style="margin:0;${_qClient?.id === c.id ? 'border-color:var(--primary);background:var(--primary-glow)' : ''}">
        ${avatar(c.name, 'avatar-sm')}
        <div style="flex:1;min-width:0"><div class="font-semibold truncate">${c.name}</div><div class="text-xs text-muted">${c.phone || c.email || ''}</div></div>
        ${_qClient?.id === c.id ? '<i data-lucide="check-circle" style="color:var(--primary)"></i>' : ''}
      </div>
    `).join('') || '<p class="text-muted text-sm" style="padding:12px">No se encontraron clientes</p>';
}

function filterWizardClients(v) {
  document.getElementById('qz-client-list').innerHTML = renderClientChoices(v);
  if (window.lucide) lucide.createIcons();
}

function selectWizardClient(id) {
  _qClient = State.clients.find(c => c.id === id);
  renderQuoteWizardModal(1);
}

function goWizardStep2() { if (_qClient) renderQuoteWizardModal(2); }

function renderProductChoices(search) {
  return State.products.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()))
    .map(p => `
      <div class="pipeline-card flex items-center gap-3 justify-between" style="margin:0">
        <div style="min-width:0">
          <div class="font-semibold truncate" style="font-size:13px">${p.name}</div>
          <div class="text-xs" style="color:var(--accent)">$${fmt(p.price)}</div>
        </div>
        <div class="flex items-center gap-1">
          <button class="btn btn-sm btn-ghost btn-icon" onclick="cartQty(${p.id},-1)"><i data-lucide="minus"></i></button>
          <span style="min-width:24px;text-align:center;font-weight:700">${(_qCart.find(i => i.id === p.id) || { qty: 0 }).qty || ''}</span>
          <button class="btn btn-sm btn-primary btn-icon" onclick="cartQty(${p.id},1,'${p.name.replace(/'/g, "\\'")}',${p.price})"><i data-lucide="plus"></i></button>
        </div>
      </div>
    `).join('') || '<p class="text-muted text-sm" style="padding:12px">Sin productos</p>';
}

function filterWizardProducts(v) {
  document.getElementById('qz-product-list').innerHTML = renderProductChoices(v);
  if (window.lucide) lucide.createIcons();
}

function cartQty(id, delta, name, price) {
  const ex = _qCart.find(i => i.id === id);
  if (ex) { ex.qty = Math.max(0, ex.qty + delta); if (ex.qty === 0) _qCart = _qCart.filter(i => i.id !== id); }
  else if (delta > 0) _qCart.push({ id, name, price: Number(price), qty: 1 });
  renderQuoteWizardModal(2);
}

function renderCart() {
  if (!_qCart.length) return '<p class="text-muted text-sm" style="padding:12px">Agrega productos del catálogo</p>';
  return _qCart.map(i => `
    <div class="flex items-center gap-2 mb-2">
      <div style="flex:1;min-width:0"><div class="font-semibold text-sm truncate">${i.name}</div><div class="text-xs text-muted">$${fmt(i.price)} c/u</div></div>
      <div class="flex items-center gap-1">
        <button class="btn btn-sm btn-ghost btn-icon" onclick="cartQty(${i.id},-1)"><i data-lucide="minus"></i></button>
        <span style="min-width:20px;text-align:center;font-weight:700;font-size:13px">${i.qty}</span>
        <button class="btn btn-sm btn-ghost btn-icon" onclick="cartQty(${i.id},1)"><i data-lucide="plus"></i></button>
      </div>
      <span style="color:var(--accent);font-weight:700;font-size:13px;min-width:60px;text-align:right">$${fmt(i.price * i.qty)}</span>
    </div>
  `).join('');
}

function openInlineClientForm() {
  const prev = document.getElementById('modal-box').innerHTML;
  document.getElementById('modal-box').innerHTML = `
    <div class="modal-header">
      <h3>Nuevo Cliente Rápido</h3>
      <button class="btn btn-icon btn-ghost" onclick="document.getElementById('modal-box').innerHTML=prev;lucide.createIcons()"><i data-lucide="x"></i></button>
    </div>
    <form id="inline-client-form">
      <div class="form-group"><label class="form-label">Nombre *</label><input class="input" name="name" required placeholder="Nombre completo"></div>
      <div class="form-group"><label class="form-label">Teléfono</label><input class="input" name="phone" type="tel" placeholder="+52..."></div>
      <div class="form-group"><label class="form-label">Dirección</label><input class="input" name="address" placeholder="Dirección"></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="renderQuoteWizardModal(1)">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i data-lucide="save"></i> Crear y Seleccionar</button>
      </div>
    </form>
  `;
  if (window.lucide) lucide.createIcons();
  document.getElementById('inline-client-form').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const row = await dbInsert('customers', data);
    if (row) { State.clients.unshift(row); _qClient = row; renderQuoteWizardModal(1); }
  };
}

function openInlineProductForm() {
  document.getElementById('modal-box').innerHTML = `
    <div class="modal-header">
      <h3>Nuevo Producto Rápido</h3>
      <button class="btn btn-icon btn-ghost" onclick="renderQuoteWizardModal(2)"><i data-lucide="x"></i></button>
    </div>
    <form id="inline-prod-form">
      <div class="form-group"><label class="form-label">Nombre *</label><input class="input" name="name" required placeholder="Ej. Cámara IP 4MP"></div>
      <div class="form-group"><label class="form-label">Precio *</label><input class="input" name="price" type="number" required placeholder="0.00"></div>
      <div class="form-group"><label class="form-label">Categoría</label>
        <select class="select" name="category">
          <option value="camara">Cámara</option><option value="grabador">Grabador</option>
          <option value="accesorio">Accesorio</option><option value="instalacion">Instalación</option><option value="otro">Otro</option>
        </select>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" onclick="renderQuoteWizardModal(2)">Cancelar</button>
        <button type="submit" class="btn btn-primary"><i data-lucide="save"></i> Crear y Agregar</button>
      </div>
    </form>
  `;
  if (window.lucide) lucide.createIcons();
  document.getElementById('inline-prod-form').onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());

    // Clean numeric field: avoid blank inputs for numeric types
    if (data.price === '') data.price = 0;

    const row = await dbInsert('products', data);
    if (row) { State.products.unshift(row); cartQty(row.id, 1, row.name, row.price); }
  };
}

async function saveQuoteCore() {
  if (document.getElementById('qz-note')) _qNote = document.getElementById('qz-note').value;
  const subtotal = _qCart.reduce((a, i) => a + i.price * i.qty, 0);
  const tax = _qApplyTax ? subtotal * (State.settings.taxRate || 16) / 100 : 0;
  const total = subtotal + tax;
  const data = { client_id: _qClient.id, items: JSON.stringify(_qCart), subtotal, tax, total, note: _qNote, date_issued: new Date().toISOString() };
  const row = await dbInsert('quotes', data);
  if (row) { row.items = _qCart; State.quotes.unshift(row); }
  return row;
}

async function saveQuoteOnly() { const row = await saveQuoteCore(); if (row) { closeModal(); navigate('quotes'); } }

async function saveAndPrintQuote() {
  const row = await saveQuoteCore();
  if (row) { closeModal(); navigate('quotes'); generateQuotePDF(row.id); }
}

function generateQuotePDF(qid) {
  const q = State.quotes.find(x => x.id === qid);
  if (!q) return;
  const client = State.clients.find(c => c.id == q.client_id);
  const items = Array.isArray(q.items) ? q.items : JSON.parse(q.items || '[]');
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(17, 19, 24); doc.rect(0, 0, W, 40, 'F');
  if (State.settings.logo) {
    try {
      // Auto-detect format from data URL (data:image/png;base64, or data:image/jpeg;base64, etc.)
      const logoFmt = State.settings.logo.match(/data:image\/(\w+);/)?.[1]?.toUpperCase() || 'JPEG';
      const imgFmt = logoFmt === 'JPG' ? 'JPEG' : logoFmt;
      doc.addImage(State.settings.logo, imgFmt, 10, 8, 34, 24);
    } catch (e) { console.warn('Logo error:', e); }
  }
  doc.setTextColor(240, 242, 248); doc.setFontSize(18); doc.setFont('helvetica', 'bold');
  doc.text(State.settings.businessName || 'CRM Pro', W - 12, 18, { align: 'right' });
  doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.setTextColor(149, 153, 176);
  doc.text(State.settings.address || '', W - 12, 26, { align: 'right' });
  doc.text(State.settings.phone || '', W - 12, 32, { align: 'right' });
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(22); doc.setFont('helvetica', 'bold'); doc.text('COTIZACIÓN', 14, 56);
  doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.setTextColor(100, 100, 120);
  doc.text(`Fecha: ${fmtDate(q.created_at || q.date_issued)} `, 14, 64);
  doc.setTextColor(30, 30, 30); doc.setFontSize(11); doc.setFont('helvetica', 'bold');
  doc.text('CLIENTE', 14, 78); doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  doc.text(client?.name || 'N/A', 14, 85);
  doc.text(client?.phone || '', 14, 91); doc.text(client?.address || '', 14, 97);
  doc.autoTable({
    startY: 108,
    head: [['#', 'Descripción', 'P. Unit.', 'Cant.', 'Total']],
    body: items.map((i, idx) => [idx + 1, i.name, `$${fmt(i.price)} `, i.qty, `$${fmt(i.price * i.qty)} `]),
    headStyles: { fillColor: [108, 99, 255], textColor: 255, fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 245, 252] },
    styles: { fontSize: 10, cellPadding: 5 },
    columnStyles: { 0: { cellWidth: 10 }, 2: { halign: 'right' }, 3: { halign: 'center' }, 4: { halign: 'right', fontStyle: 'bold' } }
  });
  const y = doc.lastAutoTable.finalY + 8;
  doc.setFontSize(10); doc.setTextColor(80, 80, 100);
  doc.text(`Subtotal: $${fmt(q.subtotal)} `, W - 14, y, { align: 'right' });
  if (q.tax) doc.text(`IVA: $${fmt(q.tax)} `, W - 14, y + 7, { align: 'right' });
  doc.setFontSize(13); doc.setFont('helvetica', 'bold'); doc.setTextColor(108, 99, 255);
  doc.text(`TOTAL: $${fmt(q.total)} `, W - 14, y + (q.tax ? 16 : 9), { align: 'right' });
  if (q.note) { doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.setTextColor(100, 100, 120); doc.text('Notas: ' + q.note, 14, y + 28); }
  doc.save(`Cotizacion - ${client?.name || 'cliente'} -${Date.now()}.pdf`);
  showToast('PDF generado ✓');
}


function sendQuoteWhatsApp(qid) {
  const q = State.quotes.find(x => x.id === qid);
  const client = State.clients.find(c => c.id == q?.client_id);
  if (!client?.phone) return showToast('El cliente no tiene teléfono', 'error');

  // Generate PDF first so it's on the downloads folder ready to attach
  generateQuotePDF(qid);

  // Open WhatsApp with pre-filled message (file must be attached manually)
  const text = `Hola ${client.name} 👋, aquí te comparto tu cotización de seguridad: \n\n📋 Total: $${fmt(q.total)} \n📅 Fecha: ${fmtDate(q.created_at)}${q.note ? '\n📝 ' + q.note : ''} \n\nEl PDF ya fue descargado en tu dispositivo. ¿Tienes alguna pregunta ? Con gusto te atiendo.`;
  setTimeout(() => {
    window.open(`https://wa.me/${client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank');
  }, 600); // Small delay so PDF download starts first
}


function deleteQuote(id) {
  confirmDialog('¿Eliminar esta cotización?', async () => {
    const ok = await dbDelete('quotes', id);
    if (ok) { State.quotes = State.quotes.filter(q => q.id !== id); navigate('quotes'); }
  });
}

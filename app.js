(() => {
  const API = window.API_BASE || localStorage.getItem('API_BASE') || '';
  let allTrips = [];

  const dom = {
    technicianName: document.getElementById('technicianName'),
    technicianId: document.getElementById('technicianId'),
    originAddress: document.getElementById('originAddress'),
    destinationAddress: document.getElementById('destinationAddress'),
    kmInformed: document.getElementById('kmInformed'),
    notes: document.getElementById('notes'),
    submitBtn: document.getElementById('submitBtn'),
    submitIcon: document.getElementById('submitIcon'),
    submitText: document.getElementById('submitText'),
    errorMsg: document.getElementById('errorMsg'),
    resultCard: document.getElementById('resultCard'),
    resultStatus: document.getElementById('resultStatus'),
    resKmInformed: document.getElementById('res-kmInformed'),
    resKmCalculated: document.getElementById('res-kmCalculated'),
    resDiff: document.getElementById('res-diff'),
    resReimb: document.getElementById('res-reimb'),
    tripCount: document.getElementById('trip-count'),
    tripsList: document.getElementById('tripsList'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingText: document.getElementById('loadingText'),
    filterButtons: Array.from(document.querySelectorAll('.filter-btn'))
  };

  function bindEvents() {
    dom.submitBtn.addEventListener('click', submitTrip);
    dom.filterButtons.forEach(btn => {
      btn.addEventListener('click', () => filterTrips(btn.dataset.filter, btn));
    });
  }

  async function submitTrip() {
    const technicianName = dom.technicianName.value.trim();
    const technicianId = dom.technicianId.value.trim();
    const originInput = dom.originAddress;
    const destInput = dom.destinationAddress;
    const originAddress = originInput.value.trim();
    const destAddress = destInput.value.trim();
    const originPlaceId = originInput.dataset.placeId || '';
    const destinationPlaceId = destInput.dataset.placeId || '';
    const kmInformed = parseFloat(dom.kmInformed.value);
    const notes = dom.notes.value.trim();

    hideError();
    hideResult();

    if (!technicianName || !technicianId || !originAddress || !destAddress || !kmInformed) {
      showError('Preencha todos os campos obrigatórios.');
      return;
    }

    setLoading(true, 'Calculando rota via Google Routes API...');

    try {
      const res = await fetch(`${API}/api/trips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          technicianName,
          technicianId,
          originAddress,
          destinationAddress: destAddress,
          originPlaceId,
          destinationPlaceId,
          kmInformed,
          notes
        })
      });

      const data = await res.json();

      if (!res.ok) {
        showError(data.error || 'Erro ao processar a solicitação.');
        return;
      }

      showResult(data.trip);
      clearForm();
      loadTrips();
      loadStats();
    } catch (err) {
      showError('Erro de conexão. Verifique se o servidor está rodando.');
    } finally {
      setLoading(false);
    }
  }

  async function loadTrips(status = '') {
    try {
      const url = status ? `${API}/api/trips?status=${status}&limit=50` : `${API}/api/trips?limit=50`;
      const res = await fetch(url);
      const data = await res.json();
      allTrips = data.trips || [];
      renderTrips(allTrips);
      dom.tripCount.textContent = `${allTrips.length} registros`;
    } catch (err) {
      console.error('Erro ao carregar viagens:', err);
    }
  }

  function filterTrips(filter, btn) {
    dom.filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (filter === 'all') {
      loadTrips();
    } else {
      loadTrips(filter);
    }
  }

  function renderTrips(trips) {
    if (!trips.length) {
      dom.tripsList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🗺️</div><div>Nenhuma viagem encontrada</div></div>';
      return;
    }

    dom.tripsList.innerHTML = trips.map(t => {
      const diff = t.kmDifference;
      const diffClass = diff > 0 ? 'over' : 'ok';
      const diffSign = diff > 0 ? '+' : '';
      const date = new Date(t.createdAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });

      return `
        <div class="trip-item" title="${t.origin.address} → ${t.destination.address}">
          <div class="trip-status-dot ${t.status}"></div>
          <div class="trip-info">
            <div class="trip-name">${t.technicianName} <span style="color:var(--text-muted);font-size:11px">#${t.technicianId}</span></div>
            <div class="trip-route">${shortenAddr(t.origin.address)} → ${shortenAddr(t.destination.address)}</div>
            <div style="font-size:10px;color:var(--text-muted);margin-top:2px;font-family:var(--mono)">${date}</div>
          </div>
          <div class="trip-km">
            <div class="trip-km-value">${t.kmInformed} km</div>
            <div class="trip-km-diff ${diffClass}">${diffSign}${diff}%</div>
          </div>
          <div class="trip-badge ${t.status}">${t.status}</div>
        </div>
      `;
    }).join('');
  }

  async function loadStats() {
    try {
      const res = await fetch(`${API}/api/trips/stats`);
      const s = await res.json();
      document.getElementById('stat-total').textContent = s.total;
      document.getElementById('stat-approved').textContent = s.approved;
      document.getElementById('stat-audit').textContent = s.audit;
      document.getElementById('stat-reimb').textContent = `R$ ${parseFloat(s.totalReimbursement).toFixed(0)}`;
    } catch (e) {}
  }

  function showResult(trip) {
    const icons = { APROVADO: '✅', AUDITORIA: '⚠️', REJEITADO: '❌' };
    const labels = {
      APROVADO: 'Aprovado para reembolso',
      AUDITORIA: 'Enviado para auditoria',
      REJEITADO: 'Reembolso rejeitado'
    };

    dom.resultStatus.textContent = `${icons[trip.status]} ${labels[trip.status]}`;
    dom.resultStatus.className = `result-status ${trip.status}`;
    dom.resultCard.className = `result-card show ${trip.status}`;

    dom.resKmInformed.textContent = `${trip.kmInformed} km`;
    dom.resKmCalculated.textContent = `${trip.kmCalculated} km`;

    const diff = trip.kmDifference;
    dom.resDiff.textContent = `${diff > 0 ? '+' : ''}${diff}%`;
    dom.resDiff.className = `result-item-value ${diff > 0 ? 'diff-positive' : 'diff-negative'}`;

    dom.resReimb.textContent = `R$ ${trip.reimbursementValue.toFixed(2)}`;
  }

  function hideResult() {
    dom.resultCard.className = 'result-card';
  }

  function showError(msg) {
    dom.errorMsg.textContent = '⚠️ ' + msg;
    dom.errorMsg.classList.add('show');
  }

  function hideError() {
    dom.errorMsg.classList.remove('show');
  }

  function setLoading(on, text = '') {
    if (on) {
      dom.loadingOverlay.classList.add('show');
      dom.loadingText.textContent = text;
      dom.submitBtn.disabled = true;
    } else {
      dom.loadingOverlay.classList.remove('show');
      dom.submitBtn.disabled = false;
    }
  }

  function clearForm() {
    [
      dom.technicianName,
      dom.technicianId,
      dom.originAddress,
      dom.destinationAddress,
      dom.kmInformed,
      dom.notes
    ].forEach(el => { el.value = ''; });
    dom.originAddress.dataset.placeId = '';
    dom.destinationAddress.dataset.placeId = '';
  }

  function shortenAddr(addr) {
    if (!addr) return '—';
    const parts = addr.split(',');
    return parts.slice(0, 2).join(',').trim();
  }

  function initAutocomplete() {
    if (!window.google?.maps?.places) {
      console.warn('Google Maps Places não carregado.');
      return;
    }

    const options = {
      fields: ['place_id', 'formatted_address', 'name'],
      componentRestrictions: { country: 'br' },
      types: ['address']
    };

    const originAutocomplete = new google.maps.places.Autocomplete(dom.originAddress, options);
    const destinationAutocomplete = new google.maps.places.Autocomplete(dom.destinationAddress, options);

    originAutocomplete.addListener('place_changed', () => {
      const place = originAutocomplete.getPlace();
      if (place?.place_id) {
        dom.originAddress.dataset.placeId = place.place_id;
      }
      if (place?.formatted_address) {
        dom.originAddress.value = place.formatted_address;
      }
    });

    destinationAutocomplete.addListener('place_changed', () => {
      const place = destinationAutocomplete.getPlace();
      if (place?.place_id) {
        dom.destinationAddress.dataset.placeId = place.place_id;
      }
      if (place?.formatted_address) {
        dom.destinationAddress.value = place.formatted_address;
      }
    });

    dom.originAddress.addEventListener('input', () => {
      dom.originAddress.dataset.placeId = '';
    });

    dom.destinationAddress.addEventListener('input', () => {
      dom.destinationAddress.dataset.placeId = '';
    });
  }

  async function loadGoogleMaps() {
    try {
      const res = await fetch(`${API}/api/config`);
      const config = await res.json();
      const apiKey = config?.googleMapsBrowserKey;
      if (!apiKey) return;

      if (window.google?.maps?.places) {
        initAutocomplete();
        return;
      }

      window.initAutocomplete = initAutocomplete;
      const script = document.createElement('script');
      script.async = true;
      script.defer = true;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&loading=async&libraries=places&callback=initAutocomplete`;
      document.head.appendChild(script);
    } catch (err) {
      console.warn('Não foi possível carregar o Google Maps.', err);
    }
  }

  bindEvents();
  loadTrips();
  loadStats();
  loadGoogleMaps();
})();

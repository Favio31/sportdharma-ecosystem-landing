import { calculateRouteMetrics, renderComparisonTable, renderComparisonChart } from '../scripts/route-comparison.js';

/**
 * route-disclosures.js
 * Flyout de rutas con posicionamiento JS + cierre manual (popover=manual)
 * Feature 9: Comparar rutas
 */

const km = (d) => (d == null ? '' : ` · ${d} km`);
const selectedRoutes = new Map();

export function initRouteDisclosures(popover, deps) {
  const flyouts = [];

  const closeAll = () => {
    flyouts.forEach(f => { try { f.el.hidePopover(); } catch (e) {} });
  };

  document.addEventListener('click', (e) => {
    const insideFlyout = flyouts.some(f => f.el.contains(e.target) || f.trigger.contains(e.target));
    if (!insideFlyout) closeAll();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  const openFlyout = (el, trigger) => {
    closeAll();
    try { el.showPopover(); } catch (e) {}
    const r = trigger.getBoundingClientRect();
    el.style.position = 'fixed';
    el.style.top = `${r.top}px`;
    el.style.left = `${r.right + 4}px`;
    el.style.zIndex = '9999';
  };

  // ===== FLYOUT: Rutas Disponibles =====
  const flyoutFixed = document.getElementById('flyout-rutas-disp');
  const fixedList = document.getElementById('flyout-rutas-disp-list');
  const fixedStatus = document.getElementById('flyout-rutas-disp-status');
  const btnVerTodasFixed = document.getElementById('btn-ver-todas-rutas');
  const triggerFixed = document.getElementById('trigger-rutas-disp');

  if (flyoutFixed && fixedList && fixedStatus && btnVerTodasFixed && triggerFixed && deps.routeData) {
    flyouts.push({ el: flyoutFixed, trigger: triggerFixed });

    const renderFixedRoutes = () => {
      try {
        const features = deps.routeData.features || [];
        fixedList.innerHTML = '';
        const top5 = features.slice(0, 5);
        if (features.length === 0) {
          fixedStatus.textContent = 'Sin rutas disponibles.';
          btnVerTodasFixed.hidden = true;
          return;
        }
        fixedStatus.textContent = '';
        btnVerTodasFixed.hidden = features.length <= 5;
        top5.forEach((feature) => {
          const p = feature.properties;
          const li = document.createElement('li');
          li.className = 'p-2 rounded bg-emerald-950/40 border border-emerald-400/20 hover:bg-emerald-900/40 cursor-pointer transition-colors';
          li.innerHTML = `<div class="font-mono text-emerald-300 text-[11px] font-bold">${p.name || 'Sin nombre'}</div><div class="text-emerald-100/70 text-[9px]">${p.distance_km || '?'} km · ${p.difficulty || '?'} · ${p.surface || '?'}</div>`;
          li.addEventListener('click', () => {
            try {
              const bounds = L.geoJSON(feature).getBounds();
              deps.map.fitBounds(bounds, { padding: [50, 50] });
              const coordsWithEle = feature.geometry.coordinates.map(c => ({ lat: c[1], lng: c[0], ele: c[2] || 0 }));
              deps.drawHotline(coordsWithEle, false);
              deps.updateElevationChart(coordsWithEle);
              closeAll();
            } catch (err) { console.error('[flyout] ruta fija:', err); }
          });
          fixedList.appendChild(li);
        });
      } catch (err) {
        console.error('[flyout] render rutas fijas:', err);
        fixedStatus.textContent = 'No se pudieron cargar las rutas.';
      }
    };

    triggerFixed.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = flyoutFixed.matches(':popover-open');
      if (isOpen) { closeAll(); return; }
      renderFixedRoutes();
      openFlyout(flyoutFixed, triggerFixed);
    });

    btnVerTodasFixed.addEventListener('click', () => {
      try { closeAll(); deps.openFixedDrawer(); } catch (err) { console.error('[flyout] drawer:', err); }
    });
  }

  // ===== FLYOUT: Mis rutas =====
  const flyoutSaved = document.getElementById('flyout-mis-rutas');
  const savedList = document.getElementById('flyout-mis-rutas-list');
  const savedStatus = document.getElementById('flyout-mis-rutas-status');
  const btnVerTodasSaved = document.getElementById('btn-ver-todas-mis-rutas');
  const triggerSaved = document.getElementById('trigger-mis-rutas');

  if (flyoutSaved && savedList && savedStatus && btnVerTodasSaved && triggerSaved) {
    flyouts.push({ el: flyoutSaved, trigger: triggerSaved });

    const renderSavedRoutes = () => {
      try {
        const routes = deps.loadSavedRoutes();
        savedList.innerHTML = '';
        const top5 = routes.slice(0, 5);
        if (routes.length === 0) {
          savedStatus.textContent = 'Sin rutas guardadas.';
          btnVerTodasSaved.hidden = true;
          return;
        }
        savedStatus.textContent = '';
        btnVerTodasSaved.hidden = routes.length <= 5;
        top5.forEach((route) => {
          const fechaFmt = route.fecha ? new Date(route.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
          const li = document.createElement('li');
          li.className = 'p-2 rounded bg-emerald-950/40 border border-emerald-400/20 hover:bg-emerald-900/40 transition-colors';
          li.innerHTML = `<div class="font-mono text-emerald-300 text-[11px] font-bold">${route.nombre}</div><div class="text-emerald-100/70 text-[9px] mb-1">${fechaFmt} · ${route.distancia_km} km</div><button class="w-full px-2 py-1 rounded bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-400/20 text-emerald-300 font-mono text-[10px]">CARGAR</button>`;
          li.querySelector('button').addEventListener('click', (e) => {
            e.stopPropagation();
            try { deps.loadSavedRoute(route.id); closeAll(); } catch (err) { console.error('[flyout] ruta guardada:', err); }
          });
          savedList.appendChild(li);
        });
      } catch (err) {
        console.error('[flyout] render rutas guardadas:', err);
        savedStatus.textContent = 'No se pudieron cargar las rutas.';
      }
    };

    triggerSaved.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = flyoutSaved.matches(':popover-open');
      if (isOpen) { closeAll(); return; }
      renderSavedRoutes();
      openFlyout(flyoutSaved, triggerSaved);
    });

    btnVerTodasSaved.addEventListener('click', () => {
      try { closeAll(); deps.openSavedRoutesDrawer(); } catch (err) { console.error('[flyout] drawer guardadas:', err); }
    });
  }

  // ===== FLYOUT: Comparar rutas (Feature 9) =====
  const flyoutComparar = document.getElementById('flyout-comparar');
  const compararList = document.getElementById('flyout-comparar-list');
  const compararStatus = document.getElementById('flyout-comparar-status');
  const btnCompararAhora = document.getElementById('btn-comparar-ahora');
  const triggerComparar = document.getElementById('trigger-comparar-rutas');

  if (flyoutComparar && compararList && compararStatus && btnCompararAhora && triggerComparar) {
    flyouts.push({ el: flyoutComparar, trigger: triggerComparar });

    const renderCompararRoutes = () => {
      try {
        const routes = deps.loadSavedRoutes();
        compararList.innerHTML = '';
        if (routes.length === 0) {
          compararStatus.textContent = 'Sin rutas guardadas.';
          btnCompararAhora.classList.add('hidden');
          return;
        }
        compararStatus.textContent = 'Seleccioná 2-3 rutas para comparar';
        btnCompararAhora.classList.add('hidden');
        selectedRoutes.clear();

        routes.forEach((route) => {
          const li = document.createElement('li');
          li.className = 'p-2 rounded bg-emerald-950/40 border border-emerald-400/20 hover:bg-emerald-900/40 transition-colors';
          li.innerHTML = `<div class="flex items-start gap-2"><input type="checkbox" data-route-id="${route.id}" class="mt-1 accent-emerald-400 comparar-cb"><div class="flex-1"><div class="font-mono text-emerald-300 text-[11px] font-bold">${route.nombre}</div><div class="text-emerald-100/70 text-[9px]">${route.distancia_km} km</div></div></div>`;
          const chk = li.querySelector('.comparar-cb');
          chk.addEventListener('change', () => {
            if (chk.checked) {
              if (selectedRoutes.size >= 3) { chk.checked = false; alert('Máximo 3 rutas'); return; }
              selectedRoutes.set(route.id, route);
            } else { selectedRoutes.delete(route.id); }
            btnCompararAhora.classList.toggle('hidden', selectedRoutes.size < 2);
          });
          compararList.appendChild(li);
        });
      } catch (err) { console.error('[Comparar] Error:', err); }
    };

    triggerComparar.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = flyoutComparar.matches(':popover-open');
      if (isOpen) { closeAll(); return; }
      renderCompararRoutes();
      openFlyout(flyoutComparar, triggerComparar);
    });

    btnCompararAhora.addEventListener('click', async () => {
      const routes = Array.from(selectedRoutes.values());
      if (routes.length < 2) return;
      closeAll();
      const loadingModal = document.getElementById('loading-comparison-modal');
      if (loadingModal) loadingModal.classList.remove('hidden');
      try {
        const metrics = await Promise.all(routes.map(route => calculateRouteMetrics(route)));
        if (loadingModal) loadingModal.classList.add('hidden');
        window.showComparisonModal(metrics);
      } catch (err) {
        if (loadingModal) loadingModal.classList.add('hidden');
        console.error('[Comparar] Error:', err);
      }
    });
  }
}
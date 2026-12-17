/**
 * route-disclosures.js
 * Flyout de rutas con posicionamiento JS + cierre manual (popover=manual)
 */

const km = (d) => (d == null ? '' : ` · ${d} km`);

export function initRouteDisclosures(popover, deps) {
  const flyouts = [];

  const closeAll = () => {
    flyouts.forEach(f => { try { f.el.hidePopover(); } catch (e) {} });
  };

  // Click afuera cierra todos los flyouts
  document.addEventListener('click', (e) => {
    const insideFlyout = flyouts.some(f => f.el.contains(e.target) || f.trigger.contains(e.target));
    if (!insideFlyout) closeAll();
  });

  // Escape cierra todos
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
      openFlyout(flyoutFixed, triggerFixed);
      renderFixedRoutes();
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
      openFlyout(flyoutSaved, triggerSaved);
      renderSavedRoutes();
    });

    btnVerTodasSaved.addEventListener('click', () => {
      try { closeAll(); deps.openSavedRoutesDrawer(); } catch (err) { console.error('[flyout] drawer guardadas:', err); }
    });
  }
}
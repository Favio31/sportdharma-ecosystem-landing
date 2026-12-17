/**
 * route-disclosures.js
 * Patrón Disclosure WAI-ARIA para popover de rutas.
 * Módulo aislado: todas las dependencias se inyectan, scope no contamina el IIFE.
 */

const km = (d) => (d == null ? '' : ` · ${d} km`);

export function initRouteDisclosures(popover, deps) {
  const config = {
    fixed: {
      load: async () =>
        (await deps.loadFixedRoutes()).map(r => r.name + km(r.distance)),
      openAll: deps.openFixedDrawer,
    },
    saved: {
      load: async () =>
        deps.loadSavedRoutes().map(r => r.nombre + km(r.distancia_km)),
      openAll: deps.openSavedDrawer,
    },
  };

  const refreshers = [];

  for (const key of ['fixed', 'saved']) {
    const root = popover.querySelector(`[data-disclosure="${key}"]`);
    const trigger = root?.querySelector('[data-trigger]');
    const panel = root?.querySelector('[data-panel]');
    const list = root?.querySelector('[data-list]');
    const status = root?.querySelector('[data-status]');
    const all = root?.querySelector('[data-all]');

    if (!trigger || !panel || !list || !status || !all) {
      console.warn(`[rutas] markup incompleto: ${key}`);
      continue;
    }

    let request = 0;

    const render = async () => {
      const current = ++request;
      try {
        status.textContent = 'Cargando…';
        list.replaceChildren();
        const labels = await config[key].load();
        if (current !== request) return;

        list.replaceChildren(
          ...labels.slice(0, 5).map(label => {
            const li = document.createElement('li');
            li.textContent = label;
            return li;
          }),
        );
        status.textContent = labels.length ? '' : 'Sin rutas todavía.';
        all.hidden = labels.length === 0;
      } catch (err) {
        console.error(`[rutas] error al cargar ${key}`, err);
        if (current === request) status.textContent = 'No se pudieron cargar las rutas.';
      }
    };

    trigger.addEventListener('click', () => {
      try {
        const open = trigger.getAttribute('aria-expanded') !== 'true';
        trigger.setAttribute('aria-expanded', String(open));
        panel.hidden = !open;
        if (open) void render();
      } catch (err) {
        console.error(`[rutas] error al expandir ${key}`, err);
      }
    });

    all.addEventListener('click', (event) => {
      try {
        event.stopPropagation();
        popover.hidePopover();
        config[key].openAll();
      } catch (err) {
        console.error(`[rutas] error al abrir drawer ${key}`, err);
      }
    });

    refreshers.push(() => {
      if (!panel.hidden) void render();
    });
  }

  popover.addEventListener('toggle', (event) => {
    if (event.newState === 'open') {
      refreshers.forEach(refresh => refresh());
    }
  });
}
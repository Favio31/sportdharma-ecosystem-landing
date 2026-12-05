import { c as createAstro, a as createComponent, b as renderTemplate, r as renderComponent, f as renderSlot, g as renderHead, d as addAttribute, m as maybeRenderHead, e as renderScript } from '../../chunks/astro/server_D-nnEo64.mjs';
import 'piccolore';
import { g as getLangFromUrl, $ as $$SWRegister, a as $$LanguageSelector, u as useTranslations } from '../../chunks/SWRegister_BUTzS3-k.mjs';
/* empty css                                    */
import 'clsx';
/* empty css                                    */
export { renderers } from '../../renderers.mjs';

var __freeze = Object.freeze;
var __defProp = Object.defineProperty;
var __template = (cooked, raw) => __freeze(__defProp(cooked, "raw", { value: __freeze(cooked.slice()) }));
var _a;
const $$Astro$2 = createAstro("https://sportdharmaecosystem.com");
const $$VisorLayout = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$2, $$props, $$slots);
  Astro2.self = $$VisorLayout;
  const lang = getLangFromUrl(Astro2.url);
  const t = useTranslations(lang);
  const canonical = new URL(Astro2.url.pathname, Astro2.site ? Astro2.site.href : "https://sportdharmaecosystem.com");
  const props = Astro2.props;
  const title = props.title;
  const description = props.description || t("meta.description");
  return renderTemplate(_a || (_a = __template(["<html", '> <head><meta name="robots" content="index, follow"><link rel="icon" type="image/jpeg" href="/logo.jpg?v=2"><meta name="theme-color" content="#0f172a"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>', '</title><link rel="canonical"', '><meta name="description"', "><script>\n      (function () {\n        var theme = localStorage.getItem('theme') || 'system';\n        var dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);\n        document.documentElement.classList.toggle('dark', dark);\n      })();\n    <\/script>", '</head> <body class="bg-[#022c22] text-slate-100 flex flex-col h-screen overflow-hidden"> <div class="absolute top-2 right-2 z-50"> ', " </div> ", " ", " </body></html>"])), addAttribute(lang, "lang"), title, addAttribute(canonical.href, "href"), addAttribute(description, "content"), renderHead(), renderComponent($$result, "LanguageSelector", $$LanguageSelector, { "lang": lang }), renderSlot($$result, $$slots["default"]), renderComponent($$result, "SWRegister", $$SWRegister, {}));
}, "C:/Users/User/sportdharma-ecosystem-landing/src/layouts/VisorLayout.astro", void 0);

const $$Astro$1 = createAstro("https://sportdharmaecosystem.com");
const $$MapViewer = createComponent(async ($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro$1, $$props, $$slots);
  Astro2.self = $$MapViewer;
  const { lang, layer_osm = "OpenStreetMap", layer_cycle = "Ciclorutas", layer_hike = "Senderos", layer_cyclosm = "CyclOSM", filterLabels = "{}", exportLabels = "{}" } = Astro2.props;
  const labels = JSON.stringify({ osm: layer_osm, cycle: layer_cycle, hike: layer_hike, cyclosm: layer_cyclosm });
  const fl = JSON.parse(filterLabels);
  const ex = JSON.parse(exportLabels);
  const btn = "filter-btn px-2 py-1 rounded bg-emerald-950/40 border border-emerald-400/20 text-emerald-300 font-mono text-xs hover:bg-emerald-400 hover:text-[#022c22] transition-colors";
  const btnActive = "filter-btn px-2 py-1 rounded bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 font-mono text-xs hover:bg-emerald-400 hover:text-[#022c22] transition-colors";
  const inputCls = "w-full px-3 py-2 rounded bg-emerald-950/60 border border-emerald-400/30 text-emerald-200 font-mono text-xs mb-1 placeholder:text-emerald-400/40 focus:outline-none focus:border-emerald-400";
  return renderTemplate`${maybeRenderHead()}<div data-sde-visor${addAttribute(labels, "data-labels")}${addAttribute(filterLabels, "data-filters")}${addAttribute(exportLabels, "data-export")} class="relative w-full h-full" data-astro-cid-do5z6ou5> <aside id="side-panel" class="absolute left-0 top-0 bottom-0 w-80 bg-[#022c22]/95 backdrop-blur-md border-r border-emerald-400/30 z-20 flex flex-col overflow-y-auto transition-transform duration-300" data-astro-cid-do5z6ou5> <div class="p-3 border-b border-emerald-400/30" data-astro-cid-do5z6ou5> <button id="toggle-mode" class="w-full px-3 py-2 rounded bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 font-mono text-xs uppercase tracking-wider hover:bg-emerald-400 hover:text-[#022c22] transition-colors mb-2" data-astro-cid-do5z6ou5>Modo Explorar</button> <div id="explore-panel" class="hidden" data-astro-cid-do5z6ou5> <div class="mb-2" data-astro-cid-do5z6ou5> <label class="font-mono text-emerald-400 text-[10px] uppercase tracking-wider block mb-1" data-astro-cid-do5z6ou5>${fl.difficulty}</label> <div class="flex flex-wrap gap-1" data-astro-cid-do5z6ou5> <button data-filter="difficulty" data-value="all"${addAttribute(btnActive, "class")} data-astro-cid-do5z6ou5>${fl.all}</button> <button data-filter="difficulty" data-value="easy"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.easy}</button> <button data-filter="difficulty" data-value="medium"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.medium}</button> <button data-filter="difficulty" data-value="hard"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.hard}</button> </div> </div> <div class="mb-2" data-astro-cid-do5z6ou5> <label class="font-mono text-emerald-400 text-[10px] uppercase tracking-wider block mb-1" data-astro-cid-do5z6ou5>${fl.surface}</label> <div class="flex flex-wrap gap-1" data-astro-cid-do5z6ou5> <button data-filter="surface" data-value="all"${addAttribute(btnActive, "class")} data-astro-cid-do5z6ou5>${fl.all}</button> <button data-filter="surface" data-value="paved"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.paved}</button> <button data-filter="surface" data-value="unpaved"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.unpaved}</button> <button data-filter="surface" data-value="mixed"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.mixed}</button> </div> </div> <div class="mb-2" data-astro-cid-do5z6ou5> <label class="font-mono text-emerald-400 text-[10px] uppercase tracking-wider block mb-1" data-astro-cid-do5z6ou5>${fl.distance}</label> <div class="flex flex-wrap gap-1" data-astro-cid-do5z6ou5> <button data-filter="distance" data-value="all"${addAttribute(btnActive, "class")} data-astro-cid-do5z6ou5>${fl.all}</button> <button data-filter="distance" data-value="short"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.short}</button> <button data-filter="distance" data-value="medium"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.medium_dist}</button> <button data-filter="distance" data-value="long"${addAttribute(btn, "class")} data-astro-cid-do5z6ou5>${fl.long}</button> </div> </div> <button id="clear-filters" class="w-full px-3 py-1.5 rounded bg-emerald-400/10 border border-emerald-400/30 text-emerald-300 font-mono text-xs uppercase tracking-wider hover:bg-emerald-400 hover:text-[#022c22] transition-colors" data-astro-cid-do5z6ou5>${fl.clear}</button> </div> <div id="planning-panel" data-astro-cid-do5z6ou5> <div class="flex gap-1 mb-2" data-astro-cid-do5z6ou5> <button type="button" data-mode="car" class="mode-btn flex-1 p-1.5 rounded bg-emerald-950/40 border border-emerald-400/20 text-emerald-400 hover:text-emerald-300 transition-colors" title="Coche" data-astro-cid-do5z6ou5> <svg class="w-5 h-5 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-astro-cid-do5z6ou5><path stroke="none" d="M0 0h24v24H0z" fill="none" data-astro-cid-do5z6ou5></path><path d="M5 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" data-astro-cid-do5z6ou5></path><path d="M15 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" data-astro-cid-do5z6ou5></path><path d="M5 17h-2v-6l2 -5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0h-6m-6 -6h15m-6 0v-5" data-astro-cid-do5z6ou5></path></svg> </button> <button type="button" data-mode="foot" class="mode-btn flex-1 p-1.5 rounded bg-emerald-950/40 border border-emerald-400/20 text-emerald-400 hover:text-emerald-300 transition-colors" title="A pie" data-astro-cid-do5z6ou5> <svg class="w-5 h-5 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-astro-cid-do5z6ou5><path stroke="none" d="M0 0h24v24H0z" fill="none" data-astro-cid-do5z6ou5></path><path d="M11 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" data-astro-cid-do5z6ou5></path><path d="M7 21l3 -4" data-astro-cid-do5z6ou5></path><path d="M16 21l-2 -4l-3 -3l1 -6" data-astro-cid-do5z6ou5></path><path d="M6 12l2 -3l4 -1l3 3l3 1" data-astro-cid-do5z6ou5></path></svg> </button> <button type="button" data-mode="bike" class="mode-btn flex-1 p-1.5 rounded bg-emerald-400/20 border border-emerald-400/40 text-emerald-400 ring-2 ring-emerald-400 hover:text-emerald-300 transition-colors" title="Bicicleta" data-astro-cid-do5z6ou5> <svg class="w-5 h-5 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-astro-cid-do5z6ou5><path stroke="none" d="M0 0h24v24H0z" fill="none" data-astro-cid-do5z6ou5></path><path d="M2 18a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" data-astro-cid-do5z6ou5></path><path d="M16 18a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" data-astro-cid-do5z6ou5></path><path d="M12 19v-4l-3 -3l5 -4l2 3h3" data-astro-cid-do5z6ou5></path><path d="M13.007 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" data-astro-cid-do5z6ou5></path></svg> </button> </div> <label class="font-mono text-emerald-400 text-[10px] uppercase tracking-wider block mb-0.5" data-astro-cid-do5z6ou5>Desde</label> <input id="from-input" type="text"${addAttribute(inputCls, "class")} placeholder="Escribe y pulsa Enter" autocomplete="off" data-astro-cid-do5z6ou5> <div id="from-suggest" class="hidden mb-1 rounded border border-emerald-400/30 bg-[#022c22] max-h-24 overflow-y-auto" data-astro-cid-do5z6ou5></div> <label class="font-mono text-emerald-400 text-[10px] uppercase tracking-wider block mb-0.5" data-astro-cid-do5z6ou5>Hasta</label> <input id="to-input" type="text"${addAttribute(inputCls, "class")} placeholder="Escribe y pulsa Enter" autocomplete="off" data-astro-cid-do5z6ou5> <div id="to-suggest" class="hidden mb-1 rounded border border-emerald-400/30 bg-[#022c22] max-h-24 overflow-y-auto" data-astro-cid-do5z6ou5></div> <div id="points-status" class="font-mono text-emerald-400/70 text-[10px] mb-1" data-astro-cid-do5z6ou5>Origen: — | Destino: —</div> <button id="calc-route" class="w-full px-3 py-1.5 rounded bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 font-mono text-xs uppercase tracking-wider hover:bg-emerald-400 hover:text-[#022c22] transition-colors mb-1" data-astro-cid-do5z6ou5>Calcular Ruta</button> <div id="route-stats" class="font-mono text-emerald-300 text-xs mb-1 p-1.5 bg-emerald-950/40 rounded border border-emerald-400/20" data-astro-cid-do5z6ou5>Distancia: 0 km | Ascenso: 0 m</div> <button id="clear-route" class="w-full px-3 py-1.5 rounded bg-red-400/10 border border-red-400/30 text-red-300 font-mono text-xs uppercase tracking-wider hover:bg-red-400 hover:text-[#022c22] transition-colors mb-1" data-astro-cid-do5z6ou5>Limpiar Ruta</button> <div class="h-20 mt-1 border border-emerald-400/20 rounded" data-astro-cid-do5z6ou5><canvas id="elevation-chart" data-astro-cid-do5z6ou5></canvas></div> </div> </div> <div class="p-3 border-b border-emerald-400/30 shrink-0" data-astro-cid-do5z6ou5> <button id="export-gpx" class="w-full px-3 py-1.5 rounded bg-emerald-400/20 border border-emerald-400/40 text-emerald-300 font-mono text-xs uppercase tracking-wider hover:bg-emerald-400 hover:text-[#022c22] transition-colors mb-1" data-astro-cid-do5z6ou5> <svg class="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" data-astro-cid-do5z6ou5><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" data-astro-cid-do5z6ou5></path></svg> ${ex.export} </button> <button id="share-gpx" class="w-full px-3 py-1.5 rounded bg-emerald-950/40 border border-emerald-400/20 text-emerald-300 font-mono text-xs uppercase tracking-wider hover:bg-emerald-400 hover:text-[#022c22] transition-colors" data-astro-cid-do5z6ou5> <svg class="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" data-astro-cid-do5z6ou5><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" data-astro-cid-do5z6ou5></path></svg> ${ex.share} </button> </div> <div id="route-list-panel" class="p-3 flex-1 overflow-y-auto" data-astro-cid-do5z6ou5> <button id="toggle-routes" class="w-full flex items-center justify-between px-2 py-1.5 rounded bg-emerald-950/40 border border-emerald-400/20 hover:bg-emerald-900/40 hover:border-emerald-400/40 transition-colors mb-2" data-astro-cid-do5z6ou5> <span id="routes-title" class="font-mono text-emerald-300 text-xs uppercase tracking-wider" data-astro-cid-do5z6ou5>${fl.list_title}</span> <span class="flex items-center gap-2" data-astro-cid-do5z6ou5> <span id="routes-count-badge" class="font-mono text-emerald-400/70 text-[10px]" data-astro-cid-do5z6ou5>(0)</span> <svg id="routes-chevron" class="w-3 h-3 text-emerald-400 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" data-astro-cid-do5z6ou5><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" data-astro-cid-do5z6ou5></path></svg> </span> </button> <div id="routes-content" class="overflow-hidden transition-all duration-300" data-astro-cid-do5z6ou5> <div id="route-list" class="space-y-1" data-astro-cid-do5z6ou5></div> <p id="route-count" class="font-mono text-emerald-400/60 text-[10px] mt-2" data-astro-cid-do5z6ou5></p> </div> </div> </aside> <button id="hide-panel" class="absolute left-80 top-1/2 -translate-y-1/2 z-30 w-6 h-10 rounded-r-md bg-[#022c22]/95 border border-l-0 border-emerald-400/30 text-emerald-400 hover:bg-emerald-400 hover:text-[#022c22] transition-colors flex items-center justify-center shadow-lg" title="Ocultar panel" data-astro-cid-do5z6ou5> <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-astro-cid-do5z6ou5><path d="M15 18l-6-6 6-6" data-astro-cid-do5z6ou5></path></svg> </button> <div id="map" class="flex-1 h-[55vh] md:h-full w-full relative z-0" data-astro-cid-do5z6ou5></div> </div> ${renderScript($$result, "C:/Users/User/sportdharma-ecosystem-landing/src/components/MapViewer.astro?astro&type=script&index=0&lang.ts")} `;
}, "C:/Users/User/sportdharma-ecosystem-landing/src/components/MapViewer.astro", void 0);

const $$Astro = createAstro("https://sportdharmaecosystem.com");
function getStaticPaths() {
  return [
    { params: { lang: "es" } },
    { params: { lang: "en" } },
    { params: { lang: "fr" } },
    { params: { lang: "pt" } },
    { params: { lang: "de" } },
    { params: { lang: "it" } }
  ];
}
const $$Index = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$Index;
  const { lang } = Astro2.params;
  const t = useTranslations(lang);
  const f = t("home.visor.filters");
  const e = t("home.visor.export");
  const filterLabels = JSON.stringify({
    difficulty: f.difficulty,
    surface: f.surface,
    distance: f.distance,
    all: f.all,
    easy: f.easy,
    medium: f.medium,
    hard: f.hard,
    paved: f.paved,
    unpaved: f.unpaved,
    mixed: f.mixed,
    short: f.short,
    medium_dist: f.medium_dist,
    long: f.long,
    clear: f.clear,
    list_title: f.list_title,
    showing: f.showing,
    routes: f.routes
  });
  const exportLabels = JSON.stringify({
    "export": e["export"],
    export_desc: e.export_desc,
    share: e.share,
    share_desc: e.share_desc,
    success: e.success,
    error: e.error
  });
  return renderTemplate`${renderComponent($$result, "VisorLayout", $$VisorLayout, { "lang": lang, "title": t("home.visor.page_title") }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<div class="relative w-full h-screen"> ${renderComponent($$result2, "MapViewer", $$MapViewer, { "lang": lang, "layer_osm": t("home.visor.layer_osm"), "layer_cycle": t("home.visor.layer_cycle"), "layer_hike": t("home.visor.layer_hike"), "layer_cyclosm": t("home.visor.layer_cyclosm"), "filterLabels": filterLabels, "exportLabels": exportLabels })} </div> ` })}`;
}, "C:/Users/User/sportdharma-ecosystem-landing/src/pages/[lang]/visor/index.astro", void 0);

const $$file = "C:/Users/User/sportdharma-ecosystem-landing/src/pages/[lang]/visor/index.astro";
const $$url = "/[lang]/visor";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  default: $$Index,
  file: $$file,
  getStaticPaths,
  url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };

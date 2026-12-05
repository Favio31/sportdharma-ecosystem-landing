import { c as createAstro, a as createComponent, r as renderComponent, b as renderTemplate, m as maybeRenderHead } from '../../chunks/astro/server_D-nnEo64.mjs';
import 'piccolore';
import { $ as $$Layout } from '../../chunks/Layout_C9upHNv7.mjs';
import { u as useTranslations } from '../../chunks/SWRegister_BUTzS3-k.mjs';
export { renderers } from '../../renderers.mjs';

const $$Astro = createAstro("https://sportdharmaecosystem.com");
async function getStaticPaths() {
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
  return renderTemplate`${renderComponent($$result, "Layout", $$Layout, { "title": t("contacto.page_title") }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<section class="py-20 px-6 bg-surface"> <div class="max-w-4xl mx-auto"> <div class="text-center mb-12"> <div class="text-6xl mb-6">✉️</div> <h1 class="text-4xl md:text-5xl font-bold text-ink mb-4">${t("contacto.title")}</h1> <p class="text-xl text-ink-soft">${t("contacto.subtitle")}</p> </div> <div class="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12"> <div class="p-8 rounded-2xl border border-black/5 dark:border-white/5 bg-surface-alt text-center"> <div class="text-4xl mb-4">📧</div> <h3 class="text-xl font-bold text-ink mb-2">${t("contacto.c1_title")}</h3> <p class="text-ink-soft mb-4">${t("contacto.c1_desc")}</p> <a href="mailto:favio@sportdharmaecosystem.com" class="text-[#E8530E] font-semibold hover:underline break-all">
favio@sportdharmaecosystem.com
</a> </div> <div class="p-8 rounded-2xl border border-black/5 dark:border-white/5 bg-surface-alt text-center"> <div class="text-4xl mb-4">📍</div> <h3 class="text-xl font-bold text-ink mb-2">${t("contacto.c2_title")}</h3> <p class="text-ink-soft mb-4">${t("contacto.c2_desc")}</p> <p class="text-[#E8530E] font-semibold">Luang Prabang, Laos 🇱🇦</p> </div> </div> <div class="p-8 rounded-2xl border-2 border-[#E8530E]/30 bg-surface-alt"> <h3 class="text-2xl font-bold text-ink mb-4 text-center">${t("contacto.c3_title")}</h3> <div class="grid grid-cols-1 md:grid-cols-3 gap-4"> <a href="mailto:favio@sportdharmaecosystem.com?subject=Colaboración" class="p-4 rounded-lg border border-black/5 dark:border-white/5 hover:border-[#E8530E] transition-all text-center"> <div class="font-semibold text-ink">${t("contacto.c3_opt1")}</div> <div class="text-sm text-ink-soft mt-1">${t("contacto.c3_opt1_desc")}</div> </a> <a href="mailto:favio@sportdharmaecosystem.com?subject=Grant" class="p-4 rounded-lg border border-black/5 dark:border-white/5 hover:border-[#E8530E] transition-all text-center"> <div class="font-semibold text-ink">${t("contacto.c3_opt2")}</div> <div class="text-sm text-ink-soft mt-1">${t("contacto.c3_opt2_desc")}</div> </a> <a href="mailto:favio@sportdharmaecosystem.com?subject=Prensa" class="p-4 rounded-lg border border-black/5 dark:border-white/5 hover:border-[#E8530E] transition-all text-center"> <div class="font-semibold text-ink">${t("contacto.c3_opt3")}</div> <div class="text-sm text-ink-soft mt-1">${t("contacto.c3_opt3_desc")}</div> </a> </div> </div> </div> </section> ` })}`;
}, "C:/Users/User/sportdharma-ecosystem-landing/src/pages/[lang]/contacto/index.astro", void 0);

const $$file = "C:/Users/User/sportdharma-ecosystem-landing/src/pages/[lang]/contacto/index.astro";
const $$url = "/[lang]/contacto";

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  default: $$Index,
  file: $$file,
  getStaticPaths,
  url: $$url
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };

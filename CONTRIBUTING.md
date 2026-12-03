# Guía de Contribución Comunitaria

Bienvenido al ecosistema SportDharma. Este documento establece el flujo para integrar rutas, artículos y traducciones manteniendo la arquitectura MASF v4.3 y el estándar de OPEX Mínimo.

## Flujo MASF (Human-in-the-Loop)
1. **Descubrimiento**: Identificas rutas o contenido relevante en tu territorio.
2. **Curación**: Creas el archivo Markdown o GeoJSON siguiendo las plantillas.
3. **Publicación**: Astro genera el HTML estático automáticamente.
4. **Distribución**: La PWA actualiza el caché y los usuarios acceden offline.

## Proponer Rutas (GeoJSON)
- Guarda el archivo en \public/data/routes/\.
- Nomenclatura: \[region]-[id].geojson\ (ej. \la-lp-001.geojson\).
- Propiedades requeridas: \
ame\, \distance_km\, \scent_m\, \difficulty\ (easy/medium/hard), \surface\ (paved/unpaved/mixed).

## Curar Artículos (Markdown)
- Guarda el archivo en \src/content/articulos/\.
- Frontmatter requerido: \	itle\, \date\, \uthor\, \source\, \	ransparency_note\.

## Traducciones (i18n)
- Edita los archivos en \src/i18n/\.
- Mantén las claves JSON idénticas en todos los idiomas (es, en, fr, pt, de, it).
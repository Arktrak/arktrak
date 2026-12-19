// Interface languages. The English text is the key; locales/<code>.json holds the translations.
// Loaded by the window, the main process and the MCP server.
(function (api) {
  if (typeof module === 'object' && module.exports) module.exports = api; else window.ARK_I18N = api;
})({
  LANGS: {
    en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', it: 'Italiano', pl: 'Polski', tr: 'Türkçe',
    ru: 'Русский', ar: 'العربية', hi: 'हिन्दी', id: 'Bahasa Indonesia', vi: 'Tiếng Việt', zh: '简体中文', ja: '日本語', ko: '한국어'
  },
  RTL: ['ar'],
  // _('{n} open', { n: 3 }); a text without a translation stays English.
  make: (dict) => (s, v) => { const x = (dict && dict[s]) || s; return v ? x.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)) : x; },
  // Marks a text that is translated later, when it is shown.
  K: (s) => s,
  // For comparing titles: ignores case and accents, in any language.
  fold: (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').trim()
});

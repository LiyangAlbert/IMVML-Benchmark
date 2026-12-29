(() => {
  let lang, theme;
  try {
    lang = localStorage.getItem("imv-lang");
    theme = localStorage.getItem("imv-theme");
  } catch {}
  const root = document.documentElement;
  root.lang = lang || (navigator.language.toLowerCase().startsWith("zh") ? "zh-CN" : "en");
  root.dataset.theme = theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
})();

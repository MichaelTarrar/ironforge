export const themeStorageKey = "ironforge_theme";

/** Runs before the first paint so the page never flashes. Black is the default look; a saved choice wins. */
export const themeScript = `(function(){var t;try{t=localStorage.getItem("${themeStorageKey}")}catch(e){}document.documentElement.dataset.theme=t==="light"?"light":"dark"})()`;

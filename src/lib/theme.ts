export const themeStorageKey = "ironforge_theme";

/** Runs before the first paint, so a dark page never flashes white. Without a saved choice it follows the device. */
export const themeScript = `(function(){var t;try{t=localStorage.getItem("${themeStorageKey}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

export const INTRO_SEEN = "v2v.intro";
export const INTRO_REPLAY = "v2v:replay-intro";

/**
 * Runs before the first paint, so the page never flashes ahead of the intro.
 * Plays once per visit. Skipped for shared searches and for reduced motion.
 */
export const INTRO_SCRIPT = `(function(){var on=false;try{on=!location.search&&!sessionStorage.getItem("${INTRO_SEEN}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}document.documentElement.dataset.intro=on?"on":"off"})()`;

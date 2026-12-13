/**
 * Koppeling tussen presets en de carrousels (Periode, Ondergrond): een preset kiezen,
 * Reset of Ongedaan maken zet beide carrousels op uit, zonder iets terug te zetten.
 * Staat los van beide stores, zodat ze elkaar niet in een kring importeren.
 */
let reset: (() => void) | null = null
export function registerCarouselReset(fn: () => void) { reset = fn }
export function runCarouselReset() { reset?.() }

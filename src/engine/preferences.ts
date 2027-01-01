export const defaults = {
  combat: 80, music: 65, ambience: 45, ui: 70,
  shake: 65, flashes: true, detail: true, stop: true, filter: 0, physicalWASD: true
};
export type Preferences = typeof defaults;
const key = 'embers:preferences:3';

function readPreferences(): Preferences {
  const prefs = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    for (const k of Object.keys(defaults) as (keyof Preferences)[]) {
      const v = saved[k];
      if (typeof defaults[k] === 'boolean' && typeof v === 'boolean') Object.assign(prefs, { [k]: v });
      if (typeof defaults[k] === 'number' && Number.isFinite(v)) {
        Object.assign(prefs, { [k]: Math.round(Math.min(k === 'filter' ? 2 : 100, Math.max(0, v))) });
      }
    }
  } catch { /* Browser storage can be disabled. */ }
  return prefs;
}

// The frame loop and audio engine read the same live options as the React controls.
export const preferences = readPreferences();
export function updatePreferences(change: Partial<Preferences>) {
  Object.assign(preferences, change);
  try { localStorage.setItem(key, JSON.stringify(preferences)); } catch { /* Session only. */ }
}

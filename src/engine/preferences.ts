export const defaults = {
  combat: 80, music: 65, ambience: 45, ui: 70,
  fps:60, quality:2, adaptive:true, meter:false, resolution:0, gpu:true,
  shake: 65, flashes: true, detail: true, stop: true, filter: 0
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
        if(k==='fps'&&![30,60,90,120,144].includes(v))continue;
        if(k==='resolution'&&![0,960,1280,1600,1920,2560].includes(v))continue;
        const max=k==='quality'?3:k==='filter'?2:k==='fps'?144:k==='resolution'?2560:100;
        Object.assign(prefs, { [k]: Math.round(Math.min(max, Math.max(0,v))) });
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

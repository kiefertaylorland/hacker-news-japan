/* Kiefer Land Design System: Materia controls.
   An SFX toggle, a Music toggle and a window-colour drop-down, after the materia-ui playground
   (https://materia-ui.com, MIT, by Bruce Blay). Plain ES module, no dependencies, no network calls.

   Load it as <script type="module" src="/path/materia-controls.js"></script> and put an empty
   <div data-kl-controls></div> where the controls should appear (usually in the header nav).
   Without a mount point the saved window colour is still applied, but no controls are drawn.

   Every sound and the music loop are synthesised here with Web Audio oscillators. There are no
   audio files: materia-ui's recordings are not licensed for reuse, so none of them are copied.
   Nothing plays until the visitor turns it on, and audio only starts after a click or key press.

   The choice is saved in a cookie scoped to .kieferland.dev, so it follows the visitor across the
   subdomains, or in localStorage on any other host. It holds three values and nothing else. */

export const PRESETS = [
  { id: "blue", label: "Blue", tl: "#0000b0", tr: "#000080", bl: "#000050", br: "#000020" },
  { id: "green", label: "Green", tl: "#007458", tr: "#005442", bl: "#003428", br: "#001812" },
  { id: "crimson", label: "Crimson", tl: "#941628", tr: "#6e1020", bl: "#440814", br: "#20040a" },
  { id: "violet", label: "Violet", tl: "#5c1c94", tr: "#421270", bl: "#280a48", br: "#120424" },
  { id: "midnight", label: "Midnight", tl: "#242636", tr: "#181a26", bl: "#10121c", br: "#06070c" },
  { id: "gold", label: "Gold", tl: "#8a6410", tr: "#684a0c", bl: "#402c06", br: "#1e1402" },
];

export const DEFAULT_PREFS = Object.freeze({ sfx: false, music: false, preset: "blue" });
export const STORAGE_KEY = "kl-materia";
const COOKIE_DOMAIN = "kieferland.dev";
const CORNERS = ["tl", "tr", "bl", "br"];

/** "1.0.green" -> { sfx: true, music: false, preset: "green" }. Anything malformed gives the defaults. */
export function parsePrefs(value) {
  if (typeof value !== "string") return { ...DEFAULT_PREFS };
  const match = /^([01])\.([01])\.([a-z]+)$/.exec(value.trim());
  if (!match) return { ...DEFAULT_PREFS };
  const preset = PRESETS.some((p) => p.id === match[3]) ? match[3] : DEFAULT_PREFS.preset;
  return { sfx: match[1] === "1", music: match[2] === "1", preset };
}

export function serializePrefs(prefs) {
  const preset = PRESETS.some((p) => p.id === prefs?.preset) ? prefs.preset : DEFAULT_PREFS.preset;
  return `${prefs?.sfx ? 1 : 0}.${prefs?.music ? 1 : 0}.${preset}`;
}

/** The custom properties to set on <html> for a preset. Both this system's names and
    materia-ui-css's own names are set, so the controls also work on a page using that package. */
export function presetVars(id) {
  const preset = PRESETS.find((p) => p.id === id) ?? PRESETS[0];
  const vars = {};
  for (const corner of CORNERS) {
    vars[`--kl-materia-win-${corner}`] = preset[corner];
    vars[`--mako-win-${corner}`] = preset[corner];
  }
  return vars;
}

/** ".kieferland.dev" for kieferland.dev and its subdomains, otherwise null (use localStorage). */
export function cookieDomainFor(hostname) {
  const host = String(hostname ?? "").toLowerCase().replace(/\.$/, "");
  return host === COOKIE_DOMAIN || host.endsWith(`.${COOKIE_DOMAIN}`) ? `.${COOKIE_DOMAIN}` : null;
}

export function readCookie(cookieString, name = STORAGE_KEY) {
  for (const part of String(cookieString ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

/* ------------------------------------------------------------------ storage */

function loadPrefs(doc, win) {
  const domain = cookieDomainFor(win.location?.hostname);
  try {
    if (domain) {
      const cookie = readCookie(doc.cookie);
      if (cookie) return parsePrefs(cookie);
    }
    return parsePrefs(win.localStorage?.getItem(STORAGE_KEY));
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(doc, win, prefs) {
  const value = serializePrefs(prefs);
  const domain = cookieDomainFor(win.location?.hostname);
  try {
    if (domain) {
      const secure = win.location?.protocol === "https:" ? "; Secure" : "";
      doc.cookie = `${STORAGE_KEY}=${value}; Domain=${domain}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    } else {
      win.localStorage?.setItem(STORAGE_KEY, value);
    }
  } catch {
    // Cookies or storage can be blocked (private windows). The choice then lasts for this page only.
  }
}

export function applyPreset(doc, id) {
  const root = doc.documentElement;
  for (const [name, value] of Object.entries(presetVars(id))) root.style.setProperty(name, value);
  root.dataset.klWindow = PRESETS.some((p) => p.id === id) ? id : DEFAULT_PREFS.preset;
}

/* -------------------------------------------------------------------- audio */

const CURSOR_SELECTOR =
  'a[href], button, select, summary, [role="button"], input[type="checkbox"], input[type="radio"]';

// Original sounds: short square and triangle blips. [frequency Hz, start s, length s, wave, end frequency?]
const SOUNDS = {
  cursor: [[1320, 0, 0.035, "square", 1500]],
  confirm: [
    [880, 0, 0.05, "square"],
    [1320, 0.05, 0.08, "square"],
  ],
  toggleOn: [
    [660, 0, 0.05, "triangle"],
    [990, 0.05, 0.09, "triangle"],
  ],
  toggleOff: [
    [990, 0, 0.05, "triangle"],
    [560, 0.05, 0.09, "triangle"],
  ],
};

// An original eight-bar loop: Am - F - C - G - Am - Dm - E - E, in eighth notes at 112 bpm.
const STEP = 60 / 112 / 2;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const BARS = [
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [48, 52, 55], // C
  [55, 59, 62], // G
  [57, 60, 64], // Am
  [50, 53, 57], // Dm
  [52, 56, 59], // E
  [52, 56, 59], // E
];
const ARP = [0, 1, 2, 1, 0, 2, 1, 2];
export const MUSIC_STEPS = BARS.flatMap((chord, bar) =>
  ARP.map((index, step) => ({
    lead: midi(chord[index] + 12 + (bar === 7 && step >= 6 ? 2 : 0)),
    bass: step % 4 === 0 ? midi(chord[0] - 12) : null,
  })),
);

function createAudio(win) {
  const Context = win.AudioContext || win.webkitAudioContext;
  let ctx = null;
  let master = null;
  let musicBus = null;
  let timer = null;
  let nextTime = 0;
  let step = 0;
  let lastAction = -Infinity;
  const lastPlayed = {};

  function ensure() {
    if (!Context) return null;
    if (!ctx) {
      ctx = new Context();
      master = ctx.createGain();
      master.gain.value = 0.3;
      master.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.5;
      musicBus.connect(master);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(dest, freq, when, length, wave, gain, endFreq) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, when);
    if (endFreq) osc.frequency.linearRampToValueAtTime(endFreq, when + length);
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(gain, when + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(amp).connect(dest);
    osc.start(when);
    osc.stop(when + length + 0.02);
  }

  function play(name) {
    if (!ensure() || ctx.state !== "running") return false;
    const now = ctx.currentTime * 1000;
    if (name === "cursor" && now - lastAction < 180) return false;
    if (now - (lastPlayed[name] ?? -Infinity) < (name === "cursor" ? 45 : 35)) return false;
    lastPlayed[name] = now;
    if (name !== "cursor") lastAction = now;
    const start = ctx.currentTime + 0.005;
    for (const [freq, offset, length, wave, end] of SOUNDS[name]) {
      tone(master, freq, start + offset, length, wave, wave === "square" ? 0.12 : 0.3, end);
    }
    return true;
  }

  function schedule() {
    while (nextTime < ctx.currentTime + 0.12) {
      const note = MUSIC_STEPS[step];
      tone(musicBus, note.lead, nextTime, STEP * 0.9, "square", 0.05);
      if (note.bass) tone(musicBus, note.bass, nextTime, STEP * 3.6, "triangle", 0.22);
      nextTime += STEP;
      step = (step + 1) % MUSIC_STEPS.length;
    }
  }

  function startMusic() {
    if (!ensure()) return false;
    if (timer) return true;
    nextTime = ctx.currentTime + 0.05;
    schedule();
    timer = win.setInterval(schedule, 30);
    return true;
  }

  function stopMusic() {
    if (timer) win.clearInterval(timer);
    timer = null;
  }

  return {
    ensure,
    play,
    startMusic,
    stopMusic,
    get state() {
      return ctx ? ctx.state : "none";
    },
    get musicPlaying() {
      return timer !== null;
    },
  };
}

/* ----------------------------------------------------------------------- UI */

function toggleButton(doc, kind, label, on) {
  const button = doc.createElement("button");
  button.type = "button";
  button.className = "kl-materia-toggle";
  button.dataset.klControl = kind;
  button.setAttribute("aria-pressed", String(on));
  const name = doc.createElement("span");
  name.className = "kl-materia-toggle__name";
  name.textContent = label;
  const state = doc.createElement("span");
  state.className = "kl-materia-toggle__state";
  state.setAttribute("aria-hidden", "true");
  state.textContent = on ? "On" : "Off";
  button.append(name, state);
  return button;
}

function setPressed(button, on) {
  button.setAttribute("aria-pressed", String(on));
  button.querySelector(".kl-materia-toggle__state").textContent = on ? "On" : "Off";
}

function colourSelect(doc, current) {
  const select = doc.createElement("select");
  select.className = "kl-materia-select";
  select.dataset.klControl = "colour";
  select.setAttribute("aria-label", "Window colour");
  for (const preset of PRESETS) {
    const option = doc.createElement("option");
    option.value = preset.id;
    option.textContent = preset.label;
    option.selected = preset.id === current;
    select.append(option);
  }
  return select;
}

export function init(doc = document, win = window) {
  // Run once per page. The flag must not be data-kl-controls, or <html> itself would match the mount selector.
  if (doc.documentElement.dataset.klMateria === "ready") return null;
  doc.documentElement.dataset.klMateria = "ready";

  const prefs = loadPrefs(doc, win);
  applyPreset(doc, prefs.preset);
  const audio = createAudio(win);
  const save = () => savePrefs(doc, win, prefs);

  function setMusic(on) {
    prefs.music = on;
    if (on && !audio.startMusic()) prefs.music = false;
    if (!prefs.music) audio.stopMusic();
    for (const b of doc.querySelectorAll('[data-kl-control="music"]')) setPressed(b, prefs.music);
    save();
  }

  function render(mount) {
    if (mount.dataset.klMounted) return;
    mount.dataset.klMounted = "true";
    const group = doc.createElement("div");
    group.className = "kl-materia-controls";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Sound and window colour");
    group.append(
      toggleButton(doc, "sfx", "SFX", prefs.sfx),
      toggleButton(doc, "music", "Music", prefs.music),
      colourSelect(doc, prefs.preset),
    );
    mount.append(group);
  }

  const mountAll = () => {
    const mounts = doc.querySelectorAll("[data-kl-controls]");
    for (const mount of mounts) render(mount);
  };
  mountAll();
  // Client-rendered pages (Next.js) can replace the mount point on navigation; draw into new ones.
  if (win.MutationObserver && doc.body) {
    new win.MutationObserver(mountAll).observe(doc.body, { childList: true, subtree: true });
  }

  doc.addEventListener("click", (event) => {
    const control = event.target.closest?.("[data-kl-control]");
    const kind = control?.dataset.klControl;
    if (kind === "sfx") {
      prefs.sfx = !prefs.sfx;
      for (const b of doc.querySelectorAll('[data-kl-control="sfx"]')) setPressed(b, prefs.sfx);
      save();
      audio.ensure();
      if (prefs.sfx) audio.play("toggleOn");
      return;
    }
    if (kind === "music") {
      const on = !prefs.music;
      setMusic(on);
      if (prefs.sfx) audio.play(on ? "toggleOn" : "toggleOff");
      return;
    }
    if (kind === "colour") return;
    if (prefs.sfx && event.target.closest?.(CURSOR_SELECTOR)) audio.play("confirm");
  });

  doc.addEventListener("change", (event) => {
    const select = event.target.closest?.('[data-kl-control="colour"]');
    if (!select) return;
    prefs.preset = PRESETS.some((p) => p.id === select.value) ? select.value : DEFAULT_PREFS.preset;
    applyPreset(doc, prefs.preset);
    for (const s of doc.querySelectorAll('[data-kl-control="colour"]')) s.value = prefs.preset;
    save();
    if (prefs.sfx) audio.play("confirm");
  });

  // Hover blips for a mouse, and focus blips for keyboard focus only (not for clicks or touch).
  let hovered = null;
  doc.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse") return;
    const target = event.target.closest?.(CURSOR_SELECTOR);
    if (target === hovered) return;
    hovered = target;
    if (target && prefs.sfx) audio.play("cursor");
  });
  doc.addEventListener("focusin", (event) => {
    const target = event.target;
    if (!prefs.sfx || !target.matches?.(CURSOR_SELECTOR)) return;
    try {
      if (!target.matches(":focus-visible")) return;
    } catch {
      return;
    }
    audio.play("cursor");
  });

  // Browsers only allow audio after a gesture. If music was left on, resume it on the first one.
  const unlock = () => {
    if (prefs.sfx || prefs.music) audio.ensure();
    if (prefs.music && !audio.musicPlaying) audio.startMusic();
  };
  doc.addEventListener("pointerdown", unlock, { capture: true });
  doc.addEventListener("keydown", unlock, { capture: true });

  doc.addEventListener("visibilitychange", () => {
    if (doc.hidden) audio.stopMusic();
    else if (prefs.music && audio.state === "running") audio.startMusic();
  });

  return { prefs, audio };
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => init(), { once: true });
  } else {
    init();
  }
}

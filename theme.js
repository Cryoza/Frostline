// Frostline 1.1.15 - ambient glass theme for Spicetify
// https://github.com/Cryoza/Frostline  (MIT)
// Needs: spicetify config inject_theme_js 1  (Marketplace loads it automatically)
(function frostline() {
  if (
    !window.Spicetify || !Spicetify.Player || !Spicetify.Player.data ||
    !Spicetify.Menu || !Spicetify.LocalStorage || !Spicetify.Platform ||
    !Spicetify.PopupModal || !document.body
  ) {
    setTimeout(frostline, 300);
    return;
  }

  const root = document.documentElement;
  const ICE = "#7CC4FF";

  // ---------------------------------------------------------------- settings
  // Sliders become CSS variables, checkboxes become classes on <html>.
  const SLIDERS = [
    { key: "artBlur",   css: "--fl-art-blur",       label: "Background blur",       min: 20,  max: 140, step: 5,    unit: "px", def: 70 },
    { key: "artOpac",   css: "--fl-art-opacity",    label: "Album art strength",    min: 0,   max: 1,   step: 0.05, unit: "",   def: 0.55 },
    { key: "artBright", css: "--fl-art-brightness", label: "Background brightness", min: 0.3, max: 1.2, step: 0.05, unit: "",   def: 0.75 },
    { key: "artSat",    css: "--fl-art-saturation", label: "Background saturation", min: 0.5, max: 2,   step: 0.05, unit: "",   def: 1.25 },
    { key: "glass",     css: "--fl-glass-alpha",    label: "Glass darkness",        min: 0.1, max: 0.8, step: 0.02, unit: "",   def: 0.32 },
    { key: "radius",    css: "--fl-radius",         label: "Corner roundness",      min: 0,   max: 24,  step: 1,    unit: "px", def: 12 },
    { key: "fade",      css: "--fl-colour-fade",    label: "Colour fade (seconds)", min: 0,   max: 3,   step: 0.1,  unit: "s",  def: 0.6 },
  ];
  const TOGGLES = [
    { key: "perf",   label: "Performance mode (for weaker PCs)", def: false, cls: "fl-perf" },
    { key: "accent", label: "Album-coloured accent",            def: true },
    { key: "glow",   label: "Album colour glow in background",  def: true },
    { key: "static", label: "Static background (no album art)", def: false, cls: "fl-static" },
    { key: "float",  label: "Floating player bar",              def: true,  cls: "fl-float" },
    { key: "grain",  label: "Film grain on glass",              def: true,  cls: "fl-grain" },
    { key: "pblur",  label: "Extra panel blur (uses more GPU)", def: false, cls: "fl-panel-blur" },
    { key: "npvhide", label: "Hidden Now Playing gives full width", def: true, cls: "fl-npv-full" },
  ];
  const STORE = "frostline:settings";

  function loadSettings() {
    let saved = {};
    try { saved = JSON.parse(Spicetify.LocalStorage.get(STORE) || "{}") || {}; } catch (e) { saved = {}; }
    const s = {};
    for (const o of SLIDERS) s[o.key] = typeof saved[o.key] === "number" ? saved[o.key] : o.def;
    for (const o of TOGGLES) s[o.key] = typeof saved[o.key] === "boolean" ? saved[o.key] : o.def;
    return s;
  }
  let settings = loadSettings();
  const save = () => Spicetify.LocalStorage.set(STORE, JSON.stringify(settings));

  function applySettings() {
    for (const o of SLIDERS) {
      if (settings[o.key] === o.def) root.style.removeProperty(o.css);
      else root.style.setProperty(o.css, settings[o.key] + o.unit);
    }
    for (const o of TOGGLES) if (o.cls) root.classList.toggle(o.cls, !!settings[o.key]);
  }

  // ------------------------------------------------------------------ helpers
  const toHttps = (uri) =>
    typeof uri === "string" && uri.startsWith("spotify:image:")
      ? "https://i.scdn.co/image/" + uri.slice("spotify:image:".length)
      : uri;
  // The medium cover (~300px) is plenty under a 70px blur: about 4x fewer
  // pixels to download, decode and blur than the 640px one.
  const coverOf = (meta) =>
    meta ? toHttps(meta.image_url || meta.image_large_url || meta.image_xlarge_url) : null;
  // Performance mode: 64px cover for the backdrop (it is blurred anyway)
  const backdropOf = (meta) =>
    settings.perf && meta && meta.image_small_url ? toHttps(meta.image_small_url) : coverOf(meta);

  // Accepts #RGB, #RRGGBB, #RRGGBBAA, rgb(...) / rgba(...)
  const hexToRgb = (c) => {
    if (typeof c !== "string") return null;
    c = c.trim();
    let m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(c);
    if (m) return [+m[1], +m[2], +m[3]];
    m = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(c);
    if (!m) return null;
    let h = m[1];
    if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    const n = parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgbToHex = (r, g, b) =>
    "#" + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase();

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hslToRgb(h, s, l) {
    if (s === 0) return [l * 255, l * 255, l * 255];
    const hue = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [hue(p, q, h + 1 / 3) * 255, hue(p, q, h) * 255, hue(p, q, h - 1 / 3) * 255];
  }
  // Any album colour -> an accent that reads well on dark glass.
  function toAccent(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    let [h, s, l] = rgbToHsl(...rgb);
    // judge "grey" by chroma (max - min), not HSL saturation: dark greys have
    // high HSL saturation even when they look colourless
    if (Math.max(...rgb) - Math.min(...rgb) < 24) {
      // black / white / grey cover: soft silver carrying the cover's slight tint
      return rgbToHex(...hslToRgb(h, Math.min(s * 2, 0.18), 0.82));
    }
    s = Math.min(Math.max(s, 0.55), 0.85);
    l = Math.min(Math.max(l, 0.66), 0.78);
    return rgbToHex(...hslToRgb(h, s, l));
  }
  const lighten = (hex, amt) => {
    const [h, s, l] = rgbToHsl(...hexToRgb(hex));
    return rgbToHex(...hslToRgb(h, s, Math.min(l + amt, 0.9)));
  };

  function setAccent(hex) {
    const active = lighten(hex, 0.08);
    root.style.setProperty("--fl-accent", hex); // @property in user.css -> smooth fade
    root.style.setProperty("--fl-accent-active", active);
    root.style.setProperty("--spice-rgb-button", hexToRgb(hex).join(","));
    root.style.setProperty("--spice-rgb-button-active", hexToRgb(active).join(","));
  }

  // ------------------------------------------------------------ colour cache
  // Albums repeat a lot (same album, playlists, replays): remember colours so
  // the accent changes instantly instead of asking Spotify every time.
  // small bounded caches: oldest entry dropped past 150
  const remember = (map, k, v) => {
    if (map.size >= 150) map.delete(map.keys().next().value);
    map.set(k, v);
  };
  const colourCache = new Map();
  const keyOf = (t) => (t.metadata && t.metadata.album_uri) || t.uri;
  let lastSource = "none";

  // Load a cover with CORS so we can read its pixels (i.scdn.co allows it).
  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }

  // Read the cover's dominant vivid colour ourselves: shrink it to 32x32,
  // group pixels by hue, and pick the strongest group. ~1 ms per cover.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  function dominantColour(img) {
    ctx.clearRect(0, 0, 32, 32);
    ctx.drawImage(img, 0, 0, 32, 32);
    const d = ctx.getImageData(0, 0, 32, 32).data;
    const bins = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    let ar = 0, ag = 0, ab = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      ar += r; ag += g; ab += b; n++;
      const [h, s, l] = rgbToHsl(r, g, b);
      if (s < 0.2 || l < 0.12 || l > 0.9) continue;
      const w = s * s * (1 - Math.abs(l - 0.5) * 1.4);
      const bin = bins[Math.floor(h * 24) % 24];
      bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w;
    }
    // merge each bin with its neighbours so a hue split across two bins still wins
    let best = null, bestW = 0;
    bins.forEach((x, i) => {
      const w = x.w + 0.5 * (bins[(i + 23) % 24].w + bins[(i + 1) % 24].w);
      if (w > bestW && x.w > 0) { bestW = w; best = x; }
    });
    if (best && bestW > 4) return rgbToHex(best.r / best.w, best.g / best.w, best.b / best.w);
    return rgbToHex(ar / n, ag / n, ab / n); // no vivid colour: average (grey-ish)
  }

  async function coloursFor(t) {
    const key = keyOf(t);
    if (!key) return null;
    if (colourCache.has(key)) return colourCache.get(key);
    let pick = null;
    const url = coverOf(t.metadata);
    if (url) {
      try { pick = dominantColour(await loadImage(url)); lastSource = "cover"; } catch (e) { pick = null; }
    }
    if (!pick && Spicetify.colorExtractor && t.uri) {
      try {
        const c = await Spicetify.colorExtractor(t.uri);
        const raw = c && (c.VIBRANT_NON_ALARMING || c.VIBRANT || c.PROMINENT || c.LIGHT_VIBRANT);
        pick = hexToRgb(raw) ? rgbToHex(...hexToRgb(raw)) : null;
        if (pick) lastSource = "spotify";
      } catch (e) { pick = null; }
    }
    if (!pick) lastSource = "fallback";
    if (colourCache.size > 300) colourCache.delete(colourCache.keys().next().value);
    remember(colourCache, key, pick);
    return pick;
  }

  // Warm up the next song: fetch its cover and colours in the background so
  // the switch is instant when it starts.
  const preloaded = new Set();
  function preloadNext() {
    try {
      const next = Spicetify.Queue && Spicetify.Queue.nextTracks && Spicetify.Queue.nextTracks[0];
      const t = next && (next.contextTrack || next);
      if (!t || !t.uri || preloaded.has(t.uri)) return;
      preloaded.add(t.uri);
      if (preloaded.size > 50) preloaded.delete(preloaded.values().next().value);
      const url = coverOf(t.metadata);
      if (url && /^spotify:track:/.test(t.uri)) coloursFor(t); // also caches the image
    } catch (e) { /* queue shape differs on some versions - skip */ }
  }

  // ------------------------------------------------------- blurred backdrop
  // The cover is blurred ONCE per song on a small canvas (with brightness and
  // saturation baked in). The page then shows a plain image, so the GPU never
  // blurs a full-window layer. If the canvas can't be used, CSS blurs instead.
  const ART = 96;
  const artOut = document.createElement("canvas");
  const artTmp = document.createElement("canvas");
  let artImg = null, artBlob = "";
  function renderArt() {
    if (!artImg) return;
    const blur = settings.perf ? 40 : settings.artBlur;
    // same blur as CSS on a full-window layer, scaled down to the canvas
    const sigma = (blur * ART) / Math.max(innerWidth, innerHeight, 800);
    const pad = Math.ceil(sigma * 3) + 2;   // edges fade inside the padding, then get cut off
    try {
      artTmp.width = artTmp.height = ART + pad * 2;
      const t = artTmp.getContext("2d");
      t.filter = `blur(${sigma}px) brightness(${settings.artBright}) saturate(${settings.artSat})`;
      t.drawImage(artImg, 0, 0, artTmp.width, artTmp.height);
      artOut.width = artOut.height = ART;
      artOut.getContext("2d").drawImage(artTmp, pad, pad, ART, ART, 0, 0, ART, ART);
      artOut.toBlob((blob) => {
        if (!blob) return;
        const old = artBlob;
        artBlob = URL.createObjectURL(blob);
        root.classList.remove("fl-cssblur");
        root.style.setProperty("--fl-art", `url("${artBlob}")`);
        if (old) setTimeout(() => URL.revokeObjectURL(old), 1500); // after the cross-fade
      });
    } catch (e) {
      root.classList.add("fl-cssblur");     // fallback: let CSS blur the cover
      root.style.setProperty("--fl-art", `url("${artImg.src}")`);
    }
  }
  let artRaf = 0;
  const renderArtSoon = () => {
    cancelAnimationFrame(artRaf);
    artRaf = requestAnimationFrame(renderArt);
  };

  // ---------------------------------------------------------------- song change
  let lastUrl = "";
  async function update() {
    const item = Spicetify.Player.data && Spicetify.Player.data.item;
    if (!item) return;

    // 1) Album art -> backdrop (loaded first so it swaps in cleanly)
    const url = backdropOf(item.metadata);
    if (url && url !== lastUrl) {
      lastUrl = url;
      loadImage(url)
        .then((img) => {
          if (lastUrl === url) { artImg = img; renderArt(); }
        })
        .catch(() => {});
    }

    // 2) Colours from the cover
    let pick = null;
    if (settings.accent || settings.glow) {
      pick = await coloursFor(item);
    }
    const now = Spicetify.Player.data && Spicetify.Player.data.item;
    if (now && now.uri !== item.uri) return; // song changed while we waited

    const accent = settings.accent && pick ? toAccent(pick) : null;
    setAccent(accent || ICE);
    root.dataset.flAccent = (accent || ICE) + " (" + (accent ? lastSource : "ice blue") + ")";
    const glow = settings.glow && pick ? hexToRgb(pick) : null;
    root.style.setProperty("--fl-tint", glow ? rgbToHex(...glow) : ICE);

    // 3) Next song, when the app is idle
    if (window.requestIdleCallback) requestIdleCallback(preloadNext, { timeout: 3000 });
    else setTimeout(preloadNext, 1000);
  }

  // ------------------------------------------------------- page colour
  // Sticky bars on playlist/album pages take the page's colour. Spotify writes
  // that colour onto its title bar; we pick it up the moment it appears and
  // remember it per page, so revisits are instant.
  const deep = (hex) => {
    const [h, s] = rgbToHsl(...hexToRgb(hex));
    return rgbToHex(...hslToRgb(h, Math.min(s, 0.6), 0.22)); // deep, readable
  };
  const pageCache = new Map();
  const currentPath = () => {
    const loc = Spicetify.Platform.History && Spicetify.Platform.History.location;
    return (loc && loc.pathname) || "";
  };
  const isEntityPage = (path) =>
    /^\/(album|playlist|collection\/tracks|collection\/episodes|show|episode)/.test(path);
  const setPage = (hex) => {
    if (hex) root.style.setProperty("--fl-page", hex);
    else root.style.removeProperty("--fl-page");
  };

  // Spotify's own colour for the open page ("" when none yet)
  let lastSeen = ""; // last Spotify colour we saw on any page
  function spotifyColour() {
    const bar = document.querySelector(".main-topBar-background");
    const own = bar ? bar.style.getPropertyValue("--background-base").trim() : "";
    const c = own && hexToRgb(own) ? deep(rgbToHex(...hexToRgb(own))) : "";
    if (c) lastSeen = c;
    return c;
  }
  function syncOwnColour() {
    const path = currentPath();
    if (!isEntityPage(path)) return;
    const c = spotifyColour();
    if (c) { remember(pageCache, path, c); setPage(c); }
  }
  // Fallback when Spotify gives no colour: read the header cover ourselves
  async function coverColour(path) {
    const main = document.querySelector(".main-view-container");
    const img = main && [...main.querySelectorAll("img")].find((i) => {
      const r = i.getBoundingClientRect();
      return r.width >= 120 && r.top - main.getBoundingClientRect().top < 450;
    });
    const src = img && toHttps(img.currentSrc || img.getAttribute("src"));
    if (!src || !/^https:/.test(src)) return;
    try {
      const c = deep(dominantColour(await loadImage(src)));
      if (currentPath() === path) { remember(pageCache, path, c); setPage(c); }
    } catch (e) { /* no colour - stay charcoal */ }
  }

  let barObs = null, barEl = null, navId = 0;
  function watchBar() {
    const bar = document.querySelector(".main-topBar-background");
    if (!bar || bar === barEl) return;
    barEl = bar;
    if (barObs) barObs.disconnect();
    barObs = new MutationObserver(syncOwnColour); // in-page colour updates
    barObs.observe(bar, { attributes: true, attributeFilter: ["style"] });
  }
  const schedulePage = () => {
    const id = ++navId;
    const path = currentPath();
    if (!isEntityPage(path)) { setPage(null); return; }
    setPage(pageCache.get(path) || null);      // instant on revisits
    // Watch every frame (max ~1.5 s) for Spotify's colour on the new page
    const startT = performance.now();
    const stale = spotifyColour() || lastSeen; // colour of a page we just left
    const tick = () => {
      if (id !== navId) return;
      watchBar();
      const c = spotifyColour();
      if (c && c !== stale) { remember(pageCache, path, c); setPage(c); return; }
      if (performance.now() - startT < 1500) requestAnimationFrame(tick);
      else if (c) { remember(pageCache, path, c); setPage(c); }
      else if (!pageCache.has(path)) coverColour(path);
    };
    requestAnimationFrame(tick);
  };

  // ------------------------------------------ hidden Now Playing helpers
  // 1) keep the main view's right edge in line with the player bar
  // 2) a small glass tab on the right edge to reopen Now Playing
  function alignMain() {
    const main = document.querySelector(".Root__main-view");
    const bar = document.querySelector(".Root__now-playing-bar");
    const hidden = settings.npvhide && document.querySelector(".Root__right-sidebar-collapsed");
    if (!main || !bar || !hidden) {
      root.style.removeProperty("--fl-npv-trim");
      return;
    }
    const cur = parseFloat(root.style.getPropertyValue("--fl-npv-trim")) || 0;
    const trim = Math.max(0, Math.round(main.getBoundingClientRect().right + cur - bar.getBoundingClientRect().right));
    if (trim !== cur) root.style.setProperty("--fl-npv-trim", trim + "px");
  }
  function openNowPlaying() {
    // Spotify opens Now Playing from the cover art in the player bar
    const btn =
      document.querySelector('[data-testid="cover-art-button"]') ||
      document.querySelector(".main-nowPlayingWidget-coverArtContainer") ||
      document.querySelector('[data-testid="control-button-npv"]') ||
      [...document.querySelectorAll(".Root__now-playing-bar button")]
        .find((b) => /now playing/i.test(b.getAttribute("aria-label") || ""));
    if (btn) btn.click();
    syncSoon();
  }
  function setupNpvHelpers() {
    const tab = document.getElementById("fl-npv-tab") || document.createElement("button");
    tab.id = "fl-npv-tab";
    tab.title = "Show Now Playing";
    tab.textContent = "\u2039";
    tab.onclick = openNowPlaying;
    document.body.appendChild(tab);
    const main = document.querySelector(".Root__main-view");
    if (!main) return setTimeout(setupNpvHelpers, 500);
    let raf = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { syncFlags(); alignMain(); });
    }).observe(main);
    alignMain();
  }

  let pending = null;
  const scheduleUpdate = () => {
    if (watchedArea && !watchedArea.isConnected) watchedArea = null;
    watchBadges();
    tagBadges();
    clearTimeout(pending);
    pending = setTimeout(update, 120); // ignore bursts when skipping fast
  };

  // ------------------------------------------------- Windows window controls
  // Spotify draws minimise / maximise / close natively with a dark
  // see-through layer over the page. A strip with backdrop-filter:
  // brightness() underneath cancels it so the corner matches the glass.
  const isWindows = () => {
    const pd = Spicetify.Platform.PlatformData || {};
    const os = pd.os_name || Spicetify.Platform.operatingSystem || "";
    return /win/i.test(String(os));
  };
  const TITLEBAR = 64; // Spotify's default titlebar height on 1.2.46+
  let ctrl = null;
  let lastBar = 0;
  function placeControls() {
    if (!ctrl) return;
    let zoom = window.outerHeight / window.innerHeight;
    if (!isFinite(zoom) || zoom < 0.5 || zoom > 3) zoom = 1;
    // native buttons as tall as the (zoomed) top bar, strip exactly over them
    const bar = Math.round(TITLEBAR * zoom);
    if (bar !== lastBar) {
      lastBar = bar;
      Spicetify.CosmosAsync.post("sp://messages/v1/container/control", {
        type: "update_titlebar", height: `${bar}px`,
      }).catch(() => {});
    }
    ctrl.style.width = `${Math.round(135 / zoom)}px`;
    ctrl.style.height = `${TITLEBAR}px`;
    ctrl.style.display = document.fullscreenElement ? "none" : "";
  }
  function setupControls() {
    if (!isWindows()) return;
    ctrl = document.getElementById("fl-window-controls") || document.createElement("div");
    ctrl.id = "fl-window-controls";
    document.body.appendChild(ctrl);
    placeControls();
    let raf = 0;
    window.addEventListener("resize", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(placeControls);
    });
    document.addEventListener("fullscreenchange", placeControls);
  }

  // ----------------------------------------------------- quality badges
  // Spotify's "Lossless" label has no stable class name, so find it by its
  // text and give it our own class. Only the small track-info area is
  // searched, and only when Spotify actually changes that area.
  const BADGE_TEXT = /^(lossless|hi-?fi|high fidelity|dolby atmos)$/i;
  const infoArea = () =>
    document.querySelector(".main-nowPlayingWidget-nowPlaying, .main-nowPlayingBar-left") ||
    document.querySelector(".Root__now-playing-bar");
  function tagBadges() {
    const area = infoArea();
    if (!area) return;
    const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (BADGE_TEXT.test(t.nodeValue.trim())) {
        const host = t.parentElement && (t.parentElement.closest("a, button") || t.parentElement);
        if (host && !host.classList.contains("fl-quality-badge")) host.classList.add("fl-quality-badge");
      }
    }
  }
  let watchedArea = null;
  let badgeObs = null;
  let queued = false;
  function watchBadges() {
    const area = infoArea();
    if (!area) return setTimeout(watchBadges, 500);
    if (area === watchedArea) return;
    watchedArea = area;
    if (badgeObs) badgeObs.disconnect();
    // childList only (no text/attribute noise); runs at most once per frame
    badgeObs = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; tagBadges(); });
    });
    badgeObs.observe(area, { childList: true, subtree: true });
    tagBadges();
  }

  // ------------------------------------------------------------ settings UI
  function el(tag, props, ...kids) {
    const e = Object.assign(document.createElement(tag), props || {});
    e.append(...kids);
    return e;
  }

  function openSettings() {
    const wrap = el("div", { className: "fl-settings" }, el("h3", { textContent: "Look" }));

    for (const o of SLIDERS) {
      const input = el("input", { type: "range", min: o.min, max: o.max, step: o.step, value: settings[o.key] });
      const out = el("output", { textContent: settings[o.key] + o.unit });
      input.addEventListener("input", () => {
        settings[o.key] = Number(input.value);
        out.textContent = input.value + o.unit;
        applySettings();
        if (/^art(Blur|Bright|Sat)$/.test(o.key)) renderArtSoon();
      });
      input.addEventListener("change", save);
      wrap.append(el("label", { className: "fl-row" }, el("span", { textContent: o.label }), input, out));
    }

    wrap.append(el("h3", { textContent: "Features" }));
    for (const o of TOGGLES) {
      const box = el("input", { type: "checkbox", checked: !!settings[o.key] });
      box.addEventListener("change", () => {
        settings[o.key] = box.checked;
        save();
        applySettings();
        if (o.key === "accent" || o.key === "glow" || o.key === "perf") { lastUrl = ""; update(); }
        if (o.key === "npvhide") requestAnimationFrame(alignMain);
      });
      wrap.append(el("label", { className: "fl-row fl-check" }, el("span", { textContent: o.label }), box));
    }

    wrap.append(el("p", { className: "fl-status", textContent: "Current accent: " + (root.dataset.flAccent || "-") }));

    const reset = el("button", { className: "fl-reset", textContent: "Reset to defaults" });
    reset.addEventListener("click", () => {
      Spicetify.LocalStorage.remove(STORE);
      settings = loadSettings();
      applySettings();
      lastUrl = "";
      update();
      openSettings(); // redraw with default values
    });
    wrap.append(reset);

    Spicetify.PopupModal.display({ title: "Frostline settings", content: wrap });
  }

  // ------------------------------------------------ full-window header
  // The full-window/full-screen view has its own header row (no stable
  // class). Find it once the view opens: the row at the very top of the
  // view that holds buttons. CSS then keeps its buttons clear of the window buttons.
  function tagCinemaHead() {
    const view = document.querySelector(".Root__cinema-view");
    if (!view || view.querySelector("[data-fl-cinema-head]")) return;
    const top = view.getBoundingClientRect().top;
    let level = [view];
    for (let depth = 0; depth < 5 && level.length; depth++) {
      const next = [];
      for (const el of level) {
        for (const c of el.children) {
          const r = c.getBoundingClientRect();
          if (Math.abs(r.top - top) < 2 && r.height > 30 && r.height < 140 &&
              r.width > view.clientWidth / 2 && c.querySelectorAll("button").length > 1 &&
              getComputedStyle(c).position === "absolute") {
            c.setAttribute("data-fl-cinema-head", "");
            return;
          }
          next.push(c);
        }
      }
      level = next;
    }
  }
  // ------------------------------------------------------- state flags
  // html.fl-cinema (full-window view open) and html.fl-npv-closed (Now
  // Playing collapsed) let the CSS use plain class selectors instead of
  // costly :has() checks. Live collections make each check almost free.
  const cinemas = document.getElementsByClassName("Root__cinema-view");
  const collapsed = document.getElementsByClassName("Root__right-sidebar-collapsed");
  let cinemaObs = null;
  function syncFlags() {
    const cin = cinemas.length > 0;
    if (cin !== root.classList.contains("fl-cinema")) {
      root.classList.toggle("fl-cinema", cin);
      if (cinemaObs) { cinemaObs.disconnect(); cinemaObs = null; }
      if (cin) {
        // notice the moment the view is closed
        const view = cinemas[0];
        cinemaObs = new MutationObserver(syncFlags);
        for (let p = view.parentNode; p && p !== document.body; p = p.parentNode) {
          cinemaObs.observe(p, { childList: true });
        }
        setTimeout(tagCinemaHead, 300);
        setTimeout(tagCinemaHead, 1200);
      }
    }
    root.classList.toggle("fl-npv-closed", collapsed.length > 0);
  }
  const syncSoon = () => { setTimeout(syncFlags, 60); setTimeout(syncFlags, 450); };
  // CSS starts a tiny no-op animation when these views appear
  document.addEventListener("animationstart", (e) => {
    if (e.animationName.startsWith("fl-seen")) syncFlags();
  });


  new Spicetify.Menu.Item("Frostline settings", false, () => openSettings()).register();

  // ------------------------------------------------------------------- start
  applySettings();
  setupControls();
  watchBadges();
  Spicetify.Player.addEventListener("songchange", scheduleUpdate);
  if (Spicetify.Platform.History && Spicetify.Platform.History.listen) {
    Spicetify.Platform.History.listen(schedulePage);
  }
  schedulePage();
  setupNpvHelpers();
  syncFlags();
  // Spotify keeps its full-screen controls visible while the player-bar
  // button that opened the view still has keyboard focus; drop that focus.
  document.addEventListener("click", (e) => {
    const btn = e.target.closest && e.target.closest(".Root__now-playing-bar button");
    if (btn && /fullscreen|lyrics/i.test(btn.getAttribute("data-testid") || "")) {
      setTimeout(() => btn.blur(), 50);
    }
    syncSoon();
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.ctrlKey || e.altKey || e.metaKey) syncSoon();
  }, true);
  update();
})();

import { TFR_CLOAK_ABILITY_SLOTS_BY_LABEL } from "./24-chat-and-gates.js";
import { TFRRegisteredRelicData } from "./relics/index.js";


export const TFR_MODULE_ID = "the-first-relics";
export const TFR_VERSION = "0.12.0";
export const TFR_ATTUNEMENT_REFUSAL_FLAG = "refusesAttunement";
export const TFR_FINAL_FORM_BONUS = 5;
export const TFR_FINAL_FORM_CHARGES = 15;
export const TFR_CLOAK_DISPLAY_NAME = "Cloak of Fey Paths";
export const TFR_CLOAK_LEGACY_NAMES = new Set(["Cloak of Verdant Paths", "Cloak of Feywilds"]);
export const TFR_CLOAK_ITEM_NAMES = new Set([TFR_CLOAK_DISPLAY_NAME, ...TFR_CLOAK_LEGACY_NAMES]);
export const TFR_STAGES = ["dormant", "awakened", "exalted"];
export const TFR_ACTIVITY_SLOTS = ["active1", "active2", "active3", "active4", "avatar", "signature"];
export const TFR_FEY_STEP_DEBOUNCE_MS = 1800;
export const TFR_FEY_STEP_RECENT = new Map();
export const TFR_FEY_STEP_IN_FLIGHT = new Set();
export const TFR_SAVE_AWARE_PENDING = new Map();
export const TFR_SAVE_AWARE_TIMEOUT_MS = 60000;
export const TFR_SAVE_AWARE_NATIVE_DELAY_MS = 1200;
export const TFR_SAVE_AWARE_WORKFLOW_CACHE_MS = 15000;
export const TFR_SAVE_AWARE_WORKFLOWS = [];
// Resolves when the ready hook's item repairs have finished; batch operations wait for it so
// they never rebuild the same relic copies or write relic state at the same time.
export let TFR_STARTUP_SYNC = Promise.resolve();
export function TFRSetStartupSync(promise) {
  TFR_STARTUP_SYNC = promise;
}
export const TFR_RELIC_LOCKS = new Map();

/**
 * Translate a user-facing English string.
 * The English text stays in the code as the source of truth; its translation key is a
 * stable hash of that text, so tools/i18n-extract.cjs can regenerate lang/en.json and
 * report missing translations. Use {name} placeholders instead of template literals.
 * @param {string} text            English source text (must be a plain string literal).
 * @param {object} [data]          Values for {placeholders}.
 * @returns {string}
 */
/** A class name with its indefinite article: "a Ranger", "an Oracle". */
export function TFRWithArticle(name) {
  const text = String(name || "").trim();
  return `${/^[aeiou]/i.test(text) ? "an" : "a"} ${text}`;
}

export function TFRT(text, data) {
  // Text written into world documents uses the world's relic content language (see TFRInContentLanguage).
  if (TFR_CONTENT_SCOPE > 0 && TFR_CONTENT_DICTIONARY) {
    return TFRFormatPlaceholders(TFR_CONTENT_DICTIONARY[TFRTranslationKey(text)] ?? text, data);
  }
  const key = `${TFR_MODULE_ID}.${TFRTranslationKey(text)}`;
  const i18n = globalThis.game?.i18n;
  if (i18n?.has?.(key, false)) return data ? i18n.format(key, data) : i18n.localize(key);
  return TFRFormatPlaceholders(text, data);
}

function TFRFormatPlaceholders(text, data) {
  if (!data) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in data ? String(data[name]) : match));
}

/**
 * Languages with relic content (data/i18n/<lang>.json and lang/<lang>.json).
 * To add a language, build lang/<lang>.json and data/i18n/<lang>.json, then add it here
 * and to module.json "languages".
 */
export const TFR_CONTENT_LANGUAGES = { en: "English" };
let TFR_CONTENT_SCOPE = 0;
let TFR_CONTENT_DICTIONARY = null;

/**
 * The world's relic content language. Items, descriptions and the lore journal are written in
 * this language whichever GM writes them; the interface still follows each user's own language.
 */
export function TFRContentLanguage() {
  let lang = null;
  try {
    lang = globalThis.game?.settings?.get?.(TFR_MODULE_ID, "contentLanguage");
  } catch (error) {
    lang = null;
  }
  lang ||= globalThis.game?.i18n?.lang || "en";
  return lang in TFR_CONTENT_LANGUAGES ? lang : "en";
}

/** Runs a synchronous builder so that TFRT returns text in the content language. */
export function TFRInContentLanguage(fn) {
  TFR_CONTENT_SCOPE += 1;
  try {
    return fn();
  } finally {
    TFR_CONTENT_SCOPE -= 1;
  }
}

/** Wraps a synchronous document builder with TFRInContentLanguage. */
export function TFRContentScoped(fn) {
  return function (...args) {
    return TFRInContentLanguage(() => fn.apply(this, args));
  };
}

/** FNV-1a hash of the English text; must match tools/i18n-extract.cjs. */
function TFRTranslationKey(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `t${hash.toString(36)}`;
}
export const TFR_SAVE_AWARE_AUTO_APPLY = false;

function TFRNotify(level, message) {
  const text = String(message ?? "");
  const method = ui?.notifications?.[level] || ui?.notifications?.info;
  if (typeof method !== "function") {
    console[level === "error" ? "error" : level === "warn" ? "warn" : "info"](text);
    return;
  }

  try {
    method.call(ui.notifications, text);
  } catch (err) {
    console.warn(`The First Relics notification failed (${level}): ${text}`, err);
  }
}

export const TFRNotifyInfo = message => TFRNotify("info", message);
export const TFRNotifyWarn = message => TFRNotify("warn", message);
const TFRNotifyError = message => TFRNotify("error", message);


/**
 * Relic data in the world's language. data/relics.json is the canonical English source;
 * data/i18n/<lang>.json overlays translated text by relic id (see TFRApplyContentOverlay).
 */
export async function TFRLoadRelics() {
  const relics = await TFRLoadCanonicalRelics();
  const overlay = await TFRContentOverlay();
  return overlay ? relics.map(relic => TFRApplyContentOverlay(relic, overlay[relic.id])) : relics;
}

let TFR_CANONICAL_RELICS_PROMISE = null;

/** Untranslated English relic data. Fetched once per session; each caller gets its own copy. */
export async function TFRLoadCanonicalRelics() {
  TFR_CANONICAL_RELICS_PROMISE ??= fetch("modules/the-first-relics/data/relics.json")
    .then(response => response.json())
    .catch(error => {
      TFR_CANONICAL_RELICS_PROMISE = null; // let the next call retry
      throw error;
    });
  // Relics registered by add-on modules follow the ones that ship with this module.
  return [...structuredClone(await TFR_CANONICAL_RELICS_PROMISE), ...TFRRegisteredRelicData()];
}

const TFR_CONTENT_OVERLAY_PROMISES = new Map();

/**
 * Loads the content language's relic overlay (data/i18n/<lang>.json) and interface strings
 * (lang/<lang>.json, used for text written into documents) once per session.
 * Resolves to null for English or a missing overlay.
 */
function TFRContentOverlay() {
  const lang = TFRContentLanguage();
  if (!TFR_CONTENT_OVERLAY_PROMISES.has(lang)) {
    const fetchJson = path => fetch(`modules/${TFR_MODULE_ID}/${path}`)
      .then(response => (response.ok ? response.json() : null))
      .catch(() => null);
    const promise = lang === "en"
      ? Promise.resolve([null, {}])
      : Promise.all([fetchJson(`data/i18n/${lang}.json`), fetchJson(`lang/${lang}.json`)]);
    TFR_CONTENT_OVERLAY_PROMISES.set(lang, promise.then(([overlay, strings]) => {
      TFR_CONTENT_DICTIONARY = strings?.[TFR_MODULE_ID] || strings || {};
      if (overlay) TFRRegisterLocalizedIdentifiers(overlay);
      return overlay;
    }));
  }
  return TFR_CONTENT_OVERLAY_PROMISES.get(lang);
}

let TFR_KNOWN_NAMES_PROMISE = null;

/** relicId -> every generated name of that relic: English, legacy and each content language. */
export function TFRKnownRelicNames() {
  TFR_KNOWN_NAMES_PROMISE ??= (async () => {
    const names = new Map();
    const add = (relicId, name) => {
      if (!relicId || !name) return;
      if (!names.has(relicId)) names.set(relicId, new Set());
      names.get(relicId).add(name);
    };
    for (const relic of await TFRLoadCanonicalRelics()) add(relic.id, relic.name);
    for (const name of TFR_CLOAK_LEGACY_NAMES) add("cloak_feywilds", name);
    for (const lang of Object.keys(TFR_CONTENT_LANGUAGES).filter(code => code !== "en")) {
      const overlay = await fetch(`modules/${TFR_MODULE_ID}/data/i18n/${lang}.json`)
        .then(response => (response.ok ? response.json() : null))
        .catch(() => null);
      for (const [relicId, data] of Object.entries(overlay || {})) add(relicId, data?.name);
    }
    return names;
  })();
  return TFR_KNOWN_NAMES_PROMISE;
}

/**
 * Replaces text in a relic with its translation. Only strings that already exist in the
 * English data are replaced; ids, numbers and other mechanics are never touched.
 * Arrays of objects with an `id` are translated by id, other arrays by index.
 * The overlay's `abilities` map (slot -> name) becomes `relic.abilityNames`.
 */
function TFRApplyContentOverlay(relic, overlay) {
  if (!overlay) return relic;
  const localized = TFRMergeTranslatedText(relic, overlay);
  if (overlay.abilities) localized.abilityNames = { ...overlay.abilities };
  return localized;
}

export const TFR_FEY_STEP_NAMES = new Set(["fey step"]);

/**
 * A few Cloak of Fey Paths helpers recognise the item and its abilities by name
 * (legacy items without flags, dnd5e chat cards). Teach them the translated names too.
 */
function TFRRegisterLocalizedIdentifiers(overlay) {
  const cloak = overlay?.cloak_feywilds;
  if (!cloak) return;
  if (cloak.name) TFR_CLOAK_ITEM_NAMES.add(cloak.name);
  for (const [slot, name] of Object.entries(cloak.abilities || {})) {
    if (name) TFR_CLOAK_ABILITY_SLOTS_BY_LABEL[String(name).trim().toLowerCase()] = slot;
  }
  if (cloak.abilities?.active1) TFR_FEY_STEP_NAMES.add(String(cloak.abilities.active1).trim().toLowerCase());
}

function TFRMergeTranslatedText(base, translated) {
  if (translated === undefined || translated === null) return base;
  if (typeof base === "string") return typeof translated === "string" && translated ? translated : base;
  if (Array.isArray(base)) {
    if (Array.isArray(translated)) return base.map((value, index) => TFRMergeTranslatedText(value, translated[index]));
    if (typeof translated === "object") {
      return base.map(value => (value && typeof value === "object" && "id" in value)
        ? TFRMergeTranslatedText(value, translated[value.id])
        : value);
    }
    return base;
  }
  if (base && typeof base === "object" && typeof translated === "object") {
    const merged = { ...base };
    for (const [key, value] of Object.entries(translated)) {
      if (key in base && key !== "id") merged[key] = TFRMergeTranslatedText(base[key], value);
    }
    return merged;
  }
  return base;
}


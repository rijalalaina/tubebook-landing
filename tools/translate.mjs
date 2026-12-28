// Fills the translation catalogs.
//
//   node tools/translate.mjs --dry-run
//   node tools/translate.mjs
//   node tools/translate.mjs --locale fr --page index
//   node tools/translate.mjs --provider openai
//   node tools/translate.mjs --app ../youtube-ebook-creator
//
// --app is the app's own repo. The help page tells people which button to
// press, so a name in bold that is also a name in the app has to be the word
// the app shows in that language. They are read from its catalogs.
//
// The key is read from the shell, or from the app repo's .env beside this one.
// See tools/ai-provider.mjs — this repo deliberately stores no secrets.
//
// ── What this is and is not ───────────────────────────────────────────────
// It fills GAPS. Any key already present in a catalog is left exactly as it
// is, so a translation someone corrected by hand is never overwritten by a
// later run. That is what makes the machine pass and human review able to
// coexist: correct a string once and it stays corrected forever.
//
// It writes after every batch. Eighteen thousand words across seven languages
// is a long job, and losing an hour of it to one network error at the end
// would be the kind of failure that makes people not re-run it.
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LOCALES, DEFAULT_LOCALE, PAGES } from "./i18n.mjs";
import { loadEnv, pickProvider, completeJson } from "./ai-provider.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BATCH = 30;

const argv = process.argv.slice(2);
const envArg = argv.indexOf("--env") >= 0 ? argv[argv.indexOf("--env") + 1] : null;
loadEnv(envArg);
const flag = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : null;
};
const DRY = argv.includes("--dry-run");
const onlyLocale = flag("locale");
const onlyPage = flag("page");

const targets = LOCALES.filter(
  (l) => l.code !== DEFAULT_LOCALE && (!onlyLocale || l.code === onlyLocale),
);
const pages = PAGES.filter((p) => !onlyPage || p === onlyPage);

const NAMES = {
  fr: "French", es: "Spanish", pt: "Brazilian Portuguese", de: "German",
  ru: "Russian", zh: "Simplified Chinese", ko: "Korean", ar: "Modern Standard Arabic",
};

/** How each language speaks to the reader. The model changes its mind between batches otherwise. */
const ADDRESS = {
  fr: "Address the reader as « vous », never « tu ».",
  es: "Address the reader as «tú», never «usted».",
  pt: "Address the reader as «você».",
  de: "Address the reader as „Sie“, never „du“.",
  ru: "Address the reader as «вы», in lower case.",
  zh: "Address the reader as 您 or leave the pronoun out.",
  ko: "Write polite Korean in the 하십시오/해요 register that Korean software uses (~합니다, ~하세요), never 반말. Leave the pronoun out; never write 당신.",
  ar: "Address the reader in the second person masculine singular, as software in Arabic does.",
};

/** English label → { key } for every short text the app shows. */
async function appLabels(dir) {
  const catalogs = join(dir, "src/lib/i18n/catalogs");
  if (!existsSync(join(catalogs, "en"))) return null;
  const keys = new Map();
  for (const file of readdirSync(join(catalogs, "en"))) {
    if (!file.endsWith(".ts") || file === "index.ts") continue;
    const { default: texts } = await import(pathToFileURL(join(catalogs, "en", file)).href);
    for (const [key, text] of Object.entries(texts ?? {})) {
      if (typeof text !== "string" || text.length > 40) continue;
      if (!keys.has(text)) keys.set(text, []);
      keys.get(text).push(key);
    }
  }
  return {
    keys,
    texts: (code) => JSON.parse(readFileSync(join(catalogs, `${code}.json`), "utf8")),
  };
}

/** The names in bold that are also names in the app, with the app's word for them. */
function labelsIn(entries, app, texts) {
  const found = new Map();
  if (!app) return found;
  for (const [, source] of entries) {
    for (const [, inner] of source.matchAll(/<strong>([^<]+)<\/strong>/g)) {
      const words = new Set((app.keys.get(inner) ?? []).map((k) => texts[k]).filter(Boolean));
      if (words.size) found.set(inner, [...words]);
    }
  }
  return found;
}

function system(language, code, labels) {
  return `You are translating the interface and marketing copy of TubeBook, a web app that turns YouTube videos and articles into publishable ebooks. Produce the ${language} version.

VOICE
- Translate for READERS of ${language}, not word for word. Marketing copy that reads like a translation does not sell. Write the sentence a ${language} copywriter would have written to make the same point.
- Keep the register: direct, confident, plain. Not corporate, not breathless.
- Keep it roughly the same LENGTH. This text sits in fixed layouts — buttons, nav items and cards — and a label three times longer than the English breaks the page it lives in.

GLOSSARY — translate these the SAME way every time
- "ebook": in a language written in the Latin alphabet, keep the English word "ebook" — it is the product's own vocabulary, and rendering it as "livre numérique" in one sentence and "ebook" in the next makes one product look like two. In a language NOT written in the Latin alphabet (Russian, Arabic, Chinese), use that language's own word: a Latin stem cannot take a Russian case ending, and Latin letters inside Arabic break the direction of the line.
- "credit" / "credits" — the app's currency. Pick the natural word in ${language} and use only that one, everywhere.
- "lead magnet" stays "lead magnet". It is marketing jargon with no settled translation, and the people buying this software use the English term.
- "outline", "chapter", "cover", "source" — ordinary words, translate them naturally, but pick one rendering per word and keep to it.

WHAT MUST NOT CHANGE
- "TubeBook" is a brand name and is never translated or transliterated.
- Product and company names stay as they are: YouTube, Amazon, KDP, Kindle, Audible, ACX, Kobo, Stripe, PDF, DOCX, EPUB, PPTX, MP3, WAV, ID3.
- Numbers, prices, credit amounts, percentages, file sizes and technical specs stay EXACTLY as written. They are facts about the product, not phrasing.
- HTML entities (&amp; &rsquo; &mdash; &nbsp; &times;) must be reproduced byte for byte. They are markup: "&" alone would corrupt the page.
- Placeholders in braces like {count} keep their exact spelling. They are replaced with values at runtime.
- Some strings contain inline HTML: <strong>, <em>, <code>. Reproduce every one of these tags exactly, in the same order, opener and closer both. They mark emphasis INSIDE the sentence — put them around the words that carry the emphasis in ${language}, which may not be the same position as in English. Do not add tags that were not there, and do not translate the tag names.

${labels.size ? `NAMES OF BUTTONS AND SCREENS
Where one of these stands between <strong> and </strong>, it is the name of something in the app. Use exactly the app's own ${language} word for it. Where several are given, take the one that fits a button or a screen.
${[...labels].map(([en, words]) => `- "${en}": ${words.map((w) => `"${w}"`).join(" or ")}`).join("\n")}

` : ""}FORM
- ${ADDRESS[code]}
- A string that is a button or a nav label stays a label — no final period, no sentence.
- Keep any leading or trailing spaces exactly as given.
- Preserve capitalisation CONVENTION, not the letters: English title case becomes whatever that language uses for a heading.

Reply with a JSON object mapping each input id to its ${language} translation. No commentary, no markdown fence.`;
}

/**
 * The inline tags a translated string may contain.
 *
 * Kept in step with INLINE in i18n.mjs: those are the tags the extractor now
 * leaves inside a sentence, so those are the ones a translation is allowed to
 * carry back. Anything else that looks like a tag is escaped.
 */
const INLINE_TAG =
  /<\/?(?:strong|em|b|i|code|small|mark|u|sub|sup)(?:\s[^<>]*)?>/gi;

/** The tag's identity for comparison: name and whether it closes, no attributes. */
function tagName(tag) {
  return tag.toLowerCase().replace(/^<(\/?)\s*([a-z]+)[\s\S]*$/, "<$1$2>");
}

/**
 * Makes a translation safe to substitute back into the page.
 *
 * Two jobs. A bare "&" is not valid HTML and the model returns them freely —
 * "Recherche & KDP" where the source had "&amp;" — so it is re-encoded rather
 * than the translation thrown away, which is what used to happen to 302 good
 * strings in a run.
 *
 * And angle brackets are escaped EXCEPT the inline tags the sentence is
 * allowed to carry. Without that exception this function would turn every
 * <strong> the extractor now includes into &lt;strong&gt; and print the markup
 * on the page; without the escaping, a model that invents a tag would inject
 * it. Placeholdering the legitimate tags first is what lets both be true.
 */
function sanitize(text, source = "") {
  // Attributes come from the SOURCE tag at the same position, never from the
  // model: one <strong style="color:var(--amber2);"> in the copy is enough to
  // matter, and re-applying our own attributes means an invented
  // onclick= can never ride back in on a tag we allow.
  const fromSource = source.match(INLINE_TAG) ?? [];
  const kept = [];
  const withPlaceholders = text.replace(INLINE_TAG, (tag) => {
    const at = kept.length;
    kept.push(fromSource[at] ?? tagName(tag));
    return `\u0000${at}\u0000`;
  });
  const escaped = withPlaceholders
    .replace(/&(?![a-zA-Z][a-zA-Z0-9]*;|#\d+;|#x[0-9a-fA-F]+;)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped.replace(/\u0000(\d+)\u0000/g, (_, n) => kept[Number(n)]);
}

/**
 * What must survive translation: the placeholders, and the inline tags.
 *
 * A dropped {placeholder} leaves a hole in a sentence. A dropped <strong>
 * loses the emphasis the sentence was written around; an unbalanced one breaks
 * the page it is substituted into. The tag SEQUENCE is compared rather than
 * the set, so an opener without its closer is caught.
 */
function holes(text) {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
}

function tagShape(text) {
  return (text.match(INLINE_TAG) ?? []).map(tagName).join(",");
}

async function translateBatch(provider, entries, language, code, labels) {
  return completeJson(
    provider,
    system(language, code, labels),
    JSON.stringify(Object.fromEntries(entries), null, 1),
  );
}

let pending = 0;
const plan = [];

for (const { code, endonym } of targets) {
  for (const page of pages) {
    const enPath = join(ROOT, "i18n", `${page}.en.json`);
    if (!existsSync(enPath)) continue;
    const en = JSON.parse(readFileSync(enPath, "utf8"));
    const outPath = join(ROOT, "i18n", `${page}.${code}.json`);
    const have = existsSync(outPath) ? JSON.parse(readFileSync(outPath, "utf8")) : {};
    const missing = Object.entries(en).filter(([k]) => !(k in have));
    if (missing.length) {
      pending += missing.length;
      plan.push({ code, endonym, page, outPath, have, missing });
    }
  }
}

if (DRY) {
  for (const p of plan) console.log(`${p.code}/${p.page}: ${p.missing.length} to translate`);
  const words = plan.reduce(
    (n, p) => n + p.missing.reduce((m, [, v]) => m + v.split(/\s+/).length, 0), 0);
  console.log(`\n${pending} strings, about ${words.toLocaleString()} words`);
  console.log(`${Math.ceil(pending / BATCH)} requests`);
  process.exit(0);
}

const provider = pickProvider(flag("provider"));
console.log(`translating with ${provider.name} (${provider.model})\n`);
let rejected = 0;
const app = await appLabels(resolve(flag("app") ?? join(ROOT, "../youtube-ebook-creator")));
if (!app) console.log("the app's repo is not beside this one: pass --app, or names of buttons are guessed\n");

for (const { code, endonym, page, outPath, have, missing } of plan) {
  const language = NAMES[code] ?? endonym;
  const texts = app ? app.texts(code) : {};
  for (let i = 0; i < missing.length; i += BATCH) {
    const slice = missing.slice(i, i + BATCH);
    const label = `${code}/${page} ${i + 1}-${i + slice.length}/${missing.length}`;
    try {
      const labels = labelsIn(slice, app, texts);
      const got = await translateBatch(provider, slice, language, code, labels);
      let kept = 0;
      for (const [k, source] of slice) {
        const v = got[k];
        if (typeof v !== "string" || !v.trim()) continue;
        const clean = sanitize(v, source);
        if (holes(source) !== holes(clean) || tagShape(source) !== tagShape(clean)) {
          rejected++;
          continue;
        }
        for (const [, inner] of source.matchAll(/<strong>([^<]+)<\/strong>/g)) {
          const words = labels.get(inner);
          if (words && !words.some((w) => clean.includes(`<strong>${w}</strong>`))) {
            console.log(`  look at ${code}/${page} ${k}: "${inner}" is ${words.join(" / ")} in the app`);
          }
        }
        have[k] = clean;
        kept++;
      }
      writeFileSync(outPath, JSON.stringify(have, null, 2) + "\n");
      console.log(`${label}  +${kept}`);
    } catch (err) {
      // Carry on: one failed batch should not abandon the other six languages.
      // The gap stays in the catalog and the next run picks it up.
      console.error(`${label}  FAILED — ${err.message}`);
    }
  }
}

if (rejected) console.log(`\n${rejected} rejected (entity or placeholder changed) — re-run to retry`);
console.log("\ndone — now run: node tools/build.mjs");

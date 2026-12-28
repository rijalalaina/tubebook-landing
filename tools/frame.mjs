// What every page of the site has in common: the head, the header and the
// footer. Written here once, and put into the English pages by extract.mjs and
// build.mjs, which carry them on to the other languages.
//
// Edit them HERE. Between the markers in a page, a change is overwritten.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PAGES } from "./i18n.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APP = "https://app.tubebook.org";

/** A changed file gets a new address, so nobody keeps an old one from before. */
const file = (name) =>
  `/${name}?v=${createHash("sha1").update(readFileSync(join(ROOT, name))).digest("hex").slice(0, 8)}`;

// Runs before the page is drawn, or a reader of the dark theme would see a
// white flash first. In order: what they chose here or in the app, then what
// their computer is set to, then dark. header.js has the button.
const THEME = `(function(){var t,d=document.documentElement;try{t=(document.cookie.match(/(?:^|; )tubebook_theme=(light|dark)/)||[])[1]||localStorage.getItem("tubebook-theme")}catch(e){}var k=t?t==="dark":!matchMedia("(prefers-color-scheme: light)").matches;d.classList.toggle("dark",k);document.querySelector('meta[name="theme-color"]').content=k?"#08090d":"#ffffff"})()`;

const head = () => `<meta name="theme-color" content="#ffffff" />
<script>${THEME}</script>
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-tubebook_32x32.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Outfit:wght@400;500;600;700&display=swap" />
<link rel="stylesheet" href="${file("brand.css")}" />
<script src="${file("header.js")}" defer></script>`;

const header = (page) => {
  const at = (p) => (p === page ? ' class="active" aria-current="page"' : "");
  return `<nav class="site-nav">
  <div class="nav-in">
    <a href="/" class="nav-logo"><img class="logo-light" src="/assets/logo-light.png" width="152" height="40" alt="TubeBook" /><img class="logo-dark" src="/assets/logo-dark.png" width="152" height="40" alt="TubeBook" /></a>
    <div class="nav-links">
      <a href="/#features">Features</a>
      <a href="${APP}/outline">Free outline</a>
      <a href="${APP}/samples">Sample books</a>
      <a href="${APP}/convert">Convert</a>
      <a href="/#pricing">Pricing</a>
      <a href="/help"${at("help")}>Help</a>
    </div>
    <div class="nav-tools"><a href="${APP}/login" class="nav-login">Login</a></div>
    <a href="${APP}/signup" class="nav-cta">Start free</a>
  </div>
</nav>`;
};

const footer = () => `<footer class="site-foot">
  <p class="footer-note">TubeBook (tubebook.org) is an independent product and is <strong>not affiliated with any other entity or AI application operating under a similar name</strong>. TubeBook is sold exclusively through tubebook.org—we have no authorized resellers, lifetime deals, or unlimited plans.</p>
  <div class="footer-in">
    <div class="footer-brand">© <span class="year">2026</span> TubeBook. All rights reserved.</div>
    <div class="footer-links">
      <a href="${APP}/outline">Free outline</a>
      <a href="${APP}/samples">Sample books</a>
      <a href="${APP}/feedback">Feedback</a>
      <a href="${APP}/ideas">Book ideas</a>
      <a href="${APP}/convert">Free file converter</a>
      <a href="https://tubebook.org/kdp-spine-calculator">KDP Calculator</a>
      <a href="/help">Help &amp; Tutorials</a>
      <a href="/privacy">Privacy</a>
      <a href="/terms">Terms</a>
      <a href="/contact">Contact</a>
    </div>
  </div>
</footer>
<script src="${file("promo-banner.js")}" defer></script>`;

/** Puts the three parts into every English page. */
export function frame() {
  for (const page of [...PAGES, "kdp-spine-calculator"]) {
    const path = join(ROOT, `${page}.html`);
    const before = readFileSync(path, "utf8");
    let html = before;
    for (const [name, text] of [["head", head()], ["header", header(page)], ["footer", footer()]]) {
      const part = new RegExp(`(<!-- site:${name} -->)[\\s\\S]*?(<!-- /site:${name} -->)`);
      if (!part.test(html)) throw new Error(`${page}.html has no place for the ${name}`);
      html = html.replace(part, (_, a, b) => `${a}\n${text}\n${b}`);
    }
    if (html !== before) writeFileSync(path, html);
  }
}

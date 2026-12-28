// The header of every page: the languages, light or dark, and the phone menu.
//
// ── Why this is a script and not markup ───────────────────────────────────
// The pages are the source the extractor reads. A list of language names in
// them would be picked up as more English text to translate. A script is
// opaque to the extractor, so its few words are translated here.
//
// ── Why the two cookies have a domain ─────────────────────────────────────
// The app lives on app.tubebook.org and this site on tubebook.org. Scoped to
// ".tubebook.org", the language and the light or dark theme are one choice
// for both: whoever reads this page in French and dark opens the app in
// French and dark. The app reads and writes the same two cookies.
(function () {
  // The flags are those of the app (src/components/LocaleFlag.tsx).
  var LOCALES = [
    { code: "en", name: "English", dir: "ltr", flag: '<path fill="#012169" d="M0 0h24v16H0z"/><path d="M0 0l24 16M24 0L0 16" stroke="#fff" stroke-width="3.2"/><path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" stroke-width="1.2"/><path d="M12 0v16M0 8h24" stroke="#fff" stroke-width="5"/><path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="3"/>' },
    { code: "fr", name: "Français", dir: "ltr", flag: '<path fill="#002654" d="M0 0h8v16H0z"/><path fill="#fff" d="M8 0h8v16H8z"/><path fill="#CE1126" d="M16 0h8v16h-8z"/>' },
    { code: "es", name: "Español", dir: "ltr", flag: '<path fill="#AA151B" d="M0 0h24v16H0z"/><path fill="#F1BF00" d="M0 4h24v8H0z"/>' },
    { code: "pt", name: "Português", dir: "ltr", flag: '<path fill="#DA291C" d="M0 0h24v16H0z"/><path fill="#046A38" d="M0 0h9.6v16H0z"/><circle cx="9.6" cy="8" r="3.4" fill="#FFE900"/><circle cx="9.6" cy="8" r="2" fill="#DA291C"/>' },
    { code: "de", name: "Deutsch", dir: "ltr", flag: '<path d="M0 0h24v5.4H0z"/><path fill="#D00" d="M0 5.3h24v5.4H0z"/><path fill="#FFCE00" d="M0 10.6h24V16H0z"/>' },
    { code: "ru", name: "Русский", dir: "ltr", flag: '<path fill="#fff" d="M0 0h24v5.4H0z"/><path fill="#0039A6" d="M0 5.3h24v5.4H0z"/><path fill="#D52B1E" d="M0 10.6h24V16H0z"/>' },
    { code: "zh", name: "中文", dir: "ltr", flag: '<path fill="#DE2910" d="M0 0h24v16H0z"/><path fill="#FFDE00" d="M4.8 1.6l.94 2.91H8.8L6.33 6.29l.94 2.91L4.8 7.4 2.33 9.2l.94-2.91L.8 4.51h3.06z"/><g fill="#FFDE00"><circle cx="9.6" cy="1.6" r=".7"/><circle cx="11.2" cy="3.2" r=".7"/><circle cx="11.2" cy="5.6" r=".7"/><circle cx="9.6" cy="7.2" r=".7"/></g>' },
    { code: "ko", name: "한국어", dir: "ltr", flag: '<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#CD2E3A" d="M9 8a3 3 0 0 1 6 0a1.5 1.5 0 0 1-3 0a1.5 1.5 0 0 0-3 0z"/><path fill="#0047A0" d="M15 8a3 3 0 0 1-6 0a1.5 1.5 0 0 1 3 0a1.5 1.5 0 0 0 3 0z"/><g transform="rotate(-33 4.2 3.4)"><path d="M2.6 2.1h3.2v.6h-3.2zM2.6 3.1h3.2v.6h-3.2zM2.6 4.1h3.2v.6h-3.2z"/></g><g transform="rotate(33 19.8 3.4)"><path d="M18.2 2.1h3.2v.6h-3.2zM18.2 3.1h3.2v.6h-3.2zM18.2 4.1h3.2v.6h-3.2z"/></g><g transform="rotate(33 4.2 12.6)"><path d="M2.6 11.3h3.2v.6h-3.2zM2.6 12.3h3.2v.6h-3.2zM2.6 13.3h3.2v.6h-3.2z"/></g><g transform="rotate(-33 19.8 12.6)"><path d="M18.2 11.3h3.2v.6h-3.2zM18.2 12.3h3.2v.6h-3.2zM18.2 13.3h3.2v.6h-3.2z"/></g>' },
    { code: "ar", name: "العربية", dir: "rtl", flag: '<path fill="#006C35" d="M0 0h24v16H0z"/><path d="M6 6.4c1-1.6 2 1.2 3 0s2-1.6 3 0 2 1.2 3 0 1.6-1 3-.4" stroke="#fff" fill="none" stroke-linecap="round"/><path fill="#fff" d="M7.5 10.4H18l-1.2.9H7.5zM6.6 9.6h.8V12h-.8z"/>' },
  ];
  var WORDS = {
    en: ["Choose a language", "Switch to light theme", "Switch to dark theme", "Menu", "Interface language"],
    fr: ["Choisir une langue", "Passer au thème clair", "Passer au thème sombre", "Menu", "Langue de l’interface"],
    es: ["Elegir un idioma", "Cambiar al tema claro", "Cambiar al tema oscuro", "Menú", "Idioma de la interfaz"],
    pt: ["Escolher um idioma", "Mudar para o tema claro", "Mudar para o tema escuro", "Menu", "Idioma da interface"],
    de: ["Sprache wählen", "Zum hellen Design wechseln", "Zum dunklen Design wechseln", "Menü", "Sprache der Oberfläche"],
    ru: ["Выбрать язык", "Включить светлую тему", "Включить тёмную тему", "Меню", "Язык интерфейса"],
    zh: ["选择语言", "切换到浅色主题", "切换到深色主题", "菜单", "界面语言"],
    ko: ["언어 선택", "밝은 테마로 전환", "어두운 테마로 전환", "메뉴", "화면 언어"],
    ar: ["اختر لغة", "التبديل إلى المظهر الفاتح", "التبديل إلى المظهر الداكن", "القائمة", "لغة الواجهة"],
  };

  function icon(paths) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + "</svg>";
  }
  var GLOBE = icon('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>');
  var SUN = icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>');
  var MOON = icon('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>');
  var CHECK = icon('<path d="M20 6 9 17l-5-5"/>');
  var BARS = icon('<path d="M4 6h16M4 12h16M4 18h16"/>');

  function setCookie(name, value) {
    var domain = /(^|\.)tubebook\.org$/.test(location.hostname) ? ";domain=.tubebook.org" : "";
    document.cookie = name + "=" + value + ";path=/" + domain + ";max-age=31536000;samesite=lax";
  }

  document.querySelectorAll(".year").forEach(function (y) { y.textContent = new Date().getFullYear(); });

  var root = document.documentElement;
  var nav = document.querySelector(".site-nav");
  if (!nav) return;
  var bar = nav.querySelector(".nav-in");
  var links = nav.querySelector(".nav-links");
  var tools = nav.querySelector(".nav-tools");
  var words = WORDS[root.lang] || WORDS.en;

  // ── Light or dark ───────────────────────────────────────────────────────
  // The script in the head has already set the class; this is the button.
  var theme = document.createElement("button");
  theme.type = "button";
  theme.className = "icon-btn theme-btn";

  function chosen() {
    try {
      return (document.cookie.match(/(?:^|; )tubebook_theme=(light|dark)/) || [])[1] || localStorage.getItem("tubebook-theme");
    } catch (e) {
      return null;
    }
  }
  var light = matchMedia("(prefers-color-scheme: light)");
  function show(dark) {
    root.classList.toggle("dark", dark);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#08090d" : "#ffffff";
    theme.innerHTML = dark ? SUN : MOON;
    theme.title = words[dark ? 1 : 2];
    theme.setAttribute("aria-label", theme.title);
  }
  function refresh() {
    var c = chosen();
    show(c ? c === "dark" : !light.matches);
  }
  theme.addEventListener("click", function () {
    var next = root.classList.contains("dark") ? "light" : "dark";
    setCookie("tubebook_theme", next);
    try { localStorage.setItem("tubebook-theme", next); } catch (e) {}
    show(next === "dark");
  });
  light.addEventListener("change", refresh);
  // Changed in the app or in another tab since this page was drawn.
  addEventListener("pageshow", function (e) { if (e.persisted) refresh(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
  refresh();

  // ── Languages ───────────────────────────────────────────────────────────
  // Where are we? /fr/help -> ["fr", "help"]. The prefix is only a language if
  // it is one of ours: /privacy must not be read as a language.
  var codes = LOCALES.map(function (l) { return l.code; });
  var parts = location.pathname.split("/").filter(Boolean);
  var current = codes.indexOf(parts[0]) > 0 ? parts[0] : "en";
  var page = (current === "en" ? parts : parts.slice(1)).join("/");

  function languageList() {
    var list = document.createElement("div");
    list.className = "lang-menu";
    // The same title and check mark as the menu of the app.
    var title = document.createElement("p");
    title.textContent = words[4];
    list.appendChild(title);
    LOCALES.forEach(function (l) {
      var a = document.createElement("a");
      a.href = (l.code === "en" ? "/" : "/" + l.code + "/") + page;
      a.innerHTML = '<svg viewBox="0 0 24 16" preserveAspectRatio="none" aria-hidden="true">' + l.flag + "</svg>";
      // Each name in its own language and direction: whoever looks for theirs
      // reads that one, not English.
      var name = document.createElement("span");
      name.lang = l.code;
      name.dir = l.dir;
      name.textContent = l.name;
      a.appendChild(name);
      if (l.code === current) {
        a.setAttribute("aria-current", "true");
        a.insertAdjacentHTML("beforeend", CHECK);
      }
      a.addEventListener("click", function () {
        setCookie("tubebook_locale", l.code);
        a.href = a.href.split("#")[0] + location.hash;
      });
      list.appendChild(a);
    });
    return list;
  }

  var login = tools.querySelector(".nav-login");
  // The calculator exists in English only.
  if (!root.hasAttribute("data-english-only")) {
    var lang = document.createElement("div");
    lang.className = "lang";
    var globe = document.createElement("button");
    globe.type = "button";
    globe.className = "icon-btn";
    globe.innerHTML = GLOBE;
    globe.title = words[0];
    globe.setAttribute("aria-label", words[0]);
    globe.setAttribute("aria-expanded", "false");
    var openLang = function (open) {
      lang.classList.toggle("open", open);
      globe.setAttribute("aria-expanded", String(open));
    };
    globe.addEventListener("click", function () { openLang(!lang.classList.contains("open")); });
    document.addEventListener("click", function (e) { if (!lang.contains(e.target)) openLang(false); });
    lang.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { openLang(false); globe.focus(); }
    });
    lang.appendChild(globe);
    lang.appendChild(languageList());
    tools.insertBefore(lang, login);

    // Reading this page in this language is a choice the app honours too.
    setCookie("tubebook_locale", current);
  }
  tools.insertBefore(theme, login);

  // ── Phone and tablet menu ───────────────────────────────────────────────
  // The same links under the header, with "Login" and the languages.
  if (login) links.appendChild(login.cloneNode(true));
  if (!root.hasAttribute("data-english-only")) links.appendChild(languageList());
  var menu = document.createElement("button");
  menu.type = "button";
  menu.className = "icon-btn nav-menu-btn";
  menu.innerHTML = BARS;
  menu.setAttribute("aria-label", words[3]);
  menu.setAttribute("aria-expanded", "false");
  function openMenu(open) {
    nav.classList.toggle("nav-open", open);
    menu.setAttribute("aria-expanded", String(open));
  }
  menu.addEventListener("click", function () { openMenu(!nav.classList.contains("nav-open")); });
  links.addEventListener("click", function (e) { if (e.target.closest("a")) openMenu(false); });
  nav.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("nav-open")) { openMenu(false); menu.focus(); }
  });
  bar.appendChild(menu);
})();

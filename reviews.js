// What authors wrote about TubeBook, on the home page.
//
// They come from the app: Admin → Feedback publishes them and takes them
// down. The section stays hidden while there is none, and when the app does
// not answer.
(function () {
  var section = document.getElementById('reviews');
  if (!section) return;
  var lang = document.documentElement.lang || 'en';

  function add(parent, tag, text, cls) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  }

  function show(list) {
    if (!list.length) return;
    var grid = section.querySelector('.reviews-grid');
    list.slice(0, 6).forEach(function (r) {
      var n = Math.max(1, Math.min(5, Number(r.rating) || 1));
      var card = document.createElement('li');
      card.className = 'review';
      var stars = add(card, 'span', '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(n), 'review-stars');
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', n + ' / 5');
      add(card, 'blockquote', r.body).dir = 'auto';
      add(add(card, 'strong', ''), 'bdi', r.name);
      var about = add(card, 'small', '');
      if (r.role) {
        add(about, 'bdi', r.role);
        about.appendChild(document.createTextNode(' · '));
      }
      about.appendChild(document.createTextNode(new Date(r.at).toLocaleDateString(lang, { year: 'numeric', month: 'long' })));
      grid.appendChild(card);
    });
    section.hidden = false;
  }

  fetch('https://app.tubebook.org/api/public/testimonials', { mode: 'cors' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { show((d && d.testimonials) || []); })
    .catch(function () {});
})();

/* ОКей,Бро — поведение страниц. Данные: data/content.js (window.OKEYBRO) и data/products.js (window.OKEYBRO_PRODUCTS),
   рисунки — assets/js/sprite.js, разметка карточки — <template id="tpl-card">.
   Один файл на обе страницы: <body data-page="home"> — главная, data-page="catalog" — каталог с поиском и фильтрами. */
(function () {
  'use strict';

  /* ---------- данные: content.js + настройки из админки (settings.js) поверх ----------
     объекты — по ключам (store, socials, colors…), списки — целиком; разделы — из настроек, но категории из content.js,
     которых там нет (добавили позже), дописываются в свой раздел. Так же склеивают admin.js и tools/admin_server.py */
  function mergeSettings(base, over) {
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    Object.keys(over).forEach(function (k) {
      var b = base[k], o = over[k];
      if (o && typeof o === 'object' && !Array.isArray(o) && b && typeof b === 'object' && !Array.isArray(b)) {
        out[k] = {};
        Object.keys(b).forEach(function (x) { out[k][x] = b[x]; });
        Object.keys(o).forEach(function (x) { out[k][x] = o[x]; });
      } else out[k] = o;
    });
    if (Array.isArray(over.sections) && Array.isArray(base.sections)) {
      var have = {};
      out.sections = over.sections.map(function (s) {
        var c = (s.categories || []).slice();
        c.forEach(function (x) { have[x.id] = true; });
        return { id: s.id, title: s.title, text: s.text, icon: s.icon, categories: c };
      });
      base.sections.forEach(function (bs) {
        var s = out.sections.filter(function (x) { return x.id === bs.id; })[0];
        if (s) (bs.categories || []).forEach(function (c) { if (!have[c.id]) s.categories.push(c); });
      });
    }
    return out;
  }
  var data = mergeSettings(window.OKEYBRO || {}, window.OKEYBRO_SETTINGS || {});
  var store = data.store || {};
  var socials = data.socials || {};
  var sections = data.sections || [];
  var colorMap = data.colors || {};
  /* товары: канал (products.js, пишет tg_sync) + правки из админки (shop.js → edits) + добавленные вручную (shop.js → manual).
     status: active | hidden (не на сайте) | soldout (нет в наличии). Закреплённые (pin) — первыми, нет в наличии — в конце */
  var EDIT_FIELDS = ['title', 'category', 'price', 'oldPrice', 'badge', 'colors', 'sizes', 'description', 'photos', 'thumb', 'sku', 'status', 'pin'];   // как в tools/admin_server.py
  var products = (function () {
    var shop = window.OKEYBRO_SHOP || {};
    var edits = shop.edits || {};
    var channel = (window.OKEYBRO_PRODUCTS || []).map(function (p) {
      var e = p && edits[String(p.id)];
      if (!e) return p;
      var q = {};
      Object.keys(p).forEach(function (k) { q[k] = p[k]; });
      // правка цены сделана при другой цене в канале (её с тех пор поменяли) — действует цена канала
      var stale = ('priceWas' in e && Number(e.priceWas) !== Number(p.price || 0)) || ('oldPriceWas' in e && Number(e.oldPriceWas) !== Number(p.oldPrice || 0));
      EDIT_FIELDS.forEach(function (k) {
        if (stale && (k === 'price' || k === 'oldPrice')) return;
        if (k in e) q[k] = e[k];
      });
      return q;
    });
    var manual = (shop.manual || []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var all = manual.concat(channel).filter(function (p) { return p && p.id != null && p.title && p.status !== 'hidden'; });
    function rank(p) { return p.pin ? 0 : p.status === 'soldout' ? 2 : 1; }
    return all.map(function (p, i) { return [p, i]; })
      .sort(function (a, b) { return rank(a[0]) - rank(b[0]) || a[1] - b[1]; })
      .map(function (x) { return x[0]; });
  })();
  var root = document.documentElement;
  var page = document.body.dataset.page;
  var startProduct = new URLSearchParams(location.search).get('p');   // запоминаем до того, как каталог перепишет адрес
  var motion = root.classList.contains('motion');

  /* ---------- помощники ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // предлоги и союзы не остаются в конце строки
  function glue(s) { return String(s || '').replace(/(^|\s)(в|и|с|к|о|у|а|на|по|под|от|до|для|без|из|за|не)\s/gi, '$1$2 '); }
  function fromTemplate(id) { return document.getElementById(id).content.firstElementChild.cloneNode(true); }
  function plural(n, forms) {
    var a = n % 10, b = n % 100;
    return forms[a === 1 && b !== 11 ? 0 : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? 1 : 2];
  }
  function goods(n) { return n + ' ' + plural(n, ['товар', 'товара', 'товаров']); }
  var fmt = new Intl.NumberFormat('ru-RU');
  function rub(n) { return fmt.format(n).replace(/\s/g, ' ') + ' ₽'; }
  function money(n) { return Number(n) > 0 ? rub(Number(n)) : 'Цена в магазине'; }
  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* ---------- разделы и категории ---------- */
  var catById = {};
  var sectionById = {};
  sections.forEach(function (s) {
    sectionById[s.id] = s;
    (s.categories || []).forEach(function (c) { catById[c.id] = { id: c.id, title: c.title, icon: c.icon, section: s.id }; });
  });
  function sectionOf(p) { var c = catById[p.category]; return c ? c.section : (sections[0] || {}).id; }
  function catTitle(p) { var c = catById[p.category]; return c ? c.title : ''; }
  function colorHex(name) { return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(name || '') ? name : colorMap[name] || '#9a9a9a'; }
  var NEW_MS = (Number(data.newDays) || 14) * 864e5;
  function isOut(p) { return p.status === 'soldout'; }
  function isNew(p) { return !isOut(p) && (p.badge === 'Новинка' || (!p.badge && p.date && Date.now() - Date.parse(p.date) < NEW_MS)); }
  function isHit(p) { return !isOut(p) && p.badge === 'Хит'; }
  function isSale(p) { return !isOut(p) && Number(p.oldPrice) > Number(p.price) && Number(p.price) > 0; }
  function badgeOf(p) { return isOut(p) ? 'Нет в наличии' : p.badge || (isNew(p) ? 'Новинка' : ''); }
  function cover(p) { return p.thumb || (p.photos || [])[0] || ''; }
  function safeUrl(u) { return /^(assets\/|https:\/\/)/.test(u || '') ? u : ''; }
  // порядок в файле — от новых к старым (так пишет синхронизация)
  products.forEach(function (p, i) { p._i = i; });

  /* ---------- рисунок вещи: svg со ссылкой на символ из sprite.js ---------- */
  var ICONS = ['tee', 'polo', 'hoodie', 'zip', 'shirt', 'pants', 'shorts', 'puffer', 'vest', 'cap', 'beanie', 'bag', 'backpack',
    'waist', 'briefcase', 'duffel', 'belt', 'wallet', 'socks', 'underwear', 'suitcase'];
  function lightness(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  // attrs — для вложенного svg (x, y, width, height): класса .art у него нет, иначе CSS перебьёт размеры
  function garment(icon, color, attrs) {
    var c = colorHex(color);
    var l = lightness(c);
    var seam = l < 0.45 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)';
    var edge = l > 0.85 ? 'rgba(0,0,0,.14)' : 'none';
    var id = ICONS.indexOf(icon) >= 0 ? icon : 'tee';
    return '<svg ' + (attrs || 'class="art"') + ' viewBox="0 0 200 200" aria-hidden="true" style="color:' + c + ';--seam:' + seam + ';--edge:' + edge + '"><use href="#g-' + id + '"/></svg>';
  }
  // пустые категории показываем (их ждут по структуре клиента), кроме запасной «Другое»: её в ТЗ нет, туда синхронизация кладёт нераспознанное
  function hiddenCat(c) { return /-other$/.test(c.id) && !products.some(function (p) { return p.category === c.id; }); }
  function productIcon(p) { return p.icon || (catById[p.category] || {}).icon; }
  function imgEl(src, alt, lazy) {
    var img = document.createElement('img');
    img.src = src;
    img.alt = alt || '';
    if (lazy) img.loading = 'lazy';
    img.decoding = 'async';
    return img;
  }
  function media(box, p) {
    var src = safeUrl(cover(p));
    if (src) box.insertBefore(imgEl(src, p.title, true), box.firstChild);
    else box.insertAdjacentHTML('afterbegin', garment(productIcon(p), (p.colors || [])[0]));
  }

  /* ---------- всплывающее сообщение ---------- */
  var toastTimer = 0;
  function toast(text) {
    var el = $('#toast');
    // открытое окно (dialog) рисуется поверх всей страницы — сообщение кладём внутрь него, иначе его не видно
    var host = $$('dialog[open]').pop() || document.body;
    if (el.parentNode !== host) host.appendChild(el);
    el.textContent = text;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2600);
  }

  /* ---------- магазин и соцсети ---------- */
  var SOCIAL_NAMES = { telegram: 'Telegram', vk: 'ВКонтакте', tiktok: 'TikTok', instagram: 'Instagram' };
  // точка магазина на карте (content.js → store.lat / store.lon)
  var hasPoint = isFinite(store.lat) && isFinite(store.lon) && store.lat && store.lon;
  var point = hasPoint ? store.lon + ',' + store.lat : '';
  function renderStore() {
    // «ул.», «ТЦ», «г.» и номер дома/этажа не отрываются от соседнего слова при переносе
    function nb(s) { return String(s || '').replace(/(^|\s)(ул\.|г\.|ТЦ)\s/g, '$1$2 ').replace(/,\s(\d)/g, ', $1').replace(/(\d)\s(этаж)/g, '$1 $2'); }
    var place = nb([store.mall, store.floor].filter(Boolean).join(', '));
    $$('[data-store="place"]').forEach(function (el) { el.textContent = place; });
    $$('[data-store="city"]').forEach(function (el) { el.textContent = nb(store.city); });
    $$('[data-store="street"]').forEach(function (el) { el.textContent = nb(store.street); });
    // часы и телефон: пусто в content.js — строка прячется целиком (элемент с data-store-row)
    ['hours', 'phone'].forEach(function (k) {
      $$('[data-store="' + k + '"]').forEach(function (el) {
        var row = el.closest('[data-store-row]') || el;
        if (!store[k]) { row.hidden = true; return; }
        el.textContent = store[k];
        if (k === 'phone' && el.tagName === 'A') el.href = 'tel:' + store.phone.replace(/[^\d+]/g, '');
      });
    });
    var delivery = data.delivery || {};
    $$('[data-delivery]').forEach(function (el) { if (delivery[el.dataset.delivery]) el.textContent = glue(delivery[el.dataset.delivery]); });
    // «Открыть в Яндекс Картах» — карта с меткой магазина (ll обязателен: без него Яндекс центрирует на весь город)
    var q = encodeURIComponent(['Луганск', store.street].filter(Boolean).join(', '));
    var yandex = hasPoint ? 'https://yandex.ru/maps/?ll=' + point + '&z=17&pt=' + point + ',pm2dgl' : 'https://yandex.ru/maps/?text=' + q;
    $$('[data-map="yandex"]').forEach(function (a) { a.href = yandex; });
    // ссылка «Акции» в подвале: нет товаров со скидкой — не ведём на пустой каталог
    $$('[data-sale-link]').forEach(function (a) { a.hidden = !products.some(isSale); });
    $('#year').textContent = new Date().getFullYear();
  }
  // карта на странице: сначала заглушка, сам iframe Яндекса — по нажатию (без лишних мегабайт и cookie, не мешает листать на телефоне)
  function initMap() {
    var btn = $('#mapShow');
    if (!btn) return;
    if (!hasPoint) { btn.hidden = true; return; }
    btn.addEventListener('click', function () {
      var box = $('#mapBox');
      var f = document.createElement('iframe');
      f.src = 'https://yandex.ru/map-widget/v1/?ll=' + point + '&z=17&pt=' + point + ',pm2dgl';
      f.title = 'Карта: ' + [store.street, store.mall].filter(Boolean).join(', ');
      f.allowFullscreen = true;
      box.textContent = '';
      box.appendChild(f);
      box.classList.add('is-live');
      var go = $('[data-map="yandex"]');   // кнопка исчезла — фокус клавиатуры не теряем
      if (go) go.focus();
    });
  }
  // кнопки соцсетей (data-social), «Рюкзак Луганский» (data-rukzak) и менеджера (data-manager — для «Купить» и
  // «Заказать доставку»). Ссылки из content.js; пока её нет — кнопка видна и пишет «скоро добавим».
  // Ссылки соцсетей менеджеру не подставляются: Telegram магазина — канал, написать в него нельзя
  var manager = data.manager || {};
  var rukzak = data.rukzak || {};
  function renderSocials() {
    $$('[data-social], [data-manager], [data-rukzak]').forEach(function (a) {
      var key = a.dataset.social || a.dataset.manager || a.dataset.rukzak;
      var url = a.dataset.manager ? manager[key] : a.dataset.rukzak ? rukzak[key] : socials[key];
      if (/^https:\/\//.test(url || '')) { a.href = url; return; }
      a.href = '#';
      a.dataset.empty = '1';
      a.removeAttribute('target');
      a.title = 'Ссылка появится скоро';
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-empty]');
      if (!a) return;
      e.preventDefault();
      var key = a.dataset.social || a.dataset.manager || a.dataset.rukzak;
      toast(a.dataset.manager ? 'Ссылку на ' + SOCIAL_NAMES[key] + ' менеджера скоро добавим' : 'Ссылку на ' + SOCIAL_NAMES[key] + ' скоро добавим');
    });
  }

  /* ---------- избранное: хранится в этом браузере ---------- */
  // в хранилище — все id, в счётчике — только те, что сейчас на сайте: скрытый в админке товар вернётся — вернётся и в избранное
  var favs = [];
  try { favs = JSON.parse(localStorage.getItem('okeybro:fav') || '[]').filter(function (id) { return typeof id === 'number' || typeof id === 'string'; }); } catch (e) {}
  function liveFavs() { return favs.filter(function (id) { return products.some(function (p) { return p.id === id; }); }); }
  var favListeners = [];
  function isFav(id) { return favs.indexOf(id) >= 0; }
  function toggleFav(id) {
    var on = !isFav(id);
    if (on) favs.push(id); else favs.splice(favs.indexOf(id), 1);
    try { localStorage.setItem('okeybro:fav', JSON.stringify(favs)); } catch (e) {}
    // одна вещь может быть на странице несколько раз (лента, раздел, каталог)
    $$('.card__fav[data-id="' + id + '"]').forEach(function (b) { b.setAttribute('aria-pressed', String(on)); });
    updateFavCount();
    var btn = $('#favOpen');
    btn.classList.remove('is-bump');
    void btn.offsetWidth;
    btn.classList.add('is-bump');
    favListeners.forEach(function (f) { f(id, on); });
    return on;
  }
  function updateFavCount() {
    var b = $('#favCount');
    var n = liveFavs().length;
    b.textContent = n;
    b.hidden = !n;
    $('#favOpen').setAttribute('aria-label', 'Избранное' + (n ? ': ' + n : ''));
  }
  function initFavLink() {
    updateFavCount();
    $('#favOpen').addEventListener('click', function (e) {
      if (liveFavs().length) return;
      e.preventDefault();
      toast('В избранном пока пусто — нажмите ♡ на карточке');
    });
  }

  /* ---------- карточка товара ---------- */
  // sizePrices (из tg_sync OVERRIDES) — своя цена у размера (чемоданы S/M/L): без выбранного размера «от …»
  function priceFor(p, size) {
    var sp = p.sizePrices;
    if (sp && size && Number(sp[size]) > 0) return Number(sp[size]);
    if (sp) { var v = Object.keys(sp).map(function (k) { return Number(sp[k]); }).filter(function (n) { return n > 0; }); if (v.length) return Math.min.apply(null, v); }
    return Number(p.price);
  }
  function priceText(p, size) {
    var n = priceFor(p, size);
    return (p.sizePrices && !(size && p.sizePrices[size]) && n > 0 ? 'от ' : '') + money(n);
  }
  function priceEl(el, p, size) {
    el.textContent = priceText(p, size);
    if (isSale(p) && !p.sizePrices) {
      var s = document.createElement('s');
      s.textContent = rub(Number(p.oldPrice));
      el.appendChild(document.createTextNode(' '));
      el.appendChild(s);
    }
  }
  function cardEl(p, i) {
    var el = fromTemplate('tpl-card');
    el.style.setProperty('--i', i || 0);
    if (isOut(p)) el.classList.add('is-out');
    media($('.card__media', el), p);
    var badge = $('.card__badge', el);
    var b = badgeOf(p) || (isSale(p) ? 'Скидка' : '');
    if (b) { badge.textContent = b; badge.hidden = false; badge.classList.toggle('is-hit', b === 'Хит'); }
    var fav = $('.card__fav', el);
    fav.dataset.id = p.id;
    fav.setAttribute('aria-pressed', String(isFav(p.id)));
    fav.setAttribute('aria-label', 'В избранное: ' + p.title);
    fav.addEventListener('click', function () { toast(toggleFav(p.id) ? 'Добавлено в избранное' : 'Убрано из избранного'); });
    $('.card__cat', el).textContent = catTitle(p);
    var open = $('.card__open', el);
    open.textContent = p.title;
    open.addEventListener('click', function () { openProduct(p); });
    priceEl($('.card__price', el), p);
    var dots = $('.dots', el);
    (p.colors || []).forEach(function (c) {
      var li = document.createElement('li');
      li.style.background = colorHex(c);
      li.title = c;
      dots.appendChild(li);
    });
    if (!dots.children.length) dots.hidden = true;
    return el;
  }

  /* ---------- окно товара ---------- */
  var dialog = $('#product');
  var current = null;
  var photoIndex = 0;
  function showPhoto(p, i) {
    var box = $('#pMedia');
    box.textContent = '';
    photoIndex = i;
    var photos = (p.photos || []).map(safeUrl).filter(Boolean);
    if (photos.length) {
      // тап по фото — на весь экран с приближением (двумя пальцами, двойным тапом), значок лупы — подсказка
      var zoom = document.createElement('button');
      zoom.type = 'button';
      zoom.className = 'modal__zoom';
      zoom.setAttribute('aria-label', 'Открыть фото на весь экран');
      zoom.appendChild(imgEl(photos[i], p.title));
      zoom.insertAdjacentHTML('beforeend', '<span class="modal__zoom-ico" aria-hidden="true"><svg><use href="#i-search"/></svg></span>');
      zoom.addEventListener('click', function () { openViewer(p); });
      box.appendChild(zoom);
    } else box.innerHTML = garment(productIcon(p), (p.colors || [])[0]);
    $$('#pThumbs button').forEach(function (b, k) { b.setAttribute('aria-current', String(k === i)); });
  }

  /* ---------- фото на весь экран: PhotoSwipe 5 (assets/vendor, MIT; тот же, что на сайте «КОМФОРТ») ----------
     Грузится только по первому нажатию на фото. Окно товара — <dialog> в верхнем слое, поэтому просмотрщик
     вставляем внутрь него (appendToEl), иначе он окажется под окном. Размеров фото в products.js нет:
     до загрузки — квадрат, потом настоящий размер и refreshSlideContent. */
  var PSWP_JS = new URL('assets/vendor/photoswipe/photoswipe.esm.min.js', document.baseURI).href;
  var PSWP_CSS = 'assets/vendor/photoswipe/photoswipe.css';
  var pswpLoading = null, viewer = null, viewerOpening = false, photoSizes = {};
  function loadViewer() {
    if (!pswpLoading) {
      var css = new Promise(function (resolve) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = PSWP_CSS;
        link.onload = link.onerror = resolve;   // дождаться стилей — иначе мелькнёт неоформленный просмотрщик
        document.head.appendChild(link);
      });
      pswpLoading = Promise.all([import(PSWP_JS), css])
        .then(function (r) { return r[0].default; })
        .catch(function (err) { pswpLoading = null; throw err; });   // нет сети — следующий тап попробует снова
    }
    return pswpLoading;
  }
  function measure(pswp, index) {
    var items = pswp.options.dataSource;
    var item = items[(index + items.length) % items.length];
    if (photoSizes[item.src] || item.measuring) return;
    item.measuring = true;
    var img = new Image();
    img.onload = function () {
      photoSizes[item.src] = { w: img.naturalWidth, h: img.naturalHeight };
      item.width = img.naturalWidth;
      item.height = img.naturalHeight;
      if (viewer === pswp) pswp.refreshSlideContent(items.indexOf(item));
    };
    img.onerror = function () { item.measuring = false; };
    img.src = item.src;
  }
  function openViewer(p) {
    var photos = (p.photos || []).map(safeUrl).filter(Boolean);
    if (!photos.length || viewer || viewerOpening) return;
    viewerOpening = true;   // двойной тап не должен открыть два просмотрщика
    loadViewer().then(function (PhotoSwipe) {
      viewerOpening = false;
      if (current !== p || !dialog.open) return;   // окно успели закрыть, пока грузился скрипт
      var pswp = new PhotoSwipe({
        dataSource: photos.map(function (src) {
          var s = photoSizes[src] || { w: 1200, h: 1200 };
          return { src: src, width: s.w, height: s.h, alt: p.title };
        }),
        index: photoIndex,
        appendToEl: dialog,
        bgOpacity: 1,   // сквозь полупрозрачный фон просвечивали кнопки окна товара
        showHideAnimationType: 'fade',
        maxZoomLevel: 3,   // фото на сайте до 1280 px — сильнее приближать бессмысленно
        closeTitle: 'Закрыть', zoomTitle: 'Увеличить', arrowPrevTitle: 'Предыдущее фото', arrowNextTitle: 'Следующее фото',
        errorMsg: 'Фото не загрузилось', indexIndicatorSep: ' из '
      });
      pswp.on('change', function () { [0, 1, -1].forEach(function (d) { measure(pswp, pswp.currIndex + d); }); });
      pswp.on('close', function () { if (current === p) showPhoto(p, pswp.currIndex); });   // в окне товара — то же фото
      pswp.on('destroy', function () {
        viewer = null;
        var z = $('.modal__zoom', dialog);   // showPhoto пересоздал кнопку — PhotoSwipe вернул бы фокус на удалённую
        if (z && dialog.open) z.focus({ preventScroll: true });
      });
      viewer = pswp;
      pswp.init();
      [0, 1, -1].forEach(function (d) { measure(pswp, pswp.currIndex + d); });
    }, function () {
      viewerOpening = false;
      // модуль не грузится, если сайт открыт двойным кликом (file://) или нет сети
      toast(location.protocol === 'file:' ? 'Фото на весь экран — только когда сайт открыт через run.bat' : 'Не получилось открыть фото — проверьте интернет');
    });
  }
  // Esc / «Назад» на Android при открытом просмотре закрывают только просмотр, окно товара остаётся
  dialog.addEventListener('cancel', function (e) { if (viewer) { e.preventDefault(); viewer.close(); } });
  dialog.addEventListener('close', function () { if (viewer) viewer.destroy(); });
  function openProduct(p) {
    current = p;
    var thumbs = $('#pThumbs');
    thumbs.textContent = '';
    var photos = (p.photos || []).map(safeUrl).filter(Boolean);
    if (photos.length > 1) {
      photos.forEach(function (src, i) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Фото ' + (i + 1));
        b.appendChild(imgEl(src, '', true));
        b.addEventListener('click', function () { showPhoto(p, i); });
        li.appendChild(b);
        thumbs.appendChild(li);
      });
    }
    thumbs.hidden = photos.length < 2;
    showPhoto(p, 0);
    var crumbs = $('#pCrumbs');
    crumbs.textContent = '';
    var sec = sectionById[sectionOf(p)];
    if (sec) {
      var a1 = document.createElement('a');
      a1.href = 'catalog.html?section=' + sec.id;
      a1.textContent = sec.title;
      crumbs.appendChild(a1);
      if (catById[p.category]) {
        crumbs.appendChild(document.createTextNode(' / '));
        var a2 = document.createElement('a');
        a2.href = 'catalog.html?section=' + sec.id + '&cat=' + encodeURIComponent(p.category);
        a2.textContent = catTitle(p);
        crumbs.appendChild(a2);
      }
    }
    var badge = $('#pBadge');
    var b = badgeOf(p) || (isSale(p) ? 'Скидка' : '');
    badge.textContent = b;
    badge.hidden = !b;
    badge.classList.toggle('is-hit', b === 'Хит');
    $('#pTitle').textContent = p.title;
    priceEl($('#pPrice'), p);
    var sku = $('#pSku');
    sku.textContent = p.sku ? 'Артикул: ' + p.sku : '';
    sku.hidden = !p.sku;
    // нет в наличии: вместо «Купить» — вопрос менеджеру о поступлении (кнопка «Написать менеджеру» открывает то же окно заказа)
    var out = isOut(p);
    $$('#product .modal__buy [data-order]').forEach(function (b) { b.hidden = out; });
    $('#pOut').hidden = !out;
    // выбор цвета и размера — попадают в сообщение менеджеру. Цвет по умолчанию — первый (он на рисунке), размер — если он один
    sel = { color: (p.colors || [])[0] || '', size: (p.sizes || []).length === 1 ? p.sizes[0] : '' };
    renderPick('#pColors', '#pColorsBox', p.colors || [], 'color', true);
    renderPick('#pSizes', '#pSizesBox', p.sizes || [], 'size', false);
    var desc = $('#pDesc');
    desc.textContent = p.description || '';
    desc.hidden = !p.description;
    paintModalFav();
    openDialog(dialog);
    $('.modal__close', dialog).focus();
  }
  var sel = { color: '', size: '' };
  function renderPick(listSel, boxSel, values, key, swatch) {
    var list = $(listSel);
    list.textContent = '';
    values.forEach(function (v) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pick__item' + (swatch ? ' pick__item--color' : '');
      if (swatch) {
        var sw = document.createElement('i');
        sw.className = 'swatch';
        sw.style.background = colorHex(v);
        b.appendChild(sw);
      }
      b.appendChild(document.createTextNode(v));
      b.setAttribute('aria-pressed', String(sel[key] === v));
      b.addEventListener('click', function () {
        sel[key] = sel[key] === v && !swatch ? '' : v;   // размер можно снять повторным нажатием
        $$('button', list).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b && sel[key] === v)); });
        paintPickNames();
      });
      li.appendChild(b);
      list.appendChild(li);
    });
    $(boxSel).hidden = !values.length;
    paintPickNames();
  }
  function paintPickNames() {
    $('#pColorName').textContent = sel.color;
    $('#pSizeName').textContent = sel.size || 'выберите';
    $('#pSizeName').classList.toggle('is-empty', !sel.size);
    if (current && current.sizePrices) priceEl($('#pPrice'), current, sel.size);   // цена выбранного размера
  }
  function paintModalFav() {
    var on = current && isFav(current.id);
    var b = $('#pFav');
    b.setAttribute('aria-pressed', String(!!on));
    $('span', b).textContent = on ? 'В избранном' : 'В избранное';
  }
  function openDialog(d) { if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); }
  function closeDialog(d) { if (d.close) d.close(); else d.removeAttribute('open'); }
  function initModal() {
    $$('dialog.modal').forEach(function (d) {
      d.addEventListener('click', function (e) {
        if (e.target === d || e.target.closest('[data-close]')) closeDialog(d);   // клик по затемнению или крестику
      });
    });
    $('#pFav').addEventListener('click', function () {
      if (!current) return;
      toggleFav(current.id);
      paintModalFav();
    });
    initOrder();
  }

  /* ---------- заказ без оплаты на сайте: «Купить» / «Заказать доставку» → сообщение менеджеру в Telegram или ВКонтакте ----------
     Telegram и ВК не дают подставить текст в чат по ссылке, поэтому сайт готовит текст и копирует его при нажатии кнопки */
  var orderDialog = $('#order');
  var orderMode = 'buy';
  var ORDER_TEXTS = {
    buy: { kicker: 'Без оплаты на сайте', title: 'Купить', intro: 'Хочу купить' },
    delivery: { kicker: 'Доставка ' + ((data.delivery || {}).area || ''), title: 'Заказать доставку', intro: 'Хочу заказать доставку' },
    // товар «нет в наличии» (статус из админки)
    ask: { kicker: 'Нет в наличии', title: 'Спросить о поступлении', intro: 'Подскажите, будет ли снова в наличии',
      text: 'Напишите менеджеру — он подскажет, когда ждать поступление, или предложит похожую вещь.' },
    // категория пока без товаров на сайте (кнопка в каталоге, data-cat — название категории)
    cat: { kicker: 'Скоро на сайте', title: 'Спросить о наличии',
      text: 'Напишите менеджеру — он расскажет, что из этой категории есть в магазине, и пришлёт фото.' },
  };
  var orderCat = '';
  function productUrl(p) {
    if (!/^https?:/.test(location.protocol)) return '';   // открыто двойным кликом — ссылка менеджеру бесполезна
    return new URL('catalog.html?p=' + encodeURIComponent(p.id), location.href).href;
  }
  function orderMessage(mode, p) {
    var lines = ['Здравствуйте!'];
    if (p) {
      var parts = [p.title];
      if (sel.size) parts.push('размер ' + sel.size);
      if (sel.color) parts.push('цвет ' + sel.color);
      lines.push(ORDER_TEXTS[mode].intro + ': ' + parts.join(', ') + (priceFor(p, sel.size) > 0 ? ' — ' + priceText(p, sel.size) : '') + '.');
      if ((p.sizes || []).length && !sel.size && mode !== 'ask') lines.push('Размер подскажите, пожалуйста.');
      var url = productUrl(p);
      if (url) lines.push(url);
    } else if (mode === 'cat') lines.push('Подскажите, что есть в наличии' + (orderCat ? ' в категории «' + orderCat + '»' : '') + '?');
    else lines.push(mode === 'delivery' ? 'Хочу заказать доставку.' : 'Хочу сделать заказ.');
    if (mode === 'delivery') lines.push('Адрес доставки: ');
    return lines.join('\n');
  }
  function openOrder(mode, p) {
    orderMode = mode;
    var t = ORDER_TEXTS[mode];
    var delivery = data.delivery || {};
    $('#oKicker').textContent = t.kicker;
    $('#oTitle').textContent = t.title;
    $('#oText').textContent = glue(t.text || (mode === 'delivery' ? delivery.text : delivery.buyText));
    var item = $('#oItem');
    item.hidden = !p;
    if (p) {
      var pic = $('#oPic');
      pic.textContent = '';
      var src = safeUrl(cover(p));
      if (src) pic.appendChild(imgEl(src, '')); else pic.innerHTML = garment(productIcon(p), sel.color || (p.colors || [])[0]);
      $('#oName').textContent = p.title;
      $('#oMeta').textContent = [sel.size ? 'Размер ' + sel.size : (p.sizes || []).length ? 'Размер — уточнит менеджер' : '', sel.color].filter(Boolean).join(' · ');
      $('#oPrice').textContent = priceText(p, sel.size);
    }
    var msg = $('#oMsg');
    msg.value = orderMessage(mode, p);
    openDialog(orderDialog);
    $('.order__go .btn', orderDialog).focus();
  }
  function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
    } catch (e) {}
    return Promise.resolve(fallback());
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      orderDialog.appendChild(ta);   // внутри открытого окна — иначе фокус не уйдёт из модального окна
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove();
      return ok;
    }
  }
  function initOrder() {
    // кнопки «Купить» / «Заказать доставку»: в окне товара — с этим товаром, на главной — без товара
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-order]');
      if (!b) return;
      var inProduct = !!b.closest('#product');
      orderCat = b.dataset.cat || '';
      openOrder(b.dataset.order, inProduct ? current : null);
    });
    $('#oCopy').addEventListener('click', function () {
      copyText($('#oMsg').value).then(function (ok) { toast(ok ? 'Сообщение скопировано' : 'Не получилось скопировать — выделите текст вручную'); });
    });
    // переход к менеджеру: сначала копируем сообщение, ссылка открывается сама (у пустой ссылки сработает «скоро добавим»)
    $$('.order__go [data-manager]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (a.dataset.empty) return;
        copyText($('#oMsg').value).then(function (ok) { if (ok) toast('Сообщение скопировано — вставьте его в чат'); });
      });
    });
  }
  // ссылка на товар (?p=<id>) — открыть его окно; так менеджер по ссылке из сообщения видит, о какой вещи речь
  function openFromUrl() {
    if (!startProduct) return;
    var p = products.filter(function (x) { return String(x.id) === startProduct; })[0];
    if (p) openProduct(p);
  }

  /* ---------- поиск: слова → начала слов товара («ремни» найдёт «ремень», «кошельки» — «кошелёк») ---------- */
  function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); }
  function terms(q) {
    return norm(q).split(/[^a-zа-я0-9]+/).filter(Boolean).map(function (w) {
      return w.length > 3 ? w.slice(0, Math.max(3, w.length - 3)) : w;   // грубое отсечение окончания
    });
  }
  products.forEach(function (p) {
    var sec = sectionById[sectionOf(p)] || {};
    p._words = norm([p.title, catTitle(p), sec.title, (p.colors || []).join(' '), (p.sizes || []).join(' '), p.description].join(' '))
      .split(/[^a-zа-я0-9]+/).filter(Boolean);
  });
  function matches(p, ts) {
    return ts.every(function (t) { return p._words.some(function (w) { return w.indexOf(t) === 0; }); });
  }

  /* ---------- шапка: меню на телефоне, поиск, шапка ниже после прокрутки ---------- */
  function initBar() {
    var bar = $('#bar');
    var burger = $('#burger');
    function close() { root.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }
    burger.addEventListener('click', function () {
      var open = !root.classList.contains('menu-open');
      if (open) { closeSearch(); root.style.setProperty('--menu-top', Math.round(bar.getBoundingClientRect().bottom) + 'px'); }
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
    });
    $$('#nav > a').forEach(function (a) { a.addEventListener('click', close); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); closeSearch(); } });
    // окно расширили до ПК при открытом меню — снимаем блокировку прокрутки
    var wide = matchMedia('(min-width: 1280px)');   // как в main.css: с 1280 px меню в строку
    var onWide = function () { if (wide.matches) close(); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else wide.addListener(onWide);
    // шапка ниже после прокрутки. Пороги с запасом: сжатие шапки (−16 px) сдвигает страницу, и браузер поправляет прокрутку —
    // с одним порогом 60 px шапка сжималась-разжималась по кругу и логотип дёргался
    var on = false;
    function onScroll() {
      var now = on ? scrollY > 20 : scrollY > 80;
      if (now === on || root.classList.contains('menu-open')) return;
      on = now;
      bar.classList.toggle('is-scrolled', on);
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // поиск в шапке: подсказки — до 6 товаров, по Enter — каталог с ?q=
    var form = $('#searchBar');
    var input = $('#searchInput');
    var openBtn = $('#searchOpen');
    var list = $('#suggest');
    function openSearch() {
      close();
      form.hidden = false;
      openBtn.setAttribute('aria-expanded', 'true');
      input.focus();
    }
    function closeSearch() {
      if (form.hidden) return;
      form.hidden = true;
      openBtn.setAttribute('aria-expanded', 'false');
    }
    openBtn.addEventListener('click', function () { if (form.hidden) openSearch(); else closeSearch(); });
    $('#searchClose').addEventListener('click', closeSearch);
    input.addEventListener('input', function () {
      list.textContent = '';
      var ts = terms(input.value);
      if (!ts.length) return;
      var found = products.filter(function (p) { return matches(p, ts); });
      found.slice(0, 6).forEach(function (p) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'suggest__item';
        var pic = document.createElement('span');
        pic.className = 'suggest__pic';
        var src = safeUrl(cover(p));
        if (src) pic.appendChild(imgEl(src, '', true)); else pic.innerHTML = garment(productIcon(p), (p.colors || [])[0]);
        var name = document.createElement('span');
        name.className = 'suggest__name';
        name.textContent = p.title;
        var small = document.createElement('small');
        small.textContent = catTitle(p);
        name.appendChild(small);
        var price = document.createElement('span');
        price.className = 'suggest__price';
        price.textContent = priceText(p);
        b.appendChild(pic);
        b.appendChild(name);
        b.appendChild(price);
        b.addEventListener('click', function () { closeSearch(); openProduct(p); });
        li.appendChild(b);
        list.appendChild(li);
      });
      var all = document.createElement('li');
      all.className = 'suggest__all';
      if (found.length) {
        var a = document.createElement('a');
        a.href = 'catalog.html?q=' + encodeURIComponent(input.value.trim());
        a.textContent = 'Все результаты: ' + goods(found.length) + ' →';
        all.appendChild(a);
      } else all.textContent = 'Ничего не нашлось — попробуйте другое слово';
      list.appendChild(all);
    });
    // в каталоге поиск из шапки не перезагружает страницу, а переносит запрос в поле каталога
    form.addEventListener('submit', function (e) {
      if (page !== 'catalog' || !catalogSearch) return;
      e.preventDefault();
      closeSearch();
      catalogSearch(input.value);
    });
  }
  var catalogSearch = null;

  /* ---------- огромный логотип (слайдер, подвал): копия букв символа #logo прямо в svg ----------
     Через <use> отдельные буквы не анимировать — поэтому копируем пути. Буквы с 7-й («Бро») на первом экране — контуром */
  var OUTLINE_FROM = 6;
  function initLogo() {
    var paths = $$('#logo path');
    $$('svg[data-logo]').forEach(function (svg) {
      var giant = svg.classList.contains('giant');
      paths.forEach(function (p, i) {
        var c = p.cloneNode(true);
        c.style.setProperty('--i', i);
        if (giant && i >= OUTLINE_FROM) c.setAttribute('class', 'o');
        svg.appendChild(c);
      });
    });
    var g = $('.giant');
    // кадр спустя — чтобы браузер успел нарисовать буквы внизу и подъём был виден
    if (g) requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add('is-ready'); }); });
  }

  /* ---------- появление при прокрутке ---------- */
  function initReveal() {
    var items = $$('[data-reveal]');
    if (!motion || !('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
    setTimeout(function () { items.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-in'); }); }, 2500);   // страховка
  }

  /* ==========================================================================
     ГЛАВНАЯ
     ========================================================================== */

  /* ---------- слайдер: автопрокрутка по окончании полоски-прогресса ---------- */
  function initSlider() {
    var hero = $('.hero');
    var slides = $$('.slide', hero);
    var n = slides.length;
    var dots = $('#dots');
    var cur = 0;
    $('#slideAll').textContent = pad(n);
    slides.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot';
      b.setAttribute('aria-label', 'Слайд ' + (i + 1));
      b.appendChild(document.createElement('i'));
      b.addEventListener('click', function () { show(i); });
      dots.appendChild(b);
    });
    function show(i) {
      cur = (i + n) % n;
      slides.forEach(function (s, k) {
        var on = k === cur;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', String(!on));
        s.inert = !on;
      });
      $$('.dot', dots).forEach(function (d, k) {
        d.classList.toggle('is-active', k === cur);
        if (k === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
      $('#slideNow').textContent = pad(cur + 1);
    }
    // полоска активного слайда дозаполнилась — следующий
    dots.addEventListener('animationend', function (e) { if (e.target.parentNode.classList.contains('is-active')) show(cur + 1); });
    // без анимаций («уменьшение движения» / энергосбережение в телефоне) полоска не идёт — листаем таймером, пауза та же
    if (!motion) {
      var wait = parseFloat(getComputedStyle(hero).getPropertyValue('--slide-time')) * 1000 || 6500, spent = 0, last = cur;
      setInterval(function () {
        if (last !== cur) { last = cur; spent = 0; }   // перелистнули вручную — отсчёт заново
        if (hero.classList.contains('is-paused') || document.hidden) return;
        spent += 250;
        if (spent >= wait) show(cur + 1);
      }, 250);
    }
    $$('[data-slide]', hero).forEach(function (b) { b.addEventListener('click', function () { show(cur + Number(b.dataset.slide)); }); });
    // пауза: курсор над слайдером, фокус внутри, вкладка скрыта
    function pause(on) { hero.classList.toggle('is-paused', on); }
    if (matchMedia('(hover: hover)').matches) {
      hero.addEventListener('mouseenter', function () { pause(true); });
      hero.addEventListener('mouseleave', function () { pause(false); });
    }
    // пауза при фокусе — только с клавиатуры: после тапа по точке или стрелке фокус остаётся на кнопке, и слайдер вставал насовсем
    hero.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) pause(true); });
    hero.addEventListener('focusout', function () { pause(false); });
    document.addEventListener('visibilitychange', function () { pause(document.hidden); });
    hero.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
    // свайп на телефоне
    var x0 = null, y0 = 0;
    hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    show(0);
  }

  /* ---------- бегущая строка, бренды, о магазине ---------- */
  function renderTicker() {
    var words = (data.ticker || []).map(function (w) { return '<span>' + escapeHtml(w) + '</span><svg class="ticker__star"><use href="#i-star"/></svg>'; }).join('');
    if (!words) { $('.ticker').hidden = true; return; }
    // дважды подряд, чтобы лента замыкалась без шва
    $('#ticker').innerHTML = '<div>' + words + words + '</div><div>' + words + words + '</div>';
  }
  function renderBrands() {
    var brands = data.brands || [];
    if (!brands.length) return;
    var list = $('#brandList');
    brands.forEach(function (b) {
      var li = document.createElement('li');
      li.textContent = b;
      list.appendChild(li);
    });
    $('#brands').hidden = false;
  }
  function renderAbout() {
    var box = $('#aboutText');
    (data.about || []).forEach(function (t) {
      var p = document.createElement('p');
      p.textContent = glue(t);
      box.appendChild(p);
    });
    if (!box.children.length) box.closest('.about').hidden = true;
  }

  /* ---------- ленты «Новинки» и «Хиты продаж» ---------- */
  function renderTrack(id, list, section) {
    var track = $('#' + id);
    if (!list.length) { $('#' + section).hidden = true; return; }   // нет таких товаров — ленты нет
    list.slice(0, 12).forEach(function (p, i) { track.appendChild(cardEl(p, i)); });
    var prev = $('[data-track="' + id + '"][data-dir="-1"]');
    var next = $('[data-track="' + id + '"][data-dir="1"]');
    function update() {
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    }
    [prev, next].forEach(function (b) {
      b.addEventListener('click', function () { track.scrollBy({ left: Number(b.dataset.dir) * track.clientWidth * 0.9, behavior: motion ? 'smooth' : 'auto' }); });
    });
    track.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  }

  /* ---------- разделы на главной: заголовок, категории-ссылки, 4 свежих товара ---------- */
  function renderSectionPreviews() {
    var box = $('#sectionPreviews');
    sections.forEach(function (s) {
      var list = products.filter(function (p) { return sectionOf(p) === s.id; });
      if (!list.length) return;
      var sec = document.createElement('section');
      sec.className = 'sec sect';
      sec.id = 'sec-' + s.id;
      sec.setAttribute('aria-labelledby', 'sect-' + s.id);
      sec.innerHTML = '<div class="wrap"><header class="row-head" data-reveal><div><h2 class="h-up"></h2><p class="row-note"></p></div>' +
        '<a class="more"></a></header><ul class="pills" data-reveal></ul><div class="grid grid--4"></div></div>';
      var h = $('h2', sec);
      h.id = 'sect-' + s.id;
      h.textContent = s.title;
      $('.row-note', sec).textContent = glue(s.text);
      var more = $('.more', sec);
      more.href = 'catalog.html?section=' + s.id;
      more.textContent = 'Смотреть все · ' + list.length;
      var pills = $('.pills', sec);
      (s.categories || []).forEach(function (c) {
        // все категории из структуры клиента, и пустые тоже: товары в них добавят позже (в каталоге — «Скоро на сайте»)
        if (hiddenCat(c)) return;
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.className = 'pill';
        a.href = 'catalog.html?section=' + s.id + '&cat=' + encodeURIComponent(c.id);
        a.textContent = c.title;   // только название: без значка и числа (просьба клиента)
        li.appendChild(a);
        pills.appendChild(li);
      });
      var grid = $('.grid', sec);
      list.slice(0, 4).forEach(function (p, i) { grid.appendChild(cardEl(p, i)); });
      box.appendChild(sec);
    });
  }

  /* ---------- манифест: слова «проявляются» по мере прокрутки ---------- */
  function initManifest() {
    var p = $('#manifest');
    if (!p) return;
    // каждое слово — в span; <em> остаются подчёркнутыми
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { wrap(n); return; }
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var s = document.createElement('span');
          s.className = 'w';
          s.textContent = part;
          frag.appendChild(s);
        });
        n.parentNode.replaceChild(frag, n);
      });
    })(p);
    var words = $$('.w', p);
    if (!motion) return;
    var last = -1;
    function paint() {
      var r = p.getBoundingClientRect();
      // 0, когда верх абзаца у низа экрана; 1, когда низ абзаца на середине экрана
      var k = (innerHeight - r.top) / (innerHeight * .5 + r.height);
      var n = Math.max(0, Math.min(words.length, Math.round(k * words.length)));
      if (n === last) return;
      last = n;
      words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    }
    var frame = 0;
    addEventListener('scroll', function () { cancelAnimationFrame(frame); frame = requestAnimationFrame(paint); }, { passive: true });
    addEventListener('resize', paint);
    paint();
  }

  function initHome() {
    initSlider();
    renderTicker();
    renderTrack('newTrack', products.filter(isNew), 'new');
    renderSectionPreviews();
    renderTrack('hitsTrack', products.filter(isHit), 'hits');
    renderBrands();
    renderAbout();
    initManifest();
  }

  /* ==========================================================================
     КАТАЛОГ: раздел, поиск, фильтры (категория, размер, цвет, цена, отметки), сортировка.
     Состояние — в адресе страницы (?section=acc&cat=belts&q=…): ссылку можно отправить. Адрес меняется без новых
     записей в истории (replaceState) — «Назад» уводит со страницы каталога, а не по шагам фильтров.
     ========================================================================== */
  var PAGE = 24;
  var SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '3XL', '4XL', '5XL'];   // tg_sync пишет 3XL как XXXL
  function sizeRank(s) {
    var i = SIZE_ORDER.indexOf(String(s).toUpperCase());
    if (i >= 0) return i;
    var n = parseFloat(s);
    return isNaN(n) ? 1e6 : 100 + n;   // числовые — после буквенных, «One size» и прочее — в конце
  }

  function initCatalog() {
    var FLAGS = { new: isNew, hit: isHit, sale: isSale, fav: function (p) { return isFav(p.id); } };
    var FLAG_NAMES = { new: 'Новинки', hit: 'Хиты продаж', sale: 'Со скидкой', fav: 'Избранное' };
    var st = readUrl();
    var shown = PAGE;

    function list(v) { return v ? v.split(',').filter(Boolean) : []; }
    function readUrl() {
      var q = new URLSearchParams(location.search);
      var s = {
        section: sectionById[q.get('section')] ? q.get('section') : 'all',
        cats: list(q.get('cat')).filter(function (c) { return catById[c] && !hiddenCat(catById[c]); }),
        sizes: list(q.get('size')),
        colors: list(q.get('color')),
        min: (q.get('min') || '').replace(/\D/g, ''),
        max: (q.get('max') || '').replace(/\D/g, ''),
        q: q.get('q') || '',
        sort: ['new', 'cheap', 'dear', 'name'].indexOf(q.get('sort')) >= 0 ? q.get('sort') : 'new',
        flags: {},
      };
      Object.keys(FLAGS).forEach(function (f) { s.flags[f] = q.get(f) === '1'; });
      return s;
    }
    function writeUrl() {
      var q = new URLSearchParams();
      if (st.section !== 'all') q.set('section', st.section);
      if (st.cats.length) q.set('cat', st.cats.join(','));
      if (st.sizes.length) q.set('size', st.sizes.join(','));
      if (st.colors.length) q.set('color', st.colors.join(','));
      if (st.min) q.set('min', st.min);
      if (st.max) q.set('max', st.max);
      if (st.q.trim()) q.set('q', st.q.trim());
      if (st.sort !== 'new') q.set('sort', st.sort);
      Object.keys(FLAGS).forEach(function (f) { if (st.flags[f]) q.set(f, '1'); });
      var s = q.toString();
      try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (e) {}   // file:// в части браузеров не даёт менять адрес
    }

    // проходит ли товар все фильтры, кроме перечисленных (для счётчиков у вариантов фильтра)
    function pass(p, except) {
      except = except || [];
      if (except.indexOf('section') < 0 && st.section !== 'all' && sectionOf(p) !== st.section) return false;
      if (except.indexOf('cats') < 0 && st.cats.length && st.cats.indexOf(p.category) < 0) return false;
      if (except.indexOf('sizes') < 0 && st.sizes.length && !(p.sizes || []).some(function (s) { return st.sizes.indexOf(s) >= 0; })) return false;
      if (except.indexOf('colors') < 0 && st.colors.length && !(p.colors || []).some(function (c) { return st.colors.indexOf(c) >= 0; })) return false;
      var price = Number(p.price) || 0;
      var lo = Number(st.min) || 0, hi = Number(st.max) || 0;
      if (lo && hi && lo > hi) { var t = lo; lo = hi; hi = t; }   // «от» больше «до» — считаем, что перепутали местами
      if (lo && (!price || price < lo)) return false;
      if (hi && (!price || price > hi)) return false;
      for (var f in FLAGS) if (st.flags[f] && !FLAGS[f](p)) return false;
      var ts = terms(st.q);
      if (ts.length && !matches(p, ts)) return false;
      return true;
    }
    function inSection(p) { return st.section === 'all' || sectionOf(p) === st.section; }
    function sorted(arr) {
      var by = {
        new: function (a, b) { return a._i - b._i; },
        cheap: function (a, b) { return (Number(a.price) || 1e12) - (Number(b.price) || 1e12) || a._i - b._i; },   // без цены — в конец
        dear: function (a, b) { return (Number(b.price) || -1) - (Number(a.price) || -1) || a._i - b._i; },
        name: function (a, b) { return a.title.localeCompare(b.title, 'ru'); },
      }[st.sort];
      return arr.slice().sort(by);
    }

    /* --- разделы-вкладки --- */
    function renderTabs() {
      var box = $('#tabs');
      box.textContent = '';
      [{ id: 'all', title: 'Все товары' }].concat(sections).forEach(function (s) {
        var n = products.filter(function (p) { return (s.id === 'all' || sectionOf(p) === s.id) && pass(p, ['section', 'cats']); }).length;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tab';
        b.dataset.fkey = 'tab:' + s.id;
        b.setAttribute('aria-pressed', String(st.section === s.id));
        b.textContent = s.title + ' ';
        var small = document.createElement('small');
        small.textContent = n;
        b.appendChild(small);
        b.addEventListener('click', function () {
          st.section = s.id;
          st.cats = st.cats.filter(function (c) { return s.id === 'all' || catById[c].section === s.id; });
          shown = PAGE;
          update();
        });
        box.appendChild(b);
      });
    }

    /* --- группы фильтров --- */
    function checkItem(label, checked, count, onChange, swatch) {
      var li = document.createElement('li');
      var l = document.createElement('label');
      l.className = 'check' + (count ? '' : ' is-empty');
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.fkey = 'chk:' + label;
      input.checked = checked;
      input.addEventListener('change', function () { onChange(input.checked); });
      l.appendChild(input);
      if (swatch) {
        var sw = document.createElement('i');
        sw.className = 'swatch';
        sw.style.background = swatch;
        l.appendChild(sw);
      }
      var t = document.createElement('span');
      t.textContent = label;
      l.appendChild(t);
      var c = document.createElement('small');
      c.textContent = count;
      l.appendChild(c);
      li.appendChild(l);
      return li;
    }
    function toggleIn(arr, v, on) {
      var i = arr.indexOf(v);
      if (on && i < 0) arr.push(v);
      if (!on && i >= 0) arr.splice(i, 1);
      shown = PAGE;
      update();
    }
    // категорий почти 30: во «Всех товарах» список не выводим (только уже выбранные — чтобы их можно было снять),
    // категории появляются, когда выбран раздел во вкладках
    function renderCats() {
      var box = $('#fCats');
      box.textContent = '';
      var all = st.section === 'all';
      sections.forEach(function (s) {
        if (!all && st.section !== s.id) return;
        // категории без товаров тоже показываем (серым, с нулём): их ждут в структуре сайта, товары добавят позже
        var cats = (s.categories || []).filter(function (c) { return (!all || st.cats.indexOf(c.id) >= 0) && !hiddenCat(c); });
        if (all && cats.length) {
          var h = document.createElement('li');
          h.className = 'checks__head';
          h.textContent = s.title;
          box.appendChild(h);
        }
        cats.forEach(function (c) {
          var n = products.filter(function (p) { return p.category === c.id && pass(p, ['cats']); }).length;
          box.appendChild(checkItem(c.title, st.cats.indexOf(c.id) >= 0, n, function (on) { toggleIn(st.cats, c.id, on); }));
        });
      });
      $('#fCatsBox').hidden = !box.querySelector('.check');
      $('#fCatsHint').hidden = !all;
    }
    function renderSizes() {
      var box = $('#fSizes');
      box.textContent = '';
      var all = [];
      products.forEach(function (p) { if (inSection(p)) (p.sizes || []).forEach(function (s) { if (all.indexOf(s) < 0) all.push(s); }); });
      all.sort(function (a, b) { return sizeRank(a) - sizeRank(b) || String(a).localeCompare(String(b)); });
      all.forEach(function (s) {
        var n = products.filter(function (p) { return (p.sizes || []).indexOf(s) >= 0 && pass(p, ['sizes']); }).length;
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'size' + (n ? '' : ' is-empty');
        b.dataset.fkey = 'size:' + s;
        b.textContent = s;
        b.setAttribute('aria-pressed', String(st.sizes.indexOf(s) >= 0));
        b.setAttribute('aria-label', 'Размер ' + s + ': ' + goods(n));
        b.addEventListener('click', function () { toggleIn(st.sizes, s, st.sizes.indexOf(s) < 0); });
        li.appendChild(b);
        box.appendChild(li);
      });
      $('#fSizesBox').hidden = !all.length;
    }
    function renderColors() {
      var box = $('#fColors');
      box.textContent = '';
      var all = [];
      products.forEach(function (p) { if (inSection(p)) (p.colors || []).forEach(function (c) { if (all.indexOf(c) < 0) all.push(c); }); });
      // порядок — как в content.js (colors), незнакомые — в конце
      var order = Object.keys(colorMap);
      all.sort(function (a, b) { return (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999); });
      all.forEach(function (c) {
        var n = products.filter(function (p) { return (p.colors || []).indexOf(c) >= 0 && pass(p, ['colors']); }).length;
        box.appendChild(checkItem(c, st.colors.indexOf(c) >= 0, n, function (on) { toggleIn(st.colors, c, on); }, colorHex(c)));
      });
      $('#fColorsBox').hidden = !all.length;
    }

    /* --- выбранные фильтры чипами --- */
    function activeList() {
      var out = [];
      st.cats.forEach(function (c) { out.push([catById[c].title, function () { toggleIn(st.cats, c, false); }]); });
      st.sizes.forEach(function (s) { out.push(['Размер ' + s, function () { toggleIn(st.sizes, s, false); }]); });
      st.colors.forEach(function (c) { out.push([c, function () { toggleIn(st.colors, c, false); }]); });
      if (st.min || st.max) out.push([(st.min ? 'от ' + rub(+st.min) : '') + (st.min && st.max ? ' ' : '') + (st.max ? 'до ' + rub(+st.max) : ''), function () { st.min = st.max = ''; $('#fMin').value = $('#fMax').value = ''; update(); }]);
      Object.keys(FLAGS).forEach(function (f) { if (st.flags[f]) out.push([FLAG_NAMES[f], function () { st.flags[f] = false; update(); }]); });
      return out;
    }
    function renderActive() {
      var box = $('#activeChips');
      box.textContent = '';
      var act = activeList();
      if (st.q.trim()) act.unshift(['«' + st.q.trim() + '»', function () { setQuery(''); }]);
      act.forEach(function (a) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'achip';
        b.textContent = a[0];
        b.setAttribute('aria-label', 'Убрать фильтр: ' + a[0]);
        b.insertAdjacentHTML('beforeend', '<svg aria-hidden="true"><use href="#i-close"/></svg>');
        b.addEventListener('click', a[1]);
        box.appendChild(b);
      });
      if (act.length > 1) {
        var r = document.createElement('button');
        r.type = 'button';
        r.className = 'achip achip--reset';
        r.textContent = 'Сбросить всё';
        r.addEventListener('click', reset);
        box.appendChild(r);
      }
      box.hidden = !act.length;
      var n = activeList().length;
      $('#fCount').textContent = n;
      $('#fCount').hidden = !n;
    }

    /* --- заголовок страницы по разделу --- */
    function renderHead() {
      var sec = sectionById[st.section];
      var onlyFlag = Object.keys(FLAGS).filter(function (f) { return st.flags[f]; });
      var title = sec ? sec.title : onlyFlag.length === 1 ? FLAG_NAMES[onlyFlag[0]] : 'Каталог';
      $('#shopTitle').textContent = title;
      $('#shopLead').textContent = glue(sec ? sec.text : 'Мужская одежда, аксессуары и чемоданы магазина ОКей,Бро.');
      $('#crumbNow').textContent = title === 'Каталог' ? '' : title;
      $('#crumbSep').hidden = title === 'Каталог';
      document.title = title + ' — ОКей,Бро, магазин мужской одежды в Луганске';
      $$('#nav [data-nav]').forEach(function (a) {
        var on = a.dataset.nav === st.section || (a.dataset.nav === 'new' && !sec && st.flags.new);
        if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    }

    /* --- товары --- */
    var result = [];
    function renderGrid() {
      var grid = $('#grid');
      grid.textContent = '';
      result.slice(0, shown).forEach(function (p, i) { grid.appendChild(cardEl(p, i % PAGE)); });
      $('#found').textContent = result.length ? 'Найдено: ' + goods(result.length) : '';
      $('#empty').hidden = !!result.length;
      // выбраны только категории, где товаров на сайте ещё нет, — не «ничего не нашлось», а «скоро» и вопрос менеджеру
      var soon = !result.length && !st.q.trim() && st.cats.length && st.cats.every(function (c) { return !products.some(function (p) { return p.category === c; }); });
      var names = st.cats.map(function (c) { return (catById[c] || {}).title; }).filter(Boolean);
      $('#emptyDefault').hidden = !!soon;
      $('#emptySoon').hidden = !soon;
      if (soon) {
        $('#emptySoonText').textContent = glue((names.length > 1 ? 'Товары этих категорий' : 'Товары категории «' + names[0] + '»') +
          ' скоро появятся на сайте. В магазине они уже могут быть — уточните у менеджера.');
        $('#emptyAsk').dataset.cat = names.join(', ');
      }
      var more = $('#moreBtn');
      var left = result.length - shown;
      more.hidden = left <= 0;
      more.textContent = 'Показать ещё ' + Math.min(left, PAGE) + ' из ' + left;
      $('#fApply').textContent = result.length ? 'Показать ' + goods(result.length) : 'Ничего не найдено';
    }
    function update() {
      // фильтры перерисовываются целиком — запоминаем, на каком был фокус (клавиатура, скринридер), и возвращаем его
      var fkey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fkey : '';
      result = sorted(products.filter(function (p) { return pass(p); }));
      renderHead();
      renderTabs();
      renderCats();
      renderSizes();
      renderColors();
      renderActive();
      renderGrid();
      if (fkey) {
        var back = $$('[data-fkey]').filter(function (el) { return el.dataset.fkey === fkey; })[0];
        if (back) back.focus({ preventScroll: true });
      }
      $('#fNew').checked = st.flags.new;
      $('#fHit').checked = st.flags.hit;
      $('#fSale').checked = st.flags.sale;
      $('#fFav').checked = st.flags.fav;
      writeUrl();
    }
    function reset() {
      st = { section: st.section, cats: [], sizes: [], colors: [], min: '', max: '', q: '', sort: st.sort, flags: {} };
      $('#fMin').value = $('#fMax').value = '';
      $('#q').value = '';
      shown = PAGE;
      update();
    }
    function setQuery(v) {
      st.q = v;
      $('#q').value = v;
      shown = PAGE;
      update();
    }
    catalogSearch = function (v) { setQuery(v); $('#q').focus(); };

    /* --- поле поиска, цена, отметки, сортировка --- */
    var qTimer = 0;
    $('#q').value = st.q;
    $('#q').addEventListener('input', function (e) {
      clearTimeout(qTimer);
      qTimer = setTimeout(function () { st.q = e.target.value; shown = PAGE; update(); }, 200);
    });
    var pTimer = 0;
    [['#fMin', 'min'], ['#fMax', 'max']].forEach(function (f) {
      var input = $(f[0]);
      input.value = st[f[1]] ? fmt.format(+st[f[1]]) : '';
      input.addEventListener('input', function () {
        var digits = input.value.replace(/\D/g, '').slice(0, 7);
        input.value = digits ? fmt.format(+digits) : '';
        clearTimeout(pTimer);
        pTimer = setTimeout(function () { st[f[1]] = digits; shown = PAGE; update(); }, 350);
      });
    });
    ['new', 'hit', 'sale', 'fav'].forEach(function (f) {
      $('#f' + f.charAt(0).toUpperCase() + f.slice(1)).addEventListener('change', function (e) { st.flags[f] = e.target.checked; shown = PAGE; update(); });
    });
    var sort = $('#sort');
    sort.value = st.sort;
    sort.addEventListener('change', function () { st.sort = sort.value; update(); });
    $('#moreBtn').addEventListener('click', function () { shown += PAGE; renderGrid(); });
    $$('[data-reset]').forEach(function (b) { b.addEventListener('click', reset); });
    favListeners.push(function () { if (st.flags.fav) update(); else { renderActive(); } });

    /* --- фильтры на телефоне: выезжающая панель --- */
    var openBtn = $('#fOpen');
    function panel(open) {
      root.classList.toggle('filters-open', open);
      openBtn.setAttribute('aria-expanded', String(open));
      $('#fVeil').hidden = !open;
      if (open) $('#fClose').focus(); else openBtn.focus();
    }
    openBtn.addEventListener('click', function () { panel(true); });
    $('#fClose').addEventListener('click', function () { panel(false); });
    $('#fApply').addEventListener('click', function () { panel(false); $('#main').scrollIntoView(); });
    $('#fVeil').addEventListener('click', function () { panel(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('filters-open')) panel(false); });

    var upd = window.OKEYBRO_PRODUCTS_UPDATED_AT;
    if (upd && !isNaN(Date.parse(upd))) {
      var u = $('#updated');
      u.textContent = 'Каталог обновлён ' + new Date(upd).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' });
      u.hidden = false;
    }
    update();
  }

  /* ---------- запуск ---------- */
  renderStore();
  initMap();
  renderSocials();
  initFavLink();
  initModal();
  initBar();
  if (page === 'home') initHome();
  if (page === 'catalog') initCatalog();
  initLogo();
  initReveal();
  openFromUrl();
})();

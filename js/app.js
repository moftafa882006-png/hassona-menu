/* واجهة الموقع. كل قراءة وكتابة للبيانات بتمر من store واحد،
   والاختيار بين المتصفح وSupabase وFirebase بيحصل من js/config.js بس. */
(function () {
  'use strict';

  var cfg = window.HZ_CONFIG || { backend: 'local' };
  var store = cfg.backend === 'supabase' ? window.HZ_SUPABASE_STORE
    : cfg.backend === 'firebase' ? window.HZ_FIREBASE_STORE
    : window.HZ_LOCAL_STORE;

  if (!store) {
    document.getElementById('app').innerHTML =
      '<p class="hz-para">الإعداد في js/config.js مش مكتمل: اختر backend وحط المفاتيح.</p>';
    return;
  }

  var PHONE = '01012121276';
  var MAPS = 'https://www.google.com/maps/search/?api=1&query=%D8%A8%D9%8A%D8%AA%D8%B2%D8%A7%20%D8%AD%D8%B3%D9%88%D9%86%D9%87%20%D8%A3%D8%AC%D8%A7';
  var CATS = ['بيتزا', 'فطير', 'كريب', 'سندوتشات', 'بطاطس', 'حلويات'];

  var PAGE = document.body.getAttribute('data-page') || 'menu';
  var TITLES = { menu: 'منيو بيتزا حسونة — نسخة تجريبية', admin: 'لوحة المحل — بيتزا حسونة', orders: 'الأوردرات — بيتزا حسونة' };

  var priceTimer = null;
  var unsubOrders = null;

  var state = {
    menu: [],
    orders: [],
    cart: {},
    cat: 'الكل',
    form: { name: '', phone: '', address: '', notes: '' },
    error: '',
    sent: null,
    admin: false,
    email: '',
    password: '',
    authError: '',
    draft: { name: '', desc: '', price: '', cat: CATS[0] },
    notice: '',
    confirmReset: false,
    confirmClear: false,
    busy: false,
    sending: false,
    loadError: '',
    alert: null,
    soundHint: false,
    soundArmed: false
  };

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function money(value) {
    return '<span class="hz-money"><span>' + value + '</span><span class="hz-cur">ج.م</span></span>';
  }
  function clock(ts) {
    var d = new Date(ts), h = d.getHours(), m = ('0' + d.getMinutes()).slice(-2);
    return (h % 12 === 0 ? 12 : h % 12) + ':' + m + ' ' + (h < 12 ? 'ص' : 'م');
  }
  function newCode() {
    var used = state.orders.map(function (o) { return o.code; });
    for (var i = 0; i < 40; i++) {
      var code = 'H-' + Math.floor(100 + Math.random() * 900);
      if (used.indexOf(code) === -1) return code;
    }
    return 'H-' + (Date.now() % 1000);
  }
  function field(name, label, value, type) {
    return '<label class="hz-field"><span>' + esc(label) + '</span>' +
      '<input class="hz-input" type="' + (type || 'text') + '" data-field="' + name + '" value="' + esc(value) + '" autocomplete="off"></label>';
  }
  function currentDraft() {
    var lines = cartLines();
    return {
      lines: lines,
      total: lines.reduce(function (sum, l) { return sum + l.qty * l.price; }, 0),
      name: state.form.name.trim(),
      phone: state.form.phone.trim(),
      address: state.form.address.trim(),
      notes: state.form.notes.trim()
    };
  }

  function cartLines() {
    return Object.keys(state.cart).map(function (id) {
      var item = state.menu.filter(function (i) { return i.id === id; })[0];
      return item ? { id: id, name: item.name, price: item.price, qty: state.cart[id] } : null;
    }).filter(function (l) { return l && l.qty > 0; });
  }

  /* ---------- الصفحات ---------- */

  function brand() {
    var modeLabel = store.mode === 'local' ? 'بيانات على المتصفح' : 'متصل بالسيرفر';
    return '' +
      '<div class="hz-brand">' +
        '<div class="hz-brand-row">' +
          '<div class="hz-mark" aria-hidden="true"><span class="hz-mark-top">PIZZA</span><span class="hz-mark-name">حسونه</span></div>' +
          '<div class="hz-brand-text">' +
            '<p class="hz-brand-name">بيتزا حسونة</p>' +
            '<p class="hz-brand-sub">أجا · شارع الجلاء بجوار الفخراني</p>' +
            '<p class="hz-brand-line"><bdi>' + PHONE + '</bdi><span class="hz-dot" aria-hidden="true">•</span><span>توصيل لأي مكان</span></p>' +
          '</div>' +
        '</div>' +
        '<p class="hz-demo">نسخة تجريبية · الأسعار والأصناف تخييلية ومش أسعار المحل الحقيقية · ' + modeLabel + '</p>' +
        (state.loadError ? '<p class="hz-err" role="alert">' + esc(state.loadError) + '</p>' : '') +
      '</div>';
  }

  function customerPage() {
    var shown = state.cat === 'الكل' ? state.menu : state.menu.filter(function (i) { return i.cat === state.cat; });
    var groups = state.cat === 'الكل' ? CATS : [state.cat];
    var lines = cartLines();
    var count = lines.reduce(function (s, l) { return s + l.qty; }, 0);
    var total = lines.reduce(function (s, l) { return s + l.qty * l.price; }, 0);

    var html = '<p class="hz-para">المنيو كامل تحت. اضغط «أضف» على أي صنف، والسلة بتتجمع في آخر الصفحة.</p>';

    html += '<div class="hz-chips" role="group" aria-label="أقسام المنيو">';
    ['الكل'].concat(CATS).forEach(function (name) {
      html += '<button type="button" class="hz-chip' + (name === state.cat ? ' is-on' : '') + '" data-cat="' + esc(name) + '">' + esc(name) + '</button>';
    });
    html += '</div>';

    html += '<div class="hz-gallery">' +
      '<img src="img/pizza.jpg" alt="بيتزا بالفراخ والفلفل الألوان من عند حسونة" loading="lazy">' +
      '<img src="img/feteer.jpg" alt="فطير في الصينية قبل ما يدخل الفرن" loading="lazy">' +
      '<img src="img/crepe.jpg" alt="سندوتش كريب محشي بالفراخ" loading="lazy">' +
      '<img src="img/fries.jpg" alt="طبق بطاطس مقلية مع كولا" loading="lazy">' +
      '</div><p class="hz-caption">صور من حساب المحل على تيك توك ومن صفحته على خرائط جوجل.</p>';

    groups.forEach(function (group) {
      var items = shown.filter(function (i) { return i.cat === group; });
      if (!items.length) return;
      html += '<section><p class="hz-glabel">' + items.length + ' أصناف</p><h2 class="hz-h">' + esc(group) + '</h2><div class="hz-items">';
      items.forEach(function (item) {
        html += '<div class="hz-item' + (item.available ? '' : ' is-out') + '">' +
          '<div class="hz-item-text"><p class="hz-item-name">' + esc(item.name) + '</p><p class="hz-item-desc">' + esc(item.desc) + '</p></div>' +
          '<div class="hz-item-side"><p class="hz-price">' + money(item.price) + '</p>' +
          (item.available
            ? '<button type="button" class="hz-btn is-pill" data-add="' + esc(item.id) + '">' + (state.cart[item.id] ? 'أضف (' + state.cart[item.id] + ')' : 'أضف') + '</button>'
            : '<span class="hz-out">خلص</span>') +
          '</div></div>';
      });
      html += '</div></section>';
    });

    if (state.sent) {
      html += '<div class="hz-callout"><p class="hz-callout-title">وصلنا أوردرك</p>' +
        '<p>رقمه <bdi class="hz-code">' + esc(state.sent.code) + '</bdi> بإجمالي ' + money(state.sent.total) + '.</p>' +
        '<p>الأوردر ظهر على شاشة المحل. لو محتاج تعدل حاجة كلمنا على الرقم اللي فوق.</p></div>';
    }

    html += '<div class="hz-cart" id="cart">' +
      '<div class="hz-cart-head"><span>السلة</span><span class="hz-cart-count">' + (count === 0 ? 'فاضية' : count + ' صنف') + '</span></div>';
    if (!lines.length) {
      html += '<p class="hz-empty-line">لسه مضفتش حاجة. اختار من المنيو فوق.</p>';
    } else {
      lines.forEach(function (line) {
        html += '<div class="hz-cart-row"><span class="hz-cart-name">' + esc(line.name) + '</span>' +
          '<div class="hz-qty"><button type="button" data-step="' + esc(line.id) + '" data-delta="-1" aria-label="شيل واحد من ' + esc(line.name) + '">−</button>' +
          '<span>' + line.qty + '</span>' +
          '<button type="button" data-step="' + esc(line.id) + '" data-delta="1" aria-label="زود واحد من ' + esc(line.name) + '">+</button></div>' +
          '<span class="hz-cart-price">' + money(line.qty * line.price) + '</span></div>';
      });
    }
    html += '<div class="hz-total"><span>الإجمالي</span><strong>' + money(total) + '</strong></div>' +
      '<div class="hz-fields">' +
        field('name', 'الاسم', state.form.name) +
        field('phone', 'التليفون', state.form.phone) +
        field('address', 'العنوان أو ملاحظة التوصيل', state.form.address) +
        field('notes', 'ملاحظات على الأوردر', state.form.notes) +
      '</div>' +
      (state.error ? '<p class="hz-err" role="alert">' + esc(state.error) + '</p>' : '') +
      (lines.length
        ? '<button type="button" class="hz-btn is-block" data-send="1"' + (state.sending ? ' disabled' : '') + '>' + (state.sending ? 'بيبعت الأوردر...' : 'أرسل الأوردر') + '</button>'
        : '<span class="hz-btn is-block is-ghost" aria-disabled="true">أرسل الأوردر</span>') +
      '</div>';

    html += '<div class="hz-contact"><a class="hz-call" href="tel:' + PHONE + '">اتصل بالمحل</a>' +
      '<a class="hz-link" href="' + MAPS + '" target="_blank" rel="noopener">العنوان على الخريطة</a></div>';
    return html;
  }

  function gate(title, intro) {
    var demo = store.mode === 'local' && store.demoLogin
      ? '<p class="hz-caption">للتجربة على المتصفح: ' + esc(store.demoLogin.email) + ' / ' + esc(store.demoLogin.password) + '</p>'
      : '<p class="hz-caption">الدخول بإيميل وباسورد حساب المحل.</p>';
    return '<section><p class="hz-glabel">دخول المحل</p><h2 class="hz-h">' + esc(title) + '</h2>' +
      '<p class="hz-para">' + esc(intro) + '</p>' +
      '<div class="hz-gate">' +
      field('email', 'الإيميل', state.email, 'email') +
      field('password', 'الباسورد', state.password, 'password') +
      '<button type="button" class="hz-btn is-block" data-login="1">دخول</button>' +
      (state.authError ? '<p class="hz-err" role="alert">' + esc(state.authError) + '</p>' : '') +
      demo + '</div></section>';
  }

  function adminPage() {
    if (!state.admin) return gate('لوحة المحل', 'الصفحة دي للمحل بس: تعديل الأسعار، إيقاف صنف خلص، مسح صنف، أو إضافة صنف جديد.');

    var html = '<section><div class="hz-admin-head"><span></span>' +
      '<button type="button" class="hz-btn is-pill is-ghost" data-logout="1">خروج</button></div>' +
      '<h2 class="hz-h">الأسعار والأصناف</h2>' +
      '<p class="hz-para">أي تعديل هنا بيظهر عند الزبون على طول.</p>';
    CATS.forEach(function (cat) {
      var items = state.menu.filter(function (i) { return i.cat === cat; });
      if (!items.length) return;
      html += '<div class="hz-admin-group"><p class="hz-admin-cat">' + esc(cat) + '</p>';
      items.forEach(function (item) {
        html += '<div class="hz-admin-row"><div class="hz-admin-name"><span>' + esc(item.name) + '</span>' +
          (item.available ? '' : '<span class="hz-out">خلصان</span>') + '</div>' +
          '<div class="hz-admin-controls"><div class="hz-admin-price">' +
          '<label class="hz-field"><span>السعر</span><input class="hz-input" data-price="' + esc(item.id) + '" value="' + item.price + '" inputmode="numeric"></label>' +
          '</div>' +
          '<button type="button" class="hz-btn is-pill ' + (item.available ? 'is-soft' : 'is-ghost') + '" data-toggle="' + esc(item.id) + '">' + (item.available ? 'إيقاف' : 'رجّعه') + '</button>' +
          '<button type="button" class="hz-btn is-pill is-ghost" data-remove="' + esc(item.id) + '">امسح</button>' +
          '</div></div>';
      });
      html += '</div>';
    });
    html += '</section>';

    html += '<section><p class="hz-glabel">صنف جديد</p><h2 class="hz-h">أضف صنف</h2><div class="hz-fields">' +
      field('draft-name', 'اسم الصنف', state.draft.name) +
      field('draft-desc', 'الوصف', state.draft.desc) +
      field('draft-price', 'السعر', state.draft.price) +
      '</div><p class="hz-caption" style="margin:0 0 6px">القسم</p><div class="hz-chips">' +
      CATS.map(function (c) {
        return '<button type="button" class="hz-chip' + (c === state.draft.cat ? ' is-on' : '') + '" data-draftcat="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('') + '</div>' +
      (state.notice ? '<p class="hz-ok" role="status">' + esc(state.notice) + '</p>' : '') +
      '<button type="button" class="hz-btn" data-additem="1">أضف الصنف</button></section>';

    if (store.mode === 'local') {
      html += '<section><p class="hz-glabel">تجربة</p><h2 class="hz-h">رجّع المنيو الأصلي</h2>' +
        '<p class="hz-para">ده بيرجّع الأصناف والأسعار التجريبية زي ما كانت.</p>' +
        (state.confirmReset
          ? '<div class="hz-confirm"><button type="button" class="hz-btn" data-reset="1">أيوه، رجّعه</button><button type="button" class="hz-btn is-ghost" data-cancelreset="1">إلغاء</button></div>'
          : '<button type="button" class="hz-btn is-soft" data-askreset="1">رجّع المنيو</button>') +
        '</section>';
    }
    return html;
  }

  function ordersPage() {
    if (!state.admin) return gate('الأوردرات', 'الصفحة دي للمحل بس: الأوردرات الجديدة وحالتها.');
    var sorted = state.orders.slice().sort(function (a, b) { return b.at - a.at; });
    var html = '<section><p class="hz-glabel">' + state.orders.length + ' أوردر</p><h2 class="hz-h">الأوردرات</h2>';
    if (state.alert) {
      html += '<div role="status" style="display:flex;gap:10px;align-items:center;justify-content:space-between;background:#fdecec;border:1px solid #e3b5b5;border-radius:12px;padding:10px 14px;margin:0 0 14px">' +
        '<span style="font-weight:700;color:#8a1c1c">🔔 أوردر جديد: ' + esc(state.alert.codes.join(' · ')) + '</span>' +
        '<button type="button" class="hz-btn is-pill is-soft" data-dismissalert="1">تمام</button></div>';
    }
    if (state.soundHint) {
      html += '<div style="background:#fff6e5;border:1px solid #e8d3a3;border-radius:12px;padding:10px 14px;margin:0 0 14px">' +
        '<span>صوت التنبيه مقفول من المتصفح لحد ما تدوس في الصفحة مرة واحدة. </span>' +
        '<button type="button" class="hz-btn is-pill" data-armsound="1">شغّل الصوت</button></div>';
    }
    if (!sorted.length) {
      html += '<p class="hz-para">مفيش أوردرات لسه. اطلب من صفحة المنيو والأوردر هيظهر هنا على طول.</p>';
    } else {
      sorted.forEach(function (order) {
        html += '<div class="hz-order' + (order.status === 'new' ? ' is-new' : '') + '">' +
          '<div class="hz-order-head"><span class="hz-code">' + esc(order.code) + '</span>' +
          '<span class="hz-order-time">' + clock(order.at) + '</span>' +
          '<span class="hz-status hz-status-' + order.status + '">' +
          (order.status === 'new' ? 'جديد' : order.status === 'prep' ? 'بيتجهز' : 'تم') + '</span></div>' +
          '<ul class="hz-order-lines">' + order.lines.map(function (line) {
            return '<li><span>' + line.qty + ' × ' + esc(line.name) + '</span><span>' + money(line.qty * line.price) + '</span></li>';
          }).join('') + '</ul>' +
          '<p class="hz-order-total"><span>الإجمالي</span><strong>' + money(order.total) + '</strong></p>' +
          '<p class="hz-order-client"><span>' + esc(order.name) + '</span><bdi class="hz-order-addr">' + esc(order.phone) + '</bdi>' +
          (order.address ? '<span class="hz-order-addr">' + esc(order.address) + '</span>' : '') +
          (order.notes ? '<span class="hz-order-addr">ملاحظة: ' + esc(order.notes) + '</span>' : '') + '</p>' +
          '<div class="hz-order-actions">' +
          '<button type="button" class="hz-btn is-pill ' + (order.status === 'new' ? '' : 'is-soft') + '" data-order="' + esc(order.id) + '" data-status="prep">بيتجهز</button>' +
          '<button type="button" class="hz-btn is-pill ' + (order.status === 'done' ? '' : 'is-soft') + '" data-order="' + esc(order.id) + '" data-status="done">تم</button>' +
          '</div></div>';
      });
      if (state.admin) {
        html += '<div class="hz-confirm">' + (state.confirmClear
          ? '<button type="button" class="hz-btn" data-clearorders="1">أيوه، امسح الكل</button><button type="button" class="hz-btn is-ghost" data-cancelclear="1">إلغاء</button>'
          : '<button type="button" class="hz-btn is-ghost" data-askclear="1">امسح كل الأوردرات</button>') + '</div>';
      }
    }
    html += '</section>';
    return html;
  }

  function closing() {
    var tail = store.mode === 'local'
      ? (PAGE === 'menu'
          ? 'وضع تجربة: الأوردر بيتسجل على المتصفح ده بس، مش على سيرفر.'
          : 'البيانات بتتحفظ على المتصفح اللي فاتح منه الصفحة، مش على سيرفر.')
      : 'البيانات محفوظة على السيرفر، والأوردرات بتظهر على كل الأجهزة.';
    return '<p class="hz-closing">نسخة تجريبية من إعداد ديف لعرضها على المحل. الأسعار والأصناف هنا تجريبية. ' + tail +
      (window.HZ_VERSION ? ' · نسخة ' + window.HZ_VERSION : '') + '</p>';
  }

  function render() {
    var page = PAGE === 'orders' ? ordersPage() : PAGE === 'admin' ? adminPage() : customerPage();
    document.getElementById('app').innerHTML = brand() + page + closing();
    document.title = TITLES[PAGE] || TITLES.menu;
  }

  /* ---------- البيانات ---------- */

  async function refresh() {
    try {
      state.menu = await store.listMenu();
      state.loadError = '';
    } catch (e) {
      state.loadError = 'مش قادرين نجيب المنيو من السيرفر. اتأكد من النت وجرّب تحديث الصفحة.';
    }
    try {
      state.orders = await store.listOrders();
    } catch (e) {
      state.orders = [];
    }
    render();
  }

  function validateOrder() {
    if (!cartLines().length) return 'السلة فاضية. ضيف صنف الأول.';
    if (state.form.name.trim().length < 2) return 'اكتب الاسم عشان المحل يعرف لمين الأوردر.';
    if (state.form.phone.replace(/\D/g, '').length < 8) return 'اكتب رقم تليفون صحيح عشان المحل يتواصل معاك.';
    return '';
  }

  async function placeOrder() {
    var draft = currentDraft();
    var order = {
      id: 'ord-' + Date.now(), code: newCode(), at: Date.now(),
      lines: draft.lines, total: draft.total,
      name: draft.name, phone: draft.phone, address: draft.address, notes: draft.notes,
      status: 'new'
    };
    if (state.sending) return null;
    state.sending = true;
    state.error = '';
    render();
    try {
      await store.createOrder(order);
    } catch (e) {
      state.sending = false;
      state.error = 'الأوردر مابعتش للمحل. اتأكد من النت وجرّب تاني.';
      render();
      return null;
    }
    state.sending = false;
    state.cart = {};
    state.form = { name: '', phone: '', address: '', notes: '' };
    state.sent = { code: order.code, total: order.total };
    await refresh();
    return order;
  }

  async function withStore(action, errorText) {
    try { await action(); } catch (e) { state.notice = errorText || 'التعديل ماحصلش. جرّب تاني.'; }
    await refresh();
  }

  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-add],[data-step],[data-send],[data-cat],[data-login],[data-logout],[data-toggle],[data-remove],[data-additem],[data-draftcat],[data-askreset],[data-reset],[data-cancelreset],[data-order],[data-askclear],[data-clearorders],[data-cancelclear],[data-dismissalert],[data-armsound]');
    if (!el) return;
    var d = el.dataset;
    if (d.dismissalert) { state.alert = null; stopTitleFlash(); render(); return; }
    if (d.armsound) { armSound(); render(); return; }

    if (d.add) {
      state.cart[d.add] = (state.cart[d.add] || 0) + 1;
      state.sent = null;
      render();
    } else if (d.step) {
      var next = (state.cart[d.step] || 0) + Number(d.delta);
      if (next <= 0) delete state.cart[d.step]; else state.cart[d.step] = next;
      render();
    } else if (d.send) {
      var problem = validateOrder();
      if (problem) {
        event.preventDefault();
        state.error = problem;
        render();
        return;
      }
      placeOrder();
    } else if (d.cat) {
      state.cat = d.cat; render();
    } else if (d.login) {
      state.authError = '';
      store.signInAdmin(state.email, state.password).then(function (res) {
        if (!res.ok) { state.authError = res.error; render(); return; }
        state.admin = true;
        state.password = '';
        startOrders();
        return refresh();
      });
    } else if (d.logout) {
      store.signOutAdmin().then(function () { stopOrders(); state.admin = false; state.orders = []; render(); });
    } else if (d.toggle) {
      var item = state.menu.filter(function (i) { return i.id === d.toggle; })[0];
      withStore(function () { return store.upsertItem(Object.assign({}, item, { available: !item.available })); });
    } else if (d.remove) {
      withStore(function () { return store.deleteItem(d.remove); });
    } else if (d.additem) {
      var price = Number(String(state.draft.price).replace(/\D/g, ''));
      if (state.draft.name.trim().length < 2) { state.notice = 'اكتب اسم الصنف.'; render(); return; }
      if (!price) { state.notice = 'اكتب سعر للصنف.'; render(); return; }
      var added = state.draft.name.trim();
      withStore(function () {
        return store.upsertItem({
          id: 'new-' + Date.now(), name: added, desc: state.draft.desc.trim() || 'صنف جديد',
          price: price, cat: state.draft.cat, available: true, sort: 99
        });
      });
      state.draft = { name: '', desc: '', price: '', cat: state.draft.cat };
      state.notice = 'اتضاف: ' + added;
    } else if (d.draftcat) {
      state.draft.cat = d.draftcat; render();
    } else if (d.askreset) {
      state.confirmReset = true; render();
    } else if (d.cancelreset) {
      state.confirmReset = false; render();
    } else if (d.reset) {
      state.confirmReset = false; state.notice = 'المنيو رجع زي الأول.';
      withStore(function () { return store.resetMenu(); });
    } else if (d.order) {
      withStore(function () { return store.setOrderStatus(d.order, d.status); });
    } else if (d.askclear) {
      state.confirmClear = true; render();
    } else if (d.cancelclear) {
      state.confirmClear = false; render();
    } else if (d.clearorders) {
      state.confirmClear = false;
      withStore(function () { return store.clearOrders(); });
    }
  });

  document.addEventListener('input', function (event) {
    var el = event.target;
    if (!el.dataset) return;
    if (el.dataset.field) {
      var key = el.dataset.field;
      if (key === 'email') state.email = el.value;
      else if (key === 'password') state.password = el.value;
      else if (key === 'draft-name') state.draft.name = el.value;
      else if (key === 'draft-desc') state.draft.desc = el.value;
      else if (key === 'draft-price') state.draft.price = el.value;
      else {
        state.form[key] = el.value;
      }
    } else if (el.dataset.price) {
      var id = el.dataset.price;
      var value = Number(el.value.replace(/\D/g, '')) || 0;
      var target = state.menu.filter(function (i) { return i.id === id; })[0];
      if (!target) return;
      target.price = value;
      clearTimeout(priceTimer);
      priceTimer = setTimeout(function () {
        var fresh = state.menu.filter(function (i) { return i.id === id; })[0];
        if (fresh) store.upsertItem(fresh).catch(function () {});
      }, 350);
    }
  });

  if (PAGE === 'orders') {
    document.addEventListener('pointerdown', armSound);
    document.addEventListener('keydown', armSound);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) stopTitleFlash();
    });
  }

  async function boot() {
    render();
    try {
      await store.init();
      state.admin = await store.isAdmin();
    } catch (e) {
      state.admin = false;
    }
    await refresh();
    if (state.admin || store.mode === 'local') startOrders();
  }

  /* ---------- تنبيه الأوردر الجديد ---------- */

  var audioCtx = null;
  var titleTimer = null;

  function ensureAudio() {
    if (audioCtx) return audioCtx;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try { audioCtx = new Ctx(); } catch (e) { audioCtx = null; }
    return audioCtx;
  }

  function beep() {
    var ctx = ensureAudio();
    if (!ctx) return false;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    if (ctx.state !== 'running') return false;
    var now = ctx.currentTime;
    [0, 0.3, 0.6].forEach(function (offset, i) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = i === 2 ? 1046 : 784;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.4, now + offset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.26);
    });
    return true;
  }

  function armSound() {
    var ctx = ensureAudio();
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    state.soundArmed = true;
    if (state.soundHint) { state.soundHint = false; render(); }
  }

  function startTitleFlash(count) {
    var base = TITLES.orders;
    if (titleTimer) { clearInterval(titleTimer); }
    var on = false;
    titleTimer = setInterval(function () {
      on = !on;
      document.title = on ? '🔔 أوردر جديد (' + count + ') — بيتزا حسونة' : base;
    }, 1200);
  }

  function stopTitleFlash() {
    if (!titleTimer) return;
    clearInterval(titleTimer);
    titleTimer = null;
    document.title = TITLES.orders;
  }

  function newOrderAlert(list) {
    state.alert = { codes: list.map(function (o) { return o.code; }), at: Date.now() };
    if (!beep() && !state.soundArmed) state.soundHint = true;
    if (PAGE === 'orders') startTitleFlash(list.length);
  }

  function startOrders() {
    if (unsubOrders || !store.subscribeOrders) return;
    unsubOrders = store.subscribeOrders(function () {
      store.listOrders().then(function (orders) {
        var known = {};
        state.orders.forEach(function (o) { known[o.code] = true; });
        var fresh = orders.filter(function (o) { return !known[o.code]; });
        state.orders = orders;
        if (fresh.length) newOrderAlert(fresh);
        render();
      }).catch(function () {});
    });
  }

  function stopOrders() {
    if (unsubOrders) { unsubOrders(); unsubOrders = null; }
  }

  window.HZ = {
    state: state, render: render, refresh: refresh, placeOrder: placeOrder, store: store, boot: boot
  };

  boot();
})();

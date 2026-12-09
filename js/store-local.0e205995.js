/* تخزين على المتصفح (localStorage). ده الوضع الافتراضي للنموذج. */
(function () {
  var MENU_KEY = 'hassona.menu.v1';
  var ORDER_KEY = 'hassona.orders.v1';
  var ADMIN_KEY = 'hassona.admin.v1';
  var DEMO_EMAIL = 'admin@hassona.demo';
  var DEMO_PASSWORD = '1234';

  var DEFAULT_MENU = [
    { id:'pz-marg',  name:'بيتزا مارجريتا',  desc:'صوص طماطم وموتزاريلا وريحان', price:95,  cat:'بيتزا', available:true, sort:1 },
    { id:'pz-chick', name:'بيتزا فراخ رانش', desc:'فراخ مشوية ورانش وفلفل ألوان', price:140, cat:'بيتزا', available:true, sort:2 },
    { id:'pz-sog',   name:'بيتزا سجق',       desc:'سجق بلدي وفلفل وموتزاريلا',   price:120, cat:'بيتزا', available:true, sort:3 },
    { id:'pz-mix',   name:'بيتزا مشكلة',     desc:'فراخ وسجق وخضار وجبنة زيادة',  price:150, cat:'بيتزا', available:true, sort:4 },
    { id:'ft-had',   name:'فطير شرقي حادق',  desc:'كل الحشوات: سجق وبسطرمة وفراخ وجبنة', price:110, cat:'فطير', available:true, sort:5 },
    { id:'ft-helw',  name:'فطير شرقي حلو',   desc:'قشطة وعسل ومكسرات أو شوكولاتة', price:95,  cat:'فطير', available:true, sort:6 },
    { id:'ft-mesh',  name:'فطير مشلتت',      desc:'بالسمن البلدي على الطريقة الشرقي', price:150, cat:'فطير', available:true, sort:7 },
    { id:'cr-chick', name:'كريب فراخ',       desc:'فراخ وجبنة وصوص خاص',          price:85,  cat:'كريب', available:true, sort:8 },
    { id:'cr-beef',  name:'كريب بيف',        desc:'لحمة مفرومة وجبنة وفلفل',      price:95,  cat:'كريب', available:true, sort:9 },
    { id:'cr-choc',  name:'كريب شوكولاتة',   desc:'نوتيلا ومكسرات',               price:75,  cat:'كريب', available:true, sort:10 },
    { id:'sw-burg',  name:'سندوتش برجر',     desc:'برجر لحم وجبنة وصوص',          price:65,  cat:'سندوتشات', available:true, sort:11 },
    { id:'sw-chick', name:'سندوتش فراخ',     desc:'شرائح فراخ وصوص ثوم',          price:60,  cat:'سندوتشات', available:true, sort:12 },
    { id:'fr-plain', name:'بطاطس مقلية',     desc:'بطاطس مقرمشة مع كاتشب',        price:35,  cat:'بطاطس', available:true, sort:13 },
    { id:'fr-cheese',name:'بطاطس بالجبنة',   desc:'بطاطس مع جبنة شيدر سايحة',     price:50,  cat:'بطاطس', available:true, sort:14 },
    { id:'hl-plate', name:'طبق حلويات',      desc:'تشكيلة حلويات من المحل',       price:60,  cat:'حلويات', available:true, sort:15 }
  ];

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  window.HZ_LOCAL_STORE = {
    mode: 'local',
    demoLogin: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
    defaultMenu: DEFAULT_MENU,

    init: function () {
      if (!read(MENU_KEY, null)) write(MENU_KEY, DEFAULT_MENU);
      if (!read(ORDER_KEY, null)) write(ORDER_KEY, []);
      return Promise.resolve();
    },
    listMenu: function () {
      var menu = read(MENU_KEY, DEFAULT_MENU);
      return Promise.resolve(menu.slice().sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); }));
    },
    upsertItem: function (item) {
      var menu = read(MENU_KEY, DEFAULT_MENU).slice();
      var index = menu.map(function (i) { return i.id; }).indexOf(item.id);
      if (index === -1) menu.push(item); else menu[index] = Object.assign({}, menu[index], item);
      write(MENU_KEY, menu);
      return Promise.resolve();
    },
    deleteItem: function (id) {
      write(MENU_KEY, read(MENU_KEY, DEFAULT_MENU).filter(function (i) { return i.id !== id; }));
      return Promise.resolve();
    },
    listOrders: function () {
      return Promise.resolve(read(ORDER_KEY, []).slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 40));
    },
    createOrder: function (order) {
      var orders = read(ORDER_KEY, []);
      orders.unshift(order);
      write(ORDER_KEY, orders.slice(0, 40));
      return Promise.resolve(order);
    },
    setOrderStatus: function (id, status) {
      write(ORDER_KEY, read(ORDER_KEY, []).map(function (o) {
        return o.id === id ? Object.assign({}, o, { status: status }) : o;
      }));
      return Promise.resolve();
    },
    clearOrders: function () {
      write(ORDER_KEY, []);
      return Promise.resolve();
    },
    resetMenu: function () {
      write(MENU_KEY, DEFAULT_MENU);
      return Promise.resolve();
    },
    subscribeOrders: function () { return function () {}; },

    signInAdmin: function (email, password) {
      var ok = String(email).trim().toLowerCase() === DEMO_EMAIL && String(password) === DEMO_PASSWORD;
      if (ok) { try { sessionStorage.setItem(ADMIN_KEY, '1'); } catch (e) {} }
      return Promise.resolve(ok ? { ok: true } : { ok: false, error: 'الإيميل أو الباسورد غلط.' });
    },
    isAdmin: function () {
      try { return Promise.resolve(sessionStorage.getItem(ADMIN_KEY) === '1'); } catch (e) { return Promise.resolve(false); }
    },
    signOutAdmin: function () {
      try { sessionStorage.removeItem(ADMIN_KEY); } catch (e) {}
      return Promise.resolve();
    }
  };
})();

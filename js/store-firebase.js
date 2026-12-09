/* تخزين على Firebase (Firestore + Auth). نفس الواجهة.
   بيتفعّل لما HZ_CONFIG.backend = 'firebase' وتتحط مفاتيح المشروع.
   قواعد الأمان في SETUP.md. */
(function () {
  var cfg = (window.HZ_CONFIG || {}).firebase || {};
  if (!cfg.apiKey || !cfg.projectId || !window.firebase) { window.HZ_FIREBASE_STORE = null; return; }

  firebase.initializeApp(cfg);
  var db = firebase.firestore();
  var auth = firebase.auth();

  function mapItem(doc) {
    var row = doc.data() || {};
    return { id: doc.id, name: row.name, desc: row.description || '', price: Number(row.price) || 0,
             cat: row.category, available: !!row.available, sort: row.sortOrder || 0 };
  }
  function mapOrder(doc) {
    var row = doc.data() || {};
    return { id: doc.id, code: row.code, at: row.at && row.at.toMillis ? row.at.toMillis() : Number(row.at) || 0,
             lines: row.lines || [], total: Number(row.total) || 0, name: row.customerName,
             phone: row.customerPhone, address: row.customerAddress || '', notes: row.notes || '', status: row.status };
  }

  window.HZ_FIREBASE_STORE = {
    mode: 'firebase',

    init: function () { return Promise.resolve(); },

    listMenu: function () {
      return db.collection('menu').orderBy('sortOrder').get().then(function (snap) {
        return snap.docs.map(mapItem);
      });
    },

    upsertItem: function (item) {
      return db.collection('menu').doc(item.id).set({
        name: item.name, description: item.desc, price: item.price,
        category: item.cat, available: item.available, sortOrder: item.sort || 0
      }, { merge: true });
    },

    deleteItem: function (id) { return db.collection('menu').doc(id).delete(); },

    listOrders: function () {
      return db.collection('orders').orderBy('at', 'desc').limit(40).get().then(function (snap) {
        return snap.docs.map(mapOrder);
      });
    },

    createOrder: function (order) {
      return db.collection('orders').doc(order.id).set({
        code: order.code, at: new Date(order.at), lines: order.lines, total: order.total,
        customerName: order.name, customerPhone: order.phone, customerAddress: order.address,
        notes: order.notes, status: order.status
      }).then(function () { return order; });
    },

    setOrderStatus: function (id, status) {
      return db.collection('orders').doc(id).update({ status: status });
    },

    clearOrders: function () {
      return db.collection('orders').get().then(function (snap) {
        return Promise.all(snap.docs.map(function (doc) { return doc.ref.delete(); }));
      });
    },

    resetMenu: function () { return Promise.reject(new Error('المنيو الأصلي بيتحط من SETUP.md.')); },

    subscribeOrders: function (onChange) {
      return db.collection('orders').orderBy('at', 'desc').limit(40)
        .onSnapshot(function () { onChange(); }, function () {});
    },

    signInAdmin: function (email, password) {
      return auth.signInWithEmailAndPassword(email, password)
        .then(function () { return { ok: true }; })
        .catch(function () { return { ok: false, error: 'الإيميل أو الباسورد غلط.' }; });
    },
    isAdmin: function () {
      return new Promise(function (resolve) {
        var stop = auth.onAuthStateChanged(function (user) { stop(); resolve(!!user); });
      });
    },
    signOutAdmin: function () { return auth.signOut(); }
  };
})();

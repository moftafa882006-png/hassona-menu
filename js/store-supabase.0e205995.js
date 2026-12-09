/* تخزين على Supabase. نفس الواجهة اللي store-local.js بيقدمها.
   بيتفعّل لما HZ_CONFIG.backend = 'supabase' وتتحط url + anonKey.
   الجداول والسياسات موجودة في SETUP.md. */
(function () {
  var cfg = (window.HZ_CONFIG || {}).supabase || {};
  if (!cfg.url || !cfg.anonKey || !window.supabase) { window.HZ_SUPABASE_STORE = null; return; }

  var client = window.supabase.createClient(cfg.url, cfg.anonKey);
  var adminCache = null;

  function mapItem(row) {
    return { id: row.id, name: row.name, desc: row.description || '', price: Number(row.price) || 0,
             cat: row.category, available: !!row.available, sort: row.sort_order || 0 };
  }
  function mapOrder(row) {
    return { id: row.id, code: row.code, at: new Date(row.created_at).getTime(), lines: row.lines || [],
             total: Number(row.total) || 0, name: row.customer_name, phone: row.customer_phone,
             address: row.customer_address || '', notes: row.notes || '', status: row.status };
  }

  window.HZ_SUPABASE_STORE = {
    mode: 'supabase',

    init: function () { return Promise.resolve(); },

    listMenu: function () {
      return client.from('menu').select('*').order('sort_order', { ascending: true })
        .then(function (res) {
          if (res.error) throw res.error;
          return (res.data || []).map(mapItem);
        });
    },

    upsertItem: function (item) {
      var row = { id: item.id, name: item.name, description: item.desc, price: item.price,
                  category: item.cat, available: item.available, sort_order: item.sort || 0 };
      return client.from('menu').upsert(row).then(function (res) { if (res.error) throw res.error; });
    },

    deleteItem: function (id) {
      return client.from('menu').delete().eq('id', id).then(function (res) { if (res.error) throw res.error; });
    },

    listOrders: function () {
      return client.from('orders').select('*').order('created_at', { ascending: false }).limit(40)
        .then(function (res) {
          if (res.error) throw res.error;
          return (res.data || []).map(mapOrder);
        });
    },

    createOrder: function (order) {
      var row = { id: order.id, code: order.code, created_at: new Date(order.at).toISOString(),
                  lines: order.lines, total: order.total, customer_name: order.name,
                  customer_phone: order.phone, customer_address: order.address, notes: order.notes,
                  status: order.status };
      return client.from('orders').insert(row).then(function (res) {
        if (res.error) throw res.error;
        return order;
      });
    },

    setOrderStatus: function (id, status) {
      return client.from('orders').update({ status: status }).eq('id', id)
        .then(function (res) { if (res.error) throw res.error; });
    },

    clearOrders: function () {
      return client.from('orders').delete().neq('id', '').then(function (res) { if (res.error) throw res.error; });
    },

    resetMenu: function () {
      return Promise.reject(new Error('المنيو الأصلي بيتحط من SETUP.md على السيرفر، مش من الصفحة.'));
    },

    subscribeOrders: function (onChange) {
      var channel = client.channel('orders-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, function () { onChange(); })
        .subscribe();
      return function () { client.removeChannel(channel); };
    },

    signInAdmin: function (email, password) {
      return client.auth.signInWithPassword({ email: email, password: password }).then(function (res) {
        if (res.error) return { ok: false, error: 'الإيميل أو الباسورد غلط.' };
        adminCache = true;
        return { ok: true };
      });
    },
    isAdmin: function () {
      return client.auth.getSession().then(function (res) {
        adminCache = !!(res.data && res.data.session);
        return adminCache;
      });
    },
    signOutAdmin: function () {
      adminCache = null;
      return client.auth.signOut().then(function () {});
    }
  };
})();

(function (global) {
  'use strict';

  if (global.claude && typeof global.claude.use === 'function') {
    return;
  }

  var COLLECTIONS = ['plan', 'topics', 'venues', 'speakers'];
  var dbInstance = null;

  function createDbClient() {
    var cache = {};
    var listeners = {};
    var loaded = false;
    var es = null;
    var reconnectTimer = null;

    COLLECTIONS.forEach(function (col) {
      cache[col] = {};
      listeners[col] = new Set();
    });

    function ensureCol(col) {
      if (!cache[col]) cache[col] = {};
      if (!listeners[col]) listeners[col] = new Set();
    }

    function buildSnapshot(col) {
      var map = cache[col] || {};
      var docs = Object.entries(map).map(function (entry) {
        var id = entry[0];
        var data = entry[1];
        return {
          id: id,
          data: function () {
            return data;
          }
        };
      });
      return {
        docs: docs,
        metadata: { fromCache: false }
      };
    }

    function notify(col) {
      var set = listeners[col];
      if (!set || set.size === 0) return;
      var snap = buildSnapshot(col);
      set.forEach(function (entry) {
        try {
          entry.onNext(snap);
        } catch (err) {
          if (typeof entry.onErr === 'function') {
            entry.onErr(err);
          }
        }
      });
    }

    function applySnapshotPayload(payload) {
      if (!payload || typeof payload !== 'object') return;
      var source = payload.collections && typeof payload.collections === 'object'
        ? payload.collections
        : payload;
      var touched = [];

      Object.keys(source).forEach(function (col) {
        if (COLLECTIONS.indexOf(col) !== -1 || listeners[col]) {
          ensureCol(col);
          cache[col] = source[col] && typeof source[col] === 'object' ? source[col] : {};
          touched.push(col);
        }
      });

      loaded = true;
      var toNotify = touched.length > 0 ? touched : COLLECTIONS;
      toNotify.forEach(notify);
    }

    function fetchInitial() {
      fetch('/api/db')
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (data) {
          applySnapshotPayload(data);
        })
        .catch(function (err) {
          Object.keys(listeners).forEach(function (col) {
            listeners[col].forEach(function (entry) {
              if (typeof entry.onErr === 'function') entry.onErr(err);
            });
          });
        });
    }

    function connectEvents() {
      if (typeof EventSource === 'undefined') return;
      if (es) {
        try { es.close(); } catch (_) {}
      }

      es = new EventSource('/api/events');

      es.addEventListener('snapshot', function (ev) {
        try {
          applySnapshotPayload(JSON.parse(ev.data));
        } catch (_) {}
      });

      es.addEventListener('doc', function (ev) {
        try {
          var msg = JSON.parse(ev.data);
          if (!msg || !msg.collection || !msg.id) return;
          ensureCol(msg.collection);
          cache[msg.collection][msg.id] = msg.data;
          loaded = true;
          notify(msg.collection);
        } catch (_) {}
      });

      es.addEventListener('delete', function (ev) {
        try {
          var msg = JSON.parse(ev.data);
          if (!msg || !msg.collection || !msg.id) return;
          ensureCol(msg.collection);
          delete cache[msg.collection][msg.id];
          loaded = true;
          notify(msg.collection);
        } catch (_) {}
      });

      es.onerror = function () {
        if (es) {
          try { es.close(); } catch (_) {}
          es = null;
        }
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connectEvents, 2000);
      };
    }

    fetchInitial();
    connectEvents();

    return {
      collection: function (col) {
        ensureCol(col);
        return {
          onSnapshot: function (onNext, onErr) {
            var entry = { onNext: onNext, onErr: onErr };
            listeners[col].add(entry);
            if (loaded) {
              try {
                onNext(buildSnapshot(col));
              } catch (err) {
                if (typeof onErr === 'function') onErr(err);
              }
            }
            return function unsubscribe() {
              listeners[col].delete(entry);
            };
          }
        };
      },
      doc: function (path) {
        var idx = String(path).indexOf('/');
        var col = idx === -1 ? String(path) : String(path).slice(0, idx);
        var id = idx === -1 ? '' : String(path).slice(idx + 1);
        var url = '/api/db/' + encodeURIComponent(col) + '/' + encodeURIComponent(id);

        return {
          set: function (val) {
            return fetch(url, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(val)
            }).then(function (r) {
              if (!r.ok) throw new Error('HTTP ' + r.status);
            });
          },
          delete: function () {
            return fetch(url, {
              method: 'DELETE'
            }).then(function (r) {
              if (!r.ok) throw new Error('HTTP ' + r.status);
            });
          }
        };
      }
    };
  }

  function createSampleClient() {
    return {
      limits: async function () {
        return { webSearch: true };
      },
      json: async function (prompt, opts) {
        var options = opts || {};
        var res = await fetch('/api/claude/sample', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: prompt,
            webSearch: Boolean(options.webSearch)
          })
        });
        if (!res.ok) {
          throw new Error('HTTP ' + res.status);
        }
        return res.json();
      }
    };
  }

  global.claude = {
    use: function (cap) {
      if (cap === 'db') {
        if (!dbInstance) dbInstance = createDbClient();
        return dbInstance;
      }
      if (cap === 'sample') {
        return createSampleClient();
      }
      throw new Error('Unsupported claude capability: ' + cap);
    }
  };

  global.__BAITHAK_BRIDGE_ACTIVE__ = true;
})(window);

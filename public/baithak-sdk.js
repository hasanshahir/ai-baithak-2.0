(function (global) {
  'use strict';

  async function request(url, opts) {
    var options = opts || {};
    var headers = Object.assign({}, options.headers || {});
    var init = {
      method: options.method || 'GET',
      headers: headers
    };

    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }

    var res = await fetch(url, init);
    if (!res.ok) {
      var msg = 'HTTP ' + res.status;
      try {
        var errBody = await res.json();
        if (errBody && errBody.error) msg = errBody.error;
      } catch (_) {}
      throw new Error(msg);
    }

    var ct = res.headers.get('content-type') || '';
    if (ct.indexOf('application/json') !== -1) {
      return res.json();
    }
    return res.text();
  }

  var BaithakAPI = {
    health: function () {
      return request('/api/health');
    },

    getState: function (opts) {
      var qs = opts && opts.public ? '?mode=public' : '';
      return request('/api/state' + qs);
    },

    getReadiness: function () {
      return request('/api/readiness');
    },

    getAnalytics: function () {
      return request('/api/analytics');
    },

    getActivity: function (limit) {
      var n = limit === undefined ? 30 : limit;
      return request('/api/activity?limit=' + encodeURIComponent(n));
    },

    checkDate: function (date, time) {
      return request('/api/date/check', {
        method: 'POST',
        body: { date: date, time: time }
      });
    },

    suggestTopics: function (count) {
      var n = count === undefined ? 3 : count;
      return request('/api/topics/suggest', {
        method: 'POST',
        body: { count: n }
      });
    },

    checkTopicOverlap: function (title) {
      return request('/api/topics/overlap', {
        method: 'POST',
        body: { title: title }
      });
    },

    voteTopic: function (topicId, delta, voterId) {
      return request('/api/topics/' + encodeURIComponent(topicId) + '/vote', {
        method: 'POST',
        body: {
          delta: delta === undefined ? 1 : delta,
          voterId: voterId === undefined ? null : voterId
        }
      });
    },

    verifySpeakerLink: function (url, topicId) {
      return request('/api/speakers/verify', {
        method: 'POST',
        body: {
          url: url,
          topicId: topicId === undefined ? null : topicId
        }
      });
    },

    getCoHostMatches: function (topicId) {
      var qs = topicId ? '?topicId=' + encodeURIComponent(topicId) : '';
      return request('/api/speakers/cohost-matches' + qs);
    },

    searchVenues: function (params) {
      var p = params || {};
      return request('/api/venues/search', {
        method: 'POST',
        body: {
          area: p.area === undefined ? '' : p.area,
          seats: p.seats === undefined ? 40 : p.seats
        }
      });
    },

    getOutreachReminders: function () {
      return request('/api/venues/reminders');
    },

    getOutreachPack: function () {
      return request('/api/outreach/pack');
    },

    getRsvps: function () {
      return request('/api/rsvps');
    },

    registerRsvp: function (payload) {
      return request('/api/rsvps', {
        method: 'POST',
        body: payload
      });
    },

    checkInRsvp: function (id, checkedIn) {
      return request('/api/rsvps/' + encodeURIComponent(id) + '/checkin', {
        method: 'PATCH',
        body: { checkedIn: Boolean(checkedIn) }
      });
    },

    cancelRsvp: function (id) {
      return request('/api/rsvps/' + encodeURIComponent(id), {
        method: 'DELETE'
      });
    },

    archiveSession: function (payload) {
      return request('/api/archive', {
        method: 'POST',
        body: payload
      });
    },

    checkOfficialSiteSync: function () {
      return request('/api/archive/sync');
    },

    exportUrls: {
      ics: '/api/export/ics',
      brief: '/api/export/brief.md',
      runsheet: '/api/export/runsheet.html',
      venuesCsv: '/api/export/venues.csv',
      rsvpsCsv: '/api/export/rsvps.csv',
      snapshot: '/api/export/snapshot.json'
    },

    importBackup: function (data, merge) {
      return request('/api/import', {
        method: 'POST',
        body: {
          data: data,
          merge: merge === undefined ? true : Boolean(merge)
        }
      });
    },

    subscribe: function (onEvent, opts) {
      var qs = opts && opts.public ? '?mode=public' : '';
      var es = new EventSource('/api/events' + qs);

      function forward(type) {
        es.addEventListener(type, function (ev) {
          if (typeof onEvent !== 'function') return;
          try {
            onEvent({ type: type, data: JSON.parse(ev.data) });
          } catch (_) {}
        });
      }

      forward('snapshot');
      forward('doc');
      forward('delete');

      return {
        close: function () {
          try { es.close(); } catch (_) {}
        }
      };
    }
  };

  global.BaithakAPI = BaithakAPI;
})(window);

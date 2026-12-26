/* Demo shim: makes this popup work as an ordinary web page on GitHub Pages.
   In the real extension chrome.runtime.id exists, so this file does nothing there. */

(function () {
  'use strict';
  var isExtension = typeof chrome !== 'undefined' && chrome && chrome.runtime && chrome.runtime.id;
  if (isExtension) return;

  var PREFIX = 'demo.';

  function readAll(defaults) {
    var value = Object.assign({}, defaults || {});
    Object.keys(value).forEach(function (key) {
      var stored = localStorage.getItem(PREFIX + key);
      if (stored !== null) value[key] = stored;
    });
    return value;
  }

  function save(value, cb) {
    Object.keys(value).forEach(function (key) { localStorage.setItem(PREFIX + key, value[key]); });
    if (cb) cb();
    return Promise.resolve();
  }

  /** The page the demo is sitting next to, so "read the page" means something here. */
  function demoUrl() {
    try {
      if (window.parent && window.parent !== window && window.parent.location) return window.parent.location.href;
    } catch (_) { /* cross origin */ }
    return location.href;
  }

  function demoDocument() {
    try {
      if (window.parent && window.parent !== window && window.parent.document) return window.parent.document;
    } catch (_) { /* cross origin: fall back */ }
    return document;
  }

  function readDemoPage() {
    var doc = demoDocument();
    var article = doc.querySelector('[data-demo-page]') || doc.body;
    var meta = doc.querySelector('meta[name="description"]');
    var links = Array.prototype.slice.call(doc.querySelectorAll('a[href]'), 0, 200).map(function (a) {
      return { href: a.href, text: (a.textContent || '').trim().slice(0, 80) };
    });
    return {
      title: doc.title || '',
      description: meta ? meta.getAttribute('content') || '' : '',
      url: demoUrl(),
      text: (article.innerText || article.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24000),
      links: links
    };
  }

  window.chrome = {
    runtime: { id: 'demo', lastError: null },
    storage: {
      local: { get: function (d, cb) { var v = readAll(d); if (cb) cb(v); return Promise.resolve(v); }, set: save },
      sync: { get: function (d, cb) { var v = readAll(d); if (cb) cb(v); return Promise.resolve(v); }, set: save }
    },
    tabs: {
      query: function (query, cb) {
        var tab = { id: 1, url: demoUrl(), title: document.title };
        if (cb) cb([tab]);
        return Promise.resolve([tab]);
      },
      create: function (options, cb) {
        window.open(options.url, '_blank', 'noopener');
        if (cb) cb({});
        return Promise.resolve({});
      },
      sendMessage: function (id, message, options, cb) { if (cb) cb(null); }
    },
    scripting: {
      executeScript: function (options, cb) {
        var payload;
        try {
          payload = [{ result: readDemoPage() }];
        } catch (error) {
          payload = [{ result: null }];
        }
        if (cb) cb(payload);
        return Promise.resolve(payload);
      }
    },
    contextMenus: {
      create: function () {},
      removeAll: function (cb) { if (cb) cb(); },
      onClicked: { addListener: function () {} }
    }
  };
})();

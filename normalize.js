/* Phone normalisation for WhatsApp click-to-chat.
   Works in the extension (service worker + popup) and in Node for tests. */

(function (root) {
  'use strict';

  var EGYPT = '20';

  /** Pull the digits out of a raw string, keeping only a leading +. */
  function clean(raw) {
    if (raw === null || raw === undefined) return '';
    var text = String(raw).trim();
    if (!text) return '';
    // wa.me/201234567890 or api.whatsapp.com/send?phone=2012...
    var wa = text.match(/(?:wa\.me\/|whatsapp\.com\/send\?phone=|whatsapp:\/\/send\?phone=)(\+?\d{6,15})/i);
    if (wa) text = wa[1];
    var tel = text.match(/^tel:(.*)$/i);
    if (tel) text = tel[1];
    text = text.replace(/[^\d+]/g, '');
    return text;
  }

  /** Take the first phone-like run out of free text (a paragraph, a cell, a signature). */
  function findNumberInText(text) {
    if (!text) return '';
    var candidates = String(text).match(/\+?\d[\d\s\-().\u00a0]{6,18}\d/g) || [];
    var best = '';
    for (var i = 0; i < candidates.length; i++) {
      var digits = candidates[i].replace(/\D/g, '');
      if (digits.length >= 8 && digits.length <= 15 && digits.length > best.length) {
        best = candidates[i];
      }
    }
    return best;
  }

  /**
   * Normalise a phone number to international digits.
   * Defaults to Egypt (+20) because that is the point of this extension.
   * Returns { ok, digits, intl, reason }
   */
  function normalizePhone(raw, countryCode) {
    var country = String(countryCode || EGYPT).replace(/\D/g, '') || EGYPT;
    var cleaned = clean(raw);
    if (!cleaned) return { ok: false, digits: '', intl: '', reason: 'empty' };

    var digits = cleaned.replace(/\+/g, '');
    if (digits.indexOf('00') === 0) digits = digits.slice(2);
    if (!digits) return { ok: false, digits: '', intl: '', reason: 'empty' };

    if (cleaned.charAt(0) !== '+') {
      // Local Egyptian forms.
      if (country === EGYPT) {
        if (digits.length === 11 && digits.indexOf('01') === 0) {
          digits = '20' + digits.slice(1);            // 01012345678 -> 201012345678
        } else if (digits.length === 10 && digits.charAt(0) === '1') {
          digits = '20' + digits;                      // 1012345678  -> 201012345678
        } else if (digits.charAt(0) === '0' && (digits.length === 9 || digits.length === 10)) {
          digits = '20' + digits.slice(1);            // 0233334444  -> 20233334444
        }
      } else if (digits.charAt(0) === '0') {
        digits = country + digits.slice(1);
      }
    } else {
      // Explicit international number: drop a stray national trunk zero after the code.
      if (digits.indexOf(country) === 0 && digits.charAt(country.length) === '0') {
        digits = country + digits.slice(country.length + 1);
      }
    }

    if (digits.length < 8 || digits.length > 15) {
      return { ok: false, digits: digits, intl: '', reason: 'length' };
    }
    if (digits.charAt(0) === '0') {
      return { ok: false, digits: digits, intl: '', reason: 'trunk' };
    }
    return { ok: true, digits: digits, intl: '+' + digits, reason: '' };
  }

  /** Build the click-to-chat URL. */
  function chatUrl(digits, message) {
    var url = 'https://wa.me/' + String(digits).replace(/\D/g, '');
    if (message && message.trim()) url += '?text=' + encodeURIComponent(message.trim());
    return url;
  }

  /** "+20 101 234 5678" for display. */
  function pretty(intl) {
    if (!intl) return '';
    var digits = String(intl).replace(/\D/g, '');
    if (digits.indexOf('20') === 0 && digits.length === 12) {
      return '+20 ' + digits.slice(2, 5) + ' ' + digits.slice(5, 8) + ' ' + digits.slice(8);
    }
    return '+' + digits;
  }

  var api = {
    EGYPT: EGYPT,
    clean: clean,
    findNumberInText: findNumberInText,
    normalizePhone: normalizePhone,
    chatUrl: chatUrl,
    pretty: pretty
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WAPhone = api;
  }
})(typeof self !== 'undefined' ? self : this);

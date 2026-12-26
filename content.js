/* Remembers the element under the last right-click so the background worker can
   read the phone number the user pointed at. Nothing is sent anywhere. */

(function () {
  'use strict';

  var lastTarget = null;
  var lastSelection = '';

  document.addEventListener('contextmenu', function (event) {
    var node = event.target;
    lastTarget = node && node.nodeType === 1 ? node : (node ? node.parentElement : null);
    var selection = window.getSelection();
    lastSelection = selection ? String(selection).trim() : '';
  }, true);

  function textOf(element) {
    if (!element) return '';
    var pieces = [];
    if (element.textContent) pieces.push(element.textContent);
    var anchor = element.closest ? element.closest('a[href]') : null;
    if (anchor) pieces.push(anchor.getAttribute('href'));
    var cell = element.closest ? element.closest('td, li, p, address, div, span') : null;
    if (cell && cell.textContent) pieces.push(cell.textContent);
    return pieces.join(' ');
  }

  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (!message || message.type !== 'wa:get-number') return;
    var selection = window.getSelection();
    var selected = selection ? String(selection).trim() : '';
    var fromTarget = textOf(lastTarget);
    sendResponse({
      selection: selected || lastSelection,
      element: fromTarget
    });
    return true;
  });
})();

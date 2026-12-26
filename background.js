/* Service worker: context menus -> normalise -> open WhatsApp click-to-chat. */

importScripts('normalize.js');

const MENU_SELECTION = 'wa-selection';
const MENU_PAGE = 'wa-page';

function createMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_SELECTION,
      title: 'WhatsApp: %s',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: MENU_PAGE,
      title: 'WhatsApp: open chat with the number here',
      contexts: ['page', 'link', 'image', 'editable']
    });
  });
}

chrome.runtime.onInstalled.addListener(createMenus);
chrome.runtime.onStartup.addListener(createMenus);

function getSettings() {
  return chrome.storage.sync.get({ country: '20', message: '' });
}

/** Ask the content script what number the user pointed at. */
function askPage(tabId, frameId) {
  return new Promise((resolve) => {
    if (tabId === undefined || tabId === null) return resolve('');
    const options = typeof frameId === 'number' ? { frameId } : undefined;
    try {
      chrome.tabs.sendMessage(tabId, { type: 'wa:get-number' }, options, (reply) => {
        if (chrome.runtime.lastError || !reply) return resolve('');
        const fromSelection = WAPhone.findNumberInText(reply.selection);
        if (fromSelection) return resolve(fromSelection);
        resolve(WAPhone.findNumberInText(reply.element));
      });
    } catch (_) {
      resolve('');
    }
  });
}

/** Small in-page toast, used when no number can be found. */
function showToast(text) {
  const id = 'wa-c2c-toast';
  const old = document.getElementById(id);
  if (old) old.remove();
  const box = document.createElement('div');
  box.id = id;
  box.textContent = text;
  box.style.cssText = [
    'position:fixed', 'z-index:2147483647', 'bottom:24px', 'left:50%', 'transform:translateX(-50%)',
    'background:#111', 'color:#fff', 'padding:10px 16px', 'border-radius:10px',
    'font:14px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif',
    'box-shadow:0 6px 24px rgba(0,0,0,.28)', 'direction:ltr'
  ].join(';');
  document.documentElement.appendChild(box);
  setTimeout(() => box.remove(), 2600);
}

async function toast(tab, text) {
  if (!tab || tab.id === undefined) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: showToast,
      args: [text]
    });
  } catch (_) { /* restricted page: nothing we can do */ }
}

async function openChat(tab, rawCandidate) {
  const settings = await getSettings();
  const result = WAPhone.normalizePhone(rawCandidate, settings.country);
  if (!result.ok) {
    await toast(tab, 'No phone number found here');
    return { ok: false, reason: result.reason };
  }
  await chrome.tabs.create({ url: WAPhone.chatUrl(result.digits, settings.message) });
  return { ok: true, digits: result.digits };
}

/** Work out which number the user pointed at, from the selection, the link or the page. */
async function resolveNumber(info, tab) {
  let candidate = '';
  if (info.selectionText) {
    candidate = WAPhone.findNumberInText(info.selectionText) || info.selectionText;
  }
  if (!candidate && info.linkUrl) {
    candidate = WAPhone.findNumberInText(info.linkUrl) || info.linkUrl;
  }
  if (!candidate) {
    candidate = await askPage(tab && tab.id, info.frameId);
  }
  return candidate;
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  await openChat(tab, await resolveNumber(info, tab));
});

// The popup asks the worker to open a chat so both paths share one code path.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'wa:open') return;
  openChat(sender.tab, message.number).then(sendResponse);
  return true;
});

// Exposed so the automated checks in test/ can drive the same code path the menu uses.
self.__wa = { resolveNumber: resolveNumber, openChat: openChat, createMenus: createMenus };

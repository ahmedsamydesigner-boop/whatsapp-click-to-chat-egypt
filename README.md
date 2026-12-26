# WhatsApp Click-to-Chat (Egypt) — واتساب مباشر

A Chrome extension (Manifest V3) for Egyptian numbers: right-click a phone number anywhere on a page (or select it) and open a WhatsApp chat with it already in `+20` international form and your message prefilled.

![Popup](docs/screenshot.png)

## What it does

- **Right-click any number** on a page → *WhatsApp: open chat with the number here*. The extension reads the number from the element you clicked (or from the surrounding cell/paragraph/link).
- **Select text first** → the menu shows *WhatsApp: \<your selection\>* and uses the number inside it.
- Works on `tel:` links and `wa.me` links too.
- Normalises every Egyptian form to the international one WhatsApp needs:

  | You have | It opens |
  | --- | --- |
  | `01012345678` | `wa.me/201012345678` |
  | `1012345678` | `wa.me/201012345678` |
  | `+20 100 555 0199` | `wa.me/201005550199` |
  | `00201012345678` | `wa.me/201012345678` |
  | `0233334444` (Cairo landline) | `wa.me/20233334444` |
  | `wa.me/201012345678` | `wa.me/201012345678` |

- Set your **prefilled message once** in the popup and every chat you open carries it.
- Country code is configurable (defaults to 20, Egypt).
- If there is no number where you clicked, you get a small toast instead of a broken tab.

## Install

1. Open `chrome://extensions`
2. Turn on **Developer mode**
3. **Load unpacked** → choose this folder

## Permissions, and why each one

| Permission | Why |
| --- | --- |
| `contextMenus` | the right-click menu items |
| `storage` | your saved message and country code |
| `activeTab` + `scripting` | to read the number from the element you right-clicked, only after you use the menu |
| content script on `http/https` | remembers the element under your last right-click so the menu knows which number you meant |

The content script never sends anything anywhere: it stores the last right-clicked element and answers the background worker when you use the menu. There is no analytics, no server and no account.

## How it was tested

- The background worker's real code runs in a sandbox with mocked `chrome` APIs: menu registration, resolving a number from a selection, from a `wa.me` link and from the clicked element, opening `wa.me` with the saved message, and the toast path when there is no number.
- The popup is loaded in Chromium: saved message restored, `01012345678` → `+20 101 234 5678`, landline handling, invalid numbers flagged, edits saved.
- **15 automated checks** in total (7 on the background worker, 8 on the popup), all passing.

## Publishing checklist

- Chrome Web Store developer account — **$5 one-time fee**.
- Reviewers will ask about the content script: explain that it only reads the right-clicked element, keeps it in memory, and never transmits it.
- Store listing: 1280×800 screenshot, 440×280 tile, description EN + AR.

## بالعربي

إضافة كروم للأرقام المصرية: اضغط بزر الفأرة الأيمن على أي رقم في أي صفحة (أو حدده أولًا) لتفتح محادثة واتساب بالرقم بالصيغة الدولية `+20` ومعها رسالتك المحفوظة. تحوّل `010…` و`+20…` و`0020…` والأرقام الأرضية تلقائيًا. تحدد رسالتك مرة واحدة من نافذة الإضافة. لا تُرسل أي بيانات إلى أي سيرفر.

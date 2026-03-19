# Long Chat Optimizer (Chrome Extension)

Long Chat Optimizer is a lightweight Chrome extension that helps ChatGPT stay faster in very long conversations.

It works by keeping only the last **N** visible chat sections and hiding/removing older ones, which reduces DOM size and improves page responsiveness.

## Why this helps

Long chats can become slow because the page keeps a large number of conversation sections in memory and on screen.

This extension improves long-chat speed by:
- Keeping only recent conversation turns visible
- Hiding or deleting older turns automatically
- Updating in real time as new messages appear

## Features

- Enable/disable extension
- Set how many recent sections to keep (for example: 10)
- **Delete mode** (faster): removes older sections from the page
- Instant refresh after saving settings

## Install (Developer Mode)

1. Download or clone this repository.
2. Open Chrome and go to `chrome://extensions/`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked**.
5. Select this folder (the folder that contains `manifest.json`).
6. The extension **Long Chat Optimizer** will now appear in your extensions list.

## How to use

1. Open ChatGPT (`https://chatgpt.com` or `https://chat.openai.com`).
2. Click the extension icon and open **Long Chat Optimizer**.
3. Configure:
   - **Enable extension**: On/Off
   - **Delete mode (faster performance)**: On for best speed
   - **Keep last visible sections**: choose how many recent turns to keep
4. Click **Save**.
5. The active tab refreshes and the new settings apply.

## Project structure

- `manifest.json` – extension config (MV3)
- `popup/popup.html` – settings UI
- `scripts/popup.js` – popup logic + save flow
- `scripts/content.js` – ChatGPT page optimization logic
- `assets/image.png` – extension icon

## Notes

- This extension is focused on speed in long chats, not conversation backup.
- In **Delete mode**, removed sections are deleted from the currently loaded page view.

## Disclaimer

This project is for **educational purposes only**.
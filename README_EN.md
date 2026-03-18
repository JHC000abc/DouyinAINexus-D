<h1 align="center">Nexus-D: Douyin Full-Link AI Engine 🚀</h1>

<div align="center">

[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-Required-success.svg)](https://www.tampermonkey.net/)
[![Version](https://img.shields.io/badge/Version-7.0.0-blue.svg)]()
[![License](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.en)
[![AI Supported](https://img.shields.io/badge/AI-DeepSeek%20%7C%20Ollama-orange.svg)]()
[![Data Export](https://img.shields.io/badge/Export-Excel%20(SheetJS)-107C41.svg)]()

**The ultimate Douyin (TikTok China) Web browser enhancement script integrating "Fully Automated Interaction", "AI Smart Comments", "Deep Data Scraping", and "Live Room Reverse Engineering".**

[⭐ If you find this project helpful, please give it a Star! ⭐](#)

</div>

---

## 📑 Table of Contents

- [📖 Project Introduction](#-project-introduction)
- [✨ Core Features Matrix](#-core-features-matrix)
  - [🤖 1. AI Smart Engine (Soulful Interaction)](#1-ai-smart-engine-soulful-interaction)
  - [📺 2. Automated Anti-ban AFK (Free Your Hands)](#2-automated-anti-ban-afk-free-your-hands)
  - [📊 3. Commercial-Grade Data Scraping (Data Analysis)](#3-commercial-grade-data-scraping-data-analysis)
  - [🔴 4. Live Room Protocol Reverse Engineering (Black Tech)](#4-live-room-protocol-reverse-engineering-black-tech)
- [🛠️ Tech Stack & Under the Hood](#️-tech-stack--under-the-hood)
- [🚀 Quick Start (Installation)](#-quick-start-installation)
- [⚙️ AI Engine Configuration](#️-ai-engine-configuration)
- [📄 License](#-license)
- [❓ FAQ](#-faq)
- [⚠️ Risk & Disclaimer](#️-risk--disclaimer)

---

## 📖 Project Introduction

**Nexus-D: Douyin Full-Link AI Engine** is a heavy-duty browser script based on Tampermonkey. It is deeply adapted for the Douyin main site (`www.douyin.com`), Creator Center (`creator.douyin.com`), and Douyin Live (`live.douyin.com`).

This project aims to break the information barrier through front-end technology. By integrating the highly popular LLM (Large Language Model) ecosystem, it upgrades pure "video watching" into a comprehensive platform for "smart interaction" and "data mining". Whether you are a **content creator** (needing to maintain fan relationships), a **data analyst** (needing competitor analysis), or a **hardcore geek**, you will find powerful tools here.

---

## ✨ Core Features Matrix

### 🤖 1. AI Smart Engine (Soulful Interaction)
This script features highly customizable AI prompts and dual-mode model integration, rejecting robotic replies.
* **Seamless Dual-Mode Switching**:
  * **Local Privacy (Ollama)**: Supports local models like `deepseek-r1:1.5b`. Completely free and 100% privacy-safe.
  * **Cloud LLM (API)**: Supports any cloud API compatible with the OpenAI format (e.g., official DeepSeek API). **Supports native SSE Stream output** for ultra-fast responses.
* **Multi-Dimensional Context Awareness**: When generating comments, the AI automatically captures the "clean title", "system tags", "search keywords", and **"top comments from netizens"**. The generated replies are full of humor and emotional value.
* **Creator's Exclusive Butler**: In the Creator Center backend, it automatically scans unreplied fan comments and calls the AI for targeted, human-like batch replies, significantly boosting fan engagement.

### 📺 2. Automated Anti-ban AFK (Free Your Hands)
A complete set of realistic interaction logic to simulate real human behavior.
* **Pulse-Style Behavior Simulation**:
  * Customizable min/max retention time (with random floating).
  * Automatically triggers mouse wheel and `ArrowDown` keyboard events for natural and smooth scrolling.
* **Custom Conversion Funnels**: Independently configure "Like Probability" (e.g., 30%), "Comment Probability" (e.g., 100%), and "Danmaku Send Probability" to make automated trajectories follow a realistic normal distribution.
* **Smart Filtering & Blocking System**:
  * **Deduplication Memory**: Dual caching (Session-level + Hard drive persistence) records processed video IDs. Instantly skips if encountered again.
  * **Feed Ad Interception**: Intercepts API packets at the lowest level, accurately identifying `is_ads` flags for automatic filtering.
  * **Negative/Sensitive Word Fuse**: Built-in customizable RegEx libraries (e.g., *death, accident, ads, scam*). If a video description hits a keyword, interaction is immediately aborted and skipped to protect the account.

### 📊 3. Commercial-Grade Data Scraping (Data Analysis)
Built-in `SheetJS (xlsx)` library supports one-click exporting of visible data into standard Excel spreadsheets.
* **📥 Video Comment Crawler**: One-click scraping of all main comments and **sub-comments** for a single video. Includes: User UID, Douyin ID, IP location, Like count, Comment hierarchy, etc.
* **👥 Follower Profiling**: Silently records follower details (age, gender, region, verification info) as you scroll down a target blogger's profile.
* **🔍 Search Matrix Collection**: Records user list information from the Douyin search bar.
* **🎞️ Video Danmaku Extraction**: Automatically intercepts Danmaku (bullet chat) requests and triggers batch downloading once a preset threshold (default 500) is reached.

### 🔴 4. Live Room Protocol Reverse Engineering (Black Tech)
Dissects live room data entirely on the front end without external packet capture tools.
* **Global WebSocket Pre-Hijacking**: Rewrites `window.WebSocket` at the foundational level to capture bidirectional communication the moment a connection is established.
* **Real-Time Protobuf Binary Decoding**: Integrates `pako.js` (Gzip decompression) and `protobuf.js` to parse Douyin live streams' binary `WebcastChatMessage` in real-time, losslessly extracting user Danmaku, SecUID, avatars, and raw text.
* **Live Stream Sniffing & Copying**: Automatically intercepts room entry APIs, parses and extracts the highest quality (FULL_HD1 / FLV format) raw stream URL, allowing one-click copying for OBS or PotPlayer.
* **AI Hype-Man Bot**: Reads the latest 10 Danmaku messages as context, allows the AI to analyze the live room vibe, and automatically sends interactive Danmaku simulating a real viewer.

### 📥 5. Cross-Domain Media Download & Motrix Integration
* **Native Direct Download**: Bypasses Blob restrictions to directly parse the underlying `play_addr` watermark-free video link, utilizing `GM_download` for automatic saving (Format: `Author_Title_Time.mp4`).
* **Motrix RPC Delivery**: Supports configuring the Motrix downloader's JSON-RPC interface (default `127.0.0.1:16800`). Silently pushes great videos to your local downloader with one click, supporting multi-thread acceleration.

---

## 🛠️ Tech Stack & Under the Hood

This project serves as an excellent case study for front-end advancement and reverse engineering learning, utilizing the following hardcore technologies:
* **Framework Basics**: Vanilla JavaScript (ES6+), Dynamic CSS3 injection.
* **Network Hijacking**: `Monkey Patching` techniques to rewrite native `fetch` and `XMLHttpRequest`, intercepting signed API responses and executing "bait-and-switch" on configs and data.
* **Anti-Countermeasure Decryption**: Dynamically extracts and assembles anti-scraping parameters like `msToken` and `a_bogus` from URLs, maintaining `sid_guard` Cookie session consistency to bypass API verification.
* **Live Stream Parsing**: `Protobuf` (Protocol Buffers) data structure mapping and deserialization.
* **DOM Observation**: Deep mining and fallback extraction of `MutationObserver` and SSR (Server-Side Rendering) initial page state data (`RENDER_DATA`).
* **Third-Party Communication**: Based on `GM_xmlhttpRequest` for cross-domain penetration, connecting local Ollama, cloud DeepSeek, and Motrix.

---

## 🚀 Quick Start (Installation)

### 1. Environment Preparation (Install Tampermonkey)
Please ensure your browser (Chrome, Edge, Firefox, Safari, etc.) has the **[Tampermonkey](https://www.tampermonkey.net/)** extension installed.

### 2. Install This Script
1. Click the Tampermonkey extension icon and select **"Create a new script..."**.
2. Delete all default code in the editor.
3. **Copy the entire source code** of the script from this repository and paste it in.
4. Click **File -> Save** (Shortcut: `Ctrl+S` / `Cmd+S`).
5. Refresh the Douyin web page. You will see a `⚡` floating ball on the edge of the screen, indicating the script has successfully started.

### 3. (Optional) Install Motrix Download Accelerator
If you need to download watermark-free videos in bulk, it is recommended to use [Motrix](https://motrix.app/):
1. Download and run Motrix.
2. Ensure you enable **"🚀 Forward to Motrix"** in the script's advanced settings. Leave the RPC address as the default `http://127.0.0.1:16800/jsonrpc`.

---

## ⚙️ AI Engine Configuration

Click the `⚡` floating ball on the page to expand the advanced configuration panel.

### Plan A: Use Local Ollama (Completely Free, Privacy Safe)
1. Download and install the local LLM runner: [Ollama](https://ollama.com/)
2. Open your computer terminal (Terminal / CMD), pull and run the model (lightweight 1.5b recommended):
   ```bash
   ollama run deepseek-r1:1.5b
   ```
3. In the **"🤖 AI Auto-Comment"** module of the script panel, select **"🏠 Local Model (Ollama)"**.
4. Keep the default configuration:
   * Model Name: `deepseek-r1:1.5b`
   * API Address: `http://127.0.0.1:11434/api/generate`

### Plan B: Use Cloud API (No GPU Required, Ultra-Fast & Smart)
1. Register and obtain an API Key from an LLM provider (e.g., [DeepSeek Platform](https://platform.deepseek.com/)).
2. In the script panel, switch to **"☁️ Online Model (API)"**.
3. Fill in the following information:
   * 🤖 Online Model Name: `deepseek-chat`
   * 🔗 API Address: `https://api.deepseek.com/chat/completions`
   * 🔑 API Key: Fill in your generated `sk-xxxxxxxx`.
4. **Strongly Recommended**: Enable **"🌊 Enable Stream Output"** below to significantly reduce AI response waiting times.

---

## 📄 License

This project is licensed under the **[CC BY-NC-SA 4.0 (Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License)](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.en)**.

This means anyone is free to share, modify, and adapt the code of this project, but **must strictly adhere to the following conditions**:
1. **Attribution (BY)**: You must give appropriate credit (including GitHub links and copyright notices) and indicate if changes were made to the original code.
2. **NonCommercial (NC)**: **You may not use the material for any commercial purposes** (including but not limited to: packaging and selling the script, embedding it in commercial software, or using it for enterprise profit-making projects).
3. **ShareAlike (SA)**: If you remix, transform, or build upon the material, **you must distribute your contributions under the exact same CC BY-NC-SA 4.0 license as the original**.

---

## ❓ FAQ

**Q1: Why is the floating ball active, but it keeps showing "Parameter signature error (1024)" or failing to post comments?**
> **A:** Douyin's API heavily relies on session states in `Cookies` (like `sid_guard`). When AFK for a long time or freshly logged in, the state might expire. **Solution**: Manually like any video on the page or refresh the page, and the script will automatically recapture the latest security Token (like `dtrait`).

**Q2: Why do background auto-reply and comment scraping keep prompting environment restrictions?**
> **A:** To reduce irrelevant API requests and prevent bans, the script restricts some heavy features to run only in the **Main Feed Mode** or **Personal Profile**. Please click the "Home" button on the left navigation bar to use them.

**Q3: Clicking "Export Danmaku/Comments" does nothing?**
> **A:** Please ensure there is data in the Danmaku/Comment cache pool. The floating panel displays the captured count in real-time. Data is packed purely on the front end using `SheetJS`. If the data volume is massive (over 10,000 items), the browser may freeze for a few seconds to process it. Please wait patiently for the browser's download prompt.

**Q4: I see code related to `LICENSE_Info` expiration in the source code?**
> **A:** ⚠️ **Developer Note**: This code originated from an internal distribution version's limitation (expiration date set to `2026-01-23` plus 365 days). Since this project is now open-sourced here, you are free to modify the source code. Simply find `function checkLicenseAndStop()` in the code and make it directly `return false;` to permanently remove the restriction.

---

## ⚠️ Risk & Disclaimer

1. **Strictly for Educational & Academic Use**: This project is 100% open-source, and its core intention is to explore and learn JavaScript front-end reverse engineering, network request interception (Hook), and engineering integration with mainstream Large Language Models (LLMs).
2. **Account Risk Warning**: High-frequency automated operations from non-official clients (such as massive commenting, liking, or high-frequency crawler API calls in a short time) will easily trigger Douyin's security risk control system, **resulting in slider captchas, muting, or even severe account bans**.
3. **Disclaimer**: **Please ensure you use a burner account for testing! It is recommended to set the "Minimum Sleep Time" to over 10 seconds and interaction probabilities below 30% in the configuration panel.** Any direct or indirect consequences (including but not limited to account loss, privacy leakage, legal disputes) caused by using this script are the sole responsibility of the user. The author provides no commercial support or guarantees for account unbanning.
4. **No Black-Hat Use**: It is strictly forbidden to use this script for spamming, view-botting, review manipulation, malicious marketing, or any other behaviors that disrupt the platform ecosystem or violate laws and regulations.

---

<div align="center">
  <sub>Built with ❤️ by JHC000abc. Powered by DeepSeek & Ollama.</sub>
</div>

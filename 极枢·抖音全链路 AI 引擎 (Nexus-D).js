// ==UserScript==
// @name         极枢·抖音全链路 AI 引擎 (Nexus-D)
// @namespace    http://tampermonkey.net/
// @version      7.0.0
// @description  集「全自动交互」、「AI 智能评论」、「深层数据抓取」、「直播间逆向分析」于一体的终极抖音 Web 端浏览器增强脚本。
// @author       JHC000abc@gmail.com
// @license      CC BY-NC-SA 4.0
// @match        https://www.douyin.com/*
// @match        https://creator.douyin.com/*
// @match        https://live.douyin.com/*
// @connect      *
// @run-at       document-start
// @require      https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js
// @require      https://unpkg.com/pako@2.1.0/dist/pako.min.js
// @require      https://unpkg.com/protobufjs@7.2.4/dist/protobuf.min.js
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @grant        GM_openInTab
// @grant        GM_download
// ==/UserScript==

(function () {
    'use strict';
    const realWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const LICENSE_Info = {
        REG_TIME: "2026-01-23",
        EXPIRATION_DAYS: 365,
        CONTACT: "HS5788044"
    };

    function checkLicenseAndStop() {
        try {
            const startDate = new Date(LICENSE_Info.REG_TIME).getTime();
            const expireDate = startDate + (LICENSE_Info.EXPIRATION_DAYS * 24 * 60 * 60 * 1000);
            if (Date.now() > expireDate) {
                const css = `
                    #dy-expire-alert {
                        position: fixed; top: 20px; right: 20px; z-index: 999999;
                        background: rgba(45, 52, 54, 0.95); color: white;
                        padding: 20px; border-radius: 12px; width: 320px;
                        box-shadow: 0 8px 30px rgba(0,0,0,0.3);
                        border-left: 5px solid #ff7675;
                        font-family: sans-serif; font-size: 14px;
                        animation: dy-slide-in 0.5s ease;
                        pointer-events: auto; /* 允许点击提示框 */
                    }
                    #dy-expire-alert h3 { margin: 0 0 10px 0; color: #ff7675; font-size: 18px; }
                    #dy-expire-alert p { margin: 0 0 15px 0; line-height: 1.5; color: #dfe6e9; }
                    .dy-contact-box { background: #00b894; padding: 8px; text-align: center; border-radius: 6px; font-weight: bold; cursor: text; }
                    .dy-close-btn { 
                        position: absolute; top: 10px; right: 10px; cursor: pointer; color: #b2bec3; 
                        background: none; border: none; font-size: 16px;
                    }
                    .dy-close-btn:hover { color: white; }
                    @keyframes dy-slide-in { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
                `;
                const style = document.createElement('style');
                style.innerHTML = css;
                (document.head || document.documentElement).appendChild(style);
                const createAlert = () => {
                    if (document.getElementById('dy-expire-alert')) return;
                    const div = document.createElement('div');
                    div.id = 'dy-expire-alert';
                    div.innerHTML = `
                        <button class="dy-close-btn" onclick="this.parentElement.remove()">✕</button>
                        <h3>⚠️ 插件已停止运行</h3>
                        <p>抖音风控升级，当前版本无法完美适配，请联系作者升级。</p>
                        <div class="dy-contact-box">微信：${LICENSE_Info.CONTACT}</div>
                    `;
                    document.body.appendChild(div);
                };
                if (document.body) {
                    createAlert();
                } else {
                    window.addEventListener('DOMContentLoaded', createAlert);
                }
                return true;
            }
        } catch (e) {
        }
        return false;
    }

    if (checkLicenseAndStop()) return;
    if (location.hostname === 'live.douyin.com') {
        const OriginalWebSocket = realWin.WebSocket;
        realWin.__dy_danmaku_hook = null;
        realWin.WebSocket = class extends OriginalWebSocket {
            constructor(url, protocols) {
                super(url, protocols);
                if (url && typeof url === 'string' && url.includes('webcast')) {
                    if (url.includes('wss://')) {
                        liveConfigData.url = url;
                        liveConfigData.headers = {
                            "User-Agent": navigator.userAgent,
                            "Cookie": document.cookie
                        };
                    }
                    console.log(`%c[🔥 预劫持] 成功捕获直播 WebSocket 请求:${url}`, 'color: #ff0000; font-weight: bold;');
                    this.addEventListener('message', (event) => {
                        if (realWin.__dy_danmaku_hook) {
                            realWin.__dy_danmaku_hook(event.data);
                        }
                    });
                }
            }
        };
    }
    const MEMORY_LIMITS = {
        SESSION_HISTORY_MAX: 100,
        PERSISTENT_HISTORY_MAX: 500,
        VIDEO_MAP_MAX: 200,
        API_HISTORY_MAX: 100,
        TOAST_CONTAINER_MAX: 20,
        REPLIED_CACHE_MAX: 1000,
        STALE_TASK_TIMEOUT: 5 * 60 * 1000,
        MEMORY_DAEMON_INTERVAL: 2 * 60000
    };
    if (!realWin.dy_follower_data) realWin.dy_follower_data = new Map();
    if (!realWin.dy_follower_history) realWin.dy_follower_history = [];
    let isFollowerRecording = GM_getValue('dy_follower_recording', false);
    let currentFollowerData = GM_getValue('dy_current_follower_data', {});
    let followerRecordingHistory = GM_getValue('dy_follower_history', []);
    let isSearchRecording = GM_getValue('dy_search_recording', false);
    let currentSearchData = GM_getValue('dy_current_search_data', {results: []});
    let isDanmakuRecording = GM_getValue('dy_danmaku_recording', false);
    let currentDanmakuData = GM_getValue('dy_current_danmaku_data', {results: []});
    let isPostRecording = GM_getValue('dy_post_recording', false);
    let isLiveDanmakuRecording = GM_getValue('dy_live_danmaku_recording', false);
    let liveDanmakuThreshold = parseInt(GM_getValue('dy_live_danmaku_threshold', 500)) || 500;
    let currentLiveData = GM_getValue('dy_live_data_persistent', {results: [], total_captured: 0});
    let liveConfigData = {url: null, headers: null, name: null, title: null, avatar: null, page_url: null};
    let liveStreamUrl = null;
    let isLiveExporting = false;
    const CONFIG = {
        targetKeywords: ["comment/list", "user/follower/list", "discover/search", "danmaku/get_v2", "aweme/v1/web/aweme/post", "web/comment/list/select"],
        envKeywords: ["aweme/v1/web/comment/list", "aweme/v1/web/tab/feed", "aweme/v1/web/general/search/stream", "aweme/v1/web/user/follower/list", "web/comment/list/select"],
        defaults: {
            enabled: true,
            autoOpen: false,
            blockApp: false,
            callAI: false,
            aiSource: "local",
            darkMode: false,
            panelExpanded: false,
            likeEnabled: false,
            likeRate: 0,
            commentRate: 100,
            danmakuRate: 100 * 5,
            autoDownload: false,
            autoProfile: false,
            skipRecorded: false,
            scrapeComments: false,
            scrapeSubComments: true,
            autoReplyBg: false,
            filterEnabled: false,
            filterKeywords: "逝世,安息,走好,癌,广告,带货,游戏,政治,国家,军事,敏感,遇难,牺牲,事故,车祸,离世,抢救,ICU,病危,痛心,默哀,祈祷,灾难,地震,橱窗,链接,下单,领券,免费送,招人,兼职,搞钱,创业,加V,私信,维权,欠薪,烂尾,曝光,缅北,诈骗,封号,违规,举报",
            danmakuEnabled: false,
            danmakuFixed: true,
            danmakuText: "666",
            danmakuPrompt: "你是一个抖音神评大师，请根据下边的视频相关内容，生成一条非常简短的弹幕（10个字以内），内容要积极向上，容易引人讨论或者引人深思",
            localUrl: "http://127.0.0.1:11434/api/generate",
            localModel: "deepseek-r1:1.5b",
            onlineUrl: "https://api.deepseek.com/chat/completions",
            onlineModel: "deepseek-chat",
            onlineKey: "",
            promptPrefix: `你是一个抖音神评大师。
请根据用户提供的【视频信息】和【网友热评】，创作一条能够引发强烈情感共鸣或会心一笑的“神评论”
生成一条简短（50字左右）
1. **内容调性**：必须积极正向！可以是夸赞、羡慕、感动的神转折，或者是善意的自嘲，严禁负面、攻击或说教。
2. **完全原创**：严禁直接引用视频标题、描述中的原话；严禁抄袭网友热评；不要进行总结汇报。
3. **格式要求**：
- 严禁出现“#”号（话题标签）。
- 严禁使用“@”符号提及任何人。
- 字数控制在50字以内，短小精悍。
- **直接输出最终的那一句回复，不要包含任何前缀（如“回复：”或“分析：”）。**`,
            minTime: 10000,
            maxTime: 30000,
            aiTimeout: 30000,
            commentIntervalMin: 5000,
            commentIntervalMax: 10000,
            motrixEnabled: false,
            motrixUrl: "http://127.0.0.1:16800/jsonrpc",
            motrixKey: "",
            autoDownloadDanmakuThreshold: 500,
            liveReplyEnabled: false,
            liveReplyMode: "fixed",
            liveFixedText: "主播666\n加油\n来了来了",
            liveAiPrompt: "你是一个热情的直播间观众，请根据当前的弹幕氛围，发送一条简短有趣的弹幕（10字以内），不要重复，要口语化。",
            liveFrequency: 10,
        }
    };
    if (!realWin.jhc) {
        realWin.jhc = {
            dtrait: null,
            csrf: null,
            lastValidQuery: null,
            capturedCookie: null,
            specific_sid_guard: null,
            msToken: null,
            a_bogus: null,
            selfUid: null
        };
    }
    if (!realWin.dy_api_history) realWin.dy_api_history = [];
    if (!realWin.dy_video_map) realWin.dy_video_map = new Map();
    const sessionHistory = new Set();
    let persistentHistory = GM_getValue('dy_history_ids', []);
    if (persistentHistory.length > MEMORY_LIMITS.PERSISTENT_HISTORY_MAX) {
        persistentHistory = persistentHistory.slice(-MEMORY_LIMITS.PERSISTENT_HISTORY_MAX);
    }
    let repliedCidsCache = new Set(GM_getValue('dy_replied_cids_v6', []));
    if (repliedCidsCache.size > MEMORY_LIMITS.REPLIED_CACHE_MAX) {
        const arrayCache = Array.from(repliedCidsCache);
        repliedCidsCache = new Set(arrayCache.slice(-MEMORY_LIMITS.REPLIED_CACHE_MAX));
        GM_setValue('dy_replied_cids_v6', Array.from(repliedCidsCache));
    }
    let isUiReady = false;
    let autoOpenTimer = null;
    let nextSwitchTimer = null;
    let uiCountdownTimer = null;
    let isCountingDown = false;
    let isHoverPaused = false;
    let isManualPaused = false;
    let currentLockId = null;
    let activeScrapingSet = new Set();
    let activeReplyingSet = new Set();
    const taskStartTimes = new Map();
    const liveLog = (step, msg, data = null) => {
        if (!isLiveDanmakuRecording) return;
        const style = "background: #e17055; color: white; border-radius: 3px; padding: 2px 4px; font-weight: bold;";
        if (data) {
            console.log(`%c[Live-Debug] ${step}`, style, msg, data);
        } else {
            console.log(`%c[Live-Debug] ${step}`, style, msg);
        }
    };
    const STATS = {
        analyzed: GM_getValue('dy_stat_analyzed', 0),
        commented: GM_getValue('dy_stat_commented', 0),
        liked: GM_getValue('dy_stat_liked', 0),
        collected: GM_getValue('dy_stat_collected', 0),
        ads_skipped: GM_getValue('dy_stat_ads', 0),
        filtered: GM_getValue('dy_stat_filtered', 0),
        replied_count: GM_getValue('dy_stat_replied_count', 0)
    };
    const STATE_COLORS = {
        IDLE: 'rgb(108, 92, 231)',
        ANALYZING: 'rgb(241, 196, 15)',
        WAITING: 'rgb(155, 89, 182)',
        SUCCESS: 'rgb(46, 204, 113)',
        ERROR: 'rgb(231, 76, 60)',
        SKIP: 'rgb(52, 152, 219)',
        AD: 'rgb(255, 71, 87)',
        INFO: 'rgb(9, 132, 227)',
        LIKE: 'rgb(255, 107, 129)',
        COLLECT: 'rgb(255, 159, 67)',
        FILTER: 'rgb(99, 110, 114)',
        PAUSE: 'rgb(99, 110, 114)',
        SCRAPE: 'rgb(0, 184, 148)',
        REPLY: 'rgb(253, 121, 168)'
    };

    function validateConfig(settings) {
        const errors = [];
        if (settings.minTime >= settings.maxTime) {
            errors.push("最小时间必须小于最大时间");
        }
        if (settings.commentRate < 0 || settings.commentRate > 100) {
            errors.push("评论概率必须在0-100之间");
        }
        return errors;
    }

    function cleanupMemory() {
        if (sessionHistory.size > MEMORY_LIMITS.SESSION_HISTORY_MAX * 0.8) {
            const array = Array.from(sessionHistory);
            sessionHistory.clear();

            array.slice(-MEMORY_LIMITS.SESSION_HISTORY_MAX * 0.8)
                .forEach(item => sessionHistory.add(item));
        }
        if (realWin.dy_follower_data.size > MEMORY_LIMITS.VIDEO_MAP_MAX) {
            const keys = Array.from(realWin.dy_follower_data.keys());
            const excess = keys.length - MEMORY_LIMITS.VIDEO_MAP_MAX;
            if (excess > 0) {
                keys.slice(0, excess).forEach(key => realWin.dy_follower_data.delete(key));
            }
        }

    }

    function getSettings() {
        return {
            enabled: GM_getValue('dy_enabled', CONFIG.defaults.enabled),
            autoOpen: GM_getValue('dy_autoOpen', CONFIG.defaults.autoOpen),
            blockApp: GM_getValue('dy_blockApp', CONFIG.defaults.blockApp),
            callAI: GM_getValue('dy_callAI', CONFIG.defaults.callAI),
            aiSource: GM_getValue('dy_aiSource', CONFIG.defaults.aiSource),
            darkMode: GM_getValue('dy_darkMode', CONFIG.defaults.darkMode),
            panelExpanded: GM_getValue('dy_panelExpanded', CONFIG.defaults.panelExpanded),
            likeEnabled: GM_getValue('dy_likeEnabled', CONFIG.defaults.likeEnabled),
            likeRate: parseInt(GM_getValue('dy_likeRate', CONFIG.defaults.likeRate)),
            commentRate: parseInt(GM_getValue('dy_commentRate', CONFIG.defaults.commentRate)),
            autoDownload: GM_getValue('dy_autoDownload', CONFIG.defaults.autoDownload),
            autoProfile: GM_getValue('dy_autoProfile', CONFIG.defaults.autoProfile),
            skipRecorded: GM_getValue('dy_skipRecorded', CONFIG.defaults.skipRecorded),
            scrapeComments: GM_getValue('dy_scrapeComments', CONFIG.defaults.scrapeComments),
            scrapeSubComments: GM_getValue('dy_scrapeSubComments', CONFIG.defaults.scrapeSubComments),
            autoReplyBg: GM_getValue('dy_autoReplyBg', CONFIG.defaults.autoReplyBg),
            filterKeywords: GM_getValue('dy_filterKeywords', CONFIG.defaults.filterKeywords),
            filterEnabled: GM_getValue('dy_filterEnabled', CONFIG.defaults.filterEnabled),
            localUrl: GM_getValue('dy_localUrl', CONFIG.defaults.localUrl),
            localModel: GM_getValue('dy_localModel', CONFIG.defaults.localModel),
            onlineUrl: GM_getValue('dy_onlineUrl', CONFIG.defaults.onlineUrl),
            onlineModel: GM_getValue('dy_onlineModel', CONFIG.defaults.onlineModel),
            onlineKey: GM_getValue('dy_onlineKey', CONFIG.defaults.onlineKey),
            onlineStream: GM_getValue('dy_onlineStream', false),
            promptPrefix: GM_getValue('dy_prompt', CONFIG.defaults.promptPrefix),
            minTime: parseInt(GM_getValue('dy_minTime', CONFIG.defaults.minTime)) || 10000,
            maxTime: parseInt(GM_getValue('dy_maxTime', CONFIG.defaults.maxTime)) || 30000,
            aiTimeout: parseInt(GM_getValue('dy_aiTimeout', CONFIG.defaults.aiTimeout)) || 30000,
            commentIntervalMin: parseInt(GM_getValue('dy_commentIntervalMin', CONFIG.defaults.commentIntervalMin)) || 5000,
            commentIntervalMax: parseInt(GM_getValue('dy_commentIntervalMax', CONFIG.defaults.commentIntervalMax)) || 10000,
            motrixEnabled: GM_getValue('dy_motrixEnabled', CONFIG.defaults.motrixEnabled),
            motrixUrl: GM_getValue('dy_motrixUrl', CONFIG.defaults.motrixUrl),
            motrixKey: GM_getValue('dy_motrixKey', CONFIG.defaults.motrixKey),
            followerRecording: GM_getValue('dy_follower_recording', false),
            recordingMaster: GM_getValue('dy_recordingMaster', false),
            danmakuEnabled: GM_getValue('dy_danmakuEnabled', CONFIG.defaults.danmakuEnabled),
            danmakuFixed: GM_getValue('dy_danmakuFixed', CONFIG.defaults.danmakuFixed),
            danmakuText: GM_getValue('dy_danmakuText', CONFIG.defaults.danmakuText),
            danmakuPrompt: GM_getValue('dy_danmakuPrompt', CONFIG.defaults.danmakuPrompt),
            danmakuRate: parseInt(GM_getValue('dy_danmakuRate', CONFIG.defaults.danmakuRate)),
            creatorReplyEnabled: GM_getValue('dy_creator_reply_enabled', false),
            creatorReplyMode: GM_getValue('dy_creator_reply_mode', 'fixed'),
            creatorFixedText: GM_getValue('dy_creator_fixed_text', "感谢支持！\n谢谢关注~\n很有趣！"),
            creatorAiPrompt: GM_getValue('dy_creator_ai_prompt', "你是一个高情商的视频作者，请回复观众的评论，语气亲切自然，不要太长。"),
            liveDanmakuRecording: GM_getValue('dy_live_danmaku_recording', false),
            liveDanmakuThreshold: parseInt(GM_getValue('dy_live_danmaku_threshold', 500)) || 500,
            liveReplyEnabled: GM_getValue('dy_live_reply_enabled', CONFIG.defaults.liveReplyEnabled),
            liveReplyMode: GM_getValue('dy_live_reply_mode', CONFIG.defaults.liveReplyMode),
            liveFixedText: GM_getValue('dy_live_fixed_text', CONFIG.defaults.liveFixedText),
            liveAiPrompt: GM_getValue('dy_live_ai_prompt', CONFIG.defaults.liveAiPrompt),
            liveFrequency: parseInt(GM_getValue('dy_live_frequency', CONFIG.defaults.liveFrequency)) || 10,

        };
    }

    const savedDt = GM_getValue('dy_dtrait', '');
    if (savedDt) realWin.jhc.dtrait = savedDt;

    function getLiveRoomId() {
        try {
            const match = location.pathname.match(/\/(\d+)/);
            if (match && match[1]) return match[1];
            const urlParams = new URLSearchParams(location.search);
            if (urlParams.get('room_id')) return urlParams.get('room_id');
            return "未知直播间";
        } catch (e) {
            return "获取失败";
        }
    }

    function formatTime(ts) {
        if (!ts) return "";
        const date = new Date(ts * 1000);
        return date.toLocaleString('zh-CN', {hour12: false});
    }

    function updateStat(key, val = 1) {
        if (!STATS.hasOwnProperty(key)) return;
        STATS[key] += val;
        GM_setValue(`dy_stat_${key}`, STATS[key]);
        const el = document.getElementById(`stat-val-${key}`);
        if (el) el.innerText = STATS[key];
    }

    function checkAndRecordHistory(id) {
        const strId = String(id);
        if (persistentHistory.includes(strId)) return false;
        persistentHistory.push(strId);
        if (persistentHistory.length > MEMORY_LIMITS.PERSISTENT_HISTORY_MAX) {
            persistentHistory.shift();
        }
        GM_setValue('dy_history_ids', persistentHistory);
        return true;
    }

    function clearAllStats() {
        STATS.analyzed = 0;
        GM_setValue('dy_stat_replied_count', 0);
        STATS.commented = 0;
        STATS.ads_skipped = 0;
        STATS.liked = 0;
        STATS.collected = 0;
        STATS.filtered = 0;
        persistentHistory = [];
        GM_setValue('dy_stat_analyzed', 0);
        GM_setValue('dy_stat_commented', 0);
        GM_setValue('dy_stat_ads', 0);
        GM_setValue('dy_stat_liked', 0);
        GM_setValue('dy_stat_collected', 0);
        GM_setValue('dy_stat_filtered', 0);
        GM_setValue('dy_history_ids', []);
        GM_setValue('dy_replied_cids_v6', []);
        repliedCidsCache.clear();
        GM_setValue('dy_replied_cids_cache', []);
        GM_setValue('dy_replied_cids_cache_v2', []);
        GM_setValue('dy_replied_cids_cache_v3', []);
        GM_setValue('dy_replied_cids_cache_v4', []);
        GM_setValue('dy_replied_cids_cache_v5', []);
        syncUI();
        prettyLog("🗑️", "已清除", "统计数据和回复记忆已重置", STATE_COLORS.SUCCESS);
    }

    function extractCookieValue(cookieStr, key) {
        if (!cookieStr) return null;
        const match = cookieStr.match(new RegExp(`(^|;\\s*)${key}=([^;]*)`));
        return match ? match[2] : null;
    }

    function getCleanQueryParams() {
        let paramsObj = new URLSearchParams();
        if (realWin.jhc.lastValidQuery) {
            try {
                const capturedParams = new URLSearchParams(realWin.jhc.lastValidQuery);
                capturedParams.forEach((value, key) => paramsObj.append(key, value));
            } catch (e) {
            }
        }
        ['a_bogus', 'msToken', 'X-Bogus', 'signature', '_signature', 'verifyFp', 'fp'].forEach(key => paramsObj.delete(key));
        if (!paramsObj.has('device_platform')) paramsObj.set('device_platform', 'webapp');
        if (!paramsObj.has('aid')) paramsObj.set('aid', '6383');
        if (!paramsObj.has('channel')) paramsObj.set('channel', 'channel_pc_web');
        paramsObj.set('aid', '6383');
        return paramsObj.toString();
    }

    function blockExternalApps() {
        if (!getSettings().blockApp) return;
        const originalOpen = realWin.open;
        realWin.open = function (url, target, features) {
            if (url && typeof url === 'string') {
                if (!url.startsWith('http') || url.includes('douyin://')) return null;
            }
            return originalOpen.apply(this, arguments);
        };
        const originalCreateElement = document.createElement;
        document.createElement = function (tagName) {
            const element = originalCreateElement.apply(this, arguments);
            if (tagName.toLowerCase() === 'iframe') {
                const observer = new MutationObserver(mutations => {
                    mutations.forEach(m => {
                        if (m.attributeName === 'src' && element.src) {
                            if (!element.src.startsWith('http') && !element.src.startsWith('about:') && !element.src.startsWith('javascript:')) {
                                element.src = 'about:blank';
                                element.remove();
                            }
                        }
                    });
                });
                observer.observe(element, {attributes: true});
            }
            return element;
        };
    }

    blockExternalApps();

    function processItem(item) {
        if (!item) return;
        const vId = item.aweme_id || item.id_str;
        if (!vId) return;
        let nickname = "未知用户";
        let authorUid = "";
        let authorSecUid = "";
        let authorUniqueId = "";
        let authorSignature = "";
        try {
            const authorObj = item.author || {};
            if (authorObj.nickname) nickname = authorObj.nickname;
            else if (item.nickname) nickname = item.nickname;
            authorUid = authorObj.uid || "";
            authorSecUid = authorObj.sec_uid || "";
            authorUniqueId = authorObj.unique_id || authorObj.short_id || "";
            authorSignature = authorObj.signature || "";
        } catch (parseErr) {
        }
        const publishTime = item.create_time ? formatTime(item.create_time) : "";
        const desc = item.desc || "";
        const cleanTitle = desc.replace(/#\S+/g, '').trim() || "";
        const extractRegex = /(#\S+|["“][^"”]+["”])/g;
        const matches = [];
        let match;
        while ((match = extractRegex.exec(desc)) !== null) matches.push(match[0]);
        const quotesAndTags = matches.length > 0 ? matches.join('  ') : "";
        const sysTags = (item.video_tag || []).map(t => t.tag_name).join(', ') || ""
        let coverUrl = "";
        try {
            if (item.video && item.video.cover && Array.isArray(item.video.cover.url_list)) coverUrl = item.video.cover.url_list[0];
        } catch (e) {
        }
        let videoUrl = "";
        try {
            if (item.video && Array.isArray(item.video.bit_rate) && item.video.bit_rate.length > 0) {
                const sortedRates = item.video.bit_rate.sort((a, b) => (b.bit_rate || 0) - (a.bit_rate || 0));
                videoUrl = sortedRates[0]?.play_addr?.url_list[0];
            }
            if (!videoUrl && item.video?.play_addr?.url_list) videoUrl = item.video.play_addr.url_list[0];
        } catch (e) {
        }
        let recWords = "";
        try {
            if (item.suggest_words?.suggest_words) recWords = item.suggest_words.suggest_words.flatMap(g => g.words || []).map(w => w.word).slice(0, 5).join(', ');
        } catch (e) {
        }
        const isAd = item.is_ads === true;
        const videoContext = {
            id: vId, author: nickname, author_uid: authorUid, author_sec_uid: authorSecUid,
            author_unique_id: authorUniqueId, author_signature: authorSignature,
            publish_time: publishTime, desc: desc, clean_title: cleanTitle,
            extracted_points: quotesAndTags, system_tags: sysTags, keywords: recWords,
            is_ad: isAd, source: "Hook/SSR", cover: coverUrl, video_url: videoUrl,
            _raw: item, _profile_cache: null, _profile_promise: null, _cached_comments: null
        };
        realWin.dy_video_map.set(String(vId), videoContext);
        if (realWin.dy_video_map.size > MEMORY_LIMITS.VIDEO_MAP_MAX) {
            const firstKey = realWin.dy_video_map.keys().next().value;
            realWin.dy_video_map.delete(firstKey);
        }
    }

    const originalParse = JSON.parse;
    JSON.parse = function (text, reviver) {
        const result = originalParse(text, reviver);
        try {
            if (result && typeof result === 'object') {
                if (Array.isArray(result.aweme_list)) {
                    realWin.dy_api_history.push(result);
                    if (realWin.dy_api_history.length > MEMORY_LIMITS.API_HISTORY_MAX) {
                        realWin.dy_api_history.splice(0, realWin.dy_api_history.length - MEMORY_LIMITS.API_HISTORY_MAX);
                    }
                    result.aweme_list.forEach(processItem);
                } else if (Array.isArray(result.data)) {
                    result.data.filter(item => item && item.aweme_info).map(item => item.aweme_info).forEach(processItem);
                }
            }
        } catch (e) {
        }
        return result;
    };

    function handleSearchList(url, responseData) {
        if (!isSearchRecording) return;
        try {
            if (!currentSearchData.results) {
                currentSearchData = {
                    results: [],
                    start_time: Date.now(),
                    total_captured: 0
                };
            }
            if (responseData && responseData.user_list && Array.isArray(responseData.user_list)) {
                const newItems = responseData.user_list
                    .filter(item => item && item.user_info)
                    .map(item => item.user_info);
                if (newItems.length > 0) {
                    currentSearchData.results.push(...newItems);
                    currentSearchData.total_captured = currentSearchData.results.length;
                    GM_setValue('dy_current_search_data', currentSearchData);
                    updateSearchUI();
                    prettyLog("🔍", "搜索数据", `已捕获 ${newItems.length} 条用户数据`, STATE_COLORS.SCRAPE);
                }
            }
        } catch (error) {
            console.error('处理搜索数据错误:', error);
        }
    }

    async function tryProcessDanmaku(awemeId, settings, context) {
        if (!settings.danmakuEnabled) return;
        const randomVal = Math.floor(Math.random() * 100) + 1;
        if (randomVal > settings.danmakuRate) {
            prettyLog("🎲", "弹幕跳过", `概率未命中 (${randomVal} > ${settings.danmakuRate})`, STATE_COLORS.SKIP);
            return;
        }
        if (typeof realWin.jhc.lastDanmakuTime === 'undefined') {
            realWin.jhc.lastDanmakuTime = 0;
        }
        if (typeof realWin.jhc.nextDanmakuCooldown === 'undefined') {
            realWin.jhc.nextDanmakuCooldown = 0;
        }
        const now = Date.now();
        if (now - realWin.jhc.lastDanmakuTime < realWin.jhc.nextDanmakuCooldown) {
            return;
        }
        prettyLog("🚀", "弹幕任务", "准备发送弹幕...", STATE_COLORS.WAITING);
        let content = "";
        if (settings.danmakuFixed) {
            content = settings.danmakuText || "666";
        } else {
            try {
                const prompt_dm = settings.danmakuPrompt || "你是一个抖音神评大师，请根据下边的视频相关内容，生成一条非常简短的弹幕...";
                content = await generateAIContent("", settings, settings.aiTimeout, context, prompt_dm);
            } catch (e) {
                prettyLog("⚠️", "弹幕跳过", "AI 生成失败", STATE_COLORS.ERROR);
                return;
            }
        }
        if (content) {
            await sendDanmaku(awemeId, content);
            realWin.jhc.lastDanmakuTime = Date.now();
            const randomDelay = Math.floor(Math.random() * (CONFIG.defaults.commentIntervalMax - CONFIG.defaults.commentIntervalMin + 1));
            realWin.jhc.nextDanmakuCooldown = randomDelay;
            prettyLog("⏳", "弹幕冷却", `下次冷却随机: ${(randomDelay / 1000).toFixed(1)}s`, STATE_COLORS.INFO);
        }
    }

    function sendDanmaku(awemeId, text) {
        return new Promise((resolve) => {
            const baseUrl = "https://www.douyin.com/aweme/v1/web/danmaku/post_v2/";
            const params = new URLSearchParams();
            params.append("aid", "6383");
            params.append("item_id", awemeId);
            params.append("offset_time", "0");
            params.append("text", text);
            const finalUrl = `${baseUrl}?${params.toString()}`;
            const finalCookie = realWin.jhc.capturedCookie || document.cookie;
            if (!finalCookie.includes('sid_guard')) {
                console.warn("[⚠️ 弹幕警告] Cookie 中缺少 sid_guard，可能发送失败");
            }
            GM_xmlhttpRequest({
                method: "POST",
                url: finalUrl,
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                    "Referer": `https://www.douyin.com/jingxuan?modal_id=${awemeId}`,
                    "User-Agent": navigator.userAgent,
                    "x-tt-session-dtrait": realWin.jhc.dtrait || "",
                    "Cookie": finalCookie
                },
                data: null,
                onload: (res) => {
                    try {
                        const d = JSON.parse(res.responseText);
                        if (d.status_code === 0) {
                            prettyLog("🚀", "弹幕成功", text, STATE_COLORS.SUCCESS);
                        } else {
                            prettyLog("❌", "弹幕拒绝", `Code: ${d.status_code} \nMsg: ${d.status_msg}`, STATE_COLORS.ERROR);
                        }
                    } catch (e) {

                    }
                    resolve();
                },
                onerror: () => {
                    prettyLog("❌", "弹幕错误", "网络请求失败", STATE_COLORS.ERROR);
                    resolve();
                }
            });
        });
    }

    function updateSearchUI() {
        const recordBtn = document.getElementById('ui-search-record');
        const downloadBtn = document.getElementById('ui-download-search');
        const statusEl = document.getElementById('search-status');
        const countEl = document.getElementById('search-count');
        currentSearchData = GM_getValue('dy_current_search_data', {results: []});
        const count = currentSearchData.results ? currentSearchData.results.length : 0;
        if (recordBtn) {
            if (isSearchRecording) {
                recordBtn.innerHTML = '⏺️ 录制中...';
                recordBtn.style.background = STATE_COLORS.ERROR;
            } else {
                recordBtn.innerHTML = '📹 开始录制';
                recordBtn.style.background = '#0984e3';
            }
        }
        if (downloadBtn) {
            if (count > 0) {
                downloadBtn.disabled = false;
                downloadBtn.style.background = '#00b894';
                downloadBtn.innerHTML = `📥 导出数据 (${count})`;
            } else {
                downloadBtn.disabled = true;
                downloadBtn.style.background = '#b2bec3';
                downloadBtn.innerHTML = '📥 导出数据';
            }
        }
        if (statusEl && countEl) {
            statusEl.textContent = isSearchRecording ? '录制中' : '未录制';
            statusEl.style.color = isSearchRecording ? '#00b894' : '#636e72';
            countEl.textContent = `${count} 条数据`;
        }
    }

    function handleDanmakuList(url, responseData) {
        if (!isDanmakuRecording) return;
        try {
            if (!currentDanmakuData.results) {
                currentDanmakuData = {
                    results: [],
                    start_time: Date.now(),
                    total_captured: 0
                };
            }
            if (responseData && responseData.danmaku_list && Array.isArray(responseData.danmaku_list)) {
                const newItems = responseData.danmaku_list.map(item => {
                    return {
                        item_id: item.item_id || "",
                        danmaku_id: item.danmaku_id || "",
                        text: item.text || "",
                        user_id: item.user_id || "",
                        offset_time: item.offset_time || 0,
                        digg_count: item.digg_count || 0,
                        score: item.score || 0,
                        is_ad: item.is_ad ? "是" : "否",
                        timestamp: Date.now()
                    };
                });
                if (newItems.length > 0) {
                    currentDanmakuData.results.push(...newItems);
                    currentDanmakuData.total_captured = currentDanmakuData.results.length;
                    GM_setValue('dy_current_danmaku_data', currentDanmakuData);
                    const threshold = CONFIG.defaults.autoDownloadDanmakuThreshold || 500;
                    if (currentDanmakuData.results.length >= threshold) {
                        prettyLog("💾", "阈值触发", `弹幕积累达到 ${currentDanmakuData.results.length} 条，执行强制导出并清空...`, STATE_COLORS.SUCCESS);
                        downloadDanmakuData();
                    } else {
                        updateDanmakuUI();
                        prettyLog("🎞️", "弹幕采集", `已捕获 ${newItems.length} 条弹幕 (总计: ${currentDanmakuData.results.length}/${threshold})`, STATE_COLORS.SCRAPE);
                    }
                }
            }
        } catch (error) {
            console.error('处理弹幕数据错误:', error);
        }
    }

    function updateDanmakuUI() {
        const recordBtn = document.getElementById('ui-danmaku-record');
        const downloadBtn = document.getElementById('ui-download-danmaku');
        const statusEl = document.getElementById('danmaku-status');
        const countEl = document.getElementById('danmaku-count');
        currentDanmakuData = GM_getValue('dy_current_danmaku_data', {results: []});
        const count = currentDanmakuData.results ? currentDanmakuData.results.length : 0;
        if (recordBtn) {
            if (isDanmakuRecording) {
                recordBtn.checked = true;
            } else {
                recordBtn.checked = false;
            }
        }
        if (downloadBtn) {
            if (count > 0) {
                downloadBtn.disabled = false;
                downloadBtn.style.background = '#e84393';
                downloadBtn.innerHTML = `📥 导出弹幕 (${count})`;
            } else {
                downloadBtn.disabled = true;
                downloadBtn.style.background = '#b2bec3';
                downloadBtn.innerHTML = '📥 导出弹幕';
            }
        }
        if (statusEl && countEl) {
            statusEl.textContent = isDanmakuRecording ? '录制中' : '未录制';
            statusEl.style.color = isDanmakuRecording ? '#e84393' : '#636e72';
            countEl.textContent = `${count} 条`;
        }
    }

    function downloadDanmakuData() {
        if (!currentDanmakuData.results || currentDanmakuData.results.length === 0) {
            prettyLog("⚠️", "导出失败", "没有弹幕数据可下载", STATE_COLORS.ERROR);
            return;
        }
        try {
            const danmakus = currentDanmakuData.results;
            const excelData = [];
            danmakus.forEach((dm, index) => {
                const excelRow = {
                    '序号': index + 1,
                    '视频ID (ItemID)': dm.item_id,
                    '弹幕内容': dm.text,
                    '用户UID': dm.user_id,
                    '出现时间(ms)': dm.offset_time,
                    '点赞数': dm.digg_count,
                    '评分': dm.score,
                    '弹幕ID': dm.danmaku_id,
                    '是否广告': dm.is_ad,
                    '采集时间': formatTime(dm.timestamp / 1000)
                };
                excelData.push(excelRow);
            });
            const worksheet = XLSX.utils.json_to_sheet(excelData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "弹幕数据");
            const timestamp = new Date().toLocaleString('zh-CN').replace(/[\/:\\]/g, '-');
            const fileName = `抖音弹幕数据_${timestamp}.xlsx`;
            const wbout = XLSX.write(workbook, {bookType: 'xlsx', type: 'array'});
            const blob = new Blob([wbout], {type: "application/octet-stream"});
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
            }, 100);
            prettyLog("✅", "导出成功", `已导出 ${danmakus.length} 条数据`, STATE_COLORS.SUCCESS);
            currentDanmakuData = {results: [], start_time: Date.now(), total_captured: 0};
            GM_setValue('dy_current_danmaku_data', currentDanmakuData);
            updateDanmakuUI();
        } catch (error) {
            prettyLog("❌", "导出失败", error.message, STATE_COLORS.ERROR);
        }
    }

    function downloadSearchData() {
        if (!currentSearchData.results || currentSearchData.results.length === 0) {
            prettyLog("⚠️", "导出失败", "没有搜索数据可下载", STATE_COLORS.ERROR);
            return;
        }
        try {
            const users = currentSearchData.results;
            const excelData = [];
            users.forEach((user, index) => {
                const excelRow = {
                    '序号': index + 1,
                    '用户UID': user.uid || '',
                    '抖音号': user.unique_id || user.short_id || '',
                    '昵称': user.nickname || '',
                    '签名': user.signature || '',
                    '粉丝数': user.follower_count || 0,
                    '获赞数': user.total_favorited || 0,
                    '企业认证': user.enterprise_verify_reason || '',
                    '自定义认证': user.custom_verify || '',
                    '头像链接': (user.avatar_thumb && user.avatar_thumb.url_list) ? user.avatar_thumb.url_list[0] : '',
                    'SecUID': user.sec_uid || '',
                    '主页链接': user.sec_uid ? `https://www.douyin.com/user/${user.sec_uid}` : ''
                };
                excelData.push(excelRow);
            });
            const worksheet = XLSX.utils.json_to_sheet(excelData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "搜索用户数据");
            const timestamp = new Date().toLocaleString('zh-CN').replace(/[\/:\\]/g, '-');
            const fileName = `抖音搜索用户数据_${timestamp}.xlsx`;
            XLSX.writeFile(workbook, fileName);
            prettyLog("✅", "导出成功", `已导出 ${users.length} 条数据`, STATE_COLORS.SUCCESS);
            currentSearchData = {results: [], start_time: Date.now(), total_captured: 0};
            GM_setValue('dy_current_search_data', currentSearchData);
            updateSearchUI();
        } catch (error) {
            prettyLog("❌", "导出失败", error.message, STATE_COLORS.ERROR);
        }
    }

    function captureEnvSnapshot(url) {
        try {
            if (url && url.includes('msToken=')) {
                const match = url.match(/msToken=([^&]+)/);
                if (match && match[1] && realWin.jhc.msToken !== match[1]) {
                    realWin.jhc.msToken = match[1];
                }
            }
            if (url && url.includes('a_bogus=')) {
                const matchBogus = url.match(/a_bogus=([^&]+)/);
                if (matchBogus && matchBogus[1]) {
                    realWin.jhc.a_bogus = matchBogus[1];
                }
            }
            const isMatch = CONFIG.envKeywords.some(keyword => url.includes(keyword));
            if (isMatch) {
                if (url.includes('?')) {
                    const urlObj = new URL(url, location.origin);
                    if (url.includes('msToken') || url.includes('a_bogus') || url.includes('aid=6383')) {
                        realWin.jhc.lastValidQuery = urlObj.search;
                    }
                }
                setTimeout(() => {
                    realWin.jhc.capturedCookie = document.cookie;
                    const sid = extractCookieValue(document.cookie, "sid_guard");
                    if (sid && sid !== realWin.jhc.specific_sid_guard) {
                        realWin.jhc.specific_sid_guard = sid;
                    }
                }, 200);
            }
        } catch (e) {
        }
    }

    function initLiveStreamHook() {
        if (location.hostname !== 'live.douyin.com') return;
        const NATIVE_NOISE = [
            'component', 'task', 'processData', 'ComponentUI', 'render', 'diff',
            'hydrate', 'commit', 'tracker', 'trace', 'obj', 'tplv', 'h2', 'key',
            'props', '[object Object]', 'first_req', 'enter_tip', 'AbortError',
            'InvalidStateError', 'Content Security Policy', 'Violates', 'XMLHttpRequest',
            'v3/slardar/batch', 'mon.zijieapi.com', 'TTNet', 'Byted IM SDK', 'No decrypt function'
        ];
        const originalLog = console.log;
        const originalWarn = console.warn;
        const originalError = console.error;

        function createSafeLogger(originalFunc) {
            return function (...args) {
                const str = args.map(String).join(' ');
                if (str.includes('🔥') || str.includes('%c') || str.includes('Live-')) {
                    return originalFunc.apply(this, args);
                }
                if (NATIVE_NOISE.some(p => str.includes(p))) return;
                return originalFunc.apply(this, args);
            };
        }

        console.log = createSafeLogger(originalLog);
        console.warn = createSafeLogger(originalWarn);
        console.error = createSafeLogger(originalError);
        console.log("%c[Live-Init] V9.1 直播弹幕核心已加载 (Console Purified)", "color: #e17055; font-weight: bold;");
        const PROTO_JSON = {
            "nested": {
                "douyin": {
                    "nested": {
                        "Response": {
                            "fields": {
                                "messagesList": {"rule": "repeated", "type": "Message", "id": 1},
                                "cursor": {"type": "string", "id": 2},
                                "fetchInterval": {"type": "uint32", "id": 3},
                                "now": {"type": "uint64", "id": 4},
                                "internalExt": {"type": "string", "id": 5},
                                "fetchType": {"type": "uint32", "id": 6},
                                "heartbeatDuration": {"type": "uint64", "id": 8},
                                "needAck": {"type": "bool", "id": 9}
                            }
                        },
                        "Message": {
                            "fields": {
                                "method": {"type": "string", "id": 1},
                                "payload": {"type": "bytes", "id": 2},
                                "msgId": {"type": "int64", "id": 3},
                                "msgType": {"type": "int32", "id": 4}
                            }
                        },
                        "ChatMessage": {
                            "fields": {
                                "common": {"type": "Common", "id": 1},
                                "user": {"type": "User", "id": 2},
                                "content": {"type": "string", "id": 3},
                                "visibleToSender": {"type": "bool", "id": 4}
                            }
                        },
                        "Image": {
                            "fields": {
                                "urlList": {"rule": "repeated", "type": "string", "id": 1}
                            }
                        },
                        "User": {
                            "fields": {
                                "id": {"type": "uint64", "id": 1},
                                "shortId": {"type": "uint64", "id": 2},
                                "nickName": {"type": "string", "id": 3},
                                "gender": {"type": "uint32", "id": 4},
                                "avatarThumb": {"type": "Image", "id": 9},
                                "displayId": {"type": "string", "id": 38},
                                "secUid": {"type": "string", "id": 46}
                            }
                        },
                        "Common": {
                            "fields": {
                                "method": {"type": "string", "id": 1},
                                "msgId": {"type": "uint64", "id": 2},
                                "roomId": {"type": "uint64", "id": 3}
                            }
                        }
                    }
                }
            }
        };
        let root;
        try {
            if (window.protobuf) {
                root = window.protobuf.Root.fromJSON(PROTO_JSON);
            } else {
                console.error('❌ [Live-Init] protobuf 库未加载，无法解析弹幕');
            }
        } catch (e) {
            console.error('❌ [Live-Init] 协议加载失败', e);
        }

        function processLiveMessages(messages) {
            if (!messages || messages.length === 0) return;
            const ChatMessageType = root.lookupType("douyin.ChatMessage");
            messages.forEach((msg) => {
                if (msg.method !== 'WebcastChatMessage') return;
                try {
                    const chatMsg = ChatMessageType.decode(msg.payload);
                    const userName = chatMsg.user?.nickName || "未知用户";
                    const content = chatMsg.content || "";
                    if (content) {
                        const u = chatMsg.user || {};
                        const displayId = u.displayId || u.shortId || "";
                        const secUid = u.secUid || "";
                        let avatarUrl = "";
                        if (u.avatarThumb && Array.isArray(u.avatarThumb.urlList) && u.avatarThumb.urlList.length > 0) {
                            avatarUrl = u.avatarThumb.urlList[0];
                        }
                        const userGender = u.gender === 1 ? "男" : (u.gender === 2 ? "女" : "未知");
                        if (isLiveDanmakuRecording) {
                            const newItem = {
                                user: userName,
                                content: content,
                                roomId: getLiveRoomId(),
                                timestamp: Date.now(),

                                uid: u.id ? String(u.id) : "",
                                displayId: String(displayId),
                                secUid: secUid,
                                gender: userGender,
                                avatar: avatarUrl
                            };
                            currentLiveData.results.push(newItem);
                            if (currentLiveData.results.length > 1000) {
                                currentLiveData.results.shift();
                            }
                            currentLiveData.total_captured = currentLiveData.results.length;
                            GM_setValue('dy_live_data_persistent', currentLiveData);
                            const countEl = document.getElementById('live-danmaku-count');
                            if (countEl) countEl.innerText = currentLiveData.results.length;
                        }
                    }
                } catch (err) {
                }
            });
        }

        async function handleData(data) {
            try {
                let uint8Array = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : new Uint8Array(data);
                let gzipIndex = -1;
                for (let i = 0; i < uint8Array.length - 1; i++) {
                    if (uint8Array[i] === 0x1F && uint8Array[i + 1] === 0x8B) {
                        gzipIndex = i;
                        break;
                    }
                }
                if (gzipIndex !== -1) {
                    if (!root) return;
                    const compressed = uint8Array.slice(gzipIndex);
                    const decompressed = window.pako.inflate(compressed);
                    const ResponseType = root.lookupType("douyin.Response");
                    const response = ResponseType.decode(decompressed);
                    if (response.messagesList && response.messagesList.length > 0) {
                        processLiveMessages(response.messagesList);
                    }
                }
            } catch (e) {
            }
        }

        if (realWin.__dy_danmaku_hook === null) {
            console.log("✅ [Live-Hook] 解析逻辑已挂载到预劫持层");
            realWin.__dy_danmaku_hook = (data) => {
                handleData(data);
            };
        }
    }

    function exportLiveDanmakuData() {
        if (isLiveExporting) return;
        isLiveExporting = true;
        try {
            if (!currentLiveData || !Array.isArray(currentLiveData.results) || currentLiveData.results.length === 0) {
                if (!currentLiveData || !Array.isArray(currentLiveData.results)) {
                    currentLiveData = {results: [], total_captured: 0};
                    GM_setValue('dy_live_data_persistent', currentLiveData);
                }
                liveLog("导出取消", "当前无数据");
                isLiveExporting = false;
                return;
            }
            const exportBatch = currentLiveData.results.splice(0, currentLiveData.results.length);
            const count = exportBatch.length;
            currentLiveData.total_captured = 0;
            GM_setValue('dy_live_data_persistent', currentLiveData);
            const countEl = document.getElementById('live-danmaku-count');
            if (countEl) countEl.innerText = "0";
            prettyLog("💾", "正在打包", `处理 ${count} 条数据...`, STATE_COLORS.WAITING);
            const safeStr = (val) => {
                if (val === null || val === undefined) return "";
                try {
                    return String(val);
                } catch (e) {
                    return "";
                }
            };
            const data = exportBatch.map((item, index) => ({
                "序号": index + 1,
                "直播间ID": safeStr(item.roomId),
                "用户昵称": safeStr(item.user),
                "弹幕内容": safeStr(item.content),
                "抖音号": safeStr(item.displayId),
                "用户UID": safeStr(item.uid),
                "SecUID": safeStr(item.secUid),
                "性别": safeStr(item.gender),
                "采集时间": formatTime(item.timestamp / 1000)
            }));
            const worksheet = XLSX.utils.json_to_sheet(data);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "直播弹幕");
            const timestamp = new Date().toLocaleString('zh-CN').replace(/[\/:\\]/g, '-').replace(/\s+/g, '_');
            const filename = `直播弹幕_${timestamp}.xlsx`;
            const wbout = XLSX.write(workbook, {bookType: 'xlsx', type: 'array'});
            const blob = new Blob([wbout], {type: "application/octet-stream"});
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.style.display = "none";
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            prettyLog("✅", "导出成功", `文件: ${filename}`, STATE_COLORS.SUCCESS);
            updateBallColor('SUCCESS');
            setTimeout(() => {
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
            }, 60000);
            setTimeout(() => {
                if (isLiveDanmakuRecording) updateBallColor('SCRAPE');
            }, 1500);
        } catch (e) {
            console.error("导出崩溃:", e);
            prettyLog("❌", "导出失败", e.message, STATE_COLORS.ERROR);
            updateBallColor('ERROR');
        } finally {
            isLiveExporting = false;
        }
    }

    let liveReplyTimer = null;

    function triggerLiveKey(element, key, keyCode) {
        const eventOpts = {
            key: key, code: key, keyCode: keyCode, which: keyCode,
            bubbles: true, cancelable: true, composed: true
        };
        element.dispatchEvent(new KeyboardEvent('keydown', eventOpts));
        element.dispatchEvent(new KeyboardEvent('keypress', eventOpts));
        element.dispatchEvent(new KeyboardEvent('keyup', eventOpts));
    }

    async function sendLiveDanmakuAction(text) {
        if (!text) return;
        const editor = document.querySelector('textarea.webcast-chatroom___textarea') ||
            document.querySelector('[data-e2e="chat-textarea"]') ||
            document.querySelector('.webcast-chatroom___input-container textarea') ||
            document.querySelector('.zone-container.editor-kit-container');
        if (!editor) {
            console.warn('[Live-Reply] 未找到输入框');
            return;
        }
        editor.focus();
        if (document.execCommand) {
            document.execCommand('selectAll', false, null);
            document.execCommand('insertText', false, text);
        } else {
            editor.value = text;
        }
        editor.dispatchEvent(new InputEvent('input', {bubbles: true, inputType: 'insertText', data: text}));
        await new Promise(r => setTimeout(r, 200));
        try {
            triggerLiveKey(editor, 'Enter', 13);
        } catch (e) {
        }
        await new Promise(r => setTimeout(r, 300));
        const sendBtn = document.querySelector('.webcast-chatroom___send-btn') || document.querySelector('button[data-e2e="chat-send-button"]');
        if (sendBtn) {
            if (!sendBtn.disabled) {
                const clickEvent = new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true
                });
                sendBtn.dispatchEvent(clickEvent);
                if (typeof sendBtn.click === 'function') {
                    sendBtn.click();
                }
                prettyLog("📤", "直播弹幕", text, STATE_COLORS.SUCCESS);
            }
        }
    }

    async function executeLiveReplyLoop() {
        const s = getSettings();
        if (!s.liveReplyEnabled || location.hostname !== 'live.douyin.com') {
            stopLiveReplyLoop();
            return;
        }
        let msgToSend = "";
        if (s.liveReplyMode === 'fixed') {
            const lines = s.liveFixedText.split('\n').filter(l => l.trim() !== '');
            if (lines.length > 0) {
                msgToSend = lines[Math.floor(Math.random() * lines.length)];
            }
        } else {
            let contextStr = "当前直播间暂无弹幕互动。";
            if (currentLiveData && Array.isArray(currentLiveData.results) && currentLiveData.results.length > 0) {
                const latestDanmaku = currentLiveData.results.slice(-10);
                const recentContent = latestDanmaku.map(x => {
                    const name = x.user || '观众';
                    const text = x.content || '';
                    return `${name}: ${text}`;
                }).join('\n');
                contextStr = `【网友热评】:\n${recentContent}`;
            }
            try {
                msgToSend = await generateAIContent("", s, s.aiTimeout, null, `${s.liveAiPrompt}\n\n${contextStr}`);
            } catch (e) {
                console.warn("[Live-Reply] AI生成失败", e);
            }
        }
        if (msgToSend) {
            await sendLiveDanmakuAction(msgToSend);
        }
        const baseInterval = 60000 / (s.liveFrequency || 10);
        const randomjitter = Math.random() * 2000;
        const nextDelay = baseInterval + randomjitter;
        if (s.liveReplyEnabled) {
            liveReplyTimer = setTimeout(executeLiveReplyLoop, nextDelay);
        }
    }

    function startLiveReplyLoop() {
        if (liveReplyTimer) clearTimeout(liveReplyTimer);
        const findEditor = () => {
            return document.querySelector('textarea.webcast-chatroom___textarea') ||
                document.querySelector('[data-e2e="chat-textarea"]') ||
                document.querySelector('.webcast-chatroom___input-container textarea') ||
                document.querySelector('.zone-container.editor-kit-container');
        };
        const waitForUI = () => {
            const s = getSettings();
            if (!s.liveReplyEnabled) return;
            if (location.hostname !== 'live.douyin.com') {
                stopLiveReplyLoop();
                return;
            }
            const editor = findEditor();
            if (editor) {
                prettyLog("✅", "直播自动回复", "检测到输入框，服务正式启动", STATE_COLORS.SUCCESS);
                executeLiveReplyLoop();
            } else {
                console.log('[Live-Reply] 正在等待输入框渲染...');
                liveReplyTimer = setTimeout(waitForUI, 3000);
            }
        };
        prettyLog("⏳", "直播自动回复", "正在扫描直播间输入框...", STATE_COLORS.WAITING);
        waitForUI();
    }

    function stopLiveReplyLoop() {
        if (liveReplyTimer) {
            clearTimeout(liveReplyTimer);
            liveReplyTimer = null;
        }
    }

    function installHooks() {
        initLiveStreamHook();
        const originalFetch = realWin.fetch;
        realWin.fetch = function (url, init) {
            const isTarget = url && typeof url === 'string' && CONFIG.targetKeywords.some(k => url.includes(k));
            if (isTarget) {
                captureEnvSnapshot(url);
            }
            return originalFetch.apply(this, arguments);
        };
        const OriginalXHR = realWin.XMLHttpRequest;
        realWin.XMLHttpRequest = class extends OriginalXHR {
            constructor() {
                super();
                this._url = "";
            }

            open(method, url) {
                this._url = url;
                captureEnvSnapshot(url);
                return super.open(method, url);
            }

            setRequestHeader(key, value) {
                if (key.toLowerCase() === 'x-tt-session-dtrait') updateDtrait(value);
                if (key.toLowerCase() === 'x-secsdk-csrf-token') realWin.jhc.csrf = value;
                return super.setRequestHeader(key, value);
            }

            send(body) {
                const isTarget = this._url && CONFIG.targetKeywords.some(k => this._url.includes(k));
                if (true) {
                    super.addEventListener('load', function () {
                        if (this.responseType === 'arraybuffer' || this.responseType === 'blob') {
                            return;
                        }
                        try {
                            let data = null;
                            const url = this._url;
                            if (this.responseType === 'json') {
                                data = this.response;
                            } else {
                                try {
                                    if (this.responseText) {
                                        data = JSON.parse(this.responseText);
                                    }
                                } catch (e) {
                                    return;
                                }
                            }
                            if (data && url) {

                                if (url.includes('webcast/room/web/enter/')) {
                                    try {
                                        if (data.data && data.data.data && data.data.data[0]) {
                                            const roomInfo = data.data.data[0];

                                            // 1. 提取直播流地址 (优先 FULL_HD1 > HD1 > SD1)
                                            if (roomInfo.stream_url && roomInfo.stream_url.flv_pull_url) {
                                                const flvMap = roomInfo.stream_url.flv_pull_url;
                                                liveStreamUrl = flvMap['FULL_HD1'] || flvMap['HD1'] || flvMap['SD1'] || Object.values(flvMap)[0];
                                                if (liveStreamUrl) {
                                                    prettyLog("Tv", "直播流捕获", "成功获取最高画质 FLV 地址", STATE_COLORS.SUCCESS);
                                                }
                                            }

                                            // 2. 补全主播信息 (让配置按钮更快亮起)
                                            if (roomInfo.owner) {
                                                liveConfigData.name = roomInfo.owner.nickname;
                                                liveConfigData.avatar = (roomInfo.owner.avatar_thumb && roomInfo.owner.avatar_thumb.url_list) ? roomInfo.owner.avatar_thumb.url_list[0] : "";
                                            }
                                            if (roomInfo.title) {
                                                liveConfigData.title = roomInfo.title;
                                            }

                                            // 刷新按钮状态
                                            if (isUiReady) updateLiveUIState();
                                        }
                                    } catch (e) {
                                        console.error("解析直播流失败", e);
                                    }
                                }

                                if (url.includes('web/comment/list/select')) {
                                    handleCreatorCommentList(url, data);
                                } else if (url.includes('user/follower/list')) {
                                    handleFollowerList(url, data);
                                } else if (url.includes('discover/search')) {
                                    handleSearchList(url, data);
                                } else if (url.includes('aweme/v1/web/aweme/post')) {
                                    handlePostList(url, data);
                                } else if (url.includes('aweme/v1/web/comment/list/')) {
                                    handleCommentList(url, data);
                                } else if (url.includes('danmaku/get_v2')) {
                                    handleDanmakuList(url, data);
                                } else if (url.includes('webcast/fansclub/homepage')) {
                                    try {
                                        if (data && data.data && data.data.club_info) {
                                            const info = data.data.club_info;
                                            if (info.anchor_name) {
                                                liveConfigData.name = info.anchor_name;
                                                liveConfigData.avatar = info.anchor_avatar_url;
                                                prettyLog("📡", "信息捕获", `获取主播: ${info.anchor_name}`, STATE_COLORS.SUCCESS);
                                            }
                                        }
                                    } catch (e) {
                                    }
                                }
                            }
                        } catch (e) {
                        }
                    });
                }
                return super.send(body);
            }
        };
    }

    installHooks();

    function getFallbackMeta() {
        let nick = null;
        let title = null;
        try {
            // 1. 尝试从 SSR 数据获取
            const script = document.getElementById('RENDER_DATA');
            if (script && script.textContent) {
                const data = JSON.parse(decodeURIComponent(script.textContent));
                const roomInfo = data?.app?.initialState?.roomStore?.roomInfo?.room || data?.initialState?.roomStore?.roomInfo?.room;
                if (roomInfo) {
                    nick = roomInfo.owner?.nickname;
                    title = roomInfo.title;
                }
            }
            // 2. 尝试从 DOM 获取
            if (!nick) {
                const el = document.querySelector('[data-e2e="live-author-nickname"]') || document.querySelector('h1');
                if (el) nick = el.innerText.trim();
            }
            if (!title) {
                const el = document.querySelector('[data-e2e="live-title"]');
                if (el) title = el.innerText.trim();
            }
        } catch (e) {
        }
        return {name: nick, title: title};
    }

    function copyLiveStreamConfig() {
        if (!liveConfigData.url) {
            prettyLog("⚠️", "未捕获", "未检测到直播 WebSocket 连接，请刷新网页", STATE_COLORS.ERROR);
            return;
        }
        const fallback = getFallbackMeta();
        const finalConfig = {
            url: liveConfigData.url,
            headers: liveConfigData.headers,
            name: liveConfigData.name || fallback.name || "未知主播",
            title: fallback.title || "无标题",
            page_url: window.location.href, // 当前网页地址
            captured_at: new Date().toLocaleString()
        };
        GM_setClipboard(JSON.stringify(finalConfig, null, 2));
        prettyLog("✅", "复制成功", "直播接口配置已复制到剪贴板", STATE_COLORS.SUCCESS);
        const btn = document.getElementById('ui-copy-live-config');
        if (btn) {
            const oldText = btn.innerText;
            btn.innerText = "✅ 已复制 JSON";
            setTimeout(() => btn.innerText = oldText, 2000);
        }
    }

    const wrapHistory = (type) => {
        const orig = history[type];
        return function () {
            const rv = orig.apply(this, arguments);
            window.dispatchEvent(new Event(type));
            return rv;
        };
    };
    history.pushState = wrapHistory('pushState');
    history.replaceState = wrapHistory('replaceState');
    const onVideoChange = () => {
        startBurstCheck();
    };
    window.addEventListener('pushState', onVideoChange);
    window.addEventListener('replaceState', onVideoChange);
    window.addEventListener('popstate', onVideoChange);
    window.addEventListener('load', function () {
        setTimeout(() => {
            if (isUiReady) {
                updateFollowerUI();
            }
        }, 1000);
    });

    function downloadSpecificVideo(context) {
        if (!context || !context.video_url) return;
        const domain = location.hostname;
        let safeAuth = (context.author || "未知作者").replace(/[\\/:*?"<>|]/g, "").trim();
        let safeDesc = (context.clean_title || "").replace(/[\\/:*?"<>|]/g, "").trim();
        if (!safeDesc) safeDesc = context.id;
        safeDesc = safeDesc.substring(0, 60);
        const now = new Date();
        const timeStr = now.getFullYear().toString() +
            (now.getMonth() + 1).toString().padStart(2, '0') +
            now.getDate().toString().padStart(2, '0') + "_" +
            now.getHours().toString().padStart(2, '0') +
            now.getMinutes().toString().padStart(2, '0') +
            now.getSeconds().toString().padStart(2, '0');
        const filename = `${domain}/${safeAuth}/${safeDesc}_${timeStr}.mp4`;
        const s = getSettings();
        if (s.motrixEnabled) {
            sendToMotrix(context.video_url, filename, s)
                .catch(() => prettyLog("❌", "投递失败", `Motrix 连接失败: ${filename}`, STATE_COLORS.ERROR));
            return;
        }
        GM_download({
            url: context.video_url,
            name: filename,
            headers: {"Referer": "https://www.douyin.com/", "User-Agent": navigator.userAgent},
            onerror: (err) => {
                prettyLog("❌", "下载失败", `网络或权限错误: ${filename}`, STATE_COLORS.ERROR);
            }
        });
    }

    function handlePostList(url, responseData) {
        if (!isPostRecording) return;
        try {
            if (responseData && Array.isArray(responseData.aweme_list)) {
                const list = responseData.aweme_list;
                prettyLog("🎬", "捕获作品", `发现 ${list.length} 个视频，准备处理...`, STATE_COLORS.ANALYZING);
                list.forEach((item, index) => {
                    processItem(item);
                    const vId = item.aweme_id;
                    const context = realWin.dy_video_map.get(String(vId));
                    if (context) {
                        setTimeout(() => {
                            downloadSpecificVideo(context);
                        }, index * 1000);
                    }
                });
            }
        } catch (error) {
            console.error('处理作品列表错误:', error);
            prettyLog("❌", "错误", "解析作品列表失败", STATE_COLORS.ERROR);
        }
    }

    function handleFollowerList(url, responseData) {
        if (!location.href.includes('from_tab_name=main') && !location.href.includes('/user/self')) {
            prettyLog("⚠️", "操作受限", "为减少无效请求，请在【主页Main模式】下使用录制粉丝数据", STATE_COLORS.ERROR);
            return;
        }
        if (!isFollowerRecording) return;
        try {
            const urlObj = new URL(url, location.origin);
            const secUid = urlObj.searchParams.get('sec_user_id');
            const count = urlObj.searchParams.get('count') || 20;
            const maxTime = urlObj.searchParams.get('max_time');
            const minTime = urlObj.searchParams.get('min_time');
            if (!secUid) return;
            if (!currentFollowerData.sec_uid || currentFollowerData.sec_uid !== secUid) {
                currentFollowerData = {
                    sec_uid: secUid,
                    followers: [],
                    start_time: Date.now(),
                    page_count: 0,
                    total_followers: 0,
                    has_more: true
                };
            }
            if (responseData && responseData.followers && Array.isArray(responseData.followers)) {
                currentFollowerData.followers.push(...responseData.followers);
                currentFollowerData.page_count++;
                currentFollowerData.total_followers = responseData.total || currentFollowerData.followers.length;
                currentFollowerData.has_more = responseData.has_more || false;
                currentFollowerData.max_time = maxTime;
                currentFollowerData.min_time = minTime;
                GM_setValue('dy_current_follower_data', currentFollowerData);
                updateFollowerUI();
                prettyLog("📊", "粉丝数据", `已记录 ${currentFollowerData.followers.length} 个粉丝`, STATE_COLORS.SCRAPE);
            }
            realWin.dy_follower_history.push({
                url: url,
                data: responseData,
                timestamp: Date.now()
            });
            if (realWin.dy_follower_history.length > MEMORY_LIMITS.API_HISTORY_MAX) {
                realWin.dy_follower_history.splice(0, realWin.dy_follower_history.length - MEMORY_LIMITS.API_HISTORY_MAX);
            }
        } catch (error) {
            console.error('处理粉丝数据错误:', error);
        }
    }

    function updateFollowerUI() {
        const recordBtn = document.getElementById('ui-follower-record');
        const downloadBtn = document.getElementById('ui-download-followers');
        const statusEl = document.getElementById('follower-status');
        const countEl = document.getElementById('follower-count');
        currentFollowerData = GM_getValue('dy_current_follower_data', {});
        const followerCount = currentFollowerData.followers ? currentFollowerData.followers.length : 0;
        if (recordBtn) {
            if (isFollowerRecording) {
                recordBtn.innerHTML = '⏺️ 记录中...';
                recordBtn.style.background = STATE_COLORS.ERROR;
            } else {
                recordBtn.innerHTML = '📹 开始记录';
                recordBtn.style.background = '#74b9ff';
            }
        }
        if (downloadBtn) {
            if (followerCount > 0) {
                downloadBtn.disabled = false;
                downloadBtn.style.background = '#00b894';
                downloadBtn.innerHTML = `📥 下载粉丝 (${followerCount})`;
            } else {
                downloadBtn.disabled = true;
                downloadBtn.style.background = '#b2bec3';
                downloadBtn.innerHTML = '📥 下载粉丝';
            }
        }
        if (statusEl && countEl) {
            if (isFollowerRecording) {
                statusEl.textContent = '记录中';
                statusEl.style.color = '#00b894';
            } else {
                statusEl.textContent = '未录制';
                statusEl.style.color = '#636e72';
            }
            countEl.textContent = `${followerCount} 个粉丝`;
        }
    }

    function downloadFollowerData() {
        if (!currentFollowerData.followers || currentFollowerData.followers.length === 0) {
            prettyLog("⚠️", "下载失败", "没有粉丝数据可下载", STATE_COLORS.ERROR);
            updateFollowerUI();
            return;
        }
        try {
            const followers = currentFollowerData.followers;
            const excelData = [];
            followers.forEach((follower, index) => {
                const user = follower;
                const excelRow = {
                    '序号': index + 1,
                    '用户ID': user.uid || '',
                    '抖音号': user.unique_id || user.short_id || '',
                    '昵称': user.nickname || '',
                    '签名': user.signature || '',
                    '粉丝数': user.follower_count || 0,
                    '关注数': user.following_count || 0,
                    '获赞数': user.total_favorited || 0,
                    '作品数': user.aweme_count || 0,
                    'IP属地': user.ip_label || '',
                    '地区': user.region || '',
                    '国家': user.country || '',
                    '认证信息': user.custom_verify || user.enterprise_verify_reason || '',
                    '学校': user.school_name || '',
                    '年龄': user.birthday ? calculateAge(user.birthday) : '',
                    '星座': user.constellation || '',
                    '性别': getGenderText(user.gender),
                    '是否私密账号': user.secret ? '是' : '否',
                    '是否验证': user.verification_type ? '是' : '否',
                    '创建时间': user.create_time ? formatTime(user.create_time) : '',
                    '主页链接': user.sec_uid ? `https://www.douyin.com/user/${user.sec_uid}` : ''
                };
                excelData.push(excelRow);
            });
            const worksheet = XLSX.utils.json_to_sheet(excelData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "粉丝数据");
            const timestamp = new Date().toLocaleString('zh-CN').replace(/[\/:\\]/g, '-');
            const fileName = `抖音粉丝数据_${currentFollowerData.sec_uid}_${timestamp}.xlsx`;
            XLSX.writeFile(workbook, fileName);
            followerRecordingHistory.push({
                sec_uid: currentFollowerData.sec_uid,
                count: currentFollowerData.followers.length,
                time: Date.now(),
                filename: fileName
            });
            prettyLog("✅", "下载成功", `已导出 ${currentFollowerData.followers.length} 个粉丝数据`, STATE_COLORS.SUCCESS);
            const downloadedCount = currentFollowerData.followers.length;
            currentFollowerData = {
                sec_uid: currentFollowerData.sec_uid,
                followers: [],
                start_time: Date.now(),
                page_count: 0,
                total_followers: 0,
                has_more: true
            };
            GM_setValue('dy_current_follower_data', currentFollowerData);
            GM_setValue('dy_follower_history', followerRecordingHistory);
            updateFollowerUI();
        } catch (error) {
            updateFollowerUI();
            prettyLog("❌", "下载失败", error.message, STATE_COLORS.ERROR);
            console.error('下载粉丝数据错误:', error);
        }
    }

    function calculateAge(birthdayTimestamp) {
        if (!birthdayTimestamp) return '';
        const birthDate = new Date(birthdayTimestamp * 1000);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    }

    function getGenderText(gender) {
        switch (gender) {
            case 1:
                return '男';
            case 2:
                return '女';
            default:
                return '未知';
        }
    }

    function scanSSRData() {
        try {
            const script = document.getElementById('RENDER_DATA');
            if (script && script.textContent) {
                const raw = decodeURIComponent(script.textContent);
                const json = JSON.parse(raw);
                findAndProcessAweme(json);
            }
        } catch (e) {
        }
        try {
            if (realWin._SSR_DATA) findAndProcessAweme(realWin._SSR_DATA);
            if (realWin.__UNIVERSAL_DATA_FOR_REHYDRATION__) findAndProcessAweme(realWin.__UNIVERSAL_DATA_FOR_REHYDRATION__);
        } catch (e) {
        }
    }

    function findAndProcessAweme(obj, depth = 0) {
        if (!obj || depth > 5) return;
        if (typeof obj !== 'object') return;
        if (obj.aweme_id && obj.video) {
            processItem(obj);
            return;
        }
        if (Array.isArray(obj)) {
            obj.forEach(item => findAndProcessAweme(item, depth + 1));
        } else {
            for (const key in obj) {
                if (obj.hasOwnProperty(key)) {
                    findAndProcessAweme(obj[key], depth + 1);
                }
            }
        }
    }

    function recoverContextFromDOM(awemeId) {
        if (realWin.dy_video_map.has(String(awemeId))) return;
        prettyLog("⚠️", "DOM兜底", "API/SSR数据缺失，尝试从页面元素提取...", STATE_COLORS.ANALYZING);
        const videoEl = document.querySelector('video');
        let videoUrl = "";
        if (videoEl && videoEl.src) videoUrl = videoEl.src;
        if (videoUrl.startsWith('blob:') || !videoUrl) {
            const source = document.querySelector('video source');
            if (source && source.src) videoUrl = source.src;
        }
        if (!videoUrl || videoUrl.startsWith('blob:')) {
            prettyLog("❌", "失败", "无法提取有效视频地址 (Blob加密)", STATE_COLORS.ERROR);
            return;
        }
        let desc = "";
        const descEl = document.querySelector('[data-e2e="video-desc"]');
        if (descEl) desc = descEl.innerText;
        else desc = document.title;
        let author = "未知作者";
        const authEl = document.querySelector('[data-e2e="video-author-name"]');
        if (authEl) author = authEl.innerText;
        const videoContext = {
            id: awemeId,
            author: author,
            desc: desc,
            clean_title: desc.replace(/#\S+/g, '').trim(),
            video_url: videoUrl,
            source: "DOM暴力提取",
            author_uid: "",
            author_sec_uid: "",
            publish_time: "",
            extracted_points: "",
            system_tags: "",
            keywords: "",
            is_ad: false,
            cover: ""
        };
        realWin.dy_video_map.set(String(awemeId), videoContext);
        prettyLog("✅", "已恢复", "通过DOM成功提取视频流", STATE_COLORS.SUCCESS);
    }

    function startBurstCheck() {
        if (location.hostname === 'creator.douyin.com' || location.hostname === 'live.douyin.com') {
            return;
        }
        const currentUrlId = getAwemeIdFromUrl();
        if (nextSwitchTimer) clearTimeout(nextSwitchTimer);
        nextSwitchTimer = null;
        if (uiCountdownTimer) clearInterval(uiCountdownTimer);
        uiCountdownTimer = null;
        isCountingDown = false;
        if (currentUrlId && !realWin.dy_video_map.has(String(currentUrlId))) {
            scanSSRData();
            if (!realWin.dy_video_map.has(String(currentUrlId))) {
                recoverContextFromDOM(currentUrlId);
            }
        }
        if (currentUrlId && currentLockId && String(currentUrlId) === String(currentLockId)) {
            return;
        }
        const copyBtn = document.getElementById('ui-copy-prompt');
        const coverBtn = document.getElementById('ui-open-cover');
        const dlBtn = document.getElementById('ui-download-video');
        const profileBtn = document.getElementById('ui-open-profile');
        const scrapeBtn = document.getElementById('ui-manual-scrape');
        const replyBtn = document.getElementById('ui-auto-reply');
        if (copyBtn) {
            copyBtn.disabled = true;
            copyBtn.style.background = '#b2bec3';
            copyBtn.style.cursor = 'not-allowed';
            copyBtn.innerText = '⏳ 待分析';
            currentLockId = null;
        }
        if (coverBtn) coverBtn.disabled = true;
        if (dlBtn) {
            dlBtn.disabled = true;
            dlBtn.innerText = '📥 下载视频';
        }
        if (profileBtn) profileBtn.disabled = true;
        if (scrapeBtn) {
            scrapeBtn.disabled = true;
            scrapeBtn.innerText = '📥 抓取评论';
        }
        if (replyBtn) {
            replyBtn.disabled = true;
            replyBtn.innerText = '🤖 自动回复';
        }
        const tryRecoverButton = () => {
            const cId = getAwemeIdFromUrl();
            if (cId && realWin.dy_video_map.has(String(cId))) {
                if (copyBtn && copyBtn.disabled) {
                    copyBtn.disabled = false;
                    copyBtn.style.background = '#fab1a0';
                    copyBtn.style.cursor = 'pointer';
                    copyBtn.innerText = '📋 复制分析';
                    if (coverBtn) {
                        coverBtn.disabled = false;
                        coverBtn.style.background = '#a29bfe';
                    }
                    if (dlBtn) {
                        dlBtn.disabled = false;
                        dlBtn.style.background = '#74b9ff';
                    }
                    if (profileBtn) {
                        profileBtn.disabled = false;
                    }
                    if (scrapeBtn) {
                        if (activeScrapingSet.has(cId)) {
                            scrapeBtn.disabled = true;
                            scrapeBtn.innerText = '⏳ 后台抓取中...';
                        } else {
                            scrapeBtn.disabled = false;
                            scrapeBtn.innerText = '📥 抓取评论';
                        }
                    }
                    if (replyBtn) {
                        if (activeReplyingSet.has(cId)) {
                            replyBtn.disabled = true;
                            replyBtn.innerText = '⏳ 回复进行中...';
                        } else {
                            replyBtn.disabled = false;
                            replyBtn.innerText = '🤖 自动回复';
                        }
                    }
                    currentLockId = cId;
                }
                return true;
            }
            return false;
        };
        tryRecoverButton();
        isHoverPaused = false;
        const btn = document.getElementById('dy-helper-btn');
        if (btn) {
            if (isManualPaused) {
                btn.innerHTML = '🛑';
                updateBallColor('PAUSE');
            } else if (activeScrapingSet.size > 0 || activeReplyingSet.size > 0) {
                btn.innerHTML = '📥';
                updateBallColor('SCRAPE');
            } else {
                btn.innerHTML = '⚡';
                updateBallColor('IDLE');
            }
        }
        if (autoOpenTimer) clearInterval(autoOpenTimer);
        let attempts = 0;
        const tryOpen = () => {
            const s = getSettings();
            if (!s.enabled || !s.autoOpen) return false;
            const list = document.querySelector('[data-e2e="comment-list"]');
            if (list && list.offsetParent !== null) return true;
            const target = document.querySelector('[data-e2e="feed-comment-icon"]') || document.querySelector('.xgplayer-comment-icon') || document.querySelector('[data-e2e="comment-icon"]');
            if (target) {
                target.click();
            }
            const commentTab = document.getElementById('semiTabcomment');
            if (commentTab && commentTab.getAttribute('aria-selected') !== 'true') {
                commentTab.click();
                return true;
            }
            return false;
        };
        prettyLog("🔄 系统", "新视频", "脉冲检测中...", STATE_COLORS.INFO);
        autoOpenTimer = setInterval(() => {
            attempts++;
            tryRecoverButton();
            if (tryOpen()) {
            }
            if (attempts >= 10) {
                clearInterval(autoOpenTimer);
                if (getSettings().enabled && (!document.querySelector('[data-e2e="comment-list"]') || !currentLockId)) {
                    prettyLog("⚠️", "超时/未Hook", "脉冲耗尽且无数据，强制划走", STATE_COLORS.ERROR);
                    updateBallColor('ERROR');
                    triggerManualCountdown(3, "脉冲超时强制");
                }
            }
        }, 3000);
    }

    function getAwemeIdFromUrl() {
        try {
            const urlObj = new URL(location.href);
            let awemeId = urlObj.searchParams.get('aweme_id');
            if (!awemeId) {
                const match = location.pathname.match(/\/video\/(\d+)/);
                if (match) awemeId = match[1];
            }
            return awemeId;
        } catch (e) {
            return null;
        }
    }

    async function handleCommentList(url, responseData) {
        const s = getSettings();
        const dtrait = realWin.jhc.dtrait;
        let urlObj;
        try {
            urlObj = new URL(url, location.origin);
        } catch (e) {
            return;
        }
        let awemeId = urlObj.searchParams.get('aweme_id');
        if (!awemeId) {
            const match = location.pathname.match(/\/video\/(\d+)/);
            if (match) awemeId = match[1];
        }
        if (!awemeId) awemeId = getAwemeIdFromUrl();
        if (!awemeId) return;
        let needFastSkip = false;
        let shouldProcessAI = true;
        if (s.skipRecorded && sessionHistory.has(awemeId)) {
            prettyLog("⏭️", "已记录", `ID ${awemeId} 历史已处理，等待切换...`, STATE_COLORS.SKIP);
            updateBallColor('SKIP');
            shouldProcessAI = false;
        }
        const context = realWin.dy_video_map.get(String(awemeId));
        if (shouldProcessAI && context && context.is_ad) {
            updateStat('ads_skipped');
            prettyLog("🚫", "广告", "检测到广告，准备立即跳过...", STATE_COLORS.AD);
            updateBallColor('AD');
            shouldProcessAI = false;
            needFastSkip = true;
        }
        if (shouldProcessAI && s.filterEnabled && context && s.filterKeywords && s.filterKeywords.trim() !== '') {
            const filters = s.filterKeywords.split(/[,，]/).map(k => k.trim()).filter(Boolean);
            const contentToCheck = (context.desc + context.extracted_points + context.system_tags + context.keywords).toLowerCase();
            const hit = filters.find(k => contentToCheck.includes(k.toLowerCase()));
            if (hit) {
                updateStat('filtered');
                prettyLog("🚫", "屏蔽", `命中关键词: ${hit}，准备立即跳过...`, STATE_COLORS.FILTER);
                updateBallColor('FILTER');
                shouldProcessAI = false;
                needFastSkip = true;
            }
        }
        sessionHistory.add(awemeId);
        if (sessionHistory.size > MEMORY_LIMITS.SESSION_HISTORY_MAX) {
            const oldest = sessionHistory.keys().next().value;
            sessionHistory.delete(oldest);
        }
        currentLockId = awemeId;
        if (s.autoProfile && context && context.author_sec_uid) {
            context._profile_promise = getAuthorProfileData(context.author_sec_uid).then(data => {
                context._profile_cache = data;
                return data;
            });
        }
        const copyBtn = document.getElementById('ui-copy-prompt');
        const coverBtn = document.getElementById('ui-open-cover');
        const dlBtn = document.getElementById('ui-download-video');
        const profileBtn = document.getElementById('ui-open-profile');
        const scrapeBtn = document.getElementById('ui-manual-scrape');
        const replyBtn = document.getElementById('ui-auto-reply');
        if (copyBtn) {
            copyBtn.disabled = false;
            copyBtn.style.background = '#fab1a0';
            copyBtn.style.cursor = 'pointer';
            copyBtn.innerText = '📋 复制分析';
        }
        if (coverBtn) {
            coverBtn.disabled = false;
            coverBtn.style.background = '#a29bfe';
        }
        if (dlBtn) {
            dlBtn.disabled = false;
            dlBtn.style.background = '#74b9ff';
        }
        if (profileBtn) {
            profileBtn.disabled = false;
        }
        if (scrapeBtn) {
            if (activeScrapingSet.has(awemeId)) {
                scrapeBtn.disabled = true;
                scrapeBtn.innerText = '⏳ 后台抓取中...';
            } else {
                scrapeBtn.disabled = false;
            }
        }
        if (replyBtn) {
            if (activeReplyingSet.has(awemeId)) {
                replyBtn.disabled = true;
                replyBtn.innerText = '⏳ 回复进行中...';
            } else {
                replyBtn.disabled = false;
            }
        }
        if (checkAndRecordHistory(awemeId)) {
            updateStat('analyzed');
        }
        if (shouldProcessAI) {
            prettyLog("🔐", "锁定", `处理 ID: ${awemeId}`, STATE_COLORS.ANALYZING);
            try {
                if (s.enabled) {
                    const comments = (responseData.comments || []).slice(0, 15).map(c => c.text).filter(t => t && t.length > 2 && t.length < 100).join("\n");
                    if (!comments) throw new Error("无有效评论");
                    if (!dtrait) throw new Error("无 Token (请点赞一次)");
                    if (s.callAI) {
                        const randomVal = Math.floor(Math.random() * 100) + 1;
                        if (randomVal <= s.commentRate) {
                            updateBallColor('ANALYZING');
                            const reply = await generateAIContent(comments, s, s.aiTimeout, context);
                            if (reply) {
                                await sendComment(awemeId, reply, realWin.jhc.dtrait);
                            }
                        } else {
                            updateBallColor('SKIP');
                            prettyLog("🎲", "评论跳过", `概率未命中`, STATE_COLORS.SKIP);
                            await new Promise(r => setTimeout(r, 800));
                        }
                    } else {
                        updateBallColor('SKIP');
                        prettyLog("⏩", "AI关闭", "跳过生成", STATE_COLORS.SKIP);
                        await new Promise(r => setTimeout(r, 800));
                    }
                    if (s.likeEnabled) {
                        await tryProcessLike(awemeId, s, false);
                        await tryProcessCollect(awemeId, s, false);
                    }
                    updateBallColor('SUCCESS');
                } else {
                    prettyLog("⏸️", "暂停", "总开关关闭，停止自动操作", STATE_COLORS.PAUSE);
                }
            } catch (error) {
                prettyLog("❌", "错误", error.message || "未知", STATE_COLORS.ERROR);
                updateBallColor('ERROR');
            }
        }
        if (s.enabled) {
            if (needFastSkip) {
                triggerManualCountdown(1, "快速跳过(广告/屏蔽)");
            } else {
                performNextVideoSwitch(s, awemeId);
            }
        }
    }

    async function tryProcessLike(awemeId, settings, isManual = false) {
        if (!isManual) {
            const randomVal = Math.floor(Math.random() * 100) + 1;
            if (randomVal > settings.likeRate) return;
        }
        prettyLog("💖", isManual ? "手动点赞" : "执行点赞", "发送请求...", STATE_COLORS.LIKE);
        updateBallColor('LIKE');
        const msToken = realWin.jhc.msToken || "";
        const params = new URLSearchParams({aid: '6383', aweme_id: awemeId, webid: awemeId, msToken: msToken});
        const targetUrl = `https://www.douyin.com/aweme/v1/web/commit/item/digg/?${params.toString()}`;
        const bodyParams = new URLSearchParams({aweme_id: awemeId, item_type: '0', type: '1'});
        const finalCookie = realWin.jhc.capturedCookie || document.cookie;
        return new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: "POST",
                url: targetUrl,
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                    "x-secsdk-csrf-token": realWin.jhc.csrf || "DOWNGRADE",
                    "x-tt-session-dtrait": realWin.jhc.dtrait,
                    "Referer": `https://www.douyin.com/video/${awemeId}`,
                    "Origin": "https://www.douyin.com",
                    "User-Agent": navigator.userAgent,
                    "Cookie": finalCookie
                },
                data: bodyParams.toString(),
                onload: (res) => {
                    try {
                        const d = JSON.parse(res.responseText);
                        if (d.status_code === 0) {
                            updateStat('liked');
                            prettyLog("❤️", "点赞成功", "已记录", STATE_COLORS.SUCCESS);
                        }
                    } catch (e) {
                    }
                    setTimeout(resolve, 300);
                },
                onerror: () => resolve()
            });
        });
    }

    async function tryProcessCollect(awemeId, settings, isManual = false) {
        if (!isManual) {
            const randomVal = Math.floor(Math.random() * 100) + 1;
            if (randomVal > settings.likeRate) return;
        }
        prettyLog("⭐", isManual ? "手动收藏" : "执行收藏", "发送请求...", STATE_COLORS.COLLECT);
        updateBallColor('COLLECT');
        const msToken = realWin.jhc.msToken || "";
        const params = new URLSearchParams({aid: '6383', webid: awemeId, msToken: msToken});
        const targetUrl = `https://www.douyin.com/aweme/v1/web/aweme/collect/?${params.toString()}`;
        const bodyParams = new URLSearchParams({action: "1", aweme_id: awemeId, aweme_type: "0"});
        const finalCookie = realWin.jhc.capturedCookie || document.cookie;
        return new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: "POST",
                url: targetUrl,
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                    "x-secsdk-csrf-token": realWin.jhc.csrf || "DOWNGRADE",
                    "x-tt-session-dtrait": realWin.jhc.csrf,
                    "Referer": `https://www.douyin.com/video/${awemeId}`,
                    "Origin": "https://www.douyin.com",
                    "User-Agent": navigator.userAgent,
                    "Cookie": finalCookie
                },
                data: bodyParams.toString(),
                onload: (res) => {
                    try {
                        const d = JSON.parse(res.responseText);
                        if (d.status_code === 0) {
                            updateStat('collected');
                            prettyLog("⭐", "收藏成功", "已加入收藏夹", STATE_COLORS.SUCCESS);
                        }
                    } catch (e) {
                    }
                    setTimeout(resolve, 300);
                },
                onerror: () => resolve()
            });
        });
    }

    function getRandomInt(min, max) {
        min = Math.ceil(min);
        max = Math.floor(max);
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function getSelfUid() {
        return new Promise((resolve) => {
            if (realWin.jhc.selfUid) {
                resolve(realWin.jhc.selfUid);
                return;
            }
            const msToken = realWin.jhc.msToken || "";
            const params = new URLSearchParams({aid: '6383', msToken: msToken});
            const url = `https://www.douyin.com/aweme/v1/web/user/profile/self/?${params.toString()}`;
            const finalCookie = realWin.jhc.capturedCookie || document.cookie;
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                headers: {
                    "referer": "https://www.douyin.com/",
                    "user-agent": navigator.userAgent,
                    "cookie": finalCookie
                },
                onload: (res) => {
                    try {
                        const data = JSON.parse(res.responseText);
                        if (data && data.user && data.user.uid) {
                            realWin.jhc.selfUid = data.user.uid;
                            resolve(data.user.uid);
                        } else {
                            resolve(null);
                        }
                    } catch (e) {
                        resolve(null);
                    }
                },
                onerror: () => resolve(null)
            });
        });
    }

    async function fetchUnifiedComments(awemeId, needSub) {
        let allComments = [];
        let cursor = 0;
        let hasMore = 1;
        const msToken = realWin.jhc.msToken || "";
        const a_bogus = realWin.jhc.a_bogus || "";
        const finalCookie = realWin.jhc.capturedCookie || document.cookie;
        const replyBtn = document.getElementById('ui-auto-reply');
        const scrapeBtn = document.getElementById('ui-manual-scrape');
        prettyLog("🕸️", "数据获取", needSub ? "正在抓取评论及子评论(导出用)..." : "正在抓取评论(API)...", STATE_COLORS.SCRAPE);
        try {
            while (hasMore === 1) {
                const params = new URLSearchParams({
                    aid: "6383", aweme_id: awemeId, cursor: String(cursor), count: "50",
                    msToken: msToken, a_bogus: a_bogus, _ts: Date.now()
                });
                const url = `https://www.douyin.com/aweme/v1/web/comment/list/?${params.toString()}`;
                await new Promise((resolve) => {
                    GM_xmlhttpRequest({
                        method: "GET", url: url,
                        headers: {
                            "referer": `https://www.douyin.com/video/${awemeId}`,
                            "user-agent": navigator.userAgent,
                            "cookie": finalCookie
                        },
                        onload: async (res) => {
                            try {
                                const data = JSON.parse(res.responseText);
                                const list = data.comments || [];
                                for (let c of list) {
                                    if (needSub && c.reply_comment_total > 0) {
                                        const subs = await fetchSubComments(c.cid, awemeId);
                                        c._subComments = subs;
                                    }
                                    allComments.push(c);
                                }
                                hasMore = data.has_more;
                                cursor = data.cursor;
                            } catch (e) {
                                hasMore = 0;
                            }
                            resolve();
                        },
                        onerror: () => {
                            hasMore = 0;
                            resolve();
                        }
                    });
                });
                if (scrapeBtn) scrapeBtn.innerText = `⏳ 后台抓取...(${allComments.length})`;
                if (hasMore === 1) await new Promise(r => setTimeout(r, Math.random() * 500 + 500));
            }
        } catch (e) {
            console.error("抓取异常", e);
        }
        return allComments;
    }

    async function processReplyLogic(awemeId, commentsList) {
        if (!commentsList || commentsList.length === 0) return;
        const s = getSettings();
        if (!window.jhc?.selfUid) {
            await getSelfUid();
        }
        const myUid = String(window.jhc?.selfUid);
        const videoContext = realWin.dy_video_map.get(String(awemeId));
        const videoAuthorUid = videoContext ? String(videoContext.author_uid) : null;
        for (const target of commentsList) {
            if (!target || !target.cid) continue;
            const targetUid = String(target.user?.uid);
            const targetCid = String(target.cid);
            if (videoAuthorUid && targetUid === videoAuthorUid) {
                continue;
            }
            if (targetUid === myUid) {
                continue;
            }
            if (repliedCidsCache.has(targetCid)) {
                continue;
            }
            let hasReplied = false;
            if (target.reply_comment && Array.isArray(target.reply_comment)) {
                hasReplied = target.reply_comment.some(sub => {
                    return String(sub.user?.uid) === videoAuthorUid;
                });
            }
            if (hasReplied) {
                repliedCidsCache.add(targetCid);
                GM_setValue('dy_replied_cids_v6', Array.from(repliedCidsCache));
                continue;
            }
            try {
                const targetUser = target.user?.nickname || "未知用户";
                const targetText = target.text || "";
                const aiReplyText = await generateAIContent(targetText, s, s.aiTimeout, videoContext);
                if (aiReplyText) {
                    const sendSuccess = await sendComment(awemeId, aiReplyText, realWin.jhc.dtrait, targetCid);
                    if (sendSuccess) {
                        repliedCidsCache.add(targetCid);
                        GM_setValue('dy_replied_cids_v6', Array.from(repliedCidsCache));
                        updateStat('replied_count');
                    }
                    const minWait = s.commentIntervalMin || 5000;
                    const maxWait = s.commentIntervalMax || 10000;
                    const delay = Math.floor(Math.random() * (maxWait - minWait + 1)) + minWait;
                    await new Promise(r => setTimeout(r, delay));
                } else {
                    console.warn("⚠️ AI 未返回有效内容");
                }
            } catch (err) {
                await new Promise(r => setTimeout(r, 2000));
            }
        }
        prettyLog("✅", "回复完成", `处理了 ${commentsList.length} 条评论`, STATE_COLORS.SUCCESS);
    }

    async function processExportLogic(awemeId, commentsList) {
        if (activeScrapingSet.has(awemeId)) return;
        activeScrapingSet.add(awemeId);
        taskStartTimes.set(awemeId, Date.now());
        const scrapeBtn = document.getElementById('ui-manual-scrape');
        if (currentLockId === awemeId && scrapeBtn) {
            scrapeBtn.innerText = '⏳ 处理数据...';
            scrapeBtn.disabled = true;
        }
        const context = realWin.dy_video_map.get(String(awemeId));
        const authorName = context ? context.author : "Unknown";
        const cleanTitle = context ? (context.clean_title.substring(0, 20)) : awemeId;
        const fileName = `${awemeId}_${authorName}_${cleanTitle}_评论.xlsx`.replace(/[\\/:*?"<>|]/g, "_");
        let allCommentsData = [];
        try {
            for (const c of commentsList) {
                if (currentLockId && String(currentLockId) !== String(awemeId)) {
                    prettyLog("🛑", "中断", "检测到视频切换，停止采集，正在导出已获数据...", STATE_COLORS.PAUSE);
                    break;
                }
                const processComment = (commentItem, isSub = false, parentId = "") => {
                    let dyId = commentItem.user?.unique_id || commentItem.user?.short_id || commentItem.user?.uid || "";
                    let secUid = commentItem.user?.sec_uid || "";
                    let profileUrl = secUid ? `https://www.douyin.com/user/${secUid}` : "";
                    let region = commentItem.user?.region || "";
                    let ipLabel = commentItem.ip_label || "";
                    let fullLocation = (region === 'CN' && ipLabel) ? ipLabel : (region + " " + ipLabel).trim();
                    let avatar = "";
                    if (commentItem.user?.avatar_thumb?.url_list?.length > 0) avatar = commentItem.user.avatar_thumb.url_list[0];
                    let imageComment = "";
                    if (commentItem.image_list && commentItem.image_list.length > 0 && commentItem.image_list[0].url_list) imageComment = commentItem.image_list[0].url_list[0];
                    let verification = commentItem.user?.custom_verify || commentItem.user?.enterprise_verify_reason || "";
                    return {
                        "视频id": awemeId || "",
                        "评论ID (CID)": commentItem.cid || "",
                        "评论内容": commentItem.text || "",
                        "图片评论": imageComment,
                        "发布时间": formatTime(commentItem.create_time),
                        "点赞数": commentItem.digg_count || 0,
                        "回复数": commentItem.reply_comment_total || 0,
                        "用户昵称": commentItem.user?.nickname || "未知",
                        "抖音号/短号": dyId,
                        "IP属地/地区": fullLocation,
                        "主页链接": profileUrl,
                        "SecUID": secUid,
                        "用户UID": commentItem.user?.uid || "",
                        "认证信息": verification,
                        "头像链接": avatar,
                        "评论层级": isSub ? "子评论" : "主评论",
                        "父评论ID": parentId
                    };
                };
                allCommentsData.push(processComment(c));
                let subs = c._subComments || [];
                if (getSettings().scrapeSubComments && c.reply_comment_total > 0 && subs.length === 0) {
                    await new Promise(r => setTimeout(r, 200));
                    subs = await fetchSubComments(c.cid, awemeId);
                }
                if (subs && subs.length > 0) {
                    subs.forEach(sub => {
                        allCommentsData.push(processComment(sub, true, c.cid));
                    });
                }
            }
            if (allCommentsData.length > 0) {
                const worksheet = XLSX.utils.json_to_sheet(allCommentsData);
                const workbook = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(workbook, worksheet, "详细评论数据");
                XLSX.writeFile(workbook, fileName);
                prettyLog("✅", "导出成功", `文件: ${fileName}`, STATE_COLORS.SUCCESS);
            } else {
                prettyLog("⚠️", "数据为空", "未生成文件", STATE_COLORS.ERROR);
            }
        } catch (e) {
            prettyLog("❌", "导出失败", e.message, STATE_COLORS.ERROR);
        } finally {
            activeScrapingSet.delete(awemeId);
            taskStartTimes.delete(awemeId);
            if (scrapeBtn) {
                scrapeBtn.innerText = '📥 抓取评论';
                scrapeBtn.disabled = false;
            }
        }
    }

    async function autoReplyToAll(awemeId) {
        if (!location.href.includes('from_tab_name=main') && !location.href.includes('/user/self')) {
            prettyLog("⚠️", "操作受限", "为减少无效请求，请在【主页Main模式】下使用自动回复", STATE_COLORS.ERROR);
            return;
        }
        activeReplyingSet.add(awemeId);
        taskStartTimes.set(awemeId, Date.now());
        const replyBtn = document.getElementById('ui-auto-reply');
        if (replyBtn) {
            replyBtn.innerText = '⏳ 回复进行中...';
            replyBtn.disabled = true;
        }
        try {
            const data = await fetchUnifiedComments(awemeId, false);
            await processReplyLogic(awemeId, data);
        } catch (error) {
            prettyLog("❌", "回复异常", error.message, STATE_COLORS.ERROR);
        } finally {
            activeReplyingSet.delete(awemeId);
            taskStartTimes.delete(awemeId);
            if (replyBtn) {
                replyBtn.innerText = '🤖 自动回复';
                replyBtn.disabled = false;
            }
            prettyLog("✅", "自动回复流程结束", "按钮已恢复", STATE_COLORS.SUCCESS);
        }
    }

    async function fetchAllCommentsAndExport(awemeId) {
        const s = getSettings();
        const data = await fetchUnifiedComments(awemeId, s.scrapeSubComments);
        await processExportLogic(awemeId, data);
    }

    async function fetchSubComments(commentId, awemeId) {
        let subComments = [];
        let cursor = 0;
        let hasMore = 1;
        const a_bogus = realWin.jhc.a_bogus || "";
        const finalCookie = realWin.jhc.capturedCookie || document.cookie;
        try {
            while (hasMore === 1) {
                const params = new URLSearchParams({
                    "aid": "6383",
                    "comment_id": commentId,
                    "cursor": String(cursor),
                    "count": "50",
                    "a_bogus": a_bogus,
                    "_ts": Date.now()
                });
                const url = `https://www.douyin.com/aweme/v1/web/comment/list/reply/?${params.toString()}`;
                await new Promise((resolve) => {
                    GM_xmlhttpRequest({
                        method: "GET", url: url,
                        headers: {
                            "accept": "application/json, text/plain, */*",
                            "referer": `https://www.douyin.com/jingxuan?modal_id=${awemeId}`,
                            "user-agent": navigator.userAgent,
                            "cookie": finalCookie
                        },
                        onload: (res) => {
                            try {
                                const data = JSON.parse(res.responseText);
                                if (data.comments) subComments = subComments.concat(data.comments);
                                hasMore = data.has_more ? 1 : 0;
                                cursor = data.cursor;
                            } catch (e) {
                                hasMore = 0;
                            }
                            resolve();
                        },
                        onerror: () => {
                            hasMore = 0;
                            resolve();
                        }
                    });
                });
                if (hasMore === 1) await new Promise(r => setTimeout(r, Math.random() * 300 + 200));
            }
        } catch (e) {
        }
        return subComments;
    }

    async function performNextVideoSwitch(settings, currentId) {
        if (location.hostname === 'creator.douyin.com') return;
        if (!settings.enabled) return;
        if (isManualPaused) {
            prettyLog("🛑", "已暂停", "自动下滑已停止", STATE_COLORS.PAUSE);
            return;
        }
        if (currentLockId === currentId && (nextSwitchTimer !== null || isCountingDown)) return;
        if (nextSwitchTimer) clearTimeout(nextSwitchTimer);
        if (uiCountdownTimer) clearInterval(uiCountdownTimer);
        isCountingDown = false;
        const delay = getRandomInt(settings.minTime, settings.maxTime);
        prettyLog("⏳", "流程结束", `${(delay / 1000).toFixed(1)}s 后切换`, "rgb(45, 52, 54)");
        nextSwitchTimer = setTimeout(async () => {
            if (isManualPaused) return;
            const isMainMode = location.href.includes('from_tab_name=main') || location.href.includes('/user/self');
            let shouldFetch = false;

            if (settings.autoReplyBg) {
                if (isMainMode) {
                    shouldFetch = true;
                }
            }
            if (settings.scrapeComments) {
                shouldFetch = true;
            }
            if (shouldFetch) {
                const needSub = settings.scrapeComments && settings.scrapeSubComments;
                const cachedData = await fetchUnifiedComments(currentId, needSub);
                if (settings.autoReplyBg) {
                    if (isMainMode) {
                        await processReplyLogic(currentId, cachedData);
                    } else {
                        prettyLog("⚠️", "环境限制", "非Main模式，已跳过自动回复", STATE_COLORS.INFO);
                    }
                }
                if (settings.scrapeComments) {
                    await processExportLogic(currentId, cachedData);
                }
                prettyLog("🧹", "清理", "后台任务完成", STATE_COLORS.INFO);
            } else if (settings.autoReplyBg && !isMainMode) {
                prettyLog("⚠️", "跳过", "自动回复需在主页Main模式，本次不执行抓取", STATE_COLORS.SKIP);
            }
            if (settings.autoDownload) downloadCurrentVideo();
            const videoContext = realWin.dy_video_map.get(String(currentId));
            if (settings.danmakuEnabled && videoContext) {
                tryProcessDanmaku(currentId, settings, videoContext);
            }
            const btn = document.getElementById('dy-helper-btn');
            let endTime = Date.now() + delay;
            isCountingDown = true;
            currentLockId = currentId;
            uiCountdownTimer = setInterval(() => {
                if (isHoverPaused || isManualPaused) {
                    if (btn) {
                        if (isManualPaused) btn.innerHTML = '🛑';
                        else if (activeScrapingSet.size > 0) btn.innerHTML = '📥';
                        else btn.innerHTML = '⏸️';
                    }
                    return;
                }
                const diff = endTime - Date.now();
                const left = Math.ceil(diff / 1000);
                const isBusy = activeReplyingSet.has(currentId) || activeScrapingSet.has(currentId);
                if (left <= 0) {
                    if (isBusy) {
                        if (btn) btn.innerHTML = '<span style="font-size:10px">任务中</span>';
                        if (activeReplyingSet.has(currentId)) updateBallColor('REPLY');
                        else if (activeScrapingSet.has(currentId)) updateBallColor('SCRAPE');
                        endTime = Date.now() + 3000;
                        return;
                    }
                    clearInterval(uiCountdownTimer);
                    uiCountdownTimer = null;
                    isCountingDown = false;
                    nextSwitchTimer = null;
                    if (btn) {
                        if (activeScrapingSet.size > 0) btn.innerHTML = '📥';
                        else btn.innerHTML = '⚡';
                    }
                    triggerDownKey("自动流程-倒计时结束");
                } else {
                    if (isBusy) {
                        if (btn) btn.innerHTML = '<span style="font-size:10px">任务中</span>';
                        if (activeReplyingSet.has(currentId)) updateBallColor('REPLY');
                        else if (activeScrapingSet.has(currentId)) updateBallColor('SCRAPE');
                    } else {
                        if (btn) btn.innerHTML = `<span style="font-size:12px">${left}s</span>`;
                    }
                }
            }, 200);
        }, 1500);
    }

    function triggerManualCountdown(seconds = 3, reason = "手动操作") {
        const s = getSettings();
        const currentId = currentLockId || getAwemeIdFromUrl();
        if (isManualPaused) {
            prettyLog("🛑", "暂停中", "请先恢复运行", STATE_COLORS.PAUSE);
            return;
        }
        if (nextSwitchTimer) clearTimeout(nextSwitchTimer);
        nextSwitchTimer = null;
        if (uiCountdownTimer) clearInterval(uiCountdownTimer);
        isCountingDown = true;
        prettyLog("⏳", "手动切换", `${seconds}s 后切换`, "rgb(45, 52, 54)");
        const btn = document.getElementById('dy-helper-btn');
        const endTime = Date.now() + (seconds * 1000);
        uiCountdownTimer = setInterval(() => {
            if (isHoverPaused || isManualPaused) {
                if (btn) btn.innerHTML = isManualPaused ? '🛑' : '⏸️';
                return;
            }
            const diff = endTime - Date.now();
            const left = Math.ceil(diff / 1000);
            if (left <= 0) {
                clearInterval(uiCountdownTimer);
                uiCountdownTimer = null;
                isCountingDown = false;
                if (btn) btn.innerHTML = (activeScrapingSet.size > 0) ? '📥' : '⚡';
                triggerDownKey(reason + "-倒计时结束");
            } else {
                if (btn) btn.innerHTML = `<span style="font-size:12px">${left}s</span>`;
            }
        }, 200);
    }

    function generateAIContent(commentsText, settings, timeoutVal, videoContext, customSystemPrompt = null) {
        return new Promise((resolve, reject) => {
            updateBallColor('WAITING');
            let contextStr = "【视频分析】";
            if (videoContext) {
                contextStr = `\n【详细分析】\n1.标题(纯净): ${videoContext.clean_title}\n2.话题/观点: ${videoContext.extracted_points}\n3.作者: ${videoContext.author}\n4.标签: ${videoContext.system_tags}\n5.推荐词: ${videoContext.keywords}`;
            }
            const isOnline = settings.aiSource === 'online';
            const useStream = isOnline && settings.onlineStream;
            const apiUrl = isOnline ? settings.onlineUrl : settings.localUrl;
            const modelName = isOnline ? settings.onlineModel : settings.localModel;
            const userPrompt = `【网友热评】\n${commentsText}\n\n请根据【详细分析】和【网友热评】，生成回复。`;
            const finalSystemPrompt = customSystemPrompt || settings.promptPrefix;
            if (isOnline && !settings.onlineKey) {
                prettyLog("❌", "配置错误", "在线模式需要 API Key", STATE_COLORS.ERROR);
                reject(new Error("Missing API Key"));
                return;
            }
            prettyLog("📤", isOnline ? "AI请求(在线)" : "AI请求(本地)", "正在发送...", STATE_COLORS.WAITING);
            let headers = {"Content-Type": "application/json"};
            let data = {};
            if (isOnline) {
                headers["Authorization"] = `Bearer ${settings.onlineKey}`;
                data = {
                    "model": modelName,
                    "messages": [
                        {"role": "system", "content": finalSystemPrompt},
                        {"role": "user", "content": contextStr},
                        {"role": "user", "content": userPrompt}
                    ],
                    "stream": useStream
                };
            } else {
                data = {
                    "model": modelName,
                    "prompt": `${finalSystemPrompt}\n\n${contextStr}\n\n${userPrompt}`,
                    "stream": false
                };
            }

            GM_xmlhttpRequest({
                method: "POST", url: apiUrl,
                headers: headers,
                data: JSON.stringify(data),
                timeout: timeoutVal,
                onload: (res) => {
                    if (res.status === 200) {
                        try {
                            let reply = "";

                            // ⚠️ 关键修复：先根据模式区分解析逻辑，不要在开头直接全局 JSON.parse
                            if (isOnline && useStream) {
                                // --- 流式模式解析 (SSE) ---
                                const lines = res.responseText.split('\n');
                                for (const line of lines) {
                                    const trimLine = line.trim();
                                    if (!trimLine) continue; // 跳过空行
                                    if (trimLine.startsWith('data: ')) {
                                        const jsonStr = trimLine.substring(6);
                                        if (jsonStr === '[DONE]') break;
                                        try {
                                            const json = JSON.parse(jsonStr);
                                            // 兼容 OpenAI/DeepSeek 格式
                                            if (json.choices && json.choices.length > 0) {
                                                const delta = json.choices[0].delta;
                                                // 只拼接 content，忽略 reasoning_content (思考过程)
                                                // 日志显示 reasoning_content 时 content 为 null，此处条件会自动过滤
                                                if (delta && delta.content) {
                                                    reply += delta.content;
                                                }
                                            }
                                        } catch (e) {
                                            // 忽略单行解析错误（防止因某个chunk不完整导致整体失败）
                                        }
                                    }
                                }
                            } else {
                                // --- 普通模式解析 (非流式/本地) ---
                                const json = JSON.parse(res.responseText);
                                if (isOnline) {
                                    // 在线非流式
                                    if (json.choices && json.choices.length > 0 && json.choices[0].message) {
                                        reply = json.choices[0].message.content;
                                    }
                                } else {
                                    // 本地 Ollama
                                    reply = json.response;
                                }
                            }

                            // 清洗数据 (移除 <think> 标签，移除首尾引号)
                            reply = (reply || "").replace(/<think>[\s\S]*?<\/think>/g, '').trim().replace(/^["'“]+|["'”]+$/g, '');

                            if (reply) resolve(reply);
                            else reject(new Error("AI返回内容为空"));

                        } catch (e) {
                            reject(new Error("AI解析失败: " + e.message));
                        }
                    } else {
                        reject(new Error(`AI HTTP错误: ${res.status}`));
                    }
                },
                ontimeout: () => {
                    reject(new Error("AI超时"));
                },
                onerror: () => {
                    reject(new Error("AI连接失败"));
                }
            });
        });
    }

    function sendComment(awemeId, text, dtrait, replyId = null) {
        return new Promise((resolve, reject) => {
            const baseUrl = `https://www.douyin.com/aweme/v1/web/comment/publish`;
            const queryParamsStr = getCleanQueryParams();
            const fullUrl = baseUrl + "?" + queryParamsStr;
            const params = new URLSearchParams();
            params.append("aweme_id", awemeId);
            params.append("text", text);
            if (replyId) {
                params.append("reply_id", replyId);
            }
            params.append("text_extra", "[]");
            params.append("image_extra", "[]");
            params.append("is_self_see", "0");
            params.append("allowed_mention", "1");
            params.append("comment_send_celltime", Math.floor(Math.random() * 5000) + 3000);
            params.append("comment_video_celltime", Math.floor(Math.random() * 10000) + 5000);
            prettyLog("📤", "API发送", replyId ? "请求回复评论..." : "请求发表评论...", "rgb(26, 188, 156)");
            const finalCookie = realWin.jhc.capturedCookie || document.cookie;
            if (!finalCookie.includes('sid_guard')) {
                console.warn("[⚠️ 参数警告] Cookie 中缺少 sid_guard，发送评论极可能失败。");
            }
            GM_xmlhttpRequest({
                method: "POST", url: fullUrl,
                data: params.toString(),
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                    "Referer": `https://www.douyin.com/video/${awemeId}`,
                    "Origin": "https://www.douyin.com",
                    "x-tt-session-dtrait": dtrait,
                    "x-secsdk-csrf-token": realWin.jhc.csrf || "DOWNGRADE",
                    "Cookie": finalCookie,
                    "User-Agent": navigator.userAgent
                },
                timeout: 10000,
                onload: (res) => {
                    try {
                        const d = JSON.parse(res.responseText);
                        if (d.status_code === 0) {
                            if (!replyId) updateStat('commented');
                            prettyLog("✅", "已发送", text, STATE_COLORS.SUCCESS);
                            updateBallColor('SUCCESS');
                            resolve(true);
                        } else {
                            let errMsg = d.status_msg || "未知错误";
                            if (d.status_code === 1024) errMsg = "参数签名错误 (1024) - 可能由于Cookie/Token失效";
                            if (d.status_code === 8) errMsg = "未登录/Cookie失效";
                            prettyLog("❌", `拒绝(${d.status_code})`, errMsg, STATE_COLORS.ERROR);
                            reject(new Error(`API拒绝: ${errMsg}`));
                        }
                    } catch (e) {
                        reject(new Error("发送响应解析失败"));
                    }
                },
                ontimeout: () => reject(new Error("发送超时")),
                onerror: () => reject(new Error("发送网络错误"))
            });
        });
    }

    function triggerDownKey(source = "未知来源") {
        if (!document.body) return;
        const timestamp = new Date().toLocaleString();
        const keyOptions = {
            key: 'ArrowDown',
            code: 'ArrowDown',
            keyCode: 40,
            which: 40,
            bubbles: true,
            cancelable: true,
            composed: true
        };
        document.dispatchEvent(new KeyboardEvent('keydown', keyOptions));
        document.body.dispatchEvent(new KeyboardEvent('keydown', keyOptions));
        let minMoveDistance = 100;
        let maxMoveDistance = 200;
        let moveDistance = getRandomInt(minMoveDistance, maxMoveDistance)
        const wheelOptions = {deltaY: -moveDistance, bubbles: true, cancelable: true, composed: true};
        const wheelEvent = new WheelEvent('wheel', wheelOptions);
        document.dispatchEvent(wheelEvent);
        document.body.dispatchEvent(wheelEvent);
        const playerContainer = document.querySelector('[data-e2e="feed-active-video"]') || document.querySelector('.xgplayer-container');
        if (playerContainer) {
            playerContainer.dispatchEvent(new WheelEvent('wheel', wheelOptions));
        }
        setTimeout(() => {
            if (document.body) document.body.dispatchEvent(new KeyboardEvent('keyup', keyOptions));
        }, 50);
        prettyLog("👇", "操作", `触发模拟下滑 (${source})`, STATE_COLORS.INFO);
    }

    document.addEventListener('keydown', (e) => {
        if (!e.altKey) return;
        const key = e.key.toLowerCase();
        if (key === 'x') {
            triggerManualCountdown(3, "快捷键Alt+X");
        }
        if (key === 's') {
            const toggle = document.getElementById('ui-enable');
            if (toggle) {
                toggle.click();
                prettyLog("⌨️", "快捷键", `总开关已${toggle.checked ? '开启' : '关闭'}`, STATE_COLORS.INFO);
            }
        }
        if (key === 'l') {
            if (currentLockId) tryProcessLike(currentLockId, getSettings(), true); else prettyLog("⚠️", "快捷键", "当前无锁定视频", STATE_COLORS.ERROR);
        }
        if (key === 'c') {
            if (currentLockId) tryProcessCollect(currentLockId, getSettings(), true); else prettyLog("⚠️", "快捷键", "当前无锁定视频", STATE_COLORS.ERROR);
        }
        if (key === 'p') {
            isManualPaused = !isManualPaused;
            const btn = document.getElementById('dy-helper-btn');
            if (isManualPaused) {
                prettyLog("🛑", "暂停", "已暂停自动下滑", STATE_COLORS.PAUSE);
                if (btn) btn.innerHTML = '🛑';
                updateBallColor('PAUSE');
            } else {
                prettyLog("▶️", "恢复", "恢复自动下滑逻辑", STATE_COLORS.INFO);
                if (btn) btn.innerHTML = '⚡';
                updateBallColor('IDLE');
                performNextVideoSwitch(getSettings(), currentLockId);
            }
        }
    });

    function getHeader(headers, key) {
        if (!headers) return null;
        if (headers instanceof Headers) return headers.get(key);
        return headers[key] || headers[key.toLowerCase()];
    }

    function updateDtrait(val) {
        if (val && val !== realWin.jhc.dtrait) {
            realWin.jhc.dtrait = val;
            GM_setValue('dy_dtrait', val);
            prettyLog("🔐", "Token更新", "已捕获新 Dtrait", "rgb(0, 206, 201)");
        }
    }

    function prettyLog(title, sub, msg, color) {
        if (isUiReady) {
            showToast(title, sub, msg, color);
        } else {
            setTimeout(() => {
                if (isUiReady) showToast(title, sub, msg, color);
            }, 1000);
        }
    }

    function updateBallColor(stateKey) {
        const btn = document.getElementById('dy-helper-btn');
        if (btn && STATE_COLORS[stateKey]) btn.style.background = STATE_COLORS[stateKey];
    }

    function openAuthorProfile() {
        if (!currentLockId) return;
        const context = realWin.dy_video_map.get(String(currentLockId));
        if (context && context.author_sec_uid) {
            window.open(`https://www.douyin.com/user/${context.author_sec_uid}`, '_blank');
        } else {
            prettyLog("⚠️", "失败", "未找到作者主页ID", STATE_COLORS.ERROR);
        }
    }

    function getAuthorProfileData(secUid) {
        return new Promise((resolve) => {
            const msToken = realWin.jhc.msToken || "";
            const params = new URLSearchParams({aid: '6383', sec_user_id: secUid, msToken: msToken});
            const url = `https://www.douyin.com/aweme/v1/web/user/profile/other/?${params.toString()}`;
            let requestCookie = realWin.jhc.capturedCookie || document.cookie;
            const sidGuard = extractCookieValue(requestCookie, "sid_guard");
            if (sidGuard) {
                const derivedSession = sidGuard.split('%7C')[0].split('|')[0];
                if (derivedSession && !requestCookie.includes('sessionid_ss=')) {
                    requestCookie += `; sessionid_ss=${derivedSession}`;
                }
            }
            GM_xmlhttpRequest({
                method: "GET",
                url: url,
                headers: {
                    "referer": `https://www.douyin.com/user/${secUid}`,
                    "user-agent": navigator.userAgent,
                    "cookie": requestCookie
                },
                onload: (res) => {
                    try {
                        const data = JSON.parse(res.responseText);
                        if (data && data.user) resolve(data.user); else resolve(null);
                    } catch (e) {
                        resolve(null);
                    }
                },
                onerror: () => resolve(null)
            });
        });
    }

    async function copyCurrentContext() {
        if (!currentLockId) {
            prettyLog("⚠️", "复制失败", "当前无视频ID", STATE_COLORS.ERROR);
            return;
        }
        const context = realWin.dy_video_map.get(String(currentLockId));
        if (!context) {
            prettyLog("⚠️", "复制失败", "无视频上下文数据", STATE_COLORS.ERROR);
            return;
        }
        const copyBtn = document.getElementById('ui-copy-prompt');
        let originalText = "";
        if (copyBtn) {
            originalText = copyBtn.innerText;
            copyBtn.innerText = "⏳ 获取中...";
            copyBtn.disabled = true;
        }
        const profileUrl = context.author_sec_uid ? `https://www.douyin.com/user/${context.author_sec_uid}` : "";
        let extraProfileInfo = "";
        const s = getSettings();
        if (s.autoProfile && context.author_sec_uid) {
            let userProfile = null;
            if (context._profile_cache) {
                prettyLog("⚡", "缓存命中", "使用预加载的主页数据", STATE_COLORS.SUCCESS);
                userProfile = context._profile_cache;
            } else if (context._profile_promise) {
                prettyLog("⌛", "请求中", "正在等待预加载完成...", STATE_COLORS.WAITING);
                userProfile = await context._profile_promise;
            } else {
                prettyLog("🔍", "深挖数据", "发起实时请求...", STATE_COLORS.WAITING);
                userProfile = await getAuthorProfileData(context.author_sec_uid);
                context._profile_cache = userProfile;
            }
            if (userProfile) {
                const dyId = userProfile.unique_id || userProfile.short_id || context.author_unique_id || "";
                const country = userProfile.country || "";
                const province = userProfile.province || "";
                const city = userProfile.city || "";
                const district = userProfile.district || "";
                const ipLocation = userProfile.ip_location || "";
                let locationParts = [country, province, city, district, ipLocation].filter(v => v && v !== "");
                let fullLoc = locationParts.join("-");
                if (!fullLoc) fullLoc = "";
                const age = userProfile.user_age ? `${userProfile.user_age}岁` : "";
                const verify = userProfile.custom_verify || userProfile.enterprise_verify_reason || "";
                const following = userProfile.following_count || 0;
                const follower = userProfile.follower_count || 0;
                const totalFavorited = userProfile.total_favorited || 0;
                const awemeCount = userProfile.aweme_count || 0;
                const sign = userProfile.signature || "";
                extraProfileInfo = `\n------- [主页深挖数据] -------\n抖音号: ${dyId}\n地区: ${fullLoc}\n年龄: ${age}\n粉丝: ${follower} | 关注: ${following} | 获赞: ${totalFavorited}\n作品: ${awemeCount}\n认证: ${verify}\n签名: ${sign}`;
            } else {
                extraProfileInfo = `\n------- [主页深挖数据] -------\n❌ 获取失败`;
            }
        }
        const text = `【详细分析】\n1.标题: ${context.clean_title || ""}\n2.话题/观点: ${context.extracted_points || ""}\n3.发布时间: ${context.publish_time || ""}\n4.作者: ${context.author || ""} (抖音号: ${context.author_unique_id || ""})\n5.作者主页: ${profileUrl}\n6.作者签名: ${context.author_signature || ""}\n7.标签: ${context.system_tags || ""}\n8.推荐词: ${context.keywords || ""}\n9.视频ID: ${context.id || ""}${extraProfileInfo}`;
        GM_setClipboard(text);
        showToast("📋", "完整分析", text, STATE_COLORS.SUCCESS);
        if (copyBtn) {
            copyBtn.innerText = originalText;
            copyBtn.disabled = false;
        }
    }

    function openCoverImage() {
        if (!currentLockId) return;
        const context = realWin.dy_video_map.get(String(currentLockId));
        if (context && context.cover) window.open(context.cover, '_blank');
        else prettyLog("⚠️", "失败", "未找到封面地址", STATE_COLORS.ERROR);
    }

    function sendToMotrix(videoUrl, fileName, settings) {
        return new Promise((resolve, reject) => {
            const rpcUrl = settings.motrixUrl;
            const token = settings.motrixKey;
            const options = {
                "out": fileName,
                "referer": "https://www.douyin.com/",
                "user-agent": navigator.userAgent
            };
            const params = [];
            if (token && token.trim() !== "") {
                params.push(`token:${token}`);
            }
            params.push([videoUrl]);
            params.push(options);
            const payload = {
                "jsonrpc": "2.0",
                "method": "aria2.addUri",
                "id": "JHC_Douyin_Helper_" + Date.now(),
                "params": params
            };
            GM_xmlhttpRequest({
                method: "POST",
                url: rpcUrl,
                headers: {"Content-Type": "application/json"},
                data: JSON.stringify(payload),
                onload: (res) => {
                    try {
                        const data = JSON.parse(res.responseText);
                        if (data.result) {
                            resolve(true);
                        } else if (data.error) {
                            throw new Error(data.error.message);
                        }
                    } catch (e) {
                        prettyLog("❌", "Motrix失败", "RPC响应解析错误: " + e.message, "rgb(231, 76, 60)");
                        reject(e);
                    }
                },
                onerror: (err) => {
                    prettyLog("❌", "Motrix错误", "无法连接到 RPC 服务器，请检查 Motrix 是否运行", "rgb(231, 76, 60)");
                    reject(err);
                }
            });
        });
    }

    function downloadCurrentVideo() {
        let activeId = getAwemeIdFromUrl();
        if (!activeId) activeId = currentLockId;
        if (!activeId) {
            prettyLog("⚠️", "下载失败", "无法获取当前视频ID", STATE_COLORS.ERROR);
            return;
        }
        const context = realWin.dy_video_map.get(String(activeId));
        if (!context || !context.video_url) {
            prettyLog("⚠️", "下载失败", "视频流数据未捕获(请等待解析)", STATE_COLORS.ERROR);
            return;
        }
        const btn = document.getElementById('ui-download-video');
        const domain = location.hostname;
        let safeAuth = (context.author || "未知作者").replace(/[\\/:*?"<>|]/g, "").trim();
        let safeDesc = (context.clean_title || "").replace(/[\\/:*?"<>|]/g, "").trim();
        if (!safeDesc) safeDesc = context.id;
        safeDesc = safeDesc.substring(0, 60);
        const now = new Date();
        const timeStr = now.getFullYear().toString() +
            (now.getMonth() + 1).toString().padStart(2, '0') +
            now.getDate().toString().padStart(2, '0') + "_" +
            now.getHours().toString().padStart(2, '0') +
            now.getMinutes().toString().padStart(2, '0') +
            now.getSeconds().toString().padStart(2, '0');
        const filename = `${domain}/${safeAuth}/${safeDesc}_${timeStr}.mp4`;
        const s = getSettings();
        if (s.motrixEnabled) {
            sendToMotrix(context.video_url, filename, s);
            return;
        }
        if (btn) {
            btn.disabled = true;
            btn.innerText = '⏳ 加入后台...';
        }
        const thisDownloadId = activeId;
        if (!isCountingDown) {
            const ball = document.getElementById('dy-helper-btn');
            if (ball) ball.innerHTML = '📥';
        }
        prettyLog("📥", "开始下载", "已加入后台任务，可切换页面", STATE_COLORS.INFO);
        GM_download({
            url: context.video_url, name: filename,
            headers: {"Referer": "https://www.douyin.com/", "User-Agent": navigator.userAgent},
            onprogress: (progress) => {
                if (btn && progress.total > 0 && currentLockId === thisDownloadId) {
                    const percent = Math.floor((progress.loaded / progress.total) * 100);
                    btn.innerText = `⏳下载中:${percent}%`;
                }
            },
            onload: () => {
                prettyLog("✅", "下载完成", `文件: ${filename}`, STATE_COLORS.SUCCESS);
                if (btn && currentLockId === thisDownloadId) {
                    btn.disabled = false;
                    btn.innerText = '📥 下载视频';
                }
            },
            onerror: (err) => {
                prettyLog("❌", "下载失败", "网络或权限错误", STATE_COLORS.ERROR);
                if (btn && currentLockId === thisDownloadId) {
                    btn.disabled = false;
                    btn.innerText = '📥 下载视频';
                }
            }
        });
        setTimeout(() => {
            if (btn && currentLockId === thisDownloadId) {
                btn.disabled = false;
                btn.innerText = '📥 下载视频';
            }
        }, 2000);
    }

    function startMemoryDaemon() {
        setInterval(() => {
            const now = Date.now();
            activeScrapingSet.forEach(vid => {
                if (!taskStartTimes.has(vid) || now - taskStartTimes.get(vid) > MEMORY_LIMITS.STALE_TASK_TIMEOUT) {
                    activeScrapingSet.delete(vid);
                    taskStartTimes.delete(vid);
                }
            });
            activeReplyingSet.forEach(vid => {
                if (!taskStartTimes.has(vid) || now - taskStartTimes.get(vid) > MEMORY_LIMITS.STALE_TASK_TIMEOUT) {
                    activeReplyingSet.delete(vid);
                    taskStartTimes.delete(vid);
                }
            });
            if (sessionHistory.size > MEMORY_LIMITS.SESSION_HISTORY_MAX * 0.8) {
                const array = Array.from(sessionHistory);
                sessionHistory.clear();
                array.slice(-MEMORY_LIMITS.SESSION_HISTORY_MAX * 0.8)
                    .forEach(item => sessionHistory.add(item));
            }
        }, MEMORY_LIMITS.MEMORY_DAEMON_INTERVAL);
    }

    function repositionPanel(btn, panel) {
        const btnRect = btn.getBoundingClientRect();
        const panelWidth = 340;
        const margin = 12;
        let left = btnRect.left - panelWidth - margin;
        let top = btnRect.top;
        if (left < 10) left = btnRect.right + margin;
        if (top + panel.offsetHeight > window.innerHeight) top = window.innerHeight - panel.offsetHeight - 10;
        if (top < 10) top = 10;
        panel.style.top = top + 'px';
        panel.style.left = left + 'px';
    }

    async function handleCreatorCommentList(url, responseData) {
        const s = getSettings();
        const CACHE_MAX_SIZE = 500;
        if (!s.enabled || !s.creatorReplyEnabled) return;
        if (!responseData || !Array.isArray(responseData.comments)) return;
        updateBallColor('ANALYZING');
        if (!realWin.jhc.selfUid) {
            console.log("⏳ 正在获取当前账号 UID...");
            await getSelfUid();
        }
        const myUid = String(realWin.jhc.selfUid || "");
        prettyLog("🔧", "评论分析", `API返回 ${responseData.comments.length} 条数据`, STATE_COLORS.ANALYZING);
        let batchReplyCount = 0;
        for (const c of responseData.comments) {
            updateBallColor('ANALYZING');
            const mainCid = String(c.cid);
            const commentUserUid = String(c.user?.uid || "");
            const userNick = c.user?.nickname || "未知用户";
            if (c.label_text === '作者' || (myUid && commentUserUid === myUid)) {
                continue;
            }
            if (repliedCidsCache.has(mainCid)) {
                continue;
            }
            let shouldSkip = false;
            if (c.reply_comment_total > 0) {
                try {
                    const subs = await fetchCreatorSubComments(c.cid);
                    const hasDirectReply = subs.some((sub, index) => {
                        const subUid = String(sub.user?.uid || "");
                        const subLabel = sub.label_text;
                        const isMe = (subLabel === '作者') || (myUid && subUid === myUid);
                        if (!isMe) return false;
                        const raw_reply_to_reply = sub.reply_to_reply_id || "0";
                        const raw_reply_to_comment = sub.reply_to_comment_id || "0";
                        let targetId = "0";
                        if (raw_reply_to_reply !== "0" && raw_reply_to_reply !== "") {
                            targetId = String(raw_reply_to_reply);
                        } else if (raw_reply_to_comment !== "0" && raw_reply_to_comment !== "") {
                            targetId = String(raw_reply_to_comment);
                        }
                        const isDirectReply = (targetId === mainCid) || (targetId === "0");
                        return isDirectReply;
                    });

                    if (hasDirectReply) {
                        shouldSkip = true;
                    }
                } catch (err) {
                    console.error("❌ 拉取子评论出错:", err);
                }
            }
            if (shouldSkip) {
                repliedCidsCache.add(mainCid);
                if (repliedCidsCache.size > CACHE_MAX_SIZE) {
                    const oldest = repliedCidsCache.values().next().value;
                    repliedCidsCache.delete(oldest);
                }
                GM_setValue('dy_replied_cids_v6', Array.from(repliedCidsCache));
                prettyLog("⏭️", "跳过", `已回复过: ${userNick}`, STATE_COLORS.SKIP);
                continue;
            }
            await new Promise(r => setTimeout(r, getRandomInt(2000, 5000)));
            let replyText = "";
            try {
                if (s.creatorReplyMode === 'fixed') {
                    const textSource = s.creatorFixedText || "感谢支持！";
                    const lines = textSource.split('\n').filter(line => line.trim() !== '');
                    if (lines.length > 0) {
                        replyText = lines[Math.floor(Math.random() * lines.length)];
                    }
                } else {
                    const mockContext = {
                        clean_title: "我的作品",
                        author: "观众",
                        desc: c.text,
                        extracted_points: c.text
                    };
                    replyText = await generateAIContent(c.text, s, s.aiTimeout, mockContext, s.creatorAiPrompt);
                }
                if (replyText) {
                    const success = await sendCreatorReply(c.aweme_id, replyText, c.cid);
                    if (success) {
                        batchReplyCount++;
                        repliedCidsCache.add(mainCid);
                        if (repliedCidsCache.size > CACHE_MAX_SIZE) {
                            const oldest = repliedCidsCache.values().next().value;
                            repliedCidsCache.delete(oldest);
                        }
                        GM_setValue('dy_replied_cids_v6', Array.from(repliedCidsCache));
                        prettyLog(
                            "✅",
                            `回复成功 (本批第${batchReplyCount}条)`,
                            `用户: ${userNick}\n💬: ${replyText}`,
                            STATE_COLORS.SUCCESS
                        );

                    }
                }
            } catch (e) {
                updateBallColor('ERROR');
                prettyLog("❌", "处理失败", e.message, STATE_COLORS.ERROR);
            }
        }
        updateBallColor('SUCCESS');
        if (batchReplyCount > 0) {
            prettyLog("🎉", "批次结束", `本批次共回复 ${batchReplyCount} 条`, STATE_COLORS.SUCCESS);
        } else {
            console.log("批次结束，无新回复");
        }
    }

    function fetchCreatorSubComments(commentId) {
        return new Promise((resolve) => {
            const baseUrl = "https://creator.douyin.com/web/api/third_party/aweme/api/comment/read/aweme/v1/web/comment/list/reply/";
            const params = new URLSearchParams({
                "comment_id": commentId,
                "cursor": "0",
                "count": "50",
                "device_platform": "webapp",
                "aid": "2906",
                "channel_id": "618"
            });
            GM_xmlhttpRequest({
                method: "GET",
                url: `${baseUrl}?${params.toString()}`,
                headers: {
                    "accept": "application/json, text/plain, */*",
                    "referer": "https://creator.douyin.com/creator-micro/interactive/comment",
                    "user-agent": navigator.userAgent
                },
                onload: (res) => {
                    try {
                        const data = JSON.parse(res.responseText);
                        resolve(data.comments || []);
                    } catch (e) {
                        resolve([]);
                    }
                },
                onerror: () => resolve([])
            });
        });
    }

    function sendCreatorReply(awemeId, text, replyCid) {
        return new Promise((resolve, reject) => {
            const url = "https://creator.douyin.com/aweme/janus/creator/comment/aweme/v1/web/comment/multi_publish/";
            const params = new URLSearchParams({
                "aweme_id": awemeId,
                "text": text,
                "reply_to_comment_ids": replyCid,
                "channel_id": "618",
                "aid": "2906",
                "device_platform": "webapp"
            });
            const payload = {
                "aweme_id": awemeId,
                "text": text,
                "reply_to_comment_ids": replyCid,
                "channel_id": 618
            };
            prettyLog("📤", "正在回复", text, STATE_COLORS.REPLY);
            GM_xmlhttpRequest({
                method: "POST",
                url: `${url}?${params.toString()}`,
                headers: {
                    "content-type": "application/json",
                    "accept": "application/json, text/plain, */*",
                    "referer": "https://creator.douyin.com/creator-micro/interactive/comment",
                    "user-agent": navigator.userAgent
                },
                data: JSON.stringify(payload),
                onload: (res) => {
                    try {
                        const d = JSON.parse(res.responseText);
                        if (d.status_code === 0) {
                            prettyLog("✅", "回复成功", "创作者中心接口调用成功", STATE_COLORS.SUCCESS);
                            updateStat('commented');
                            resolve(true);
                        } else {
                            prettyLog("❌", "回复拒绝", d.status_msg || "未知错误", STATE_COLORS.ERROR);
                            resolve(false);
                        }
                    } catch (e) {
                        reject(e);
                    }
                },
                onerror: (e) => reject(e)
            });
        });
    }

    function createUI() {
        GM_addStyle(`
            /* ... 原有的 CSS 保持不变 ... */
            #dy-helper-btn { position: fixed; z-index: 2147483647; width: 54px; height: 54px; background: ${STATE_COLORS.IDLE}; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: grab; box-shadow: 0 8px 25px rgba(108, 92, 231, 0.4); font-weight: bold; font-family: sans-serif; transition: transform 0.1s, box-shadow 0.2s; border: 2px solid rgba(255,255,255,0.2); user-select: none; }
            #dy-helper-btn:active { cursor: grabbing; transform: scale(0.95); }
            #dy-helper-btn:hover { box-shadow: 0 10px 30px rgba(108, 92, 231, 0.6); }
            #dy-settings-panel { position: fixed; z-index: 2147483647; width: 340px; max-height: 80vh; background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px); padding: 20px; display: none; border-radius: 16px; box-shadow: 0 20px 50px rgba(0,0,0,0.15); border: 1px solid rgba(255,255,255,0.6); font-family: 'Segoe UI', Roboto, sans-serif; color: #2d3436; transition: opacity 0.2s; flex-direction: column; }
            .dy-scroll-content { overflow-y: auto; padding-right: 5px; scrollbar-width: thin; scrollbar-color: #b2bec3 transparent; }
            .dy-scroll-content::-webkit-scrollbar { width: 6px; }
            .dy-scroll-content::-webkit-scrollbar-thumb { background-color: #b2bec3; border-radius: 3px; }
            .dy-input { all: initial; display: block; width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #b2bec3; border-radius: 8px; background: #fff; color: #2d3436; outline: none; transition: border 0.2s; font-size: 13px !important; font-family: sans-serif !important; line-height: 1.5 !important; margin-top: 5px; }
            .dy-input:focus { border-color: #6c5ce7; box-shadow: 0 0 0 3px rgba(108, 92, 231, 0.1); }
            .dy-config-box { background: #f1f2f6; padding: 12px; border-radius: 12px; margin-bottom: 15px; border: 1px solid #dfe6e9; box-shadow: inset 0 2px 4px rgba(0,0,0,0.03); }
            #dy-settings-panel.dy-dark-mode { background: rgba(45, 52, 54, 0.95); color: #dfe6e9; border: 1px solid rgba(255,255,255,0.1); }
            #dy-settings-panel.dy-dark-mode h3 { color: #dfe6e9; }
            #dy-settings-panel.dy-dark-mode .dy-toggle-label { color: #b2bec3; }
            #dy-settings-panel.dy-dark-mode .dy-slider { background-color: #636e72; }
            #dy-settings-panel.dy-dark-mode .dy-config-box { background: #2d3436; border: 1px solid #636e72; box-shadow: inset 0 2px 4px rgba(0,0,0,0.2); }
            #dy-settings-panel.dy-dark-mode .dy-input { background: #1e272e; color: #ecf0f1; border: 1px solid #636e72; }
            #dy-settings-panel.dy-dark-mode .dy-input:focus { border-color: #a29bfe; }
            #dy-settings-panel.dy-dark-mode .dy-label { color: #dfe6e9; }
            #dy-settings-panel.dy-dark-mode .dy-btn-secondary { background: #636e72; color: #dfe6e9; }
            #dy-settings-panel.dy-dark-mode .dy-stat-box { background: rgba(255,255,255,0.1); border-color: transparent; }
            #dy-settings-panel.dy-dark-mode .dy-stat-val { color: #81ecec; }
            .dy-toggle-wrapper { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
            .dy-toggle-label { font-size: 14px; color: #2d3436; font-weight: 500; }
            .dy-toggle { position: relative; display: inline-block; width: 44px; height: 24px; }
            .dy-toggle input { opacity: 0; width: 0; height: 0; }
            .dy-slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #b2bec3; transition: .4s; border-radius: 34px; }
            .dy-slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .4s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
            input:checked + .dy-slider { background-color: #00b894 !important; }
            input:checked + .dy-slider:before { transform: translateX(20px); }
            .dy-toggle:active .dy-slider { transform: scale(0.95); }
            .dy-btn:active, .dy-util-btn:active, .dy-btn-expand:active { transform: scale(0.96); box-shadow: inset 0 2px 5px rgba(0,0,0,0.1); transition: transform 0.1s; }
            .dy-stats-row { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr 1fr 1fr; gap: 3px; margin-bottom: 20px; }
            .dy-stat-box { background: #f1f2f6; padding: 6px 2px; border-radius: 8px; text-align: center; border: 1px solid #dfe6e9; }
            .dy-stat-label { font-size: 9px; color: #636e72; display: block; margin-bottom: 2px; }
            .dy-stat-val { font-size: 12px; font-weight: bold; color: #6c5ce7; }
            #dy-settings-panel h3 { margin: 0 0 15px 0; font-size: 18px; color: #2d3436; }
            .dy-group { margin-bottom: 15px; }
            .dy-label { font-size: 12px; color: #2d3436; margin-bottom: 6px; font-weight: 700; display: block; }
            .dy-time-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
            .dy-actions { display: flex; gap: 10px; margin-top: 15px; padding-top: 10px; border-top: 1px solid rgba(0,0,0,0.05); }
            .dy-btn { flex: 1; padding: 10px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; transition: opacity 0.2s, transform 0.1s; }
            .dy-btn-primary { background: #6c5ce7; color: white; box-shadow: 0 4px 15px rgba(108, 92, 231, 0.3); }
            .dy-btn-secondary { background: #dfe6e9; color: #636e72; }
            .dy-btn:hover { opacity: 0.9; }
            .dy-btn-danger { background: #ff7675; color: white; width: 100%; margin-top:10px; font-size:12px; padding: 8px; border:none; border-radius:8px; cursor:pointer;}
            .dy-btn-expand { background: transparent; border: 1px dashed #b2bec3; color: #636e72; width: 100%; margin-bottom: 10px; padding: 8px; border-radius: 8px; cursor: pointer; }
            .dy-btn-expand:hover { background: rgba(0,0,0,0.02); }
            .dy-btn-group { display: flex; gap: 5px; margin-top: 10px; flex-wrap: wrap; width: 100%; }
            .dy-util-btn:disabled, .dy-btn:disabled { opacity: 0.5; cursor: not-allowed !important; filter: grayscale(100%); }
            .dy-util-btn { flex: 1 1 0; padding: 8px; font-size: 12px; border-radius: 6px; border: none; cursor: pointer; color: white; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: transform 0.1s; }
            #dy-advanced-settings { display: none; }
            #dy-toast-container { position: fixed; top: 80px; right: 20px; z-index: 2147483600; pointer-events: none; }
            .dy-toast-msg { background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(12px); margin-bottom: 10px; padding: 8px 12px; border-left: 4px solid; border-radius: 6px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); width: 200px; pointer-events: auto; animation: slideIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); border: 1px solid rgba(255,255,255,0.4); color: #2d3436; white-space: pre-wrap; word-break: break-word; font-family: 'Consolas', 'Monaco', monospace; font-size: 12px; line-height: 1.4; }
            .dy-toast-msg.dy-dark-mode { background: rgba(40, 40, 40, 0.95); color: #dfe6e9; border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 5px 20px rgba(0,0,0,0.3); }
            .dy-toast-msg.dy-dark-mode span { color: #b2bec3 !important; }
            @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
            .dy-tab-container { display: flex; background: #dfe6e9; border-radius: 8px; padding: 2px; margin-bottom: 10px; }
            .dy-tab-btn { flex: 1; border: none; background: transparent; padding: 6px; border-radius: 6px; font-size: 12px; font-weight: 600; color: #636e72; cursor: pointer; transition: 0.2s; }
            .dy-tab-btn.active { background: white; color: #6c5ce7; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
            .dy-dark-mode .dy-tab-container { background: #1e272e; }
            .dy-dark-mode .dy-tab-btn { color: #b2bec3; }
            .dy-dark-mode .dy-tab-btn.active { background: #636e72; color: #a29bfe; }
        `);
        const initInterval = setInterval(() => {
            if (document.body) {
                clearInterval(initInterval);
                renderElements();
                startMemoryDaemon();
                scanSSRData();
            }
        }, 100);

        function renderElements() {
            if (document.getElementById('dy-helper-btn')) return;
            const btn = document.createElement('div');
            btn.id = 'dy-helper-btn';
            btn.innerHTML = '⚡';
            btn.title = "点击配置 | 拖拽移动 | Alt+X 下滑 | Alt+L 点赞 | Alt+P 暂停";
            const savedTop = GM_getValue('dy_btn_top', '80%');
            const savedLeft = GM_getValue('dy_btn_left', 'calc(100% - 74px)');
            btn.style.top = savedTop;
            btn.style.left = savedLeft;
            let isDragging = false;
            let dragStartTime = 0;
            let dragRaf = null;
            btn.onmousedown = function (event) {
                isDragging = false;
                dragStartTime = Date.now();
                let shiftX = event.clientX - btn.getBoundingClientRect().left;
                let shiftY = event.clientY - btn.getBoundingClientRect().top;

                function moveAt(pageX, pageY) {
                    isDragging = true;
                    if (dragRaf) cancelAnimationFrame(dragRaf);
                    dragRaf = requestAnimationFrame(() => {
                        btn.style.left = pageX - shiftX + 'px';
                        btn.style.top = pageY - shiftY + 'px';
                        const panel = document.getElementById('dy-settings-panel');
                        if (panel && panel.style.display !== 'none') {
                            repositionPanel(btn, panel);
                        }
                    });
                }

                function onMouseMove(event) {
                    moveAt(event.pageX, event.pageY);
                }

                document.addEventListener('mousemove', onMouseMove);
                document.onmouseup = function () {
                    document.removeEventListener('mousemove', onMouseMove);
                    document.onmouseup = null;
                    if (dragRaf) cancelAnimationFrame(dragRaf);
                    if (isDragging) {
                        GM_setValue('dy_btn_top', btn.style.top);
                        GM_setValue('dy_btn_left', btn.style.left);
                    }
                };
            };
            btn.ondragstart = function () {
                return false;
            };
            btn.addEventListener('mouseenter', () => {
                isHoverPaused = true;
            });
            btn.addEventListener('mouseleave', () => {
                isHoverPaused = false;
            });
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isDragging || (Date.now() - dragStartTime > 200)) return;
                const p = document.getElementById('dy-settings-panel');
                if (p) {
                    if (p.style.display === 'none') {
                        p.style.display = 'flex';
                        repositionPanel(btn, p);
                        syncUI();
                    } else {
                        p.style.display = 'none';
                    }
                }
            });
            document.body.appendChild(btn);
            const panel = document.createElement('div');
            panel.id = 'dy-settings-panel';
            panel.style.display = 'none';
            if (getSettings().darkMode) panel.classList.add('dy-dark-mode');
            panel.innerHTML = `
                <h3><a href="https://github.com/JHC000abc/-AI-" target="_blank">抖音AI神评助手 v7.0.0</a></h3>
                <div class="dy-stats-row">
                        <div class="dy-stat-box"><span class="dy-stat-label">已分析</span><span class="dy-stat-val" id="stat-val-analyzed">${STATS.analyzed}</span></div>
                        <div class="dy-stat-box"><span class="dy-stat-label">已评论</span><span class="dy-stat-val" id="stat-val-commented">${STATS.commented}</span></div>
                        <div class="dy-stat-box"><span class="dy-stat-label">已回复</span><span class="dy-stat-val" id="stat-val-replied_count">${STATS.replied_count}</span></div>
                        <div class="dy-stat-box"><span class="dy-stat-label" style="color:#ff7675">❤️点赞</span><span class="dy-stat-val" id="stat-val-liked">${STATS.liked}</span></div>
                        <div class="dy-stat-box"><span class="dy-stat-label" style="color:#f39c12">⭐收藏</span><span class="dy-stat-val" id="stat-val-collected">${STATS.collected}</span></div>
                        <div class="dy-stat-box"><span class="dy-stat-label">广告</span><span class="dy-stat-val" id="stat-val-ads_skipped">${STATS.ads_skipped}</span></div>
                        <div class="dy-stat-box"><span class="dy-stat-label">屏蔽</span><span class="dy-stat-val" id="stat-val-filtered">${STATS.filtered}</span></div>
                    </div>
                <div class="dy-scroll-content">
                    <div class="dy-toggle-wrapper"><span class="dy-toggle-label">总开关</span><label class="dy-toggle"><input type="checkbox" id="ui-enable"><span class="dy-slider"></span></label></div>
                    <div style="border:1px dashed #6c5ce7; padding:10px; border-radius:8px; margin-bottom:15px; background:rgba(108, 92, 231, 0.05);">
                        <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                            <span class="dy-toggle-label" style="color:#6c5ce7; font-weight:bold;">🤖 AI 自动评论</span>
                            <label class="dy-toggle"><input type="checkbox" id="ui-call-ai"><span class="dy-slider"></span></label>
                        </div>
                        <div id="ui-ai-settings-box" style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(108, 92, 231, 0.2);">
                            <div class="dy-config-box" style="margin-bottom: 10px;">
                                <div class="dy-tab-container">
                                    <button class="dy-tab-btn active" id="tab-local">🏠 本地模型 (Ollama)</button>
                                    <button class="dy-tab-btn" id="tab-online">☁️ 在线模型 (API)</button>
                                </div>
                                <div id="cfg-local">
                                    <div class="dy-group" style="margin-bottom: 10px;"><span class="dy-label">🤖 本地模型名</span><input class="dy-input" id="ui-local-model" placeholder="deepseek-r1:1.5b"></div>
                                    <div class="dy-group"><span class="dy-label">🔗 API 地址</span><input class="dy-input" id="ui-local-api" placeholder="http://127.0.0.1:11434/api/generate"></div>
                                </div>
                                <div id="cfg-online" style="display:none;">
                                    <div class="dy-group" style="margin-bottom: 10px;"><span class="dy-label">🤖 在线模型名</span><input class="dy-input" id="ui-online-model" placeholder="deepseek-chat"></div>
                                    <div class="dy-group" style="margin-bottom: 10px;"><span class="dy-label">🔗 API 地址</span><input class="dy-input" id="ui-online-api" placeholder="https://api.deepseek.com/chat/completions"></div>
                                    <div class="dy-group"><span class="dy-label">🔑 API Key (Bearer Token)</span><input class="dy-input" id="ui-online-key" type="password" placeholder="sk-..."></div>
                                    
                                    <div class="dy-toggle-wrapper" style="margin-top: 10px;">
                                        <span class="dy-toggle-label" style="font-size:12px;">🌊 开启流式输出 (Stream)</span>
                                        <label class="dy-toggle">
                                            <input type="checkbox" id="ui-online-stream">
                                            <span class="dy-slider"></span>
                                        </label>
                                    </div>
                                    
                                </div>
                            </div>
                            <div style="margin:8px 0;">
                                <span class="dy-label">💬 评论概率: <span id="ui-comment-rate-val">100</span>%</span>
                                <input type="range" id="ui-comment-rate" min="0" max="100" style="width:100%; cursor:pointer;">
                            </div>
                            <div class="dy-group"><span class="dy-label">📝 AI 提示词</span><textarea class="dy-input" id="ui-prompt" style="height: 300px; resize: vertical;"></textarea></div>
                        </div>
                    </div>
                    <button class="dy-btn-expand" id="ui-expand-btn">⬇️ 展开高级设置</button>
                    <div id="dy-advanced-settings">
                        <div class="dy-group">
                            <div class="dy-toggle-wrapper" style="margin-bottom:5px;"><span class="dy-toggle-label" style="margin:0;">🚫 启用屏蔽词跳过(英文逗号分隔)</span><label class="dy-toggle"><input type="checkbox" id="ui-filter-enable"><span class="dy-slider"></span></label></div>
                            <div id="ui-filter-box" style="display:none;">
                                <textarea class="dy-input" id="ui-filter-keywords" style="height: 60px; resize: vertical;" placeholder="例如：广告,带货,悲伤"></textarea>
                            </div>
                        </div>
                        <div style="border:1px dashed #ff7675; padding:10px; border-radius:8px; margin-bottom:15px; background:rgba(255,118,117,0.05);">
                        <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                            <span class="dy-toggle-label" style="color:#ff7675; font-weight:bold;">❤️ 自动交互 (点赞+收藏)</span>
                            <label class="dy-toggle"><input type="checkbox" id="ui-like-enable"><span class="dy-slider"></span></label>
                        </div>
                        <div id="ui-like-settings-box" style="display:none; margin-top:8px; padding-top:8px; border-top:1px solid rgba(255, 118, 117, 0.2);">
                            <div style="margin:8px 0;">
                                <span class="dy-label">点赞/收藏 概率: <span id="ui-like-rate-val">30</span>%</span>
                                <input type="range" id="ui-like-rate" min="0" max="100" style="width:100%; cursor:pointer;">
                            </div>
                        </div>
                        </div>
                        <div style="border:1px dashed #e84393; padding:10px; border-radius:8px; margin-bottom:15px; background:rgba(232, 67, 147, 0.05);">
                            <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                                <span class="dy-toggle-label" style="color:#e84393; font-weight:bold;">🚀 发送弹幕</span>
                                <label class="dy-toggle"><input type="checkbox" id="ui-danmaku-enable"><span class="dy-slider"></span></label>
                            </div>
                            <div id="ui-danmaku-config-box" style="display:none; margin-top:8px; padding-top:8px; border-top:1px solid rgba(232, 67, 147, 0.2);">
                                <div style="margin:8px 0;"><span class="dy-label">弹幕发送概率: <span id="ui-danmaku-rate-val">100</span>%</span><input type="range" id="ui-danmaku-rate" min="0" max="100" style="width:100%; cursor:pointer;"></div>
                                <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                                    <span class="dy-toggle-label" style="font-size:12px;">🔒 使用固定文本 (关闭则使用 AI)</span>
                                    <label class="dy-toggle"><input type="checkbox" id="ui-danmaku-fixed"><span class="dy-slider"></span></label>
                                </div>
                                <div id="ui-danmaku-input-area">
                                    <span class="dy-label">📝 弹幕内容</span>
                                    <textarea class="dy-input" id="ui-danmaku-text" style="height: 60px; resize: vertical;" placeholder="输入固定弹幕内容，如：666"></textarea>
                                </div>
                                <div id="ui-danmaku-ai-prompt-area" style="display:none;">
                                    <span class="dy-label">📝 AI 弹幕提示词</span>
                                    <textarea class="dy-input" id="ui-danmaku-prompt" style="height: 120px; resize: vertical;" placeholder="自定义 AI 生成弹幕的提示词..."></textarea>
                                </div>
                            </div>
                        </div>
                        <div style="border:1px dashed #74b9ff; padding:10px; border-radius:8px; margin-bottom:15px; background:rgba(116,185,255,0.05);">
                            <span class="dy-label" style="color:#0984e3">🔍 数据深挖 (谨慎开启)</span>
                            <div class="dy-toggle-wrapper" style="margin-bottom:5px;"><span class="dy-toggle-label">复制分析含主页信息</span><label class="dy-toggle"><input type="checkbox" id="ui-auto-profile"><span class="dy-slider"></span></label></div>
                            <div class="dy-toggle-wrapper" style="margin-bottom:5px;"><span class="dy-toggle-label" style="color:#74b9ff">📥 自动抓取评论</span><label class="dy-toggle"><input type="checkbox" id="ui-scrape-comments"><span class="dy-slider"></span></label></div>
                            <div class="dy-toggle-wrapper" style="margin-bottom:5px;"><span class="dy-toggle-label" style="color:#74b9ff">↳ 包含子评论(导出用)</span><label class="dy-toggle"><input type="checkbox" id="ui-scrape-sub-comments"><span class="dy-slider"></span></label></div>
                             <div class="dy-toggle-wrapper" style="margin-bottom:5px;"><span class="dy-toggle-label" style="color:#fd79a8">📥 启用自动回复</span><label class="dy-toggle"><input type="checkbox" id="ui-auto-reply-bg"><span class="dy-slider"></span></label></div>
                            <div class="dy-toggle-wrapper" style="margin-bottom:0;"><span class="dy-toggle-label" style="color:#74b9ff">📥 自动下载视频</span><label class="dy-toggle"><input type="checkbox" id="ui-auto-download"><span class="dy-slider"></span></label></div>
                        </div>
                        <div style="border:1px dashed #6c5ce7;padding:10px; border-radius:8px; margin-bottom:15px; background:rgba(108, 92, 231, 0.05);">
                            <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                                <span class="dy-toggle-label" style="color:#6c5ce7; font-weight:bold;">🚀 转发至 Motrix</span>
                                <label class="dy-toggle"><input type="checkbox" id="ui-motrix-enable"><span class="dy-slider"></span></label>
                            </div>
                            <div id="ui-motrix-config-box" style="display:none; margin-top:8px;">
                                <div class="dy-group" style="margin-bottom:5px;">
                                    <span class="dy-label">📡 RPC 地址 (默认端口16800)</span>
                                    <input class="dy-input" id="ui-motrix-url" placeholder="http://127.0.0.1:16800/jsonrpc">
                                </div>
                                <div class="dy-group" style="margin-bottom:0;">
                                    <span class="dy-label">🔑 RPC 授权密钥 (Token)</span>
                                    <input class="dy-input" id="ui-motrix-key" type="password" placeholder="对应 Motrix 设置中的授权密钥">
                                </div>
                            </div>
                        </div>
                        <div style="border:1px dashed #fd79a8; padding:10px; border-radius:8px; margin-bottom:15px; background:rgba(253, 121, 168, 0.05);">
                            <span class="dy-label" style="color:#fd79a8">💾 数据录制中心</span>
                            <div class="dy-toggle-wrapper" style="margin-bottom:8px; border-bottom:1px dashed rgba(253, 121, 168, 0.3); padding-bottom:5px;">
                                <span class="dy-toggle-label" style="font-weight:bold;">🔌 启用录制功能</span>
                                <label class="dy-toggle">
                                    <input type="checkbox" id="ui-recording-master">
                                    <span class="dy-slider"></span>
                                </label>
                            </div>
                            <div id="ui-recording-settings-box" style="display:none;">
                                <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                                     <span class="dy-toggle-label">👥 账号粉丝数据录制</span>
                                     <label class="dy-toggle">
                                        <input type="checkbox" id="ui-follower-record">
                                        <span class="dy-slider"></span>
                                     </label>
                                </div>
                                <div id="ui-follower-action-box" style="display:none; margin-bottom: 10px; padding-left: 10px; border-left: 2px solid #fd79a8;">
                                    <div class="dy-btn-group">
                                        <button class="dy-util-btn" id="ui-download-followers" disabled style="background:#b2bec3; color:white;">📥 下载粉丝数据</button>
                                    </div>
                                    <div style="font-size:12px; color:#636e72; margin-top:5px;">
                                        状态: <span id="follower-status">未录制</span> | 已记录: <span id="follower-count">0</span>
                                    </div>
                                </div>
                                <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                                    <span class="dy-toggle-label">🔍 搜索用户数据录制</span>
                                    <label class="dy-toggle">
                                        <input type="checkbox" id="ui-search-record">
                                        <span class="dy-slider"></span>
                                    </label>
                                </div>
                                <div id="ui-search-action-box" style="display:none; padding-left: 10px; border-left: 2px solid #a29bfe; margin-bottom: 10px;">
                                    <div class="dy-btn-group">
                                        <button class="dy-util-btn" id="ui-download-search" disabled style="background:#b2bec3; color:white;">📥 导出搜索用户数据</button>
                                    </div>
                                    <div style="font-size:12px; color:#636e72; margin-top:5px;">
                                        状态: <span id="search-status">未录制</span> | 已捕获: <span id="search-count">0</span>
                                    </div>
                                </div>
                                <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                                    <span class="dy-toggle-label">🎞️ 视频弹幕数据录制</span>
                                    <label class="dy-toggle">
                                        <input type="checkbox" id="ui-danmaku-record">
                                        <span class="dy-slider"></span>
                                    </label>
                                </div>
                                <div id="ui-danmaku-action-box" style="display:none; padding-left: 10px; border-left: 2px solid #e84393;">
                                    <div class="dy-btn-group">
                                        <button class="dy-util-btn" id="ui-download-danmaku" disabled style="background:#b2bec3; color:white;">📥 导出弹幕数据</button>
                                    </div>
                                    <div style="font-size:12px; color:#636e72; margin-top:5px;">
                                        状态: <span id="danmaku-status">未录制</span> | 已捕获: <span id="danmaku-count">0</span>
                                    </div>
                                </div>
                                <div class="dy-toggle-wrapper" style="margin-bottom:5px; margin-top: 10px; border-top: 1px dashed #ccc; padding-top: 5px;">
                                    <span class="dy-toggle-label">🎬 作者主页媒体录制 (自动下载)</span>
                                    <label class="dy-toggle">
                                        <input type="checkbox" id="ui-post-record">
                                        <span class="dy-slider"></span>
                                    </label>
                                </div>
                                <div id="ui-post-action-box" style="display:none; padding-left: 10px; border-left: 2px solid #00b894;">
                                    <div style="font-size:12px; color:#636e72; margin-top:5px;">
                                        说明: 开启后，访问用户主页或作品列表，脚本将自动抓取视频数据并执行下载 (Motrix/浏览器)。
                                    </div>
                                </div>
                                <div class="dy-toggle-wrapper" style="margin-bottom:5px; margin-top: 10px; border-top: 1px dashed #ccc; padding-top: 5px;">
                                    <span class="dy-toggle-label">🔴 直播间弹幕录制 (WebSocket)</span>
                                    <label class="dy-toggle">
                                        <input type="checkbox" id="ui-live-danmaku-record">
                                        <span class="dy-slider"></span>
                                    </label>
                                </div>
                                <div id="ui-live-danmaku-action-box" style="display:none; padding-left: 10px; border-left: 2px solid #e17055;">
                                    <div class="dy-btn-group" style="margin-bottom: 5px;">
                                        <button class="dy-util-btn" id="ui-download-live-danmaku" style="background:#e17055; color:white;">📥 导出并清空缓存</button>
                                        <button class="dy-util-btn" id="ui-copy-live-config" disabled style="background:#b2bec3; color:white; cursor:not-allowed;">📋 复制接口配置</button>
                                    </div>
                                    <div class="dy-btn-group" style="margin-bottom: 5px;">
                                        <button class="dy-util-btn" id="ui-copy-stream-url" disabled style="background:#b2bec3; color:white; cursor:not-allowed;">📋 复制直播流链接</button>
                                    </div>
                                    <div style="font-size:12px; color:#636e72; margin-top:5px;">
                                        状态: <span id="live-danmaku-status">监听中</span> | 当前缓存: <span id="live-danmaku-count">0</span>
                                    </div>
                                    <div style="font-size:10px; color:#b2bec3;">* 缓存上限1000条，超过自动顶掉旧消息<br>* 刷新网页数据不丢失，请手动点击导出</div>
                                </div>
                                <div class="dy-toggle-wrapper" style="margin-bottom:5px; margin-top: 10px; border-top: 1px dashed #ccc; padding-top: 5px;">
                                    <span class="dy-toggle-label" style="color:#00b894; font-weight:bold;">🤖 直播间自动回复</span>
                                    <label class="dy-toggle">
                                        <input type="checkbox" id="ui-live-reply-enable">
                                        <span class="dy-slider"></span>
                                    </label>
                                </div>
                                <div id="ui-live-reply-box" style="display:none; padding-left: 10px; border-left: 2px solid #00b894;">                                   
                                    <div class="dy-group" style="margin-bottom: 5px;">
                                        <span class="dy-label">⏱️ 发送频率 (条/分钟)</span>
                                        <input class="dy-input" type="number" id="ui-live-frequency" placeholder="10" min="1" max="120">
                                    </div>
                                    <div class="dy-group" style="margin-bottom: 5px;">
                                        <span class="dy-label">🛠️ 回复模式</span>
                                        <div style="display:flex; gap:15px; align-items:center; font-size:12px;">
                                            <label><input type="radio" name="live-reply-mode" value="fixed" id="ui-live-mode-fixed"> 🎲 固定词库</label>
                                            <label><input type="radio" name="live-reply-mode" value="ai" id="ui-live-mode-ai"> 🤖 AI 现场</label>
                                        </div>
                                    </div>
                                    <div id="ui-live-fixed-area">
                                        <span class="dy-label">📝 固定弹幕 (每行一条，随机)</span>
                                        <textarea class="dy-input" id="ui-live-fixed-text" style="height: 80px; resize: vertical;" placeholder="主播好棒&#10;666"></textarea>
                                    </div>
                                    <div id="ui-live-ai-area" style="display:none;">
                                        <span class="dy-label">🧠 AI 系统提示词 (自动读取最近弹幕)</span>
                                        <textarea class="dy-input" id="ui-live-ai-prompt" style="height: 80px; resize: vertical;" placeholder="你是一个观众..."></textarea>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div style="border:1px dashed #e17055; padding:10px; border-radius:8px; margin-bottom:15px; background:rgba(225, 112, 85, 0.05);">
                            <div class="dy-toggle-wrapper" style="margin-bottom:5px;">
                                <span class="dy-toggle-label" style="color:#e17055; font-weight:bold;">🎨 创作中心自动回复</span>
                                <label class="dy-toggle"><input type="checkbox" id="ui-creator-reply-enable"><span class="dy-slider"></span></label>
                            </div>
                            <div id="ui-creator-config-box" style="display:none; margin-top:8px; padding-top:8px; border-top:1px solid rgba(225, 112, 85, 0.2);">
                                <div class="dy-group" style="margin-bottom: 10px;">
                                    <span class="dy-label">🛠️ 回复模式</span>
                                    <div style="display:flex; gap:15px; align-items:center; font-size:12px;">
                                        <label><input type="radio" name="creator-mode" value="fixed" id="ui-creator-mode-fixed"> 🎲 固定词随机</label>
                                        <label><input type="radio" name="creator-mode" value="ai" id="ui-creator-mode-ai"> 🤖 AI 智能回复</label>
                                    </div>
                                </div>
                                <div id="ui-creator-fixed-area">
                                    <span class="dy-label">📝 固定回复词库 (每行一条，随机抽取)</span>
                                    <textarea class="dy-input" id="ui-creator-fixed-text" style="height: 80px; resize: vertical;" placeholder="感谢支持！&#10;谢谢关注~"></textarea>
                                </div>
                                <div id="ui-creator-ai-area" style="display:none;">
                                    <span class="dy-label">🧠 创作中心专用 AI 提示词</span>
                                    <textarea class="dy-input" id="ui-creator-ai-prompt" style="height: 80px; resize: vertical;" placeholder="你是一个视频作者..."></textarea>
                                </div>
                            </div>
                        </div>
                        <div class="dy-toggle-wrapper"><span class="dy-toggle-label">跳过已记录视频</span><label class="dy-toggle"><input type="checkbox" id="ui-skip-recorded"><span class="dy-slider"></span></label></div>
                        <div class="dy-toggle-wrapper"><span class="dy-toggle-label">自动展开</span><label class="dy-toggle"><input type="checkbox" id="ui-auto"><span class="dy-slider"></span></label></div>
                        <div class="dy-toggle-wrapper"><span class="dy-toggle-label">拦截唤起</span><label class="dy-toggle"><input type="checkbox" id="ui-block-app"><span class="dy-slider"></span></label></div>
                        <div class="dy-toggle-wrapper"><span class="dy-toggle-label">🌙 暗黑模式</span><label class="dy-toggle"><input type="checkbox" id="ui-dark-mode-toggle"><span class="dy-slider"></span></label></div>
                        <div class="dy-group dy-time-grid">
                            <div><span class="dy-label">⏳ 最小休眠(s)</span><input class="dy-input" type="number" id="ui-min-time"></div>
                            <div><span class="dy-label">⏳ 最大休眠(s)</span><input class="dy-input" type="number" id="ui-max-time"></div>
                            <div><span class="dy-label">🤖 AI超时(s)</span><input class="dy-input" type="number" id="ui-ai-timeout"></div>
                            <div><span class="dy-label">💬 评论间隔Min(s)</span><input class="dy-input" type="number" id="ui-comment-interval-min"></div>
                            <div><span class="dy-label">💬 评论间隔Max(s)</span><input class="dy-input" type="number" id="ui-comment-interval-max"></div>
                        </div>
                        <div class="dy-btn-group">
                            <button class="dy-util-btn" style="background:#fab1a0;" id="ui-copy-prompt" disabled>📋 复制分析</button>
                            <button class="dy-util-btn" style="background:#a29bfe;" id="ui-open-cover" disabled>🖼️ 打开封面</button>
                        </div>
                        <div class="dy-btn-group" style="margin-top: 5px;">
                             <button class="dy-util-btn" style="background:#74b9ff;" id="ui-download-video" disabled>📥 下载视频</button>
                             <button class="dy-util-btn" style="background:#00b894;" id="ui-manual-scrape" disabled>📥 抓取评论</button>
                        </div>
                        <div class="dy-btn-group" style="margin-top: 5px;">
                            <button class="dy-util-btn" style="background:#fd79a8;" id="ui-auto-reply" disabled>🤖 自动回复</button>
                        </div>
                        <div style="display: flex; gap: 5px; margin-top: 5px;">
                            <button class="dy-btn dy-btn-primary" style="flex:1.5;" id="ui-manual-scroll">👇 手动下滑 (Alt+X)</button>
                            <button class="dy-btn" style="flex:1; background:#00b894; color:white; padding: 10px;" id="ui-open-profile" disabled>👤 作者主页</button>
                        </div>
                        <button class="dy-btn dy-btn-danger" id="ui-clear-stats">🗑️ 清除所有统计数据</button>
                    </div>
                </div>
                <div class="dy-actions">
                    <button class="dy-btn dy-btn-secondary" id="ui-close">关闭</button>
                    <button class="dy-btn dy-btn-primary" id="ui-save">💾 保存配置</button>
                </div>
            `;
            panel.addEventListener('click', (e) => e.stopPropagation());
            document.body.appendChild(panel);
            document.getElementById('ui-filter-enable').addEventListener('change', function (e) {
                document.getElementById('ui-filter-box').style.display = e.target.checked ? 'block' : 'none';
            });
            document.getElementById('ui-post-record').addEventListener('change', function (e) {
                isPostRecording = e.target.checked;
                GM_setValue('dy_post_recording', isPostRecording);
                document.getElementById('ui-post-action-box').style.display = isPostRecording ? 'block' : 'none';
                if (isPostRecording) {
                    prettyLog("🎬", "开始录制", "请刷新或进入用户主页，视频将自动下载", STATE_COLORS.SCRAPE);
                } else {
                    prettyLog("⚫", "停止录制", "作品录制已停止", STATE_COLORS.INFO);
                }
            });
            const stopEvents = (e) => e.stopPropagation();
            panel.querySelectorAll('input, textarea').forEach(el => {
                ['keydown', 'keyup', 'keypress', 'paste', 'mousedown', 'mouseup', 'focus'].forEach(evt => {
                    el.addEventListener(evt, stopEvents);
                });
            });
            const toastContainer = document.createElement('div');
            toastContainer.id = 'dy-toast-container';
            document.body.appendChild(toastContainer);
            document.getElementById('ui-follower-record').addEventListener('change', function (e) {
                isFollowerRecording = e.target.checked;
                GM_setValue('dy_follower_recording', isFollowerRecording);
                document.getElementById('ui-follower-action-box').style.display = isFollowerRecording ? 'block' : 'none';
                if (isFollowerRecording) {
                    prettyLog("🔴", "开始录制", "粉丝数据录制已开启", STATE_COLORS.SCRAPE);
                } else {
                    prettyLog("⚫", "停止录制", "粉丝数据录制已停止", STATE_COLORS.INFO);
                }
                updateFollowerUI();
            });
            document.getElementById('ui-download-followers').addEventListener('click', downloadFollowerData);
            document.getElementById('ui-search-record').addEventListener('change', function (e) {
                isSearchRecording = e.target.checked;
                GM_setValue('dy_search_recording', isSearchRecording);
                document.getElementById('ui-search-action-box').style.display = isSearchRecording ? 'block' : 'none';
                if (isSearchRecording) {
                    prettyLog("🔍", "开始录制", "请进行搜索操作，数据将自动捕获", STATE_COLORS.SCRAPE);
                } else {
                    prettyLog("⚫", "停止录制", "搜索数据录制已停止", STATE_COLORS.INFO);
                }
                updateSearchUI();
            });
            document.getElementById('ui-download-search').addEventListener('click', downloadSearchData);
            document.getElementById('ui-danmaku-record').addEventListener('change', function (e) {
                isDanmakuRecording = e.target.checked;
                GM_setValue('dy_danmaku_recording', isDanmakuRecording);
                document.getElementById('ui-danmaku-action-box').style.display = isDanmakuRecording ? 'block' : 'none';
                if (isDanmakuRecording) {
                    prettyLog("🎞️", "开始录制", "请浏览视频，弹幕将自动捕获", STATE_COLORS.SCRAPE);
                } else {
                    prettyLog("⚫", "停止录制", "弹幕录制已停止", STATE_COLORS.INFO);
                }
                updateDanmakuUI();
            });
            document.getElementById('ui-download-danmaku').addEventListener('click', downloadDanmakuData);
            document.getElementById('ui-close').onclick = () => document.getElementById('dy-settings-panel').style.display = 'none';
            document.getElementById('ui-save').onclick = saveUI;
            document.getElementById('ui-manual-scroll').onclick = () => {
                triggerManualCountdown(3, "UI按钮点击");
            };
            document.getElementById('ui-copy-prompt').onclick = copyCurrentContext;
            document.getElementById('ui-open-cover').onclick = openCoverImage;
            document.getElementById('ui-download-video').onclick = downloadCurrentVideo;
            document.getElementById('ui-open-profile').onclick = openAuthorProfile;
            document.getElementById('ui-clear-stats').onclick = clearAllStats;
            document.getElementById('ui-manual-scrape').onclick = () => {
                if (currentLockId) fetchAllCommentsAndExport(currentLockId);
            };
            document.getElementById('ui-auto-reply').onclick = () => {
                if (currentLockId) autoReplyToAll(currentLockId);
            };
            document.getElementById('ui-like-rate').oninput = (e) => document.getElementById('ui-like-rate-val').innerText = e.target.value;
            document.getElementById('ui-comment-rate').oninput = (e) => document.getElementById('ui-comment-rate-val').innerText = e.target.value;
            document.getElementById('ui-danmaku-rate').oninput = (e) => document.getElementById('ui-danmaku-rate-val').innerText = e.target.value;
            document.getElementById('ui-motrix-enable').addEventListener('change', (e) => {
                document.getElementById('ui-motrix-config-box').style.display = e.target.checked ? 'block' : 'none';
            });
            const tabLocal = document.getElementById('tab-local');
            const tabOnline = document.getElementById('tab-online');
            const cfgLocal = document.getElementById('cfg-local');
            const cfgOnline = document.getElementById('cfg-online');
            tabLocal.onclick = () => {
                tabLocal.classList.add('active');
                tabOnline.classList.remove('active');
                cfgLocal.style.display = 'block';
                cfgOnline.style.display = 'none';
            };
            tabOnline.onclick = () => {
                tabOnline.classList.add('active');
                tabLocal.classList.remove('active');
                cfgLocal.style.display = 'none';
                cfgOnline.style.display = 'block';
            };

            const expandBtn = document.getElementById('ui-expand-btn');
            const advancedArea = document.getElementById('dy-advanced-settings');
            if (getSettings().panelExpanded) {
                advancedArea.style.display = 'block';
                expandBtn.innerText = '⬆️ 收起高级设置';
            } else {
                advancedArea.style.display = 'none';
                expandBtn.innerText = '⬇️ 展开高级设置';
            }
            expandBtn.onclick = () => {
                const isHidden = advancedArea.style.display === 'none';
                advancedArea.style.display = isHidden ? 'block' : 'none';
                expandBtn.innerText = isHidden ? '⬆️ 收起高级设置' : '⬇️ 展开高级设置';
                repositionPanel(document.getElementById('dy-helper-btn'), panel);
            };
            document.getElementById('ui-dark-mode-toggle').addEventListener('change', (e) => {
                const p = document.getElementById('dy-settings-panel');
                if (e.target.checked) p.classList.add('dy-dark-mode'); else p.classList.remove('dy-dark-mode');
            });
            document.getElementById('ui-call-ai').addEventListener('change', (e) => {
                document.getElementById('ui-ai-settings-box').style.display = e.target.checked ? 'block' : 'none';
            });
            const danmakuEnable = document.getElementById('ui-danmaku-enable');
            const danmakuBox = document.getElementById('ui-danmaku-config-box');
            const danmakuFixed = document.getElementById('ui-danmaku-fixed');
            const danmakuInput = document.getElementById('ui-danmaku-input-area');
            const danmakuAiPrompt = document.getElementById('ui-danmaku-ai-prompt-area');
            danmakuEnable.addEventListener('change', (e) => {
                danmakuBox.style.display = e.target.checked ? 'block' : 'none';
            });
            danmakuFixed.addEventListener('change', (e) => {
                danmakuInput.style.display = e.target.checked ? 'block' : 'none';
                danmakuAiPrompt.style.display = e.target.checked ? 'none' : 'block';
            });
            document.getElementById('ui-like-enable').addEventListener('change', (e) => {
                document.getElementById('ui-like-settings-box').style.display = e.target.checked ? 'block' : 'none';
            });
            const creatorEnable = document.getElementById('ui-creator-reply-enable');
            const creatorBox = document.getElementById('ui-creator-config-box');
            const creatorRadioFixed = document.getElementById('ui-creator-mode-fixed');
            const creatorRadioAi = document.getElementById('ui-creator-mode-ai');
            const creatorFixedArea = document.getElementById('ui-creator-fixed-area');
            const creatorAiArea = document.getElementById('ui-creator-ai-area');
            creatorEnable.addEventListener('change', (e) => {
                creatorBox.style.display = e.target.checked ? 'block' : 'none';
            });
            const toggleCreatorMode = () => {
                if (creatorRadioFixed.checked) {
                    creatorFixedArea.style.display = 'block';
                    creatorAiArea.style.display = 'none';
                } else {
                    creatorFixedArea.style.display = 'none';
                    creatorAiArea.style.display = 'block';
                }
            };
            creatorRadioFixed.addEventListener('change', toggleCreatorMode);
            creatorRadioAi.addEventListener('change', toggleCreatorMode);
            document.getElementById('ui-live-danmaku-record').addEventListener('change', function (e) {
                isLiveDanmakuRecording = e.target.checked;
                GM_setValue('dy_live_danmaku_recording', isLiveDanmakuRecording);
                document.getElementById('ui-live-danmaku-action-box').style.display = isLiveDanmakuRecording ? 'block' : 'none';
                if (isLiveDanmakuRecording) {
                    prettyLog("🔴", "直播录制", "WebSocket 监听已就绪", STATE_COLORS.SCRAPE);
                    updateBallColor('SCRAPE');
                } else {
                    prettyLog("⚫", "直播录制", "已停止", STATE_COLORS.INFO);
                    updateBallColor('IDLE');
                }
            });
            document.getElementById('ui-download-live-danmaku').addEventListener('click', function () {
                exportLiveDanmakuData();
            });
            document.getElementById('ui-copy-live-config').addEventListener('click', function () {
                copyLiveStreamConfig();
            });
            const liveReplyEnable = document.getElementById('ui-live-reply-enable');
            const liveReplyBox = document.getElementById('ui-live-reply-box');
            const liveModeFixed = document.getElementById('ui-live-mode-fixed');
            const liveModeAi = document.getElementById('ui-live-mode-ai');
            const liveFixedArea = document.getElementById('ui-live-fixed-area');
            const liveAiArea = document.getElementById('ui-live-ai-area');
            liveReplyEnable.addEventListener('change', function (e) {
                liveReplyBox.style.display = e.target.checked ? 'block' : 'none';
                GM_setValue('dy_live_reply_enabled', e.target.checked);
                GM_setValue('dy_live_frequency', document.getElementById('ui-live-frequency').value);
                GM_setValue('dy_live_fixed_text', document.getElementById('ui-live-fixed-text').value);
                GM_setValue('dy_live_ai_prompt', document.getElementById('ui-live-ai-prompt').value);
                GM_setValue('dy_live_reply_mode', document.getElementById('ui-live-mode-ai').checked ? 'ai' : 'fixed');
                if (e.target.checked) {
                    startLiveReplyLoop();
                    prettyLog("🤖", "直播自动回复", "已开启运行", STATE_COLORS.SUCCESS);
                } else {
                    stopLiveReplyLoop();
                    prettyLog("⚫", "直播自动回复", "已停止", STATE_COLORS.INFO);
                }
            });
            const toggleLiveMode = () => {
                if (liveModeFixed.checked) {
                    liveFixedArea.style.display = 'block';
                    liveAiArea.style.display = 'none';
                } else {
                    liveFixedArea.style.display = 'none';
                    liveAiArea.style.display = 'block';
                }
            };
            liveModeFixed.addEventListener('change', toggleLiveMode);
            liveModeAi.addEventListener('change', toggleLiveMode);
            if (GM_getValue('dy_live_reply_enabled', false)) {
                setTimeout(() => {
                    if (location.hostname === 'live.douyin.com') {
                        startLiveReplyLoop();
                        console.log("✅ [自动启动] 检测到直播回复开关已开启，服务自动运行中...");
                    }
                }, 2000);
            }

            realWin.updateLiveUIState = function() {
                const configBtn = document.getElementById('ui-copy-live-config');
                const streamBtn = document.getElementById('ui-copy-stream-url');

                // 检查是否在直播域名且配置齐全 (URL, Headers, 主播名)
                const isConfigReady = location.hostname === 'live.douyin.com' &&
                                      liveConfigData.url &&
                                      liveConfigData.headers &&
                                      liveConfigData.name;

                if (configBtn) {
                    if (isConfigReady) {
                        configBtn.disabled = false;
                        configBtn.style.background = '#6c5ce7';
                        configBtn.style.cursor = 'pointer';
                        configBtn.innerText = '📋 复制接口配置';
                    } else {
                        configBtn.disabled = true;
                        configBtn.style.background = '#b2bec3';
                        configBtn.style.cursor = 'not-allowed';
                        configBtn.innerText = '⏳ 等待数据捕获...';
                    }
                }

                // 检查流地址是否获取
                if (streamBtn) {
                    if (location.hostname === 'live.douyin.com' && liveStreamUrl) {
                        streamBtn.disabled = false;
                        streamBtn.style.background = '#00cec9'; // 青色
                        streamBtn.style.cursor = 'pointer';
                        streamBtn.innerText = '📋 复制直播流链接';
                    } else {
                        streamBtn.disabled = true;
                        streamBtn.style.background = '#b2bec3';
                        streamBtn.style.cursor = 'not-allowed';
                        streamBtn.innerText = '⏳ 等待解析流...';
                    }
                }
            };

            // [新增] 复制流地址事件
            document.getElementById('ui-copy-stream-url').addEventListener('click', function() {
                if (!liveStreamUrl) return;
                GM_setClipboard(liveStreamUrl);
                prettyLog("✅", "复制成功", "最高画质 FLV 地址已复制", STATE_COLORS.SUCCESS);
                const btn = this;
                const oldText = btn.innerText;
                btn.innerText = "✅ 已复制";
                setTimeout(() => btn.innerText = oldText, 2000);
            });

            // [修改] 复制配置事件 (增加点击时的校验气泡)
            document.getElementById('ui-copy-live-config').addEventListener('click', function() {
                const isConfigReady = location.hostname === 'live.douyin.com' &&
                                      liveConfigData.url &&
                                      liveConfigData.headers &&
                                      liveConfigData.name;

                if (!isConfigReady) {
                    prettyLog("⚠️", "数据不全", "请等待 WebSocket 连接或刷新网页", STATE_COLORS.ERROR);
                    return;
                }
                copyLiveStreamConfig();
            });

            // 定时检查状态 (防止Hook异步导致UI未刷新)
            setInterval(() => {
                if(isUiReady && location.hostname === 'live.douyin.com') {
                    if(realWin.updateLiveUIState) realWin.updateLiveUIState();
                }
            }, 2000);


            isUiReady = true;
            prettyLog("✨", "启动", "V7.0.0 直播间发弹幕", STATE_COLORS.SUCCESS);
        }
    }

    function syncUI() {
        const s = getSettings();
        const setC = (id, v) => document.getElementById(id).checked = v;
        const setV = (id, v) => document.getElementById(id).value = v;
        setC('ui-enable', s.enabled);
        setC('ui-auto', s.autoOpen);
        setC('ui-block-app', s.blockApp);
        setC('ui-call-ai', s.callAI);
        document.getElementById('ui-ai-settings-box').style.display = s.callAI ? 'block' : 'none';
        setC('ui-dark-mode-toggle', s.darkMode);
        setC('ui-like-enable', s.likeEnabled);
        setC('ui-auto-download', s.autoDownload);
        setC('ui-auto-profile', s.autoProfile);
        setC('ui-skip-recorded', s.skipRecorded);
        setC('ui-scrape-comments', s.scrapeComments);
        setC('ui-scrape-sub-comments', s.scrapeSubComments);
        setC('ui-auto-reply-bg', s.autoReplyBg);
        setV('ui-like-rate', s.likeRate);
        document.getElementById('ui-like-rate-val').innerText = s.likeRate;
        setV('ui-comment-rate', s.commentRate);
        document.getElementById('ui-comment-rate-val').innerText = s.commentRate;
        setC('ui-filter-enable', s.filterEnabled);
        setV('ui-filter-keywords', s.filterKeywords);
        setV('ui-prompt', s.promptPrefix);
        setV('ui-min-time', s.minTime / 1000);
        setV('ui-max-time', s.maxTime / 1000);
        setV('ui-ai-timeout', s.aiTimeout / 1000);
        setV('ui-comment-interval-min', s.commentIntervalMin / 1000);
        setV('ui-comment-interval-max', s.commentIntervalMax / 1000);
        setV('ui-local-api', s.localUrl);
        setV('ui-local-model', s.localModel);
        setV('ui-online-api', s.onlineUrl);
        setV('ui-online-model', s.onlineModel);
        setV('ui-online-key', s.onlineKey);
        setC('ui-motrix-enable', s.motrixEnabled);
        setV('ui-motrix-url', s.motrixUrl);
        setV('ui-motrix-key', s.motrixKey);
        setC('ui-online-stream', s.onlineStream);
        document.getElementById('ui-motrix-config-box').style.display = s.motrixEnabled ? 'block' : 'none';
        const tabLocal = document.getElementById('tab-local');
        const tabOnline = document.getElementById('tab-online');
        if (s.aiSource === 'online') tabOnline.click(); else tabLocal.click();
        const panel = document.getElementById('dy-settings-panel');
        if (s.darkMode) panel.classList.add('dy-dark-mode'); else panel.classList.remove('dy-dark-mode');
        document.getElementById('stat-val-analyzed').innerText = STATS.analyzed;
        document.getElementById('stat-val-commented').innerText = STATS.commented;
        document.getElementById('stat-val-liked').innerText = STATS.liked;
        document.getElementById('stat-val-collected').innerText = STATS.collected;
        document.getElementById('stat-val-ads_skipped').innerText = STATS.ads_skipped;
        document.getElementById('stat-val-filtered').innerText = STATS.filtered;
        setC('ui-recording-master', s.recordingMaster);
        document.getElementById('ui-recording-settings-box').style.display = s.recordingMaster ? 'block' : 'none';
        document.getElementById('ui-recording-master').addEventListener('change', function (e) {
            const isMasterOn = e.target.checked;
            GM_setValue('dy_recordingMaster', isMasterOn);
            document.getElementById('ui-recording-settings-box').style.display = isMasterOn ? 'block' : 'none';
        });
        document.getElementById('ui-like-settings-box').style.display = s.likeEnabled ? 'block' : 'none';
        document.getElementById('ui-follower-record').checked = s.followerRecording;
        document.getElementById('ui-follower-action-box').style.display = s.followerRecording ? 'block' : 'none';
        const isSearchRec = GM_getValue('dy_search_recording', false);
        document.getElementById('ui-search-record').checked = isSearchRec;
        document.getElementById('ui-search-action-box').style.display = isSearchRec ? 'block' : 'none';
        const isDanmakuRec = GM_getValue('dy_danmaku_recording', false);
        document.getElementById('ui-danmaku-record').checked = isDanmakuRec;
        document.getElementById('ui-danmaku-action-box').style.display = isDanmakuRec ? 'block' : 'none';
        setC('ui-danmaku-enable', s.danmakuEnabled);
        setC('ui-danmaku-fixed', s.danmakuFixed);
        setV('ui-danmaku-text', s.danmakuText);
        setV('ui-danmaku-rate', s.danmakuRate);
        document.getElementById('ui-danmaku-rate-val').innerText = s.danmakuRate;
        setV('ui-danmaku-prompt', s.danmakuPrompt);
        document.getElementById('ui-danmaku-config-box').style.display = s.danmakuEnabled ? 'block' : 'none';
        document.getElementById('ui-danmaku-input-area').style.display = s.danmakuFixed ? 'block' : 'none';
        document.getElementById('ui-danmaku-ai-prompt-area').style.display = s.danmakuFixed ? 'none' : 'block';
        const filterEnabled = s.filterEnabled;
        document.getElementById('ui-filter-box').style.display = filterEnabled ? 'block' : 'none';
        const isPostRec = GM_getValue('dy_post_recording', false);
        document.getElementById('ui-post-record').checked = isPostRec;
        document.getElementById('ui-post-action-box').style.display = isPostRec ? 'block' : 'none';
        document.getElementById('ui-creator-reply-enable').checked = s.creatorReplyEnabled;
        document.getElementById('ui-creator-config-box').style.display = s.creatorReplyEnabled ? 'block' : 'none';
        if (s.creatorReplyMode === 'ai') {
            document.getElementById('ui-creator-mode-ai').checked = true;
        } else {
            document.getElementById('ui-creator-mode-fixed').checked = true;
        }
        const fixedArea = document.getElementById('ui-creator-fixed-area');
        const aiArea = document.getElementById('ui-creator-ai-area');
        fixedArea.style.display = (s.creatorReplyMode === 'fixed') ? 'block' : 'none';
        aiArea.style.display = (s.creatorReplyMode === 'ai') ? 'block' : 'none';
        document.getElementById('ui-creator-fixed-text').value = s.creatorFixedText;
        document.getElementById('ui-creator-ai-prompt').value = s.creatorAiPrompt;
        const isLiveRec = GM_getValue('dy_live_danmaku_recording', false);
        document.getElementById('ui-live-danmaku-record').checked = isLiveRec;
        document.getElementById('ui-live-danmaku-action-box').style.display = isLiveRec ? 'block' : 'none';
        if (currentLiveData && currentLiveData.results) {
            const countEl = document.getElementById('live-danmaku-count');
            if (countEl) countEl.innerText = currentLiveData.results.length;
        }
        const isLiveReply = GM_getValue('dy_live_reply_enabled', false);
        document.getElementById('ui-live-reply-enable').checked = isLiveReply;
        document.getElementById('ui-live-reply-box').style.display = isLiveReply ? 'block' : 'none';
        document.getElementById('ui-live-frequency').value = s.liveFrequency;
        document.getElementById('ui-live-fixed-text').value = s.liveFixedText;
        document.getElementById('ui-live-ai-prompt').value = s.liveAiPrompt;
        if (s.liveReplyMode === 'ai') {
            document.getElementById('ui-live-mode-ai').checked = true;
            document.getElementById('ui-live-ai-area').style.display = 'block';
            document.getElementById('ui-live-fixed-area').style.display = 'none';
        } else {
            document.getElementById('ui-live-mode-fixed').checked = true;
            document.getElementById('ui-live-ai-area').style.display = 'none';
            document.getElementById('ui-live-fixed-area').style.display = 'block';
        }
        updateFollowerUI();
        updateSearchUI();
        updateDanmakuUI();
    }

    function saveUI() {
        let minS = parseInt(document.getElementById('ui-min-time').value) || 10;
        let maxS = parseInt(document.getElementById('ui-max-time').value) || 60;
        if (minS < 1) minS = 1;
        if (maxS < minS) maxS = minS + 5;
        let aiTimeoutS = parseInt(document.getElementById('ui-ai-timeout').value) || 30;
        if (aiTimeoutS < 5) aiTimeoutS = 5;
        let commentMinS = parseInt(document.getElementById('ui-comment-interval-min').value) || 5;
        let commentMaxS = parseInt(document.getElementById('ui-comment-interval-max').value) || 10;
        if (commentMinS < 1) commentMinS = 1;
        if (commentMaxS < commentMinS) commentMaxS = commentMinS + 1;
        let promptVal = document.getElementById('ui-prompt').value;
        if (!promptVal || promptVal.trim() === '') promptVal = CONFIG.defaults.promptPrefix;
        const isExpanded = document.getElementById('dy-advanced-settings').style.display !== 'none';
        const getC = (id) => document.getElementById(id).checked;
        const getV = (id) => document.getElementById(id).value;
        const isOnline = document.getElementById('tab-online').classList.contains('active');
        GM_setValue('dy_enabled', getC('ui-enable'));
        GM_setValue('dy_autoOpen', getC('ui-auto'));
        GM_setValue('dy_blockApp', getC('ui-block-app'));
        GM_setValue('dy_callAI', getC('ui-call-ai'));
        GM_setValue('dy_darkMode', getC('ui-dark-mode-toggle'));
        GM_setValue('dy_panelExpanded', isExpanded);
        GM_setValue('dy_likeEnabled', getC('ui-like-enable'));
        GM_setValue('dy_likeRate', getV('ui-like-rate'));
        GM_setValue('dy_commentRate', getV('ui-comment-rate'));
        GM_setValue('dy_autoDownload', getC('ui-auto-download'));
        GM_setValue('dy_autoProfile', getC('ui-auto-profile'));
        GM_setValue('dy_skipRecorded', getC('ui-skip-recorded'));
        GM_setValue('dy_scrapeComments', getC('ui-scrape-comments'));
        GM_setValue('dy_scrapeSubComments', getC('ui-scrape-sub-comments'));
        GM_setValue('dy_autoReplyBg', getC('ui-auto-reply-bg'));
        GM_setValue('dy_filterEnabled', getC('ui-filter-enable'));
        GM_setValue('dy_filterKeywords', getV('ui-filter-keywords'));
        GM_setValue('dy_prompt', promptVal);
        GM_setValue('dy_minTime', minS * 1000);
        GM_setValue('dy_maxTime', maxS * 1000);
        GM_setValue('dy_aiTimeout', aiTimeoutS * 1000);
        GM_setValue('dy_commentIntervalMin', commentMinS * 1000);
        GM_setValue('dy_commentIntervalMax', commentMaxS * 1000);
        GM_setValue('dy_localUrl', getV('ui-local-api'));
        GM_setValue('dy_localModel', getV('ui-local-model'));
        GM_setValue('dy_onlineUrl', getV('ui-online-api'));
        GM_setValue('dy_onlineModel', getV('ui-online-model'));
        GM_setValue('dy_onlineKey', getV('ui-online-key'));
        GM_setValue('dy_onlineStream', getC('ui-online-stream'));
        GM_setValue('dy_aiSource', isOnline ? 'online' : 'local');
        GM_setValue('dy_motrixEnabled', getC('ui-motrix-enable'));
        let mUrl = getV('ui-motrix-url');
        if (!mUrl) mUrl = "http://127.0.0.1:16800/jsonrpc";
        GM_setValue('dy_motrixUrl', mUrl);
        GM_setValue('dy_motrixKey', getV('ui-motrix-key'));
        GM_setValue('dy_follower_recording', document.getElementById('ui-follower-record').checked);
        GM_setValue('dy_search_recording', document.getElementById('ui-search-record').checked);
        GM_setValue('dy_recordingMaster', getC('ui-recording-master'));
        GM_setValue('dy_danmaku_recording', document.getElementById('ui-danmaku-record').checked);
        GM_setValue('dy_danmakuEnabled', getC('ui-danmaku-enable'));
        GM_setValue('dy_danmakuFixed', getC('ui-danmaku-fixed'));
        GM_setValue('dy_danmakuText', getV('ui-danmaku-text'));
        GM_setValue('dy_danmakuRate', getV('ui-danmaku-rate'));
        GM_setValue('dy_danmakuPrompt', getV('ui-danmaku-prompt'));
        GM_setValue('dy_post_recording', document.getElementById('ui-post-record').checked);
        GM_setValue('dy_live_reply_enabled', document.getElementById('ui-live-reply-enable').checked);
        GM_setValue('dy_live_frequency', document.getElementById('ui-live-frequency').value);
        GM_setValue('dy_live_fixed_text', document.getElementById('ui-live-fixed-text').value);
        GM_setValue('dy_live_ai_prompt', document.getElementById('ui-live-ai-prompt').value);
        GM_setValue('dy_live_reply_mode', document.getElementById('ui-live-mode-ai').checked ? 'ai' : 'fixed');
        document.getElementById('dy-settings-panel').style.display = 'none';
        GM_setValue('dy_creator_reply_enabled', document.getElementById('ui-creator-reply-enable').checked);
        const mode = document.getElementById('ui-creator-mode-ai').checked ? 'ai' : 'fixed';
        GM_setValue('dy_creator_reply_mode', mode);
        GM_setValue('dy_creator_fixed_text', document.getElementById('ui-creator-fixed-text').value);
        GM_setValue('dy_creator_ai_prompt', document.getElementById('ui-creator-ai-prompt').value);
        GM_setValue('dy_live_danmaku_recording', document.getElementById('ui-live-danmaku-record').checked);
        GM_setValue('dy_live_danmaku_threshold', document.getElementById('ui-live-danmaku-threshold').value);
        prettyLog("💾", "配置已保存", `模式: ${isOnline ? '在线API' : '本地模型'}`, "rgb(0, 206, 201)");
    }

    function showToast(t, s, m, c) {
        const container = document.getElementById('dy-toast-container');
        if (container) {
            const d = document.createElement('div');
            d.className = 'dy-toast-msg';
            if (getSettings().darkMode) d.classList.add('dy-dark-mode');
            d.style.borderColor = c;
            d.innerHTML = `<b>${t} ${s}</b><br><span style="font-size:12px; color:#636e72">${m}</span>`;
            container.appendChild(d);
            setTimeout(() => {
                d.style.opacity = '0';
                d.style.transform = 'translateX(100%)';
                setTimeout(() => d.remove(), 300);
            }, 6000);
        }
    }

    createUI();
})();

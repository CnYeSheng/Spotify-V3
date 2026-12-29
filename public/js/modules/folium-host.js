/**
 * folium-host.js — Folium 模組宿主 runtime（UMD：瀏覽器 global + Node require）
 *
 * 目的：直接執行 Folium 社區模組本體（mod.json + client.mjs），而不是
 * 原創近似重寫。模組檔原封不動放在 public/folium-mods/<mod-id>/，
 * 本檔是宿主層：動態 import 模組、提供與 Folia 相容的 `folium` 物件
 * 與 FoliumStageContext、生命週期 mount/update/unmount、rAF 管理、
 * 錯誤隔離。相容 shim 全部在這裡，永不修改模組檔。
 *
 * 模組格式（folia-major mods/README.md 規範，Folium 1.7 契約）：
 *  - mod.json: { folium:1, id, name, version, author?, description?,
 *    main?, client?, preview?, depends?, permissions?, embedOrigins?,
 *    experimental?, folia? }。純渲染端模組只有 client（.mjs/.js）。
 *  - client.mjs: `export default function activate(folium) {...}`，
 *    可回傳 disposer 或其 promise。透過
 *    folium.registries.visualizers.register({ id, label, order?,
 *    mount(container, ctx) => dispose?, settings?, settingsPanel?,
 *    hostLayers? }) 註冊歌詞動畫。原生 DOM（非 React），只能相對
 *    import 模組目錄內的 .mjs/.js（第三方庫自帶 vendor/），不能
 *    import 裸模組名、拿不到宿主打包的庫。
 *  - mount 容器由宿主建立（Folia 放在 ShadowRoot，CSS 變數
 *    --folium-bg/-primary/-secondary/-accent/-font 傳主題色）；
 *    只在歌詞資料/歌曲/staticMode 變化時重掛載，換行不重掛載。
 *  - 更新方式：ctx.onLyricTime(cb)（歌詞時鐘，秒）、ctx.onFrame(cb)
 *    （宿主共用 rAF，timestamp 毫秒）、ctx.onChange(cb)（行號/暫停/
 *    主題/封面/顯示/設定/表面/時長變化）、ctx.every(ms,cb)、
 *    ctx.onResize(cb)、ctx.onDispose(fn)；getter 隨時可讀。
 *    模組也可自開 rAF/定時器（dispose 時自行清理）。
 *
 * 本宿主與 Folia 的差異（相容性限制，詳見 docs/folium-host.md）：
 *  - 只實作 visualizers 註冊表的掛載；其他註冊表（backgrounds/
 *    stageLayers/commands/homeTabs 等）接受 register 但不渲染。
 *  - 無 main 入口（Node）：rpc.call 一律拒絕；net.fetch 走瀏覽器
 *    fetch（受 CORS），非主進程代發。
 *  - ctx.audio 為合成訊號：Spotify SDK 不提供 PCM，宿主以逐字/逐行
 *    onset 脈衝＋律動合成頻段（getSpectrum 回 null）。靜音/暫停讀 0。
 *  - omni/equalizer/account 為 stub；settingsPanel 不渲染（設定值
 *    用 schema 預設＋本機儲存覆寫）；styles 註冊不注入。
 *  - 模組是可信程式碼、非沙箱（與 Folia 相同）：只 vendor 已授權
 *    確認的模組，見 MOD_CATALOG 與 NOTICE。
 */
(function (global, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.FoliumHost = api;
  }
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : null, function () {
  'use strict';

  // 已授權確認、接通宿主的代表模組（波1）。styleId 沿用既有樣式 id：
  // 全螢幕舞台由模組本體渲染，嵌入列表維持既有列表行為。
  // 模組檔 vendor 到 public/folium-mods/<modId>/（mod.json+client.mjs
  // +其相對 import 的檔案+LICENSE，原封不動）；尚未 vendor 時載入
  // 失敗以 kind='not-vendored' 回報，呼叫端退回既有原生舞台。
  var MOD_CATALOG = [
    {"styleId": "backdrop", "modId": "huanjing", "name": "换景 Scene Shift", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/huanjing", "sourcePath": "", "sourceCommit": "0c0b4caebde42b55dca6c67af8e3bd2341f6c742", "compoundPath": "mods/community/huanjing", "version": "1.0.0"},
    {"styleId": "teleprompter", "modId": "visualizer-prompt", "name": "提示词", "license": "MIT", "author": "baixiao", "source": "https://github.com/baixiao0919/folia-visualizer-mods", "sourcePath": "visualizer-prompt", "sourceCommit": "c9715a639331b984b03aa1636ddd92cade4d29bc", "compoundPath": "mods/community/visualizer-prompt", "version": "1.0.12"},
    {"styleId": "kinetic-lab", "modId": "visualizer-motionlab", "name": "动字实验台", "license": "MIT", "author": "baixiao", "source": "https://github.com/baixiao0919/folia-motionlab", "sourcePath": "", "sourceCommit": "ddcc3e26757a43bc7560adc031843ec7f207ce5d", "compoundPath": "mods/community/visualizer-motionlab", "version": "1.0.2"},
    {"styleId": "huayu", "modId": "huayu", "name": "话语 Huayu", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/zilux2-folia", "sourcePath": "mods/huayu", "sourceCommit": "1e4e8d84a0eb7acb4b99fb6afc7a11b033f98561", "compoundPath": "mods/community/huayu", "version": "1.3.19"},
    {"styleId": "vinyl", "modId": "vinyl-disc", "name": "黑胶唱片", "license": "MIT", "author": "pomepii", "source": "https://github.com/Zhangyx0824/folia-mod-vinyl-disc", "sourcePath": "vinyl-disc", "sourceCommit": "8c8a3acc4ee5d21b84bc646e60ec48f59c40922c", "compoundPath": "mods/community/vinyl-disc", "version": "1.8.0"},
    {"styleId": "stargazing", "modId": "zhaixing", "name": "摘星 Stargazing", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/zilux2-folia", "sourcePath": "mods/zhaixing", "sourceCommit": "620c85311cf81433c94943fbd8e9e07a787f2c89", "compoundPath": "mods/community/zhaixing", "version": "1.0.0"},
    {"styleId": "wave-glow", "modId": "wave-light", "name": "动感波光", "license": "MIT", "author": "pomepii", "source": "https://github.com/Zhangyx0824/folia-mod-wave-light", "sourcePath": "wave-light", "sourceCommit": "eb950c3530694533ff63acfc9d17565d2a11a858", "compoundPath": "mods/community/wave-light", "version": "1.6.0"},
    {"styleId": "letterpress", "modId": "letterpress", "name": "活字印刷", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/letterpress", "sourcePath": "", "sourceCommit": "5c82c5807a2f474a582b54b6d3c3c6a8bb43dfee", "compoundPath": "mods/community/letterpress", "version": "1.1.9"},
    {"styleId": "word-tide", "modId": "zichao", "name": "字潮 Word Tide", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/zichao", "sourcePath": "", "sourceCommit": "43403d6eaacfa5028a65f19edfe4948084475c80", "compoundPath": "mods/community/zichao", "version": "1.5.1"},
    {"styleId": "text-flash", "modId": "wenflash", "name": "文闪", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/wenflash", "sourcePath": "", "sourceCommit": "b42aa76b7c37fa1d211f50896d048b26cac69907", "compoundPath": "mods/community/wenflash", "version": "2.0.3"},
    {"styleId": "star-tide", "modId": "stardrift", "name": "星潮·银河 Stardrift", "license": "MIT", "author": "w0w1w2", "source": "https://github.com/w0w1w2/stardrift", "sourcePath": "", "sourceCommit": "c931c6ec94dadcca8265ef0d816de884bf57c8f6", "compoundPath": "mods/community/stardrift", "version": "1.39.0"},
    {"styleId": "moon-steps", "modId": "moonfall", "name": "月落星阶 Moonfall", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/zilux2-folia", "sourcePath": "mods/moonfall", "sourceCommit": "ec8786067831f301dd41dd58c957bec68ea3ce3f", "compoundPath": "mods/community/moonfall", "version": "1.4.0"},
    {"styleId": "glitter-flow", "modId": "sandglint", "name": "流麻闪粉 Sandglint", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/zilux2-folia", "sourcePath": "mods/sandglint", "sourceCommit": "1e4e8d84a0eb7acb4b99fb6afc7a11b033f98561", "compoundPath": "mods/community/sandglint", "version": "1.4.1"},
    {"styleId": "candy-flight", "modId": "candy-flight", "name": "糖果飞行", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/candy-flight", "sourcePath": "", "sourceCommit": "768fad7e905abe8a19820dae6ab3f17bd9da1406", "compoundPath": "mods/community/candy-flight", "version": "1.3.1"},
    {"styleId": "glitch-channel", "modId": "signal-channel", "name": "失真频道 Signal", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/zilux2-folia", "sourcePath": "mods/signal-channel", "sourceCommit": "620c85311cf81433c94943fbd8e9e07a787f2c89", "compoundPath": "mods/community/signal-channel", "version": "1.0.0"},
    {"styleId": "pixel-journey", "modId": "pixel-journey", "name": "像素旅途 Pixel Journey", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/zilux2-folia", "sourcePath": "mods/pixel-journey", "sourceCommit": "620c85311cf81433c94943fbd8e9e07a787f2c89", "compoundPath": "mods/community/pixel-journey", "version": "1.0.0"},
    {"styleId": "clean-screen", "modId": "blank", "name": "空白 Blank", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/blank", "sourcePath": "", "sourceCommit": "c735ec2321ec838265ff117cfecf06b5c98e87d9", "compoundPath": "mods/community/blank", "version": "1.0.3"},
    {"styleId": "code-rain", "modId": "lizi-027-code-rain", "name": "LIZI 027 代码雨", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-027-code-rain", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-027-code-rain", "version": "1.0.0"},
    {"styleId": "quiet-snow", "modId": "lizi-008-snow", "name": "LIZI 008 静雪", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-008-snow", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-008-snow", "version": "1.0.0"},
    {"styleId": "embers", "modId": "lizi-010-embers", "name": "LIZI 010 余烬", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-010-embers", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-010-embers", "version": "1.0.2"},
    {"styleId": "interstellar", "modId": "lizi-002-starfield", "name": "LIZI 002 星际歌词", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-002-starfield", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-002-starfield", "version": "1.0.1"},
    {"styleId": "particle-lyrics", "modId": "lizi-001-particles", "name": "LIZI 001 粒子歌词", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-001-particles", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-001-particles", "version": "1.0.1"},
    {"styleId": "spring-verse", "modId": "lizi-663-spring-verse", "name": "LIZI 663 弹簧诗行", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-663-spring-verse", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-663-spring-verse", "version": "1.0.0"},
    {"styleId": "hz52", "modId": "visualizer52hz", "name": "52Hz", "license": "AGPL-3.0", "author": "Folia Mod Samples", "source": "https://github.com/chthollyphile/folia-major", "sourcePath": "mods/visualizer52hz", "sourceCommit": "770fe5c925249bd1ae43b91cf067cfd819c777ed", "compoundPath": "mods/official/visualizer52hz", "version": "1.0.1"},
    {"styleId": "aurora", "modId": "sample-aurora-visualizer", "name": "虹光歌词动画（样例）", "license": "AGPL-3.0", "author": "Folia Mod Samples", "source": "https://github.com/chthollyphile/folia-major", "sourcePath": "mods/sample-aurora-visualizer", "sourceCommit": "770fe5c925249bd1ae43b91cf067cfd819c777ed", "compoundPath": "mods/official/sample-aurora-visualizer", "version": "1.0.1"},
    {"styleId": "huajian", "modId": "huajian", "name": "花笺", "license": "MIT", "author": "wittyfunn", "source": "https://github.com/wittyfunn/folia-huajian", "sourcePath": "huajian", "sourceCommit": "4ccd5ef79f99e6f1c363c2cc2e183f52b70f7aa1", "compoundPath": "mods/community/huajian", "version": "2.0.2"},
    {"styleId": "miside-drop", "modId": "miside-drop", "name": "MiSide 立体掉落歌词", "license": "MIT", "author": "baiyangmuzz", "source": "https://github.com/baiyangmuzz/miside-drop", "sourcePath": "", "sourceCommit": "a9d5b1b5b52527e26fa1a8ef1be2e7b08fd3bda8", "compoundPath": "mods/community/miside-drop", "version": "2.5.3"},
    {"styleId": "iron-time", "modId": "iron-time", "name": "IronTime", "license": "MIT", "author": "voidkio", "source": "https://github.com/voidkio/iron-time", "sourcePath": "mod", "sourceCommit": "9e9fa6c57e9ca1d9cbedf8ff7bb4b8b6d9272a27", "compoundPath": "mods/community/iron-time", "version": "1.0.0"},
    {"styleId": "jizura-pv", "modId": "visualizer-kinetic", "name": "文字PV", "license": "MIT", "author": "baixiao", "source": "https://github.com/baixiao0919/folia-visualizer-mods", "sourcePath": "visualizer-kinetic", "sourceCommit": "7b5358bd76772b3c51c8ba00957d190fae17ab44", "compoundPath": "mods/community/visualizer-kinetic", "version": "1.1.12"},
    {"styleId": "sent", "modId": "lizi-imessage-504", "name": "已发送 · iMessage 歌词", "license": "MIT", "author": "LIZI", "source": "https://github.com/woshi32s/folia-mod-lizi-imessage-504", "sourcePath": "lizi-imessage-504", "sourceCommit": "14e03a2d414b8f93e71ae84650298e3ebef9c547", "compoundPath": "mods/community/lizi-imessage-504", "version": "1.0.0"},
    {"styleId": "sent-ios26", "modId": "lizi-669-sent-ios26", "name": "LIZI 669 已发送 · iOS 26", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-669-sent-ios26", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-669-sent-ios26", "version": "1.0.0"},
    {"styleId": "css-cube", "modId": "lizi-031-cube", "name": "LIZI 031 CSS 立方体", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-031-cube", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-031-cube", "version": "1.0.1"},
    {"styleId": "electro-etch", "modId": "lizi-067-etch", "name": "LIZI 067 电蚀刻痕", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-067-etch", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-067-etch", "version": "1.0.2"},
    {"styleId": "frost-crystal", "modId": "lizi-083-frost", "name": "LIZI 083 霜花结晶", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-083-frost", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-083-frost", "version": "1.0.2"},
    {"styleId": "bioluminescence", "modId": "lizi-099-bioluma", "name": "LIZI 099 生物荧光", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-099-bioluma", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-099-bioluma", "version": "1.0.2"},
    {"styleId": "cobalt-grid", "modId": "lizi-305-cobalt-grid", "name": "LIZI 305 钴蓝网格", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-305-cobalt-grid", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-305-cobalt-grid", "version": "1.0.0"},
    {"styleId": "block-wall", "modId": "lizi-510-blockwall", "name": "LIZI 510 积木字墙", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-510-blockwall", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-510-blockwall", "version": "1.0.2"},
    {"styleId": "heavy-word", "modId": "lizi-514-heavy-type", "name": "LIZI 514 重字", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-514-heavy-type", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-514-heavy-type", "version": "1.0.0"},
    {"styleId": "glaze-realm", "modId": "lizi-519-prism-euphoria", "name": "LIZI 519 琉璃幻境", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-519-prism-euphoria", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-519-prism-euphoria", "version": "1.0.0"},
    {"styleId": "thunder-anvil", "modId": "lizi-542-thunderhead", "name": "LIZI 542 雷暴云砧", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-542-thunderhead", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-542-thunderhead", "version": "1.0.1"},
    {"styleId": "misty-jiangnan", "modId": "lizi-552-rainpavilion", "name": "LIZI 552 烟雨江南", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-552-rainpavilion", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-552-rainpavilion", "version": "1.0.1"},
    {"styleId": "cassette-98", "modId": "lizi-558-tape-memory", "name": "LIZI 558 98磁带记忆", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-558-tape-memory", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-558-tape-memory", "version": "1.0.0"},
    {"styleId": "sunset-highway", "modId": "lizi-559-highway", "name": "LIZI 559 落日公路", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-559-highway", "sourceCommit": "6d6768c384c896f60def621a6bf12f9421597772", "compoundPath": "mods/community/lizi-559-highway", "version": "1.0.2"},
    {"styleId": "pop-halftone", "modId": "lizi-561-popart", "name": "LIZI 561 波普网点", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-561-popart", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-561-popart", "version": "1.0.1"},
    {"styleId": "voxel-arcade", "modId": "lizi-563-arcade", "name": "LIZI 563 体素街机", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-563-arcade", "sourceCommit": "6d6768c384c896f60def621a6bf12f9421597772", "compoundPath": "mods/community/lizi-563-arcade", "version": "1.0.2"},
    {"styleId": "darkroom", "modId": "lizi-564-darkroom", "name": "LIZI 564 暗房显影", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-564-darkroom", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-564-darkroom", "version": "1.0.0"},
    {"styleId": "chainsaw-sparks", "modId": "lizi-568-chainsaw-sparks", "name": "LIZI 568 重工电锯火花", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-568-chainsaw-sparks", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-568-chainsaw-sparks", "version": "1.0.0"},
    {"styleId": "blood-moon-crows", "modId": "lizi-570-bloodmoon-crows", "name": "LIZI 570 血月鸦群", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-570-bloodmoon-crows", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-570-bloodmoon-crows", "version": "1.0.0"},
    {"styleId": "spatial-glass", "modId": "lizi-581-spatial-glass", "name": "LIZI 581 空间玻璃视窗", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-581-spatial-glass", "sourceCommit": "5f3db874c6443d28d5d1e14461623a74245ce9d6", "compoundPath": "mods/community/lizi-581-spatial-glass", "version": "1.0.0"},
    {"styleId": "tunnel-headlight", "modId": "lizi-582-tunnel", "name": "LIZI 582 隧道远光", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-582-tunnel", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-582-tunnel", "version": "1.0.1"},
    {"styleId": "blueprint", "modId": "lizi-584-architectural-blueprint", "name": "LIZI 584 建筑工程蓝图", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-584-architectural-blueprint", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-584-architectural-blueprint", "version": "1.0.0"},
    {"styleId": "film-noir", "modId": "lizi-604-noir", "name": "LIZI 604 黑色电影", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-604-noir", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-604-noir", "version": "1.0.1"},
    {"styleId": "non-euclidean-portal", "modId": "lizi-614-portal", "name": "LIZI 614 非欧传送门", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-614-portal", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-614-portal", "version": "1.0.1"},
    {"styleId": "underwater-classroom", "modId": "lizi-617-underwater", "name": "LIZI 617 水底教室", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-617-underwater", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-617-underwater", "version": "1.0.1"},
    {"styleId": "last-metro", "modId": "lizi-618-last-metro", "name": "LIZI 618 末班地铁", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-618-last-metro", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-618-last-metro", "version": "1.0.0"},
    {"styleId": "hanabi-lizi", "modId": "lizi-620-fireworks", "name": "LIZI 620 烟花", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-620-fireworks", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-620-fireworks", "version": "1.0.0"},
    {"styleId": "doomsday-viaduct", "modId": "lizi-621-overpass", "name": "LIZI 621 末日高架", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-621-overpass", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-621-overpass", "version": "1.0.1"},
    {"styleId": "paper-flash", "modId": "lizi-628-paperflash", "name": "LIZI 628 纸页快闪", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-628-paperflash", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-628-paperflash", "version": "1.2.2"},
    {"styleId": "motion-path", "modId": "lizi-629-motionpath", "name": "LIZI 629 运动路径", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-629-motionpath", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-629-motionpath", "version": "1.0.2"},
    {"styleId": "star-trail-tracking", "modId": "lizi-631-startrack", "name": "LIZI 631 星轨跟拍", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-631-startrack", "sourceCommit": "9656e76b3bfd7e9625ccedf326b2c40d907da514", "compoundPath": "mods/community/lizi-631-startrack", "version": "1.0.2"},
    {"styleId": "mirror-tide", "modId": "lizi-660-mirror-tide", "name": "LIZI 660 镜潮", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-660-mirror-tide", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-660-mirror-tide", "version": "1.0.0"},
    {"styleId": "abyss-specimen", "modId": "lizi-664-deep-specimen", "name": "LIZI 664 深渊标本", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-664-deep-specimen", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-664-deep-specimen", "version": "1.0.0"},
    {"styleId": "color-newspaper", "modId": "lizi-665-color-gazette", "name": "LIZI 665 彩色刊报", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-665-color-gazette", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-665-color-gazette", "version": "1.0.0"},
    {"styleId": "perler-workshop", "modId": "lizi-666-perler-beads", "name": "LIZI 666 拼豆工坊", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-666-perler-beads", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-666-perler-beads", "version": "1.0.0"},
    {"styleId": "polarity-typesetting", "modId": "lizi-668-polarity-kinetics", "name": "LIZI 668 极性排版", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-668-polarity-kinetics", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-668-polarity-kinetics", "version": "1.0.0"},
    {"styleId": "four-seasons-path", "modId": "lizi-671-four-seasons", "name": "LIZI 671 四季林径", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-671-four-seasons", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-671-four-seasons", "version": "1.0.0"},
    {"styleId": "bopo-white-paper", "modId": "lizi-672-bobo-pop", "name": "LIZI 672 啵啵白纸", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-672-bobo-pop", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-672-bobo-pop", "version": "1.0.0"},
    {"styleId": "neon-rain-alley", "modId": "lizi-674-neon-alley", "name": "LIZI 674 霓虹雨巷", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-674-neon-alley", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-674-neon-alley", "version": "1.0.0"},
    {"styleId": "flipbook-theatre", "modId": "lizi-675-flipbook-theater", "name": "LIZI 675 手翻书剧场", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-675-flipbook-theater", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-675-flipbook-theater", "version": "1.0.0"},
    {"styleId": "suspended-balance", "modId": "lizi-678-kinetic-mobile", "name": "LIZI 678 悬塑平衡术", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-678-kinetic-mobile", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-678-kinetic-mobile", "version": "1.0.0"},
    {"styleId": "macro-terminal-cinema", "modId": "lizi-679-macro-cli-cinema", "name": "LIZI 679 微距终端影院", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-679-macro-cli-cinema", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-679-macro-cli-cinema", "version": "1.0.0"},
    {"styleId": "fl-track-deck", "modId": "lizi-680-fl-track-deck", "name": "LIZI 680 FL 音轨台", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-680-fl-track-deck", "sourceCommit": "5f3db874c6443d28d5d1e14461623a74245ce9d6", "compoundPath": "mods/community/lizi-680-fl-track-deck", "version": "1.0.0"},
    {"styleId": "kinetic-typesetting", "modId": "lizi-681-kinetic-type", "name": "LIZI 681 动能排版", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-681-kinetic-type", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-681-kinetic-type", "version": "1.0.0"},
    {"styleId": "convex-lens-theatre", "modId": "lizi-683-convex-mirror", "name": "LIZI 683 凸镜剧场", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-683-convex-mirror", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-683-convex-mirror", "version": "1.0.0"},
    {"styleId": "swiss-collage", "modId": "lizi-685-swiss-collage", "name": "LIZI 685 瑞士拼贴", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-685-swiss-collage", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-685-swiss-collage", "version": "1.0.0"},
    {"styleId": "optical-slit", "modId": "lizi-686-slit-scan", "name": "LIZI 686 光学狭缝", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-686-slit-scan", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-686-slit-scan", "version": "1.0.0"},
    {"styleId": "dada-collage", "modId": "lizi-690-dada-collage", "name": "LIZI 690 达达剪贴", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-690-dada-collage", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-690-dada-collage", "version": "1.0.0"},
    {"styleId": "washi-poem-mirror", "modId": "lizi-696-washi-poetry", "name": "LIZI 696 和纸诗镜", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-696-washi-poetry", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-696-washi-poetry", "version": "1.0.0"},
    {"styleId": "glow-emoji-pile", "modId": "lizi-697-glitter-stack", "name": "LIZI 697 流光表情堆", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-697-glitter-stack", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-697-glitter-stack", "version": "1.0.0"},
    {"styleId": "timebreak-blade", "modId": "lizi-699-chrono-guillotine", "name": "LIZI 699 断时巨刃", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-699-chrono-guillotine", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-699-chrono-guillotine", "version": "1.0.0"},
    {"styleId": "weightless-architecture", "modId": "lizi-700-zero-gravity", "name": "LIZI 700 失重建筑", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-700-zero-gravity", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-700-zero-gravity", "version": "1.0.0"},
    {"styleId": "soundtrack-lockmirror", "modId": "lizi-701-daw-lens", "name": "LIZI 701 声轨锁镜", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-701-daw-lens", "sourceCommit": "5f3db874c6443d28d5d1e14461623a74245ce9d6", "compoundPath": "mods/community/lizi-701-daw-lens", "version": "1.0.0"},
    {"styleId": "pixel-odyssey", "modId": "lizi-702-pixel-odyssey", "name": "LIZI 702 像素奇旅", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-702-pixel-odyssey", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-702-pixel-odyssey", "version": "1.0.0"},
    {"styleId": "raster-word-realm", "modId": "lizi-714-optical-diffraction", "name": "LIZI 714 光栅字境", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-714-optical-diffraction", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-714-optical-diffraction", "version": "1.0.0"},
    {"styleId": "handwriting", "modId": "lizi-715-handwriting", "name": "LIZI 715 手写", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-715-handwriting", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-715-handwriting", "version": "1.0.0"},
    {"styleId": "spatial-wandering-line", "modId": "lizi-716-walking-line", "name": "LIZI 716 空间游走之线", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-716-walking-line", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-716-walking-line", "version": "1.0.0"},
    {"styleId": "dark-industrial-archive", "modId": "lizi-717-industrial-archive", "name": "LIZI 717 暗工业档案", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-717-industrial-archive", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-717-industrial-archive", "version": "1.0.0"},
    {"styleId": "signal-tear", "modId": "lizi-720-signal-tear", "name": "LIZI 720 信号撕裂", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/lizi-mods", "sourcePath": "lizi-720-signal-tear", "sourceCommit": "80d2dd5bdd47ddc17e34f97917b9a7512c1039e6", "compoundPath": "mods/community/lizi-720-signal-tear", "version": "1.0.0"},
    {"styleId": "dynamic-wave-glow", "modId": "wave-light", "name": "动感波光", "license": "MIT", "author": "pomepii", "source": "https://github.com/Zhangyx0824/folia-mod-wave-light", "sourcePath": "wave-light", "sourceCommit": "eb950c3530694533ff63acfc9d17565d2a11a858", "compoundPath": "mods/community/wave-light", "version": "1.6.0"},
    {"styleId": "sweet-lyrics", "modId": "sweet-lyrics", "name": "甜甜歌词", "license": "MIT", "author": "WJK", "source": "https://github.com/zgp2686/sweet-lyrics", "sourcePath": "", "sourceCommit": "b5b3f91c941318b8cc862fb96bb13f856526dfe2", "compoundPath": "mods/community/sweet-lyrics", "version": "2.4.0"},
    {"styleId": "bilingual-ruby", "modId": "bilingual-ruby-lyrics", "name": "双语 · 注音歌词", "license": "AGPL-3.0", "author": "Rizum", "source": "https://github.com/Rizumu85/folia-bilingual-ruby-lyrics", "sourcePath": "bilingual-ruby-lyrics", "sourceCommit": "e4602a686c1088c90b44aeccfeeba544901708e1", "compoundPath": "mods/community/bilingual-ruby-lyrics", "version": "1.6.2"},
    {"styleId": "cocteau-dreams", "modId": "cocteau-dreams", "name": "Cocteau Dreams", "license": "MIT", "author": "kisu-nitai", "source": "https://github.com/kisu-nitai/folium-cocteau-dreams", "sourcePath": "", "sourceCommit": "603dbe300c33ead63b5609f5ae4df638a17ad713", "compoundPath": "mods/community/cocteau-dreams", "version": "1.0.2"},
    {"styleId": "go-code-lyrics", "modId": "go-code-lyrics", "name": "Go Code Lyrics", "license": "AGPL-3.0", "author": "Go Code Lyrics contributors", "source": "https://github.com/Sayge1/Go-code-lyrics", "sourcePath": "mod/go-code-lyrics", "sourceCommit": "c2138f5ed1c3a6625b9d8979166654c55b65a23d", "compoundPath": "mods/community/go-code-lyrics", "version": "1.2.4"},
    {"styleId": "kotonoha", "modId": "kotonoha", "name": "言叶", "license": "MIT", "author": "2025Bigeye", "source": "https://github.com/2025Bigeye/kotonoha", "sourcePath": "", "sourceCommit": "9dcb1e64a45f83a39d588bd7587c92a9817c3868", "compoundPath": "mods/beta/kotonoha", "version": "0.4.2"},
    {"styleId": "molten-iron-fireworks", "modId": "molten-iron-fireworks", "name": "铁树银花", "license": "MIT", "author": "YNXLDSMJT", "source": "https://github.com/YNXLDSMJT/molten-iron-fireworks", "sourcePath": "", "sourceCommit": "ec8160ab41a31d010f4c6b0a63e1069aafd68320", "compoundPath": "mods/community/molten-iron-fireworks", "version": "1.0.0"},
    {"styleId": "room", "modId": "room", "name": "房间", "license": "AGPL-3.0", "author": "furry-maimai-fork", "source": "https://github.com/furry-maimai-fork/room", "sourcePath": "", "sourceCommit": "0fc0dd35c13a44e9ef300c057a5b4c4cf4e9dee8", "compoundPath": "mods/community/room", "version": "1.0.1"},
    {"styleId": "mega-screen", "modId": "cinerama", "name": "巨幕歌词动画", "license": "AGPL-3.0", "author": "tumuyan", "source": "https://cnb.cool/ai-zoomer/fork-from/folia", "sourcePath": "mods/cinerama", "sourceCommit": "a75b8f18f6a9f2f17e5538fc3797a7e43bedd3cd", "compoundPath": "mods/community/cinerama", "version": "1.0.1"},
    {"styleId": "jump-jump", "modId": "visualizer-jump", "name": "跳一跳歌词特效", "license": "AGPL-3.0", "author": "tumuyan", "source": "https://cnb.cool/ai-zoomer/fork-from/folia", "sourcePath": "mods/visualizer-jump", "sourceCommit": "3994f22a9a0a82eccbca09e6d362084d5b4ece46", "compoundPath": "mods/community/visualizer-jump", "version": "1.3.0"},
    {"styleId": "stellar-stub", "modId": "stellar-stub", "name": "下一站，重逢", "license": "AGPL-3.0", "author": "Yekong", "source": "https://github.com/Yekong995/stellar-stub", "sourcePath": "", "sourceCommit": "8f7a0099a6de336aa4f19aa06dc69c2676917a1f", "compoundPath": "mods/community/stellar-stub", "version": "0.1.3"}
  ];

  function modForStyle(styleId) {
    for (var i = 0; i < MOD_CATALOG.length; i++) {
      if (MOD_CATALOG[i].styleId === styleId) return MOD_CATALOG[i];
    }
    return null;
  }

  function modBasePath(mod) {
    return mod.basePath || ('folium-mods/' + mod.modId + '/');
  }

  // ---------- 純函數：資料映射（我們播放器 → Folium 形狀） ----------

  function num(v, fallback) {
    var n = Number(v);
    return Number.isFinite(n) ? n : (fallback || 0);
  }

  function freezeDeep(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      Object.keys(value).forEach(function (k) { freezeDeep(value[k]); });
    }
    return value;
  }

  // renderHints：宿主依行時長推導（Folia 由其歌詞管線填入）。
  // timingClass/transition/reveal 門檻為宿主近似，模組只讀不寫。
  function renderHintsFor(startTime, endTime, nextStartTime) {
    var rawDuration = Math.max(0, endTime - startTime);
    var timingClass = rawDuration < 1.2 ? 'micro' : rawDuration < 2.5 ? 'short' : 'normal';
    var hold = timingClass === 'micro' ? 0.15 : timingClass === 'short' ? 0.3 : 0.6;
    var renderEndTime = endTime + hold;
    if (Number.isFinite(nextStartTime) && nextStartTime > startTime) {
      renderEndTime = Math.min(renderEndTime, nextStartTime);
    }
    return {
      rawDuration: rawDuration,
      timingClass: timingClass,
      renderEndTime: renderEndTime,
      lineTransitionMode: timingClass === 'micro' ? 'none' : timingClass === 'short' ? 'fast' : 'normal',
      wordRevealMode: timingClass === 'micro' ? 'instant' : timingClass === 'short' ? 'fast' : 'normal'
    };
  }

  /**
   * 我們的歌詞行（{text,time(ms),endTime?(ms),words?:[{text,time(ms),
   * duration(ms)}],translation?,romanization?,agent?}）→ FoliumLine[]
   * （秒、凍結）。無逐字時間的行給一個跨整行的 word（契約要求）。
   * opts: { durationMs, convertText } convertText 做繁體轉換（可選）。
   */
  function toFoliumLines(lyrics, opts) {
    var options = opts || {};
    var convert = typeof options.convertText === 'function'
      ? options.convertText : function (s) { return s; };
    var rows = Array.isArray(lyrics) ? lyrics : [];
    var durationSec = num(options.durationMs) / 1000;
    var lines = rows.map(function (row, index) {
      var line = row && typeof row === 'object' ? row : { text: row };
      var startTime = num(line.time) / 1000;
      var next = rows[index + 1];
      var nextStart = next && typeof next === 'object' && Number.isFinite(Number(next.time))
        ? Number(next.time) / 1000 : NaN;
      var endTime = Number.isFinite(Number(line.endTime)) && Number(line.endTime) > num(line.time)
        ? Number(line.endTime) / 1000
        : (Number.isFinite(nextStart) && nextStart > startTime
          ? nextStart
          : (durationSec > startTime ? durationSec : startTime + 4));
      var fullText = String(convert(String(line.text || '')) || '');
      var words = [];
      if (Array.isArray(line.words) && line.words.length) {
        words = line.words.map(function (w) {
          var wStart = num(w && w.time) / 1000;
          var wEnd = wStart + Math.max(0, num(w && w.duration)) / 1000;
          return {
            text: String(convert(String((w && w.text) || '')) || ''),
            startTime: wStart,
            endTime: Math.max(wEnd, wStart)
          };
        }).filter(function (w) { return w.text !== ''; });
        // 逐字結束時間不得早於下一字開始（來源資料偶有重疊/缺口）
        for (var i = 0; i + 1 < words.length; i++) {
          if (words[i].endTime < words[i + 1].startTime) {
            words[i].endTime = words[i + 1].startTime;
          }
        }
        if (words.length && words[words.length - 1].endTime <= words[words.length - 1].startTime) {
          words[words.length - 1].endTime = Math.max(endTime, words[words.length - 1].startTime);
        }
      }
      if (!words.length) {
        words = [{ text: fullText, startTime: startTime, endTime: endTime }];
      }
      if (!fullText) fullText = words.map(function (w) { return w.text; }).join('');
      var out = {
        words: words,
        startTime: startTime,
        endTime: endTime,
        fullText: fullText,
        renderHints: renderHintsFor(startTime, endTime, nextStart)
      };
      if (line.translation) out.translation = String(convert(String(line.translation)) || '');
      if (line.romanization) out.romanization = String(line.romanization);
      if (line.agent) out.agentId = String(line.agent);
      if (line.songPart) out.songPart = String(line.songPart);
      if (Number.isFinite(Number(line.blockIndex))) out.blockIndex = Number(line.blockIndex);
      if (line.isChorus === true) out.isChorus = true;
      return out;
    });
    return freezeDeep(lines);
  }

  function toFoliumSong(track) {
    if (!track || typeof track !== 'object') return null;
    return freezeDeep({
      id: track.id != null ? String(track.id) : null,
      title: String(track.name || track.title || ''),
      artist: String(track.artist || ''),
      album: track.album != null ? String(track.album) : null,
      source: 'spotify',
      ref: null
    });
  }

  function toFoliumTheme(input) {
    var t = input && typeof input === 'object' ? input : {};
    var theme = {
      name: String(t.name || 'spotify-v3'),
      backgroundColor: String(t.backgroundColor || '#121212'),
      primaryColor: String(t.primaryColor || '#ffffff'),
      accentColor: String(t.accentColor || '#1ed760'),
      secondaryColor: String(t.secondaryColor || '#b3b3b3'),
      fontStyle: ['sans', 'serif', 'mono'].indexOf(t.fontStyle) >= 0 ? t.fontStyle : 'sans',
      animationIntensity: ['calm', 'normal', 'chaotic'].indexOf(t.animationIntensity) >= 0
        ? t.animationIntensity : 'normal',
      isDaylight: t.isDaylight === true
    };
    if (t.fontFamily) theme.fontFamily = String(t.fontFamily);
    if (Array.isArray(t.fontFamilyStack) && t.fontFamilyStack.length) {
      theme.fontFamilyStack = t.fontFamilyStack.map(String);
    }
    if (Number.isFinite(Number(t.fontWeight))) theme.fontWeight = Number(t.fontWeight);
    if (Array.isArray(t.wordColors) && t.wordColors.length) {
      theme.wordColors = t.wordColors
        .filter(function (w) { return w && w.word && w.color; })
        .map(function (w) { return { word: String(w.word), color: String(w.color) }; });
    }
    return freezeDeep(theme);
  }

  var DEFAULT_DISPLAY = {
    showText: true,
    lyricsFontScale: 1,
    subtitleFontScale: 1,
    subtitleOverlayOpacity: 1,
    subtitleOverlayBackground: false,
    subtitleUpcomingLyricsBlur: false,
    showHarmonySubtitle: true,
    harmonySubtitleBackground: false,
    showSubtitleTranslation: true,
    hideTranslationSubtitle: false,
    subtitleContentMode: 'translation',
    isPlayerChromeHidden: false,
    isPanelOpen: false,
    visualizerOpacity: 1
  };

  function toFoliumDisplay(input) {
    var out = {};
    Object.keys(DEFAULT_DISPLAY).forEach(function (k) {
      out[k] = input && input[k] !== undefined ? input[k] : DEFAULT_DISPLAY[k];
    });
    return freezeDeep(out);
  }

  // ---------- 設定 schema ----------

  function defaultSettings(schema) {
    var out = {};
    (Array.isArray(schema) ? schema : []).forEach(function (field) {
      if (!field || !field.key) return;
      if (field.type === 'secret') return; // 密鑰不在設定值裡
      if (field.defaultValue !== undefined) out[field.key] = field.defaultValue;
      else if (field.type === 'boolean') out[field.key] = false;
      else if (field.type === 'number') out[field.key] = num(field.min);
      else if (field.type === 'select' && Array.isArray(field.options) && field.options.length) {
        out[field.key] = field.options[0].value;
      } else if (field.type === 'color') out[field.key] = '#ffffff';
      else out[field.key] = '';
    });
    return out;
  }

  function validateSettingsValues(schema, values) {
    var out = defaultSettings(schema);
    if (!values || typeof values !== 'object') return out;
    (Array.isArray(schema) ? schema : []).forEach(function (field) {
      if (!field || !field.key || field.type === 'secret') return;
      if (!(field.key in values)) return;
      var v = values[field.key];
      if (field.type === 'number') {
        var n = Number(v);
        if (!Number.isFinite(n)) return;
        if (Number.isFinite(Number(field.min))) n = Math.max(Number(field.min), n);
        if (Number.isFinite(Number(field.max))) n = Math.min(Number(field.max), n);
        out[field.key] = n;
      } else if (field.type === 'boolean') {
        out[field.key] = v === true;
      } else if (field.type === 'select') {
        var ok = (field.options || []).some(function (o) { return o && o.value === v; });
        if (ok) out[field.key] = v;
      } else if (field.type === 'color') {
        if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) out[field.key] = v.toLowerCase();
      } else if (field.type === 'text') {
        if (typeof v === 'string') out[field.key] = v;
      }
    });
    return out;
  }

  // ---------- folium.lyrics / folium.theme 輔助（宿主實作） ----------

  function segmentWords(line) {
    if (!line) return [];
    if (Array.isArray(line.wordSegments) && line.wordSegments.join('') === line.fullText) {
      return line.wordSegments.map(function (segment, index) {
        return { segment: segment, index: index, isWordLike: /\S/.test(segment) };
      });
    }
    var text = String(line.fullText || '');
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      try {
        var seg = new Intl.Segmenter(undefined, { granularity: 'word' });
        return Array.from(seg.segment(text)).map(function (s, index) {
          return { segment: s.segment, index: index, isWordLike: s.isWordLike === true };
        });
      } catch (e) { /* fall through */ }
    }
    return text ? [{ segment: text, index: 0, isWordLike: true }] : [];
  }

  function buildWordColorRanges(fullText, wordColors) {
    var text = String(fullText || '');
    var ranges = [];
    (Array.isArray(wordColors) ? wordColors : []).forEach(function (wc, priority) {
      if (!wc || !wc.word) return;
      var needle = String(wc.word);
      var from = 0;
      for (;;) {
        var at = text.indexOf(needle, from);
        if (at < 0) break;
        ranges.push({
          startOffset: at,
          endOffset: at + needle.length,
          color: String(wc.color || ''),
          priority: priority
        });
        from = at + Math.max(1, needle.length);
      }
    });
    ranges.sort(function (a, b) {
      return a.startOffset - b.startOffset || b.priority - a.priority;
    });
    var out = [];
    var coveredUntil = -1;
    ranges.forEach(function (r) {
      if (r.startOffset < coveredUntil) return;
      out.push(r);
      coveredUntil = r.endOffset;
    });
    return out;
  }

  function resolveWordColor(wordText, wordColors, fallback) {
    var text = String(wordText || '');
    var found = null;
    (Array.isArray(wordColors) ? wordColors : []).forEach(function (wc) {
      if (wc && wc.word && text.indexOf(String(wc.word)) >= 0) found = String(wc.color || '');
    });
    return found || fallback;
  }

  function getLineRenderEndTime(line) {
    if (!line) return 0;
    if (line.renderHints && Number.isFinite(Number(line.renderHints.renderEndTime))) {
      return Number(line.renderHints.renderEndTime);
    }
    return num(line.endTime);
  }

  function getUpcomingLines(lines, index, count) {
    var n = count === undefined ? 2 : Math.max(0, Math.floor(num(count)));
    return (Array.isArray(lines) ? lines : []).slice(index + 1, index + 1 + n);
  }

  function getUpcomingLine(lines, index) {
    var rows = Array.isArray(lines) ? lines : [];
    return rows[index + 1] || null;
  }

  function getRecentCompletedLine(lines, index, time) {
    var rows = Array.isArray(lines) ? lines : [];
    if (index >= 0) return null;
    var t = num(time);
    for (var i = rows.length - 1; i >= 0; i--) {
      if (rows[i].startTime <= t) return rows[i];
    }
    return null;
  }

  var FONT_STACKS = {
    sans: '"PingFang TC","Microsoft JhengHei","Noto Sans TC",system-ui,sans-serif',
    serif: '"Songti TC","PMingLiU","Noto Serif TC",serif',
    mono: 'ui-monospace,"SF Mono",Consolas,monospace'
  };

  function resolveFontStack(theme) {
    if (theme && Array.isArray(theme.fontFamilyStack) && theme.fontFamilyStack.length) {
      return theme.fontFamilyStack.map(function (f) {
        return /\s/.test(f) ? '"' + f.replace(/"/g, '') + '"' : f;
      }).join(',');
    }
    if (theme && theme.fontFamily) {
      return '"' + String(theme.fontFamily).replace(/"/g, '') + '",' +
        (FONT_STACKS[theme.fontStyle] || FONT_STACKS.sans);
    }
    return FONT_STACKS[theme && theme.fontStyle] || FONT_STACKS.sans;
  }

  function resolveFontWeight(theme, fallback) {
    var w = theme && Number(theme.fontWeight);
    if (Number.isFinite(w) && w >= 100 && w <= 900) return Math.round(w);
    return Number.isFinite(Number(fallback)) ? Number(fallback) : 600;
  }

  // 最小 LRC / enhanced-lrc 解析（folium.lyrics.parse 相容子集）
  function parseLyricsTrack(track) {
    if (!track || typeof track.text !== 'string') {
      throw new TypeError('invalid-lyrics-track: text required');
    }
    var format = String(track.format || '');
    if (['lrc', 'enhanced-lrc'].indexOf(format) < 0) {
      throw new TypeError('invalid-lyrics-track: unsupported format ' + format);
    }
    var rows = [];
    track.text.split(/\r?\n/).forEach(function (raw) {
      var stamps = [];
      var rest = raw.replace(/\[(\d+):(\d+(?:\.\d+)?)\]/g, function (_, m, s) {
        stamps.push((Number(m) * 60 + Number(s)) * 1000);
        return '';
      });
      if (!stamps.length) return;
      var words = [];
      var text = rest.replace(/<(\d+):(\d+(?:\.\d+)?)>([^<]*)/g, function (_, m, s, w) {
        words.push({ text: w, time: (Number(m) * 60 + Number(s)) * 1000, duration: 0 });
        return w;
      }).trim();
      if (!text && !words.length) return;
      stamps.forEach(function (time) {
        rows.push({ text: text, time: time, words: words.length ? words : undefined });
      });
    });
    rows.sort(function (a, b) { return a.time - b.time; });
    rows.forEach(function (row, i) {
      if (row.words) {
        row.words.forEach(function (w, j) {
          var nextT = row.words[j + 1] ? row.words[j + 1].time
            : (rows[i + 1] ? rows[i + 1].time : w.time + 1000);
          w.duration = Math.max(0, nextT - w.time);
        });
      }
    });
    return { lines: toFoliumLines(rows, {}), isWordByWord: rows.some(function (r) { return !!r.words; }) };
  }

  // 目前行索引：startTime<=t<renderEndTime 才算目前行，間隙 -1
  function lineIndexAt(lines, timeSec) {
    var rows = Array.isArray(lines) ? lines : [];
    var t = num(timeSec);
    var lo = 0;
    var hi = rows.length - 1;
    var candidate = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (rows[mid].startTime <= t) { candidate = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    // 歌詞行之間的時間空檔沿用上一句，避免模組在兩句間把舞台清空。
    return candidate;
  }

  // ---------- 宿主 runtime ----------

  var REGISTRY_NAMES = [
    'visualizers', 'backgrounds', 'stageLayers', 'tunings', 'commands',
    'settingsSections', 'playerPanelTabs', 'homeTabs', 'progressButtons',
    'progressLayers', 'styles'
  ];
  var LISTENER_ERROR_LIMIT = 5;

  function createHost(env) {
    var e = env || {};
    var importModule = typeof e.importModule === 'function' ? e.importModule : function (url) {
      return import(url); // eslint-disable-line no-undef
    };
    var fetchJson = typeof e.fetchJson === 'function' ? e.fetchJson : null;
    var raf = typeof e.requestAnimationFrame === 'function' ? e.requestAnimationFrame
      : (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
    var cancelRaf = typeof e.cancelAnimationFrame === 'function' ? e.cancelAnimationFrame
      : (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);
    var setIntervalFn = e.setInterval || (typeof setInterval === 'function' ? setInterval : null);
    var clearIntervalFn = e.clearInterval || (typeof clearInterval === 'function' ? clearInterval : null);
    var nowFn = typeof e.now === 'function' ? e.now
      : function () { return typeof performance !== 'undefined' ? performance.now() : Date.now(); };
    var isHidden = typeof e.isHidden === 'function' ? e.isHidden
      : function () { return typeof document !== 'undefined' && document.hidden === true; };
    var storage = e.storage || null; // localStorage-like {getItem,setItem,removeItem}
    var onLog = typeof e.onLog === 'function' ? e.onLog : function () {};
    var baseUrl = typeof e.baseUrl === 'string' ? e.baseUrl : '';

    var loaded = {}; // modId -> {mod, manifest, registries, eventHandlers, activateDisposer, settingsSections}
    var mount = null; // 目前掛載 {modId, styleId, container, inner, ctxState, disposeMount, ...}
    var mountRequestId = 0;
    var rafId = null;
    var lastState = null;
    var lastGetState = null;
    var lastOnError = null;

    function log(level, modId, message, details) {
      try { onLog(level, modId, message, details); } catch (err) { /* ignore */ }
    }

    function storageGet(key) {
      try {
        var raw = storage && storage.getItem(key);
        return raw == null ? undefined : JSON.parse(raw);
      } catch (err) { return undefined; }
    }
    function storageSet(key, value) {
      try {
        if (storage) storage.setItem(key, JSON.stringify(value));
      } catch (err) { /* quota 等忽略 */ }
    }

    function reportError(kind, modId, error) {
      log('error', modId, kind + ': ' + (error && error.message ? error.message : String(error)));
      if (lastOnError) {
        try { lastOnError({ kind: kind, modId: modId, error: error }); } catch (err) { /* ignore */ }
      }
    }

    // ---- folium 物件 ----
    function createFoliumApi(record) {
      var mod = record.mod;
      var permissions = (record.manifest && record.manifest.permissions) || [];
      var experimentalDeclared = (record.manifest && record.manifest.experimental) || [];
      var disposers = record.apiDisposers;

      function hasPermission(name) { return permissions.indexOf(name) >= 0; }
      function permissionError(name) {
        var err = new Error('permission-denied:' + name);
        err.code = 'permission-denied:' + name;
        return err;
      }

      var registries = {};
      REGISTRY_NAMES.forEach(function (name) {
        registries[name] = {
          register: function (def) {
            if (!def || typeof def.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(def.id)) {
              throw new Error('invalid-registry-id:' + name);
            }
            if (name === 'stageLayers' && !hasPermission('stageLayers')) {
              throw permissionError('stageLayers');
            }
            var bucket = record.registries[name];
            if (bucket[def.id]) throw new Error('duplicate-registry-id:' + name + ':' + def.id);
            bucket[def.id] = def;
            var handle = {
              id: mod.modId + ':' + def.id,
              unregister: function () { delete bucket[def.id]; }
            };
            if (name === 'settingsSections') {
              handle.settings = makeSettingsAccess(record, 'section:' + def.id, def.settings);
            }
            return handle;
          }
        };
      });

      var api = {
        modId: mod.modId,
        host: { folium: { major: (record.manifest && record.manifest.folium) || 1, minor: 7 }, folia: null },
        env: { context: 'main' },
        log: {
          info: function (m, d) { log('info', mod.modId, String(m), d); },
          warn: function (m, d) { log('warn', mod.modId, String(m), d); },
          error: function (m, d) { log('error', mod.modId, String(m), d); }
        },
        registries: registries,
        events: {
          on: function (type, handler, options) {
            if (typeof handler !== 'function') throw new TypeError('event handler must be a function');
            var entry = {
              type: String(type),
              handler: handler,
              priority: (options && options.priority) || 'normal',
              errors: 0
            };
            record.eventHandlers.push(entry);
            var off = function () {
              var i = record.eventHandlers.indexOf(entry);
              if (i >= 0) record.eventHandlers.splice(i, 1);
            };
            disposers.push(off);
            return off;
          }
        },
        playback: makePlaybackService(record, hasPermission, permissionError),
        ui: {
          toast: function (message, options) {
            if (typeof e.toast === 'function') e.toast(String(message), options || {});
          },
          openPlayerPanel: function () {},
          openHomeTab: function (tabId) {
            if (!record.registries.homeTabs[tabId]) {
              throw new Error('home-tab-not-registered:' + tabId);
            }
          },
          navigate: function () {},
          openVolume: function () {},
          pickFile: function () { return Promise.resolve(null); },
          restoreFile: function () { return Promise.resolve(null); },
          releaseFile: function () {},
          embed: function () {
            if (!hasPermission('net.embed')) throw permissionError('net.embed');
            throw new Error('embed-unavailable-in-host');
          },
          icon: function () { return Promise.resolve(null); }
        },
        net: {
          fetch: function (url, init) {
            if (!hasPermission('net.fetch')) return Promise.reject(permissionError('net.fetch'));
            if (typeof e.fetch !== 'function') {
              return Promise.reject(new Error('net-fetch-unavailable-in-host'));
            }
            return e.fetch(String(url), init || {}).then(function (res) {
              return {
                ok: !!res.ok,
                status: res.status,
                statusText: res.statusText || '',
                headers: res.headers || {},
                text: function () { return res.text(); },
                json: function () { return res.json(); }
              };
            });
          }
        },
        storage: makeModStorage(record, hasPermission, permissionError),
        secrets: makeSecrets(record),
        rpc: {
          call: function () {
            return Promise.reject(new Error('rpc-unavailable-in-host'));
          },
          on: function () { return function () {}; }
        },
        runtime: {
          // Folium 2 模組（baixiao 三件）讀播放快照開操作台
          getPlaybackSnapshot: function () {
            var s = lastState || {};
            return {
              lines: toFoliumLines(s.lyrics || [], {
                durationMs: s.durationMs, convertText: s.convertText
              }),
              song: toFoliumSong(s.track),
              position: num(s.playbackMs) / 1000,
              duration: num(s.durationMs) / 1000,
              state: !s.track ? 'stopped' : (s.isPlaying ? 'playing' : 'paused')
            };
          }
        },
        visualizer: {
          getMode: function () {
            return mount && mount.modId === mod.modId
              ? 'mod:' + mod.modId + ':' + mount.entryId : null;
          },
          listModes: function () {
            return MOD_CATALOG.map(function (m) {
              return { id: 'mod:' + m.modId + ':main', label: m.name, modId: m.modId };
            });
          }
        },
        lyrics: {
          getLineRenderEndTime: getLineRenderEndTime,
          segmentWords: segmentWords,
          getUpcomingLine: getUpcomingLine,
          getUpcomingLines: getUpcomingLines,
          getRecentCompletedLine: getRecentCompletedLine,
          buildWordColorRanges: buildWordColorRanges,
          resolveWordColor: resolveWordColor,
          parse: function (track) {
            return Promise.resolve().then(function () { return parseLyricsTrack(track); });
          },
          getLines: function () {
            return mount && mount.modId === mod.modId ? mount.lines : freezeDeep([]);
          },
          refresh: function () {}
        },
        theme: {
          resolveFontStack: resolveFontStack,
          resolveTranslationFontStack: resolveFontStack,
          resolveFontWeight: resolveFontWeight
        },
        account: {
          getState: function () {
            return freezeDeep({
              providerId: 'spotify', status: 'unknown', user: null, accountKey: null
            });
          }
        },
        omni: makeUnavailableService('omni'),
        equalizer: {
          getState: function () {
            return freezeDeep({
              mode: 'off', bands: [], hostPlaysAudio: false, writable: false
            });
          },
          setMode: function () { return Promise.reject(new Error('equalizer-unavailable-in-host')); },
          applyCurve: function () { return Promise.reject(new Error('equalizer-unavailable-in-host')); },
          releaseCurve: function () { return Promise.reject(new Error('equalizer-unavailable-in-host')); }
        },
        every: function (ms, listener) {
          return scheduleEvery(record, ms, listener, null);
        },
        onDispose: function (fn) {
          if (typeof fn === 'function') disposers.push(fn);
        },
        experimental: makeExperimental(experimentalDeclared)
      };
      return api;
    }

    function makeUnavailableService(name) {
      var reject = function () {
        return Promise.reject(new Error(name + '-unavailable-in-host'));
      };
      return new Proxy({}, {
        get: function (_, prop) {
          if (prop === 'then') return undefined;
          return reject;
        }
      });
    }

    function makeExperimental(declared) {
      return new Proxy({}, {
        get: function (_, prop) {
          if (typeof prop !== 'string') return undefined;
          if (declared.indexOf(prop) < 0) {
            throw new Error('experimental-not-declared:' + prop);
          }
          // 已宣告的實驗介面在本宿主為 no-op stub（如 ponder.targets）
          return {
            register: function (def) {
              return { id: def && def.id, unregister: function () {} };
            }
          };
        }
      });
    }

    function makeSettingsAccess(record, scope, schema) {
      var key = 'folium-mod-settings:' + record.mod.modId + ':' + scope;
      var listeners = [];
      function get() {
        return freezeDeep(validateSettingsValues(schema, storageGet(key)));
      }
      return {
        get: get,
        set: function (values) {
          var next = validateSettingsValues(schema, Object.assign({}, get(), values || {}));
          storageSet(key, next);
          listeners.slice().forEach(function (fn) {
            try { fn(freezeDeep(next)); } catch (err) { /* isolate */ }
          });
          if (mount && mount.modId === record.mod.modId) mount.settingsDirty = true;
        },
        reset: function () {
          storageSet(key, defaultSettings(schema));
          if (mount && mount.modId === record.mod.modId) mount.settingsDirty = true;
        },
        onChange: function (fn) {
          listeners.push(fn);
          return function () {
            var i = listeners.indexOf(fn);
            if (i >= 0) listeners.splice(i, 1);
          };
        }
      };
    }

    function makeModStorage(record, hasPermission, permissionError) {
      var prefix = 'folium-mod-data:' + record.mod.modId + ':';
      function guard() {
        if (!hasPermission('filesystem.data')) throw permissionError('filesystem.data');
      }
      return {
        get: function (key) {
          return Promise.resolve().then(function () {
            guard();
            return storageGet(prefix + key);
          });
        },
        set: function (key, value) {
          return Promise.resolve().then(function () {
            guard();
            var raw = JSON.stringify(value);
            if (raw && raw.length > 1024 * 1024) throw new Error('storage-too-large');
            storageSet(prefix + key, value);
          });
        },
        has: function (key) {
          return Promise.resolve().then(function () {
            guard();
            return storageGet(prefix + key) !== undefined;
          });
        },
        delete: function (key) {
          return Promise.resolve().then(function () {
            guard();
            try { if (storage) storage.removeItem(prefix + key); } catch (err) { /* ignore */ }
          });
        },
        keys: function () { return Promise.resolve([]); }
      };
    }

    function makeSecrets(record) {
      if (!record.secrets) record.secrets = {};
      var listeners = [];
      return {
        get: function (key) {
          return Promise.resolve(record.secrets[key] != null ? record.secrets[key] : null);
        },
        has: function (key) { return Promise.resolve(record.secrets[key] != null); },
        set: function (key, value) {
          if (value == null || value === '') delete record.secrets[key];
          else record.secrets[key] = String(value);
          listeners.slice().forEach(function (fn) {
            try { fn(key); } catch (err) { /* isolate */ }
          });
          return Promise.resolve();
        },
        subscribe: function (listener) {
          listeners.push(listener);
          return function () {
            var i = listeners.indexOf(listener);
            if (i >= 0) listeners.splice(i, 1);
          };
        }
      };
    }

    function makePlaybackService(record, hasPermission, permissionError) {
      function state() { return lastState || {}; }
      function control(action, arg) {
        if (!hasPermission('playback.control')) {
          return Promise.reject(permissionError('playback.control'));
        }
        if (typeof e.playbackControl !== 'function') {
          return Promise.reject(new Error('playback-unavailable-in-host'));
        }
        return Promise.resolve().then(function () { return e.playbackControl(action, arg); });
      }
      return {
        getState: function () {
          var s = state();
          return freezeDeep({
            song: toFoliumSong(s.track),
            state: !s.track ? 'stopped' : (s.isPlaying ? 'playing' : 'paused'),
            position: num(s.playbackMs) / 1000,
            duration: num(s.durationMs) / 1000,
            liked: false,
            canLike: false
          });
        },
        play: function () { return control('play'); },
        pause: function () { return control('pause'); },
        toggle: function () { return control('toggle'); },
        seek: function (seconds) { return control('seek', num(seconds)); },
        seekToLyricTime: function (seconds) { return control('seekToLyricTime', num(seconds)); },
        next: function () { return control('next'); },
        previous: function () { return control('previous'); },
        playSong: function () { return Promise.reject(new Error('playback-unavailable-in-host')); },
        enqueue: function () { return Promise.resolve(false); },
        shuffleQueue: function () { return Promise.resolve(false); },
        toggleLike: function () { return Promise.resolve(false); },
        getVolume: function () { return { volume: 1, muted: false }; },
        setVolume: function () {
          return hasPermission('playback.control')
            ? Promise.resolve() : Promise.reject(permissionError('playback.control'));
        },
        setMuted: function () {
          return hasPermission('playback.control')
            ? Promise.resolve() : Promise.reject(permissionError('playback.control'));
        },
        getLoopMode: function () { return 'off'; },
        setLoopMode: function () {
          return hasPermission('playback.control')
            ? Promise.resolve() : Promise.reject(permissionError('playback.control'));
        },
        getQueue: function () {
          return freezeDeep({
            items: [], length: 0, currentIndex: -1, kind: 'queue', version: 'host-1'
          });
        },
        playQueueItem: function () { return Promise.resolve(false); },
        replaceQueue: function () {
          return Promise.reject(new Error('playback-unavailable-in-host'));
        }
      };
    }

    function scheduleEvery(record, ms, listener, mountRef) {
      var interval = Math.min(2147483647, Math.max(16, num(ms, 16)));
      if (!setIntervalFn || typeof listener !== 'function') return function () {};
      var errors = 0;
      var id = setIntervalFn(function () {
        if (isHidden()) return;
        try {
          listener();
          errors = 0;
        } catch (err) {
          errors++;
          log('error', record.mod.modId, 'every listener error: ' + err.message);
          if (errors >= LISTENER_ERROR_LIMIT) {
            clearIntervalFn(id);
            fatalMountError(record.mod.modId, err);
          }
        }
      }, interval);
      var off = function () { clearIntervalFn(id); };
      if (mountRef) mountRef.disposers.push(off);
      else record.apiDisposers.push(off);
      return off;
    }

    function emitEvent(record, type, payload) {
      var order = { highest: 0, high: 1, normal: 2, low: 3, lowest: 4 };
      record.eventHandlers
        .filter(function (h) { return h.type === type; })
        .sort(function (a, b) { return (order[a.priority] || 2) - (order[b.priority] || 2); })
        .forEach(function (h) {
          try {
            h.handler(freezeDeep(payload));
            h.errors = 0;
          } catch (err) {
            h.errors++;
            log('error', record.mod.modId, 'event ' + type + ' error: ' + err.message);
          }
        });
    }

    // ---- 載入模組（activate 只跑一次，之後快取） ----
    function loadMod(mod) {
      if (loaded[mod.modId]) return Promise.resolve(loaded[mod.modId]);
      var base = baseUrl + modBasePath(mod);
      var manifestPromise = fetchJson
        ? fetchJson(base + 'mod.json').catch(function (err) {
            var e2 = new Error('mod manifest not found: ' + base + 'mod.json');
            e2.kind = 'not-vendored';
            e2.cause = err;
            throw e2;
          })
        : Promise.resolve({ folium: 1, id: mod.modId, client: 'client.mjs' });
      return manifestPromise.then(function (manifest) {
        if (!manifest || (manifest.folium !== 1 && manifest.folium !== 2) || !manifest.client) {
          var err = new Error('invalid mod.json for ' + mod.modId);
          err.kind = 'invalid-manifest';
          throw err;
        }
        var entryUrl = base + String(manifest.client).replace(/^\.\//, '');
        return importModule(entryUrl).catch(function (err) {
          if (!err.kind) err.kind = 'load-failed';
          throw err;
        }).then(function (moduleNs) {
          var activate = moduleNs && (moduleNs.default || moduleNs.activate);
          if (typeof activate !== 'function') {
            var err = new Error('client entry has no default activate export');
            err.kind = 'invalid-entry';
            throw err;
          }
          var record = {
            mod: mod,
            manifest: manifest,
            registries: {},
            eventHandlers: [],
            apiDisposers: [],
            activateDisposer: null,
            secrets: {}
          };
          REGISTRY_NAMES.forEach(function (name) { record.registries[name] = {}; });
          var folium = createFoliumApi(record);
          return Promise.resolve()
            .then(function () { return activate(folium); })
            .then(function (disposer) {
              record.activateDisposer = typeof disposer === 'function' ? disposer : null;
              loaded[mod.modId] = record;
              return record;
            }, function (err) {
              record.apiDisposers.slice().reverse().forEach(function (fn) {
                try { fn(); } catch (e2) { /* ignore */ }
              });
              if (!err.kind) err.kind = 'activate-failed';
              throw err;
            });
        });
      });
    }

    function pickVisualizer(record) {
      var bucket = record.registries.visualizers;
      var ids = Object.keys(bucket);
      if (!ids.length) return null;
      var def = bucket[ids[0]];
      return { entryId: ids[0], def: def };
    }

    // ---- 掛載 ----
    function createInnerContainer(container, record, entryId, theme) {
      var doc = container.ownerDocument ||
        (typeof document !== 'undefined' ? document : null);
      var inner = container;
      if (doc && typeof doc.createElement === 'function' &&
          typeof container.appendChild === 'function') {
        var hostEl = doc.createElement('div');
        hostEl.className = 'folium-mod-host';
        hostEl.style.cssText = 'position:absolute;inset:0;overflow:hidden;';
        if (hostEl.dataset) {
          hostEl.dataset.foliumOwner = record.mod.modId;
          hostEl.dataset.foliumKind = 'visualizer';
          hostEl.dataset.foliumEntry = record.mod.modId + ':' + entryId;
        }
        setThemeVars(hostEl, theme);
        container.appendChild(hostEl);
        if (typeof hostEl.attachShadow === 'function' && e.useShadow !== false) {
          try {
            var shadow = hostEl.attachShadow({ mode: 'open' });
            inner = doc.createElement('div');
            inner.style.cssText = 'position:absolute;inset:0;overflow:hidden;';
            shadow.appendChild(inner);
            return { hostEl: hostEl, inner: inner };
          } catch (err) { /* fall through to light DOM */ }
        }
        inner = hostEl;
        return { hostEl: hostEl, inner: inner };
      }
      return { hostEl: container, inner: container };
    }

    function setThemeVars(el, theme) {
      if (!el || !el.style || typeof el.style.setProperty !== 'function' || !theme) return;
      el.style.setProperty('--folium-bg', theme.backgroundColor);
      el.style.setProperty('--folium-primary', theme.primaryColor);
      el.style.setProperty('--folium-secondary', theme.secondaryColor);
      el.style.setProperty('--folium-accent', theme.accentColor);
      el.style.setProperty('--folium-font', resolveFontStack(theme));
    }

    function snapshotFromState(state) {
      var lines = toFoliumLines(state.lyrics, {
        durationMs: state.durationMs,
        convertText: state.convertText
      });
      return {
        lines: lines,
        song: toFoliumSong(state.track),
        seed: state.track && state.track.id != null ? String(state.track.id) : null
      };
    }

    function stateKey(state) {
      return [
        state.track && state.track.id != null ? String(state.track.id) : '',
        state.lyricsKey || '',
        Array.isArray(state.lyrics) ? state.lyrics.length : 0
      ].join('|');
    }

    function mountVisualizer(record, picked, container, state) {
      var snapshot = snapshotFromState(state);
      var theme = toFoliumTheme(state.theme);
      var created = createInnerContainer(container, record, picked.entryId, theme);
      var settingsKey = 'folium-mod-settings:' + record.mod.modId +
        ':visualizer:' + picked.entryId;
      var settingsValues = freezeDeep(validateSettingsValues(
        picked.def.settings,
        Object.assign({}, storageGet(settingsKey) || {}, state.settingsValues || {})));
      var display = toFoliumDisplay(state.display);
      var surface = freezeDeep({
        transparent: state.transparentBackdrop === true,
        hostBackground: state.transparentBackdrop !== true
      });

      var m = {
        modId: record.mod.modId,
        styleId: record.mod.styleId,
        record: record,
        def: picked.def,
        entryId: picked.entryId,
        container: container,
        hostEl: created.hostEl,
        inner: created.inner,
        lines: snapshot.lines,
        song: snapshot.song,
        seed: snapshot.seed,
        key: stateKey(state),
        theme: theme,
        display: display,
        surface: surface,
        settingsValues: settingsValues,
        settingsDirty: false,
        coverUrl: state.coverUrl || null,
        durationSec: num(state.durationMs) / 1000,
        lyricTimeSec: num(state.lyricTimeMs) / 1000,
        playbackSec: num(state.playbackMs) / 1000,
        isPlaying: state.isPlaying === true,
        lineIndex: -1,
        disposers: [],
        onDisposeFns: [],
        listeners: { change: [], frame: [], lyricTime: [], resize: [] },
        disposeMount: null,
        disposed: false,
        lastSize: null,
        resizeObserver: null,
        audioPulse: 0,
        audioBands: { bass: 0, lowMid: 0, mid: 0, vocal: 0, treble: 0 },
        lastWordKey: '',
        fatal: false
      };
      m.lineIndex = lineIndexAt(m.lines, m.lyricTimeSec);

      function addListener(kind, fn) {
        if (typeof fn !== 'function') throw new TypeError(kind + ' listener must be a function');
        var entry = { fn: fn, errors: 0 };
        m.listeners[kind].push(entry);
        return function () {
          var i = m.listeners[kind].indexOf(entry);
          if (i >= 0) m.listeners[kind].splice(i, 1);
        };
      }

      var ctx = {
        lines: m.lines,
        song: m.song,
        staticMode: false,
        staticLineIndex: null,
        seed: m.seed,
        isPreview: false,
        lyricTime: { get: function () { return m.lyricTimeSec; } },
        // 相容 Folium 1.3 sample clients：舊版時鐘名稱與變更訂閱入口。
        currentTime: {
          get: function () { return m.lyricTimeSec; },
          on: function (event, fn) {
            return event === 'change' ? addListener('lyricTime', fn) : function () {};
          }
        },
        playbackTime: { get: function () { return m.playbackSec; } },
        getDuration: function () { return m.durationSec; },
        getLineIndex: function () { return m.lineIndex; },
        isPaused: function () { return !m.isPlaying || isHidden(); },
        getTheme: function () { return m.theme; },
        getColors: function () {
          var th = m.theme || {};
          return freezeDeep({
            text: th.primaryColor || '#ffffff',
            primary: th.primaryColor || '#ffffff',
            secondary: th.secondaryColor || '#aaaaaa',
            accent: th.accentColor || '#1ed760',
            background: th.backgroundColor || '#101010'
          });
        },
        getSubtitleTheme: function () { return m.theme; },
        getCoverUrl: function () { return m.coverUrl; },
        getDisplay: function () { return m.display; },
        getSettings: function () { return m.settingsValues; },
        getSurface: function () { return m.surface; },
        getLayout: function () { return null; },
        audio: {
          getPower: function () {
            return Math.min(1, m.audioBands.bass * 0.7 + m.audioBands.lowMid * 0.5);
          },
          getBands: function () { return m.audioBands; },
          getSpectrum: function () { return null; }
        },
        onChange: function (fn) { return addListener('change', fn); },
        subscribe: function (fn) { return addListener('change', fn); },
        onFrame: function (fn) { return addListener('frame', fn); },
        onLyricTime: function (fn) { return addListener('lyricTime', fn); },
        onPlaybackTime: function (fn) { return addListener('lyricTime', fn); },
        onResize: function (fn) {
          var off = addListener('resize', fn);
          if (m.lastSize) {
            try { fn(m.lastSize); } catch (err) { listenerError(m, err); }
          }
          return off;
        },
        every: function (ms, fn) { return scheduleEvery(record, ms, fn, m); },
        onDispose: function (fn) {
          if (typeof fn !== 'function') return;
          if (m.disposed) {
            try { fn(); } catch (err) { /* ignore */ }
          } else {
            m.onDisposeFns.push(fn);
          }
        }
      };
      m.ctx = ctx;

      // ResizeObserver（有才用；沒有靠 update() 輪詢尺寸）
      var RO = e.ResizeObserver ||
        (typeof ResizeObserver !== 'undefined' ? ResizeObserver : null);
      if (RO && m.inner && typeof m.inner === 'object') {
        try {
          m.resizeObserver = new RO(function (entries) {
            var rect = entries && entries[0] && entries[0].contentRect;
            if (rect) notifyResize(m, rect.width, rect.height);
          });
          m.resizeObserver.observe(m.inner);
        } catch (err) { m.resizeObserver = null; }
      }
      notifyResize(m,
        num(m.inner && m.inner.clientWidth) || num(container.clientWidth),
        num(m.inner && m.inner.clientHeight) || num(container.clientHeight));

      mount = m;
      var mountResult;
      try {
        mountResult = picked.def.mount(m.inner, ctx);
      } catch (err) {
        disposeMount(m);
        if (mount === m) mount = null;
        if (!err.kind) err.kind = 'mount-failed';
        throw err;
      }
      if (mountResult && typeof mountResult.then === 'function') {
        mountResult.then(function (disposer) {
          if (m.disposed) {
            if (typeof disposer === 'function') {
              try { disposer(); } catch (err) { /* ignore */ }
            }
          } else {
            m.disposeMount = typeof disposer === 'function' ? disposer : null;
          }
        }, function (err) {
          if (!m.disposed) fatalMountError(m.modId, err);
        });
      } else {
        m.disposeMount = typeof mountResult === 'function' ? mountResult : null;
      }
      return m;
    }

    function notifyResize(m, width, height) {
      if (!(width > 0) || !(height > 0)) return;
      if (m.lastSize && m.lastSize.width === width && m.lastSize.height === height) return;
      m.lastSize = { width: width, height: height };
      fireListeners(m, 'resize', [m.lastSize]);
    }

    function listenerError(m, err) {
      log('error', m.modId, 'listener error: ' + (err && err.message ? err.message : err));
    }

    function fireListeners(m, kind, args) {
      m.listeners[kind].slice().forEach(function (entry) {
        if (m.disposed) return;
        try {
          entry.fn.apply(null, args);
          entry.errors = 0;
        } catch (err) {
          entry.errors++;
          listenerError(m, err);
          if (entry.errors >= LISTENER_ERROR_LIMIT && !m.fatal) {
            fatalMountError(m.modId, err);
          }
        }
      });
    }

    function fatalMountError(modId, err) {
      if (mount && mount.modId === modId && !mount.fatal) {
        mount.fatal = true;
        var m = mount;
        unmountCurrent();
        if (!err.kind) err.kind = 'runtime-failed';
        reportError(err.kind, modId, err);
        void m;
      }
    }

    function disposeMount(m) {
      if (m.disposed) return;
      m.disposed = true;
      if (m.resizeObserver) {
        try { m.resizeObserver.disconnect(); } catch (err) { /* ignore */ }
        m.resizeObserver = null;
      }
      if (typeof m.disposeMount === 'function') {
        try { m.disposeMount(); } catch (err) { listenerError(m, err); }
      }
      m.onDisposeFns.slice().reverse().forEach(function (fn) {
        try { fn(); } catch (err) { listenerError(m, err); }
      });
      m.disposers.slice().reverse().forEach(function (fn) {
        try { fn(); } catch (err) { /* ignore */ }
      });
      if (m.hostEl && m.hostEl !== m.container &&
          typeof m.hostEl.remove === 'function') {
        try { m.hostEl.remove(); } catch (err) { /* ignore */ }
      } else if (m.inner && typeof m.inner.replaceChildren === 'function') {
        try { m.inner.replaceChildren(); } catch (err) { /* ignore */ }
      }
    }

    function unmountCurrent() {
      stopRaf();
      if (mount) {
        var m = mount;
        mount = null;
        disposeMount(m);
      }
    }

    // ---- rAF 主迴圈：播放中且可見才跑；暫停/隱藏停 ----
    function startRaf() {
      if (rafId != null || !raf || !mount) return;
      var step = function () {
        rafId = null;
        if (!mount || mount.disposed) return;
        if (isHidden()) return; // update() 會在可見時重啟
        tickFrame();
        if (mount && !mount.disposed && mount.isPlaying && !isHidden()) {
          rafId = raf(step);
        }
      };
      rafId = raf(step);
    }
    function stopRaf() {
      if (rafId != null && cancelRaf) cancelRaf(rafId);
      rafId = null;
    }

    function refreshState(state, forceChange) {
      var m = mount;
      if (!m) return;
      var changed = !!forceChange;
      var prevTime = m.lyricTimeSec;
      var prevIndex = m.lineIndex;
      var prevPlaying = m.isPlaying;

      m.lyricTimeSec = num(state.lyricTimeMs) / 1000;
      m.playbackSec = num(state.playbackMs) / 1000;
      m.isPlaying = state.isPlaying === true;
      m.durationSec = num(state.durationMs) / 1000;
      m.lineIndex = lineIndexAt(m.lines, m.lyricTimeSec);

      var theme = toFoliumTheme(state.theme);
      if (JSON.stringify(theme) !== JSON.stringify(m.theme)) {
        m.theme = theme;
        setThemeVars(m.hostEl, theme);
        changed = true;
        emitEvent(m.record, 'theme.changed', { theme: theme });
      }
      var display = toFoliumDisplay(state.display);
      if (JSON.stringify(display) !== JSON.stringify(m.display)) {
        m.display = display;
        changed = true;
      }
      var surface = {
        transparent: state.transparentBackdrop === true,
        hostBackground: state.transparentBackdrop !== true
      };
      if (surface.transparent !== m.surface.transparent) {
        m.surface = freezeDeep(surface);
        changed = true;
      }
      var coverUrl = state.coverUrl || null;
      if (coverUrl !== m.coverUrl) { m.coverUrl = coverUrl; changed = true; }
      if (m.settingsDirty) {
        m.settingsDirty = false;
        var settingsKey = 'folium-mod-settings:' + m.modId +
          ':visualizer:' + m.entryId;
        m.settingsValues = freezeDeep(validateSettingsValues(
          m.def.settings, storageGet(settingsKey)));
        changed = true;
      }
      if (m.lineIndex !== prevIndex || m.isPlaying !== prevPlaying) changed = true;
      if (m.isPlaying !== prevPlaying) {
        emitEvent(m.record, 'playback.stateChanged', {
          state: m.isPlaying ? 'playing' : 'paused'
        });
      }
      updateAudio(m, state);
      if (m.lyricTimeSec !== prevTime) {
        fireListeners(m, 'lyricTime', [m.lyricTimeSec]);
      }
      if (changed) fireListeners(m, 'change', []);
    }

    // 合成音訊頻段：逐字/逐行 onset 脈衝衰減＋播放律動。
    // Spotify SDK 無 PCM；這是宿主 shim，模組讀到的形狀與 Folia 相同。
    function updateAudio(m, state) {
      var bands = m.audioBands;
      if (!m.isPlaying || isHidden()) {
        m.audioPulse *= 0.8;
      } else {
        var line = m.lineIndex >= 0 ? m.lines[m.lineIndex] : null;
        var wordKey = '';
        if (line) {
          for (var i = 0; i < line.words.length; i++) {
            if (m.lyricTimeSec >= line.words[i].startTime) {
              wordKey = m.lineIndex + ':' + i;
            }
          }
        }
        if (wordKey && wordKey !== m.lastWordKey) {
          m.audioPulse = wordKey.endsWith(':0') ? 1 : Math.max(m.audioPulse, 0.65);
          m.lastWordKey = wordKey;
        }
        m.audioPulse *= 0.92;
      }
      var t = m.lyricTimeSec;
      var groove = m.isPlaying && !isHidden()
        ? 0.22 + 0.13 * Math.sin(t * Math.PI * 2 * 1.9) +
          0.07 * Math.sin(t * Math.PI * 2 * 3.7 + 1.3)
        : 0;
      var p = Math.min(1, Math.max(0, m.audioPulse));
      bands.bass = clamp01(groove + p * 0.75);
      bands.lowMid = clamp01(groove * 0.8 + p * 0.55);
      bands.mid = clamp01(groove * 0.65 + p * 0.4);
      bands.vocal = clamp01(groove * 0.55 + p * 0.35);
      bands.treble = clamp01(groove * 0.4 + p * 0.3);
      void state;
    }
    function clamp01(v) { return Math.min(1, Math.max(0, v)); }

    function tickFrame() {
      if (!mount || mount.disposed) return;
      if (lastGetState) {
        var state = lastGetState();
        if (state) {
          lastState = state;
          if (stateKey(state) !== mount.key) {
            remountForState(state);
            return;
          }
          refreshState(state, false);
        }
      }
      if (mount && !mount.disposed) {
        fireListeners(mount, 'frame', [nowFn()]);
      }
    }

    function remountForState(state) {
      var m = mount;
      if (!m) return;
      var record = m.record;
      var picked = { entryId: m.entryId, def: m.def };
      var container = m.container;
      unmountCurrent();
      try {
        mountVisualizer(record, picked, container, state);
      } catch (err) {
        reportError(err.kind || 'mount-failed', record.mod.modId, err);
        return;
      }
      emitEvent(record, 'playback.songChanged', { song: mount.song });
      emitEvent(record, 'lyrics.loaded', { song: mount.song, lines: mount.lines });
      refreshState(state, true);
      if (mount && mount.isPlaying && !isHidden()) startRaf();
    }

    // ---- 對外 API ----
    function mountStyle(options) {
      var opts = options || {};
      var requestId = ++mountRequestId;
      var mod = modForStyle(opts.styleId);
      if (!mod) {
        return Promise.reject(Object.assign(
          new Error('no folium mod for style ' + opts.styleId), { kind: 'no-mod' }));
      }
      lastGetState = typeof opts.getState === 'function' ? opts.getState : lastGetState;
      lastOnError = typeof opts.onError === 'function' ? opts.onError : lastOnError;
      var state = lastGetState ? lastGetState() : {};
      lastState = state;
      if (mount && mount.modId === mod.modId && mount.container === opts.container) {
        if (stateKey(state) !== mount.key) remountForState(state);
        else {
          refreshState(state, true);
          if (mount.isPlaying && !isHidden()) startRaf();
        }
        return Promise.resolve({ modId: mod.modId, entryId: mount.entryId });
      }
      unmountCurrent();
      return loadMod(mod).then(function (record) {
        if (requestId !== mountRequestId) return { stale: true, modId: mod.modId };
        var picked = pickVisualizer(record);
        if (!picked) {
          var err = new Error('mod registered no visualizer: ' + mod.modId);
          err.kind = 'no-visualizer';
          throw err;
        }
        var freshState = lastGetState ? lastGetState() : state;
        lastState = freshState;
        mountVisualizer(record, picked, opts.container, freshState);
        emitEvent(record, 'visualizer.modeChanged', {
          mode: 'mod:' + mod.modId + ':' + picked.entryId
        });
        emitEvent(record, 'lyrics.loaded', { song: mount.song, lines: mount.lines });
        refreshState(freshState, true);
        if (mount.isPlaying && !isHidden()) startRaf();
        return { modId: mod.modId, entryId: picked.entryId };
      }).catch(function (err) {
        if (requestId !== mountRequestId) return { stale: true, modId: mod.modId };
        reportError(err.kind || 'load-failed', mod.modId, err);
        throw err;
      });
    }

    // 播放時鐘餵入（script.js 舞台時鐘每 120ms 呼叫）：
    // 換歌/換歌詞重掛載、暫停/隱藏停 rAF、恢復播放重啟、seek 通知。
    function update() {
      if (!mount || !lastGetState) return;
      var state = lastGetState();
      if (!state) return;
      lastState = state;
      if (stateKey(state) !== mount.key) {
        remountForState(state);
        return;
      }
      var wasPlaying = mount.isPlaying;
      refreshState(state, false);
      notifyResize(mount,
        num(mount.inner && mount.inner.clientWidth) || num(mount.container.clientWidth),
        num(mount.inner && mount.inner.clientHeight) || num(mount.container.clientHeight));
      if (mount.isPlaying && !isHidden()) {
        startRaf();
      } else {
        stopRaf();
        if (wasPlaying !== mount.isPlaying) {
          // 暫停當下補一幀，讓模組 settle
          fireListeners(mount, 'frame', [nowFn()]);
        }
      }
    }

    function unmount() {
      mountRequestId++;
      unmountCurrent();
    }

    function dispose() {
      mountRequestId++;
      unmountCurrent();
      Object.keys(loaded).forEach(function (modId) {
        var record = loaded[modId];
        if (typeof record.activateDisposer === 'function') {
          try { record.activateDisposer(); } catch (err) { /* ignore */ }
        }
        record.apiDisposers.slice().reverse().forEach(function (fn) {
          try { fn(); } catch (err) { /* ignore */ }
        });
      });
      loaded = {};
    }

    return {
      mountStyle: mountStyle,
      update: update,
      unmount: unmount,
      dispose: dispose,
      isMounted: function () { return !!mount && !mount.disposed; },
      activeModId: function () { return mount ? mount.modId : null; },
      activeStyleId: function () { return mount ? mount.styleId : null; },
      _loadedModIds: function () { return Object.keys(loaded); }
    };
  }

  return {
    MOD_CATALOG: MOD_CATALOG,
    modForStyle: modForStyle,
    modBasePath: modBasePath,
    toFoliumLines: toFoliumLines,
    toFoliumSong: toFoliumSong,
    toFoliumTheme: toFoliumTheme,
    toFoliumDisplay: toFoliumDisplay,
    defaultSettings: defaultSettings,
    validateSettingsValues: validateSettingsValues,
    segmentWords: segmentWords,
    buildWordColorRanges: buildWordColorRanges,
    resolveWordColor: resolveWordColor,
    getLineRenderEndTime: getLineRenderEndTime,
    getUpcomingLine: getUpcomingLine,
    getUpcomingLines: getUpcomingLines,
    getRecentCompletedLine: getRecentCompletedLine,
    resolveFontStack: resolveFontStack,
    resolveFontWeight: resolveFontWeight,
    parseLyricsTrack: parseLyricsTrack,
    lineIndexAt: lineIndexAt,
    createHost: createHost
  };
});

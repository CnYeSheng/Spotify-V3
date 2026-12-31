// Tauri App 入口（第一批：最小骨架）。
//
// 前端直接使用既有 public/（124 種歌詞樣式全保留，WebView GPU 合成），
// API 由 public/js/modules/api-router.js 依 apiMode 改寫到
// api-live.lljxk.org（預設）或 127.0.0.1:3000（local，第二批包後端）。
// 本批不註冊任何自訂 command，capabilities 亦維持最小權限。

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

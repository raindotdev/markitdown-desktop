#[cfg(target_os = "android")]
mod android;
#[cfg(not(target_os = "android"))]
mod desktop;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default().plugin(tauri_plugin_clipboard_manager::init());
    #[cfg(target_os = "android")]
    let builder = builder
        .plugin(android::init())
        .invoke_handler(tauri::generate_handler![
            android::open_android_documents,
            android::convert_android_document,
            android::save_android_markdown
        ]);
    #[cfg(not(target_os = "android"))]
    let builder =
        builder
            .plugin(tauri_plugin_dialog::init())
            .invoke_handler(tauri::generate_handler![
                desktop::convert_document,
                desktop::export_markdown
            ]);
    builder
        .run(tauri::generate_context!())
        .expect("could not start markdwn");
}

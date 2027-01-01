#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use markitdown_desktop::{convert_file, save_markdown};
use std::path::Path;

#[tauri::command]
async fn convert_document(path: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        convert_file(Path::new(&path)).map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
async fn export_markdown(path: String, markdown: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        save_markdown(Path::new(&path), &markdown).map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .invoke_handler(tauri::generate_handler![convert_document, export_markdown])
        .run(tauri::generate_context!())
        .expect("could not start markdwn");
}

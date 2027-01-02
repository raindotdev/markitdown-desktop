use markitdown_desktop::{convert_file, save_markdown};
use std::path::Path;

#[tauri::command]
pub async fn convert_document(path: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        convert_file(Path::new(&path)).map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn export_markdown(path: String, markdown: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        save_markdown(Path::new(&path), &markdown).map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

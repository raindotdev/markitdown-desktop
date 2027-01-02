use markitdown_desktop::{INPUT_LIMIT, convert_reader};
use serde::Deserialize;
use serde_json::json;
use std::{fs, path::Path};
use tauri::{
    Manager, State, Wry,
    plugin::{Builder, PluginHandle, TauriPlugin},
};

type Documents = PluginHandle<Wry>;

pub fn init() -> TauriPlugin<Wry> {
    Builder::new("android-documents")
        .setup(|app, api| {
            app.manage(api.register_android_plugin(
                "io.github.raindotdev.MarkItDownStudio",
                "DocumentsPlugin",
            )?);
            Ok(())
        })
        .build()
}

#[derive(Deserialize, serde::Serialize)]
pub struct PickedDocument {
    uri: String,
    name: String,
}

#[derive(Deserialize)]
struct Selection {
    documents: Vec<PickedDocument>,
}

#[derive(Deserialize)]
struct StagedDocument {
    path: String,
}

#[derive(Deserialize)]
struct SavedDocument {
    name: Option<String>,
}

#[tauri::command]
pub async fn open_android_documents(
    documents: State<'_, Documents>,
) -> Result<Vec<PickedDocument>, String> {
    let result: Selection = documents
        .run_mobile_plugin_async("pick", ())
        .await
        .map_err(|error| error.to_string())?;
    Ok(result.documents)
}

#[tauri::command]
pub async fn convert_android_document(
    documents: State<'_, Documents>,
    document: PickedDocument,
) -> Result<String, String> {
    let staged: StagedDocument = documents
        .run_mobile_plugin_async(
            "stage",
            json!({ "uri": document.uri, "limit": INPUT_LIMIT }),
        )
        .await
        .map_err(|error| error.to_string())?;
    tauri::async_runtime::spawn_blocking(move || {
        let file = fs::File::open(&staged.path);
        let removed = fs::remove_file(&staged.path);
        let file =
            file.map_err(|error| format!("Could not read the selected document: {error}"))?;
        removed.map_err(|error| format!("Could not clear the temporary file: {error}"))?;
        convert_reader(file, Path::new(&document.name)).map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn save_android_markdown(
    documents: State<'_, Documents>,
    name: String,
    markdown: String,
) -> Result<Option<String>, String> {
    let result: SavedDocument = documents
        .run_mobile_plugin_async("save", json!({ "name": name, "markdown": markdown }))
        .await
        .map_err(|error| error.to_string())?;
    Ok(result.name)
}

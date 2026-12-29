#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::{Mutex, MutexGuard, PoisonError};

use astrolabe_store::{Loaded, Store};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

type Shared<'a> = State<'a, Mutex<Store>>;
type Answer<T> = Result<T, String>;

fn open<'a>(store: &'a Shared<'_>) -> MutexGuard<'a, Store> {
    store.lock().unwrap_or_else(PoisonError::into_inner)
}

fn message(error: impl ToString) -> String {
    error.to_string()
}

#[tauri::command]
fn load(store: Shared, stamp: &str) -> Answer<Loaded> {
    open(&store).load(stamp).map_err(message)
}

#[tauri::command]
fn save(store: Shared, text: &str, stamp: &str) -> Answer<()> {
    open(&store).save(text, stamp).map_err(message)
}

#[tauri::command]
fn replace(store: Shared, text: &str, kind: &str, stamp: &str) -> Answer<()> {
    open(&store).replace(text, kind, stamp).map_err(message)
}

#[tauri::command]
fn backups(store: Shared) -> Answer<Vec<String>> {
    open(&store).backups().map_err(message)
}

#[tauri::command]
fn read_backup(store: Shared, name: &str) -> Answer<String> {
    open(&store).read_backup(name).map_err(message)
}

/// Returns false when the user cancels.
#[tauri::command]
async fn export_data(app: AppHandle, name: String) -> Answer<bool> {
    let Some(file) = app
        .dialog()
        .file()
        .add_filter("Données Astrolabe", &["json"])
        .set_file_name(name)
        .blocking_save_file()
    else {
        return Ok(false);
    };
    let path = file.into_path().map_err(message)?;
    open(&app.state()).export(&path).map_err(message)?;
    Ok(true)
}

/// Returns nothing when the user cancels. The interface checks the text before `replace`.
#[tauri::command]
async fn pick_import(app: AppHandle) -> Answer<Option<String>> {
    let Some(file) = app
        .dialog()
        .file()
        .add_filter("Données Astrolabe", &["json"])
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = file.into_path().map_err(message)?;
    std::fs::read_to_string(path).map(Some).map_err(message)
}

#[tauri::command]
fn open_folder(app: AppHandle, store: Shared) -> Answer<()> {
    let dir = open(&store).dir().to_string_lossy().into_owned();
    app.opener().open_path(dir, None::<&str>).map_err(message)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            app.manage(Mutex::new(Store::new(dir)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load,
            save,
            replace,
            backups,
            read_backup,
            export_data,
            pick_import,
            open_folder
        ])
        .run(tauri::generate_context!())
        .expect("Astrolabe n'a pas pu démarrer");
}

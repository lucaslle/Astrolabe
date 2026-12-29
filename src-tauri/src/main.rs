#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod update;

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

/// Same items as a Mac app, in French. « Quitter » closes the window like the red button,
/// so the interface finishes its writes first.
#[cfg(target_os = "macos")]
fn set_menu(app: &tauri::App) -> tauri::Result<()> {
    use tauri::menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder};

    let quit = MenuItemBuilder::with_id("quit", "Quitter Astrolabe")
        .accelerator("Cmd+Q")
        .build(app)?;
    let main = SubmenuBuilder::new(app, "Astrolabe")
        .about_with_text("À propos d'Astrolabe", None)
        .separator()
        .hide_with_text("Masquer Astrolabe")
        .hide_others_with_text("Masquer les autres")
        .show_all_with_text("Tout afficher")
        .separator()
        .item(&quit)
        .build()?;
    let edit = SubmenuBuilder::new(app, "Édition")
        .undo_with_text("Annuler")
        .redo_with_text("Rétablir")
        .separator()
        .cut_with_text("Couper")
        .copy_with_text("Copier")
        .paste_with_text("Coller")
        .select_all_with_text("Tout sélectionner")
        .build()?;
    let window = SubmenuBuilder::new(app, "Fenêtre")
        .minimize_with_text("Réduire")
        .fullscreen_with_text("Plein écran")
        .close_window_with_text("Fermer")
        .build()?;
    app.set_menu(
        MenuBuilder::new(app)
            .items(&[&main, &edit, &window])
            .build()?,
    )?;
    app.on_menu_event(|app, event| {
        if event.id() == "quit" {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.close();
            }
        }
    });
    Ok(())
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
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(update::Waiting::default())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            app.manage(Mutex::new(Store::new(dir)));
            #[cfg(target_os = "macos")]
            set_menu(app)?;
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
            open_folder,
            update::check_update,
            update::install_update
        ])
        .run(tauri::generate_context!())
        .expect("Astrolabe n'a pas pu démarrer");
}

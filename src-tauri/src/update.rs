use std::sync::{Mutex, PoisonError};

use serde::Serialize;
use tauri::{AppHandle, State};
use tauri_plugin_updater::{Update, UpdaterExt};

use crate::{message, open, Answer, Shared};

/// The update shown to the user, kept until they decide.
#[derive(Default)]
pub struct Waiting(Mutex<Option<Update>>);

#[derive(Serialize)]
pub struct Found {
    version: String,
    notes: String,
}

#[tauri::command]
pub async fn check_update(app: AppHandle, waiting: State<'_, Waiting>) -> Answer<Option<Found>> {
    let update = app
        .updater()
        .map_err(message)?
        .check()
        .await
        .map_err(message)?;
    let found = update.as_ref().map(|u| Found {
        version: u.version.clone(),
        notes: u.body.clone().unwrap_or_default(),
    });
    *waiting.0.lock().unwrap_or_else(PoisonError::into_inner) = update;
    Ok(found)
}

/// Downloads, checks the signature, backs up the data, then installs and restarts.
#[tauri::command]
pub async fn install_update(
    app: AppHandle,
    store: Shared<'_>,
    waiting: State<'_, Waiting>,
    stamp: String,
) -> Answer<()> {
    let update = waiting
        .0
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .clone();
    let update = update.ok_or("Aucune mise à jour à installer.")?;
    let bytes = update.download(|_, _| {}, || {}).await.map_err(message)?;
    open(&store).backup("maj", &stamp).map_err(message)?;
    update.install(bytes).map_err(message)?;
    app.restart()
}

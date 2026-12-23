//! Asks before the window closes or the app quits while there are unsaved changes.

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter, Manager, WebviewWindow, Window, WindowEvent};

static UNSAVED_CHANGES: AtomicBool = AtomicBool::new(false);

/// The window tells here whether anything would be lost.
#[tauri::command]
pub fn set_unsaved_changes(unsaved: bool) {
    UNSAVED_CHANGES.store(unsaved, Ordering::SeqCst);
}

/// Close the window without asking. Called when the user has answered.
#[tauri::command]
pub fn close_window(window: WebviewWindow) -> Result<(), String> {
    UNSAVED_CHANGES.store(false, Ordering::SeqCst);
    window.destroy().map_err(|error| error.to_string())
}

pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if let WindowEvent::CloseRequested { api, .. } = event {
        if UNSAVED_CHANGES.load(Ordering::SeqCst) {
            api.prevent_close();
            ask(window.app_handle());
        }
    }
}

fn ask(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        let _ = window.emit("confirm-close", ());
    }
}

#[cfg(not(target_os = "macos"))]
pub fn ask_before_quit(_app: &AppHandle) {}

#[cfg(target_os = "macos")]
pub use macos::ask_before_quit;

/// Quit in the menu, in the Dock and at log out do not close the window first. macOS asks the
/// app's delegate instead, and the one from Tauri has no answer to that question yet.
#[cfg(target_os = "macos")]
mod macos {
    use super::{ask, UNSAVED_CHANGES};
    use objc2::ffi::class_addMethod;
    use objc2::runtime::{AnyClass, AnyObject, Imp, Sel};
    use objc2::{sel, MainThreadMarker};
    use objc2_app_kit::{NSApplication, NSApplicationTerminateReply};
    use std::sync::{atomic::Ordering, OnceLock};
    use tauri::AppHandle;

    static APP: OnceLock<AppHandle> = OnceLock::new();

    extern "C-unwind" fn should_terminate(
        _delegate: *mut AnyObject,
        _selector: Sel,
        _sender: *mut AnyObject,
    ) -> NSApplicationTerminateReply {
        match APP.get() {
            Some(app) if UNSAVED_CHANGES.load(Ordering::SeqCst) => {
                ask(app);
                NSApplicationTerminateReply::TerminateCancel
            }
            _ => NSApplicationTerminateReply::TerminateNow,
        }
    }

    pub fn ask_before_quit(app: &AppHandle) {
        let Some(main_thread) = MainThreadMarker::new() else {
            return;
        };
        let application = NSApplication::sharedApplication(main_thread);
        let Some(delegate) = application.delegate() else {
            return;
        };
        let _ = APP.set(app.clone());

        let delegate: &AnyObject = (*delegate).as_ref();
        let class: *const AnyClass = delegate.class();
        // SAFETY: the function has the signature AppKit expects for this selector: "Q" is the
        // unsigned reply, "@:@" the delegate, the selector and the sender. If the delegate already
        // has the method, nothing is replaced.
        unsafe {
            let method: Imp = std::mem::transmute(
                should_terminate
                    as extern "C-unwind" fn(
                        *mut AnyObject,
                        Sel,
                        *mut AnyObject,
                    ) -> NSApplicationTerminateReply,
            );
            class_addMethod(
                class.cast_mut(),
                sel!(applicationShouldTerminate:),
                method,
                c"Q@:@".as_ptr(),
            );
        }
    }
}

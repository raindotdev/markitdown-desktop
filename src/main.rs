#![cfg_attr(target_os = "windows", windows_subsystem = "windows")]

use eframe::egui::{self, Key, KeyboardShortcut, Modifiers};
use markitdown_desktop::{ConversionError, convert_file, save_markdown};
use std::{
    ffi::OsStr,
    path::{Path, PathBuf},
    sync::mpsc::{self, Receiver, TryRecvError},
    thread,
};

const TITLE: &str = "MarkItDown Desktop";
const APP_ID: &str = "io.github.raindotdev.MarkItDownDesktop";
const PREVIEW_BYTES: usize = 32 * 1024;
const OPEN: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::O);
const SAVE: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::S);

#[derive(Default)]
enum View {
    #[default]
    Start,
    Converting {
        path: PathBuf,
        result: Receiver<Result<String, ConversionError>>,
    },
    Failed(PathBuf),
    Ready {
        path: PathBuf,
        markdown: String,
    },
}

impl View {
    fn path(&self) -> Option<&Path> {
        match self {
            Self::Start => None,
            Self::Converting { path, .. } | Self::Failed(path) | Self::Ready { path, .. } => {
                Some(path)
            }
        }
    }
}

struct Desktop {
    view: View,
    status: String,
}

impl Desktop {
    fn new() -> Self {
        Self {
            view: View::Start,
            status: "Open a local file to get started.".into(),
        }
    }

    fn start_conversion(&mut self, path: PathBuf, ctx: &egui::Context) {
        let ctx = ctx.clone();
        let input = path.clone();
        let (send, result) = mpsc::channel();
        match thread::Builder::new()
            .name("convert".into())
            .spawn(move || {
                let _ = send.send(convert_file(&input));
                ctx.request_repaint();
            }) {
            Ok(_) => {
                self.view = View::Converting { path, result };
                self.status = "Converting…".into();
            }
            Err(error) => {
                self.view = View::Failed(path);
                self.status = format!("Could not start conversion: {error}");
            }
        }
    }

    fn poll_conversion(&mut self, ctx: &egui::Context) {
        let View::Converting { path, result } = &self.view else {
            return;
        };
        let outcome = match result.try_recv() {
            Ok(result) => result.map_err(|error| error.to_string()),
            Err(TryRecvError::Disconnected) => Err("The conversion ended unexpectedly.".into()),
            Err(TryRecvError::Empty) => {
                ctx.request_repaint_after(std::time::Duration::from_millis(150));
                return;
            }
        };
        match outcome {
            Ok(markdown) => {
                self.view = View::Ready {
                    path: path.clone(),
                    markdown,
                };
                self.status = "Conversion complete. Copy or save the Markdown.".into();
            }
            Err(error) => {
                self.view = View::Failed(path.clone());
                self.status = error;
            }
        }
    }
}

impl eframe::App for Desktop {
    fn ui(&mut self, ui: &mut egui::Ui, frame: &mut eframe::Frame) {
        let ctx = ui.ctx().clone();
        self.poll_conversion(&ctx);
        let busy = matches!(self.view, View::Converting { .. });
        let open = ctx.input_mut(|input| input.consume_shortcut(&OPEN));
        let save = ctx.input_mut(|input| input.consume_shortcut(&SAVE));
        let dropped = ctx.input(|input| input.raw.dropped_files.clone());
        if !busy {
            match dropped.as_slice() {
                [file] => self.start_conversion(file.path().to_path_buf(), &ctx),
                [] => {}
                _ => self.status = "Open or drop one file at a time.".into(),
            }
        }

        let busy = matches!(self.view, View::Converting { .. });
        egui::Frame::new().inner_margin(20).show(ui, |ui| {
            ui.heading("Convert to Markdown");
            ui.label("Open a PDF, Office document, HTML file, or other local document.");
            ui.add_space(12.0);
            ui.horizontal(|ui| {
                if (ui
                    .add_enabled(!busy, egui::Button::new("Open File…"))
                    .clicked()
                    || open)
                    && !busy
                    && let Some(path) = rfd::FileDialog::new().set_parent(frame).pick_file()
                {
                    self.start_conversion(path, &ctx);
                }
                if matches!(self.view, View::Converting { .. }) {
                    ui.spinner();
                }
                if let Some(path) = self.view.path() {
                    ui.add(egui::Label::new(file_name(path)).truncate())
                        .on_hover_text(path.display().to_string());
                } else {
                    ui.label("No file selected");
                }
            });
            ui.add_space(10.0);
            ui.separator();
            let ready = matches!(self.view, View::Ready { .. });
            ui.horizontal(|ui| {
                ui.strong("Markdown output");
                if ui.add_enabled(ready, egui::Button::new("Copy")).clicked()
                    && let View::Ready { markdown, .. } = &self.view
                {
                    ctx.copy_text(markdown.clone());
                    self.status = "Copied Markdown to the clipboard.".into();
                }
                let save_clicked = ui
                    .add_enabled(ready, egui::Button::new("Save As…"))
                    .clicked();
                if (save_clicked || save)
                    && let View::Ready { path, markdown } = &self.view
                {
                    let stem = path.file_stem().unwrap_or_else(|| OsStr::new("document"));
                    if let Some(destination) = rfd::FileDialog::new()
                        .set_parent(frame)
                        .add_filter("Markdown", &["md"])
                        .set_file_name(format!("{}.md", stem.to_string_lossy()))
                        .save_file()
                    {
                        self.status = match save_markdown(&destination, markdown) {
                            Ok(()) => format!("Saved {}.", file_name(&destination)),
                            Err(error) => format!("Could not save the file: {error}"),
                        };
                    }
                }
            });
            ui.add_space(5.0);
            ui.label(&self.status);
            ui.add_space(5.0);
            if let View::Ready { markdown, .. } = &self.view {
                let end = markdown.floor_char_boundary(PREVIEW_BYTES.min(markdown.len()));
                if end < markdown.len() {
                    ui.small("Preview shortened. Copy and Save As use the full output.");
                }
                let mut preview = &markdown[..end];
                egui::ScrollArea::vertical()
                    .id_salt("markdown")
                    .show(ui, |ui| {
                        ui.add(
                            egui::TextEdit::multiline(&mut preview)
                                .code_editor()
                                .lock_focus(false)
                                .desired_width(f32::INFINITY),
                        );
                    });
            }
        });
    }
}

fn file_name(path: &Path) -> String {
    path.file_name()
        .unwrap_or(path.as_os_str())
        .to_string_lossy()
        .into_owned()
}

fn main() -> eframe::Result {
    let initial = std::env::args_os().nth(1).map(PathBuf::from);
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_app_id(APP_ID)
            .with_inner_size([900.0, 640.0])
            .with_min_inner_size([380.0, 280.0]),
        renderer: eframe::Renderer::Glow,
        ..Default::default()
    };
    eframe::run_native(
        TITLE,
        options,
        Box::new(move |cc| {
            let mut desktop = Desktop::new();
            if let Some(path) = initial {
                desktop.start_conversion(path, &cc.egui_ctx);
            }
            Ok(Box::new(desktop))
        }),
    )
}

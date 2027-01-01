use markitdown_desktop::convert_file;
use std::{
    env,
    io::{self, Write},
    path::Path,
    process::ExitCode,
};

const ALLOWED: &[&str] = &[
    "pdf", "docx", "pptx", "epub", "htm", "html", "md", "markdown", "txt",
];

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("mdd: {error}");
            ExitCode::FAILURE
        }
    }
}

fn run() -> Result<(), Box<dyn std::error::Error>> {
    let mut args = env::args_os().skip(1);
    let Some(input) = args.next().filter(|_| args.next().is_none()) else {
        return Err("Usage: mdd <document-path>".into());
    };
    let path = Path::new(&input);
    if !path
        .extension()
        .and_then(|ext| ext.to_str())
        .is_some_and(|ext| {
            ALLOWED
                .iter()
                .any(|allowed| ext.eq_ignore_ascii_case(allowed))
        })
    {
        return Err(format!(
            "File type is not enabled for agent intake. Allowed: {}.",
            ALLOWED.join(", ")
        )
        .into());
    }
    let markdown = convert_file(path)?;
    io::stdout().lock().write_all(markdown.as_bytes())?;
    Ok(())
}

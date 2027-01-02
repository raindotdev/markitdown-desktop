use markitdown_core::{Error, Options, StreamInfo};
use std::{
    fmt, fs,
    io::{self, Read},
    path::Path,
};

const MIB: u64 = 1024 * 1024;
pub const INPUT_LIMIT: u64 = 128 * MIB;

#[derive(Debug)]
pub enum ConversionError {
    Read(io::Error),
    NotAFile,
    TooLarge,
    Unsupported,
    Empty,
    Parser(Error),
}

impl fmt::Display for ConversionError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Read(e) => write!(f, "Could not read the file: {e}"),
            Self::NotAFile => f.write_str("Choose a regular file, not a folder or device."),
            Self::TooLarge => f.write_str("The input exceeds the 128 MiB file limit."),
            Self::Unsupported => f.write_str("This file format is not supported."),
            Self::Empty => f.write_str("No text was extracted. Scanned documents may require OCR."),
            Self::Parser(e) => write!(f, "Could not convert the file: {e}"),
        }
    }
}

impl std::error::Error for ConversionError {}

pub fn convert_file(path: &Path) -> Result<String, ConversionError> {
    let metadata = path.metadata().map_err(ConversionError::Read)?;
    if !metadata.is_file() {
        return Err(ConversionError::NotAFile);
    }
    if metadata.len() > INPUT_LIMIT {
        return Err(ConversionError::TooLarge);
    }
    convert_reader(fs::File::open(path).map_err(ConversionError::Read)?, path)
}

pub fn convert_reader(reader: impl Read, name: &Path) -> Result<String, ConversionError> {
    let mut data = Vec::new();
    reader
        .take(INPUT_LIMIT + 1)
        .read_to_end(&mut data)
        .map_err(ConversionError::Read)?;
    if data.len() as u64 > INPUT_LIMIT {
        return Err(ConversionError::TooLarge);
    }

    let info = StreamInfo {
        extension: name
            .extension()
            .map(|ext| format!(".{}", ext.to_string_lossy().to_ascii_lowercase())),
        filename: name
            .file_name()
            .map(|name| name.to_string_lossy().into_owned()),
        ..StreamInfo::default()
    };
    let options = Options {
        exiftool_path: Some(String::new()),
        max_unzipped_bytes: Some(256 * MIB),
        max_zip_depth: Some(5),
        ..Options::default()
    };
    let markdown =
        markitdown_core::convert(&data, &info, &options).map_err(|error| match error {
            Error::Unsupported(_) => ConversionError::Unsupported,
            error => ConversionError::Parser(error),
        })?;
    if markdown.trim().is_empty() {
        return Err(ConversionError::Empty);
    }
    Ok(markdown)
}

pub fn save_markdown(path: &Path, markdown: &str) -> io::Result<()> {
    fs::write(path, markdown)
}

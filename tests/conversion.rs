use markitdown_desktop::{ConversionError, convert_file, convert_reader, save_markdown};
use std::{fs, path::Path};

#[test]
fn converts_real_documents() {
    let fixtures = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures");
    for (file, expected) in [
        ("sample.pdf", "Sample PDF"),
        ("sample.docx", "Sample Word"),
        ("sample.pptx", "Sample Slides"),
        ("sample.xlsx", "Sample Sheet"),
        ("sample.html", "# Café"),
        ("sample.csv", "Product"),
    ] {
        let markdown = convert_file(&fixtures.join(file)).unwrap_or_else(|e| panic!("{file}: {e}"));
        assert!(markdown.contains(expected), "{file}: {markdown:?}");
    }
}

#[test]
fn converts_a_document_stream_with_its_display_name() {
    let fixtures = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures");
    for name in ["sample.docx", "sample.csv", "sample.html"] {
        let path = fixtures.join(name);
        let stream = fs::File::open(&path).unwrap();
        assert_eq!(
            convert_reader(stream, Path::new(name)).unwrap(),
            convert_file(&path).unwrap()
        );
    }
}

#[test]
fn keeps_unicode_and_exact_markdown_on_save() {
    let dir = tempfile::tempdir().unwrap();
    let input = dir.path().join("Café & notes.html");
    fs::write(&input, "<meta charset=utf-8><h1>Café</h1><b>Notes</b>").unwrap();
    let markdown = convert_file(&input).unwrap();
    assert!(markdown.contains("# Café"));
    assert!(markdown.contains("**Notes**"));
    let output = dir.path().join("Café & notes.md");
    save_markdown(&output, &markdown).unwrap();
    assert_eq!(fs::read_to_string(&output).unwrap(), markdown);
}

#[test]
fn rejects_directories_and_unsupported_files() {
    let dir = tempfile::tempdir().unwrap();
    assert!(matches!(
        convert_file(dir.path()),
        Err(ConversionError::NotAFile)
    ));
    let input = dir.path().join("unknown.bin");
    fs::write(&input, (0..=255u8).collect::<Vec<_>>()).unwrap();
    assert!(matches!(
        convert_file(&input),
        Err(ConversionError::Unsupported)
    ));
}

#[test]
fn reports_empty_output() {
    let dir = tempfile::tempdir().unwrap();
    let input = dir.path().join("empty.html");
    fs::write(&input, "<!doctype html><html><body></body></html>").unwrap();
    assert!(matches!(convert_file(&input), Err(ConversionError::Empty)));
}

#[test]
fn rejects_oversize_files_before_allocating() {
    let dir = tempfile::tempdir().unwrap();
    let input = dir.path().join("oversize.txt");
    fs::File::create(&input)
        .unwrap()
        .set_len(128 * 1024 * 1024 + 1)
        .unwrap();
    assert!(matches!(
        convert_file(&input),
        Err(ConversionError::TooLarge)
    ));
}

use std::{fs, path::Path, process::Command};

#[test]
fn converts_pdf_to_markdown_on_stdout() {
    let pdf = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/sample.pdf");
    let output = Command::new(env!("CARGO_BIN_EXE_mdd"))
        .arg(pdf)
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    assert!(
        String::from_utf8(output.stdout)
            .unwrap()
            .contains("Sample PDF")
    );
    assert!(output.stderr.is_empty());
}

#[test]
fn rejects_images_and_spreadsheets_without_emitting_markdown() {
    let dir = tempfile::tempdir().unwrap();
    for name in ["photo.png", "workbook.XLSX", "old.xls", "export.csv"] {
        let file = dir.path().join(name);
        fs::write(&file, "Private document text").unwrap();
        let output = Command::new(env!("CARGO_BIN_EXE_mdd"))
            .arg(file)
            .output()
            .unwrap();
        assert!(!output.status.success());
        assert!(output.stdout.is_empty());
        assert!(
            String::from_utf8(output.stderr)
                .unwrap()
                .contains("not enabled for agent intake")
        );
    }
}

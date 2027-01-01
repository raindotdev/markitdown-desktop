# Convert documents for Pi

The `/mdd` extension runs the local Rust converter and gives Pi a path to a temporary Markdown file. It does not insert the whole document into your prompt. The desktop app does not send files to Pi.

## Start Pi

From the repository root with Rust and Pi installed:

```sh
cargo build --release --locked --no-default-features --bin mdd
MDD_BIN="$PWD/target/release/mdd" pi -e "$PWD/integrations/pi/mdd.ts"
```

On Windows, set `MDD_BIN` to `target/release/mdd.exe` or put `mdd` on `PATH`. The converter does not need the desktop dependencies.

In Pi, enter the path without quotes, even if it contains spaces:

```text
/mdd reports/Q3 results.pdf -- What decisions does this report recommend?
```

The command accepts PDF, DOCX, PPTX, EPUB, HTML, Markdown and TXT. It leaves ordinary prompts and attachments alone. It rejects images, Excel and CSV files, even though the desktop app supports spreadsheets. Scanned PDFs may need OCR first.

## Privacy and cleanup

Conversion runs locally. Pi can send excerpts it reads to your configured model provider. The temporary `.md` file remains in an `mdd-*` folder under the system temporary directory. Delete that folder when you no longer need it.

## Verify the integration

After building `mdd`, run `python3 integrations/pi/smoke.py` from the repository root. The test uses a local model stub to check the handoff without a paid provider.

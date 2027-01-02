import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { ANDROID, convertDocument, desktopDocument, pickDocuments, saveMarkdown, type DocumentInput } from "@/lib/documents";
import { CircleAlert, Copy, FileText, FolderOpen, LoaderCircle, Save } from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import markdwnIcon from "./assets/markdwn.svg";
import "./index.css";

type Document = { id: number; name: string } & (
  | { status: "Queued" | "Converting" }
  | { status: "Ready"; markdown: string }
  | { status: "Failed"; error: string }
);

type Notice = { kind: "status" | "error"; message: string };
const PREVIEW_LIMIT = 32 * 1024;
const MAC = /Macintosh/.test(navigator.userAgent);
const OPEN_SHORTCUT = MAC ? "Meta+O" : "Control+O";
const SAVE_AS_SHORTCUT = MAC ? "Meta+Shift+S" : "Control+Shift+S";

const touchButton = ANDROID ? "min-h-12" : "";
const panelHeight = ANDROID ? "min-h-0" : "max-h-[65dvh] md:max-h-none";

function messageOf(error: unknown) {
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return String(error);
}

function App() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selected, setSelected] = useState<number>();
  const [notice, setNotice] = useState<Notice>();
  const [dragging, setDragging] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const sequence = useRef(0);
  const pending = useRef(Promise.resolve());
  const document = documents.find((file) => file.id === selected);
  const ready = document?.status === "Ready" ? document : undefined;
  const preview = ready?.markdown.slice(0, PREVIEW_LIMIT).replace(/[\uD800-\uDBFF]$/, "") ?? "";

  const enqueue = useCallback((inputs: DocumentInput[]) => {
    const items = inputs.map((input) => ({ input, item: { id: ++sequence.current, name: input.name } }));
    if (!items.length) return;
    setNotice(undefined);
    setDocuments((current) => [...current, ...items.map(({ item }) => ({ ...item, status: "Queued" as const }))]);
    setSelected(items[0].item.id);
    for (const { item, input } of items) {
      pending.current = pending.current.then(async () => {
        setDocuments((current) => current.map((file) => file.id === item.id ? { ...item, status: "Converting" } : file));
        let result: Document;
        try {
          result = { ...item, status: "Ready", markdown: await convertDocument(input) };
        } catch (error) {
          result = { ...item, status: "Failed", error: messageOf(error) };
        }
        setDocuments((current) => current.map((file) => file.id === item.id ? result : file));
      });
    }
  }, []);

  useEffect(() => {
    if (ANDROID || !isTauri()) return;
    let active = true;
    const listener = getCurrentWebview().onDragDropEvent(({ payload }) => {
      if (!active) return;
      setDragging(payload.type === "enter" || payload.type === "over");
      if (payload.type === "drop") enqueue(payload.paths.map(desktopDocument));
    });
    void listener.catch((error: unknown) => {
      if (active) setNotice({ kind: "error", message: `File drop is unavailable: ${messageOf(error)}` });
    });
    return () => {
      active = false;
      void listener.then((unlisten) => unlisten(), () => undefined);
    };
  }, [enqueue]);

  const choose = useCallback(async () => {
    if (pickerOpen) return;
    if (ANDROID) setPickerOpen(true);
    try {
      enqueue(await pickDocuments());
    } catch (error) {
      const hint = ANDROID ? "" : " Try dropping the document into the window.";
      setNotice({ kind: "error", message: `Could not open the file picker.${hint} ${messageOf(error)}` });
    } finally {
      if (ANDROID) setPickerOpen(false);
    }
  }, [enqueue, pickerOpen]);

  async function copy(file: NonNullable<typeof ready>) {
    try {
      await writeText(file.markdown);
      setNotice({ kind: "status", message: "Markdown copied." });
    } catch (error) {
      setNotice({ kind: "error", message: `Could not copy: ${messageOf(error)}` });
    }
  }

  const exportFile = useCallback(async (file: NonNullable<typeof ready>) => {
    if (pickerOpen) return;
    if (ANDROID) setPickerOpen(true);
    try {
      const name = await saveMarkdown(file);
      if (name) setNotice({ kind: "status", message: `Saved ${name}.` });
    } catch (error) {
      setNotice({ kind: "error", message: `Could not save the Markdown. Try another folder. ${messageOf(error)}` });
    } finally {
      if (ANDROID) setPickerOpen(false);
    }
  }, [pickerOpen]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      const modifier = MAC ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
      if (!modifier || event.altKey || event.repeat) return;
      const key = event.key.toLowerCase();
      if (key === "o" && !event.shiftKey) {
        event.preventDefault();
        void choose();
      } else if (key === "s" && event.shiftKey && ready) {
        event.preventDefault();
        void exportFile(ready);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [choose, exportFile, ready]);

  return (
    <div className={`flex flex-col ${ANDROID ? "h-dvh overflow-hidden" : "min-h-dvh md:h-dvh md:overflow-hidden"}`}>
      <h1 className="sr-only">markdwn</h1>
      <header className="flex shrink-0 flex-wrap items-center gap-1 border-b bg-chrome px-2 py-1.5">
        <Button size="sm" variant="ghost" className={touchButton} disabled={pickerOpen} aria-keyshortcuts={OPEN_SHORTCUT} title={ANDROID ? undefined : MAC ? "⌘O" : "Ctrl+O"} onClick={() => void choose()}><FolderOpen /> Open Files…</Button>
        <div role="group" aria-label="Export actions" className="flex flex-wrap items-center gap-1 border-s ps-1">
          <Button size="sm" variant="ghost" className={touchButton} aria-label="Copy Markdown" disabled={!ready} onClick={() => { if (ready) void copy(ready); }}><Copy /> {ANDROID ? "Copy" : "Copy Markdown"}</Button>
          <Button size="sm" variant="ghost" className={touchButton} aria-keyshortcuts={SAVE_AS_SHORTCUT} title={ANDROID ? undefined : MAC ? "⌘⇧S" : "Ctrl+Shift+S"} disabled={!ready || pickerOpen} onClick={() => { if (ready) void exportFile(ready); }}><Save /> Save As…</Button>
        </div>
      </header>

      <main className={`grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[224px_minmax(0,1fr)] ${ANDROID ? (documents.length ? "max-md:grid-rows-[auto_minmax(0,1fr)]" : "grid-rows-[minmax(0,1fr)]") : ""}`}>
        <aside aria-labelledby="documents-heading" className={`flex min-h-0 min-w-0 flex-col border-b bg-background md:border-e md:border-b-0 ${documents.length ? "" : "max-md:hidden"}`}>
          <h2 id="documents-heading" className="px-3 pt-3 pb-2 text-sm font-semibold">Documents</h2>
          {documents.length ? (
            <ul className="max-h-[28dvh] min-h-0 space-y-px overflow-y-auto px-1.5 pb-1.5 md:max-h-none md:flex-1" aria-label="Conversion queue">
              {documents.map((file) => (
                <li key={file.id}>
                  <Button variant="ghost" aria-pressed={selected === file.id}
                    className={`h-auto w-full min-w-0 justify-start px-2 py-1.5 aria-pressed:bg-selection aria-pressed:font-semibold ${touchButton}`} onClick={() => { setSelected(file.id); setNotice(undefined); }}>
                    <FileText className="text-muted-foreground" />
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate" title={file.name}>{file.name}</span>
                      {file.status !== "Ready" && <span className={file.status === "Failed" ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>{file.status}</span>}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          ) : <p className="px-3 text-sm text-muted-foreground">No files open</p>}
        </aside>

        <section aria-labelledby="document-heading" className={`flex min-w-0 flex-col bg-card ${ANDROID ? "min-h-0" : "min-h-72 md:min-h-0"} ${dragging ? "outline-2 -outline-offset-2 outline-primary" : ""}`}>
          {document && <h2 id="document-heading" className="px-4 pt-3 pb-2 text-sm font-semibold wrap-anywhere">{document.name}</h2>}

          {notice?.kind === "error" && <Alert variant="destructive" className="mx-4 my-2 w-auto"><CircleAlert /><AlertDescription>{notice.message}</AlertDescription></Alert>}

          {!document && (
            <div className="grid flex-1 place-items-center p-6 text-center">
              <div>
                <img src={markdwnIcon} alt="" width="72" height="72" className="mx-auto mb-1" />
                <h2 id="document-heading" className="text-2xl font-bold tracking-tight">markdwn</h2>
                <p className="mt-2 text-sm text-muted-foreground">{ANDROID ? "Choose files to convert to Markdown offline." : "Drop files here to convert them to Markdown."}</p>
                <Button size="sm" variant={ANDROID ? "default" : "link"} className={ANDROID ? "mt-4 min-h-12 px-5" : ""} disabled={pickerOpen} onClick={() => void choose()}>Browse Files…</Button>
              </div>
            </div>
          )}
          {document?.status === "Failed" && <Alert variant="destructive" className="mx-4 my-2 w-auto"><CircleAlert /><AlertTitle>Conversion failed</AlertTitle><AlertDescription>{document.error}</AlertDescription></Alert>}
          {(document?.status === "Queued" || document?.status === "Converting") && (
            <p className="flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground">
              <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />{document.status === "Queued" ? "Waiting to convert…" : "Converting document…"}
            </p>
          )}
          {ready && (
            <Tabs defaultValue="preview" className="min-h-0 min-w-0 flex-1 gap-0" key={ready.id}>
              <TabsList aria-label="Markdown view" variant="line" className={ANDROID ? "mx-3 h-auto min-h-12 shrink-0" : "mx-3"}>
                <TabsTrigger className={touchButton} value="preview">Preview</TabsTrigger>
                <TabsTrigger className={touchButton} value="source">Markdown Source</TabsTrigger>
              </TabsList>
              {preview.length < ready.markdown.length && <p className="border-t px-4 py-1.5 text-xs text-muted-foreground">Preview shortened. Copy and Save As use the full output.</p>}
              <TabsContent value="preview" className={`${panelHeight} overflow-auto border-t px-4 py-5 focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-6`}>
                <div className="document mx-auto max-w-[78ch]">
                  <Markdown skipHtml remarkPlugins={[remarkGfm]} components={{ a: ({ children }) => <span>{children}</span>, img: ({ alt }) => alt ? <span>[{alt}]</span> : null }}>{preview}</Markdown>
                </div>
              </TabsContent>
              <TabsContent value="source" className={`${panelHeight} overflow-auto border-t px-4 py-5 focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-6`}>
                <pre className="font-mono text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{preview}</pre>
              </TabsContent>
            </Tabs>
          )}
        </section>
      </main>
      <footer className="flex shrink-0 items-center justify-between gap-4 border-t bg-chrome px-3 py-1 text-xs text-muted-foreground">
        <span>{documents.length} {documents.length === 1 ? "document" : "documents"}</span>
        <p role="status">{notice?.kind === "status" ? notice.message : document?.status === "Converting" ? "Converting…" : ""}</p>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
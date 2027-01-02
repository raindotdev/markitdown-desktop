import { invoke, isTauri } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";

export const ANDROID = isTauri() && /Android/i.test(navigator.userAgent);

type AndroidDocument = { uri: string; name: string };
export type DocumentInput =
  | { kind: "desktop"; path: string; name: string }
  | { kind: "android"; document: AndroidDocument; name: string };

function leaf(path: string) {
  return path.split(/[\\/]/).at(-1) || path;
}

export function desktopDocument(path: string): DocumentInput {
  return { kind: "desktop", path, name: leaf(path) };
}

function isAndroidDocument(value: unknown): value is AndroidDocument {
  return typeof value === "object" && value !== null &&
    "uri" in value && typeof value.uri === "string" && value.uri.startsWith("content://") &&
    "name" in value && typeof value.name === "string" && value.name.trim().length > 0;
}

export async function pickDocuments(): Promise<DocumentInput[]> {
  if (!ANDROID) {
    const paths = await open({ multiple: true, directory: false, title: "Open Documents" });
    return paths?.map(desktopDocument) ?? [];
  }
  const result = await invoke<unknown>("open_android_documents");
  if (!Array.isArray(result) || !result.every(isAndroidDocument)) {
    throw Error("The Android picker returned an invalid document list.");
  }
  return result.map((document) => ({ kind: "android", document, name: document.name }));
}

export function convertDocument(input: DocumentInput) {
  return input.kind === "android"
    ? invoke<string>("convert_android_document", { document: input.document })
    : invoke<string>("convert_document", { path: input.path });
}

export async function saveMarkdown(file: { name: string; markdown: string }): Promise<string | null> {
  const name = `${file.name.replace(/\.[^.]+$/, "") || file.name}.md`;
  if (ANDROID) {
    const result = await invoke<unknown>("save_android_markdown", { name, markdown: file.markdown });
    if (result === null || typeof result === "string") return result;
    throw Error("The Android picker returned an invalid destination.");
  }
  const path = await save({ defaultPath: name, filters: [{ name: "Markdown", extensions: ["md"] }] });
  if (!path) return null;
  await invoke("export_markdown", { path, markdown: file.markdown });
  return leaf(path);
}

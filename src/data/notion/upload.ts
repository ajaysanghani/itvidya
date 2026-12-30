import type { NotionClient } from "./client";

/** What each ending stands for. The browser's own word for it is not trusted. */
const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  epub: "application/epub+zip",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  wav: "audio/wav",
  mp4: "video/mp4",
  webm: "video/webm",
};

/**
 * Sends a file to Notion and answers its number. The file has to be attached to a row within an hour,
 * with that number as `uploadId`.
 */
export async function uploadFile(client: NotionClient, file: Blob, name: string): Promise<string> {
  const type = TYPES[name.split(".").pop()?.toLowerCase() ?? ""];
  if (!type) throw new Error(`Files such as ${name} cannot be added.`);
  const { id } = await client.request<{ id: string }>("POST", "/v1/file_uploads", {
    body: { mode: "single_part", filename: name, content_type: type },
  });
  const form = new FormData();
  form.set("file", new File([file], name, { type }), name);
  await client.request("POST", `/v1/file_uploads/${id}/send`, { form });
  return id;
}

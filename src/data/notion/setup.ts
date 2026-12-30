import type { TableDefinition } from "../fields";
import { tables } from "../schema";
import type { NotionClient } from "./client";
import { toColumn } from "./convert";
import { findTables, MAP_MARKER } from "./store";

/**
 * Creates the tables that are missing and adds the columns that are missing. Safe to run again after
 * any change to schema.ts: it never removes or renames anything.
 */
export async function setUpTables(client: NotionClient, pageId: string, log: (line: string) => void = () => {}) {
  const { ids, mapBlock } = await findTables(client, pageId);
  const sources: Record<string, string> = { ...ids };

  for (const definition of Object.values(tables) as TableDefinition[]) {
    const columns = Object.values(definition.fields);
    const existing = sources[definition.title];

    if (!existing) {
      const database = await client.request<{ data_sources: { id: string }[] }>("POST", "/v1/databases", {
        body: {
          parent: { type: "page_id", page_id: pageId },
          title: [{ type: "text", text: { content: definition.title } }],
          description: [{ type: "text", text: { content: definition.description } }],
          initial_data_source: {
            properties: Object.fromEntries(columns.map((field) => [field.column, toColumn(field, sources)])),
          },
        },
      });
      sources[definition.title] = database.data_sources[0].id;
      log(`Created the table ${definition.title}.`);
      continue;
    }

    const { properties } = await client.request<{ properties: Record<string, unknown> }>("GET", `/v1/data_sources/${existing}`);
    const missing = columns.filter((field) => !(field.column in properties));
    if (missing.length) {
      await client.request("PATCH", `/v1/data_sources/${existing}`, {
        body: { properties: Object.fromEntries(missing.map((field) => [field.column, toColumn(field, sources)])) },
      });
      log(`Added to ${definition.title}: ${missing.map((field) => field.column).join(", ")}.`);
    }
  }

  const map = JSON.stringify({ [MAP_MARKER]: sources }, null, 2);
  const code = { rich_text: [{ type: "text", text: { content: map } }], language: "json" };
  if (mapBlock) {
    await client.request("PATCH", `/v1/blocks/${mapBlock}`, { body: { code } });
  } else {
    await client.request("PATCH", `/v1/blocks/${pageId}/children`, {
      body: {
        children: [
          { type: "code", code: { ...code, caption: [{ type: "text", text: { content: "The website uses this to find its tables. Please leave it here." } }] } },
        ],
      },
    });
  }
  return sources;
}

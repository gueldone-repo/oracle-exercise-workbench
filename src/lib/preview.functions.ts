import { createServerFn } from "@tanstack/react-start";
import { streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { SCHEMA_CONTEXT } from "./sql-prompt.server";

export type PreviewResult = { columns: string[]; rows: (string | null)[][]; error: string | null };

const INSTRUCTIONS = `You simulate the Query Result grid of Oracle SQL Developer for a teaching tool. No real database exists: invent a small, realistic result for the SELECT statement you receive.
- columns: the column headings exactly as Oracle would show them (uppercase names or aliases; expressions shown as written, uppercase, without spaces).
- rows: between 0 and 12 rows that are consistent with the statement (filters, joins, grouping, ordering) and with the example values in the schema notes. Every row has one entry per column.
- Every value is a string formatted as SQL Developer shows it (dates as DD-MON-RR, numbers without thousands separators); use null for SQL NULL.

${SCHEMA_CONTEXT}`;

/** Invents sample rows for one SELECT so the Query Result tab has something to show. Clearly labelled as simulated in the UI. */
export const previewQuery = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ sql: z.string().trim().min(1).max(8000) }).parse(d))
  .handler(async ({ data }): Promise<PreviewResult> => {
    try {
      const events = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: INSTRUCTIONS,
        input: data.sql,
        text: {
          format: {
            type: "json_schema",
            name: "query_result",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["columns", "rows"],
              properties: {
                columns: { type: "array", items: { type: "string" } },
                rows: { type: "array", items: { type: "array", items: { type: ["string", "null"] } } },
              },
            },
          },
        },
      });
      let text = "";
      for await (const ev of events) if (ev.type === "response.output_text.delta") text += ev.delta;
      const parsed = z.object({ columns: z.array(z.string()), rows: z.array(z.array(z.string().nullable())) }).parse(JSON.parse(text));
      return { ...parsed, error: null };
    } catch (err) {
      console.error("preview failed", err);
      return { columns: [], rows: [], error: "Could not build a sample result for this statement." };
    }
  });

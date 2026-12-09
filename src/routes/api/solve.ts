import { createFileRoute } from "@tanstack/react-router";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { SQL_INSTRUCTIONS } from "@/lib/sql-prompt.server";

const ASK = "Write the Oracle SQL for every question or exercise in this file, in order.";

export const Route = createFileRoute("/api/solve")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => null)) as { content?: unknown; filename?: unknown; attachment?: unknown } | null;
        const raw = typeof body?.attachment === "string" && body.attachment.length < 14_000_000 ? body.attachment : "";
        const pdf = raw.startsWith("data:application/pdf;base64,") ? raw : null;
        const image = /^data:image\/(png|jpeg|webp|gif);base64,/.test(raw) ? raw : null;
        const content = typeof body?.content === "string" ? body.content.slice(0, 60000) : "";
        const filename = typeof body?.filename === "string" ? body.filename.slice(0, 200) : "exercise.txt";
        if (!pdf && !image && !content.trim()) return new Response("Empty exercise", { status: 400 });

        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            // Keep the connection alive while the model thinks before writing (proxies cut idle streams).
            const ping = setInterval(() => controller.enqueue(encoder.encode("\x01")), 8000);
            try {
              const events = await streamResponse({
                model: "openai/gpt-6-astra",
                instructions: SQL_INSTRUCTIONS,
                input: pdf
                  ? [{ role: "user", content: [
                      { type: "input_file", filename, file_data: pdf },
                      { type: "input_text", text: `File: ${filename}. ${ASK}` },
                    ] }]
                  : image
                    ? [{ role: "user", content: [
                        { type: "input_image", image_url: image, detail: "high" },
                        { type: "input_text", text: `File: ${filename}. ${ASK}` },
                      ] }]
                    : `File: ${filename}\n\n${ASK}\n\n${content}`,
              });
              for await (const ev of events) {
                if (ev.type === "response.output_text.delta") controller.enqueue(encoder.encode(ev.delta));
              }
            } catch (err) {
              console.error("solve failed", err);
              const msg =
                err instanceof GatewayError && err.httpStatus === 402
                  ? "No AI credits available."
                  : err instanceof GatewayError && err.httpStatus === 429
                    ? "Too many requests, please wait a moment."
                    : "Could not generate the SQL script.";
              controller.enqueue(encoder.encode(`\n\x00ERROR:${msg}`));
            } finally {
              clearInterval(ping);
              controller.close();
            }
          },
        });
        return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      },
    },
  },
});

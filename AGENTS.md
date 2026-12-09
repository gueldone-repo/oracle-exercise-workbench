<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- SQL generation streams plain text from src/routes/api/solve.ts via @lovable.dev/ai-gateway (streamResponse); errors are sent in-stream after a \x00ERROR: marker and \x01 bytes are keep-alive pings the UI strips. Why: the model can think for a long time before writing.
- The model instructions (src/lib/sql-prompt.server.ts, server-only) are composed from the user's prompts and locked to the CAR_MECHANIC schema; SCHEMA_CONTEXT there is the single schema text shared by generation and the result preview. Change SQL behaviour there, not in the route.
- AI output becomes one .sql file through cleanSql (src/lib/sql-output.ts), which strips markdown fences. Why: the file is executed directly in Oracle SQL Developer.
- The Oracle SQL Developer look uses sqd-* color tokens in src/styles.css and system fonts; components never hard-code colors. The Connections tree reads SCHEMAS in src/lib/schema.ts; a schema added there must also be added to SCHEMA_CONTEXT.
- The Query Result grid is invented by the model (src/lib/preview.functions.ts) because no real database is connected; the UI must always label it as simulated.
- F5 generates the script from the exercise; F9 previews the statement at the caret (statementAt).
- Photographed worksheets have hand-written Oracle answers in src/lib/solved-exercises.ts (SOLVED_SHEETS, one entry per sheet, newest last and shown first); the Solved Exercises tab shows them without calling AI. Why: those answers must stay fixed and ready to copy.

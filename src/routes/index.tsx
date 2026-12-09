import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowUp, Check, ChevronDown, ChevronRight, Columns3, Copy, Database, Download, Eraser, FileCode2, FolderOpen, KeyRound, Play, Plug, Save, ScrollText, Square, Table2, Undo2,
} from "lucide-react";
import { CodeEditor } from "@/components/sqldev/code-editor";
import { previewQuery, type PreviewResult } from "@/lib/preview.functions";
import { SCHEMAS } from "@/lib/schema";
import { SOLVED_SHEETS } from "@/lib/solved-exercises";
import { cleanSql, countStatements, sqlFileName, statementAt } from "@/lib/sql-output";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Oracle SQL Developer" },
      { name: "description", content: "SQL worksheet for the CAR_MECHANIC database: paste an exercise and get the Oracle SQL script ready to save as .sql." },
      { property: "og:title", content: "Oracle SQL Developer" },
      { property: "og:description", content: "Paste an exercise and get the Oracle SQL script for the CAR_MECHANIC database." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Status = "idle" | "running" | "done" | "error";
type Grid = PreviewResult & { seconds: string };
const MENUS = ["File", "Edit", "View", "Navigate", "Run", "Source", "Team", "Tools", "Window", "Help"];
const ACCEPT = ".txt,.md,.sql,.csv,.pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*,text/*";

function ToolButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled} className="grid h-7 w-7 shrink-0 place-items-center rounded-sm border border-transparent hover:border-sqd-line hover:bg-sqd-bg disabled:opacity-35 disabled:hover:border-transparent disabled:hover:bg-transparent">
      {children}
    </button>
  );
}

function ResultGrid({ grid }: { grid: Grid }) {
  const [sort, setSort] = useState<{ col: number; asc: boolean } | null>(null);
  const rows = sort
    ? [...grid.rows].sort((a, b) => {
        const x = a[sort.col] ?? null;
        const y = b[sort.col] ?? null;
        if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
        const n = Number(x) - Number(y);
        const c = Number.isNaN(n) ? x.localeCompare(y) : n;
        return sort.asc ? c : -c;
      })
    : grid.rows;
  return (
    <table className="border-collapse font-sans text-[12px]">
      <thead className="sticky top-0">
        <tr>
          <th className="w-10 border border-sqd-line bg-sqd-bar" />
          {grid.columns.map((c, i) => (
            <th key={i} className="border border-sqd-line bg-sqd-bar p-0 font-normal">
              <button type="button" onClick={() => setSort((s) => ({ col: i, asc: s?.col === i ? !s.asc : true }))} className="flex w-full items-center gap-1 px-2 py-0.5 text-left hover:bg-sqd-select">
                {c}
                {sort?.col === i && (sort.asc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="hover:bg-sqd-select/50">
            <td className="border border-sqd-line bg-sqd-chrome px-2 text-right text-sqd-muted">{i + 1}</td>
            {grid.columns.map((_, j) => {
              const v = r[j] ?? null;
              return <td key={j} className={`border border-sqd-line px-2 py-0.5 whitespace-nowrap ${v === null ? "text-sqd-muted italic" : ""}`}>{v ?? "(null)"}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Index() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [exercise, setExercise] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [sql, setSql] = useState("");
  const [worksheetTab, setWorksheetTab] = useState<"worksheet" | "solutions">("solutions");
  const [sheet, setSheet] = useState(SOLVED_SHEETS.length - 1);
  const solvedSql = SOLVED_SHEETS[sheet]?.sql ?? "";
  const [status, setStatus] = useState<Status>("idle");
  const [log, setLog] = useState<string[]>(["Connected. Paste the exercise in the Exercise Prompt box and press Generate Complete .SQL File (F5)."]);
  const [open, setOpen] = useState<Record<string, boolean>>({ CAR_MECHANIC: true });
  const [drawer, setDrawer] = useState(true);
  const [pane, setPane] = useState<"result" | "output">("output");
  const [grid, setGrid] = useState<Grid | null>(null);
  const [fetching, setFetching] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const preview = useServerFn(previewQuery);

  const addLog = (s: string) => setLog((l) => [...l, s]);
  const running = status === "running";
  const outName = sqlFileName(fileName);
  const canGenerate = !running && (!!attachment || !!exercise.trim());
  const hasSql = !!sql.trim() && !running;
  const connLabel = "CAR_MECHANIC_DB";

  async function generate(content: string, name: string, att: string | null) {
    setWorksheetTab("worksheet");
    setSql("");
    setGrid(null);
    setPane("output");
    setStatus("running");
    addLog(`> @${name}`);
    const started = performance.now();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, filename: name, attachment: att }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) throw new Error(await res.text());
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true }).replace(/\x01/g, "");
        setSql(acc.split("\x00ERROR:")[0] ?? "");
      }
      const parts = acc.split("\x00ERROR:");
      const out = cleanSql(parts[0] ?? "");
      setSql(out);
      if (parts[1] || !out) {
        setStatus("error");
        addLog(`ORA-error: ${parts[1] ?? "No SQL was generated."}`);
      } else {
        setStatus("done");
        const n = countStatements(out);
        addLog(`Script ${sqlFileName(name)} generated: ${n} statement${n === 1 ? "" : "s"}. Task completed in ${((performance.now() - started) / 1000).toFixed(3)} seconds`);
      }
    } catch (e) {
      if (ctrl.signal.aborted) {
        setStatus("idle");
        addLog("Task cancelled by user.");
      } else {
        setStatus("error");
        addLog(`ORA-error: ${e instanceof Error && e.message ? e.message : "Could not generate the SQL script."}`);
      }
    }
  }

  const runScript = () => { if (canGenerate) void generate(exercise, fileName ?? "exercise.txt", attachment); };

  async function runStatement() {
    if (running || fetching) return;
    if (!sql.trim()) return runScript();
    const stmt = statementAt(sql, editorRef.current?.selectionStart ?? 0);
    if (!stmt) return;
    setPane("result");
    if (!/^\s*(select|with)\b/i.test(stmt)) {
      setGrid(null);
      setPane("output");
      return addLog(`Statement processed (simulation only, no database was changed): ${stmt.split("\n")[0] ?? ""}`);
    }
    setFetching(true);
    const started = performance.now();
    try {
      const r = await preview({ data: { sql: stmt } });
      if (r.error) { setGrid(null); setPane("output"); addLog(`ORA-error: ${r.error}`); }
      else setGrid({ ...r, seconds: ((performance.now() - started) / 1000).toFixed(3) });
    } catch {
      setPane("output");
      addLog("ORA-error: Could not build a sample result for this statement.");
    } finally {
      setFetching(false);
    }
  }

  // F5 = Run Script (generate the .sql), F9 = Run Statement (sample result for the statement at the caret).
  const keys = useRef({ runScript, runStatement });
  keys.current = { runScript, runStatement };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F5") { e.preventDefault(); keys.current.runScript(); }
      if (e.key === "F9") { e.preventDefault(); void keys.current.runStatement(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function onFile(f: File | undefined) {
    if (!f) return;
    const binary = /\.(pdf|png|jpe?g|webp)$/i.test(f.name) || f.type === "application/pdf" || f.type.startsWith("image/");
    if (f.size > (binary ? 10_000_000 : 500_000)) return addLog(`ORA-error: File is too large (max. ${binary ? "10 MB" : "500 KB"}).`);
    let text = "";
    let att: string | null = null;
    if (binary) {
      att = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("Could not read the file"));
        r.readAsDataURL(f);
      });
      text = `${f.name} (${Math.round(f.size / 1024)} KB) — the full file is sent to be solved.`;
    } else {
      text = await f.text();
    }
    setFileName(f.name);
    setExercise(text);
    setAttachment(att);
    setDrawer(true);
    addLog(`Opened: ${f.name}`);
    void generate(text, f.name, att);
  }

  function saveSql() {
    const url = URL.createObjectURL(new Blob([sql], { type: "application/sql" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addLog(`Saved: ${outName}`);
  }

  function insert(name: string) {
    if (running) return;
    const el = editorRef.current;
    const at = el?.selectionStart ?? sql.length;
    const end = el?.selectionEnd ?? at;
    setSql(sql.slice(0, at) + name + sql.slice(end));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + name.length, at + name.length); });
  }

  function clearAll() {
    setFileName(null); setExercise(""); setAttachment(null); setSql(""); setGrid(null); setStatus("idle");
  }

  async function copySolutions() {
    try {
      await navigator.clipboard.writeText(solvedSql);
      addLog(`${SOLVED_SHEETS[sheet]?.label ?? "Solved exercises"} copied to clipboard.`);
    } catch {
      addLog("ORA-error: Could not copy the solved exercises to the clipboard.");
    }
  }

  const paneTab = (active: boolean) => `flex h-full items-center gap-1.5 border-r border-sqd-line px-3 ${active ? "bg-sqd-bg font-medium" : "text-sqd-muted hover:bg-sqd-bg/60"}`;
  const textButton = "flex h-7 shrink-0 items-center gap-1.5 rounded-sm border border-sqd-line bg-sqd-bg px-2.5 hover:bg-sqd-select disabled:opacity-40 disabled:hover:bg-sqd-bg";

  return (
    <div
      className="flex h-screen flex-col bg-sqd-chrome font-sans text-[13px] text-sqd-text"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); void onFile(e.dataTransfer.files[0]); }}
    >
      <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" aria-label="Open exercise file" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />

      {/* Title bar */}
      <div className="flex h-8 shrink-0 items-center gap-2 border-b border-sqd-line bg-sqd-bar px-2.5">
        <Database className="h-4 w-4 text-sqd-accent" />
        <h1 className="truncate text-[13px] font-normal">Oracle SQL Developer : {connLabel}</h1>
      </div>

      {/* Menu bar */}
      <nav className="flex h-6 shrink-0 items-center gap-0.5 overflow-hidden px-1.5" aria-label="Menu">
        {MENUS.map((m) => <span key={m} className="rounded-sm px-2 py-0.5 hover:bg-sqd-select">{m}</span>)}
      </nav>

      {/* Main toolbar */}
      <div className="flex h-9 shrink-0 items-center gap-1 overflow-x-auto border-y border-sqd-line bg-sqd-bar px-2">
        <ToolButton label="Open exercise file" onClick={() => fileRef.current?.click()}><FolderOpen className="h-4 w-4 text-sqd-key" /></ToolButton>
        <ToolButton label="Save script as .sql" onClick={saveSql} disabled={!hasSql}><Save className="h-4 w-4 text-sqd-link" /></ToolButton>
        <span className="mx-1 h-5 w-px shrink-0 bg-sqd-line" />
        <ToolButton label="Run Statement (F9)" onClick={() => void runStatement()} disabled={running || fetching || (!hasSql && !canGenerate)}><Play className="h-4 w-4 fill-current text-sqd-run" /></ToolButton>
        {running ? (
          <ToolButton label="Cancel" onClick={() => abortRef.current?.abort()}><Square className="h-3.5 w-3.5 fill-current text-destructive" /></ToolButton>
        ) : (
          <ToolButton label="Run Script (F5)" onClick={runScript} disabled={!canGenerate}><FileCode2 className="h-4 w-4 text-sqd-run" /></ToolButton>
        )}
        <ToolButton label="Commit" onClick={() => addLog("Commit complete.")}><Check className="h-4 w-4 text-sqd-run" /></ToolButton>
        <ToolButton label="Rollback" onClick={() => addLog("Rollback complete.")}><Undo2 className="h-4 w-4 text-sqd-accent" /></ToolButton>
        <ToolButton label="Copy script" onClick={() => { void navigator.clipboard.writeText(sql); addLog("Script copied to clipboard."); }} disabled={!hasSql}><Copy className="h-4 w-4 text-sqd-muted" /></ToolButton>
        <ToolButton label="Clear" onClick={clearAll} disabled={running}><Eraser className="h-4 w-4 text-sqd-muted" /></ToolButton>
        <label className="ml-auto flex h-7 shrink-0 items-center gap-1.5 rounded-sm border border-sqd-line bg-sqd-bg pl-2 text-[12px]">
          <Database className="h-3.5 w-3.5 text-sqd-accent" />
          <select aria-label="Connection" defaultValue="CAR_MECHANIC" className="h-full bg-transparent pr-1 outline-hidden">
            <option value="CAR_MECHANIC">CAR_MECHANIC_DB (Oracle 19c)</option>
          </select>
        </label>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Connections */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-sqd-line bg-sqd-bg md:flex">
          <div className="flex h-7 shrink-0 items-center border-b border-sqd-line bg-sqd-bar px-2 font-medium">Connections</div>
          <div className="min-h-0 flex-1 overflow-auto py-1 text-[12.5px]">
            <div className="flex items-center gap-1 px-1.5 py-0.5"><ChevronDown className="h-3.5 w-3.5 text-sqd-muted" /><Plug className="h-3.5 w-3.5 text-sqd-run" /> Oracle Connections</div>
            {SCHEMAS.map((s) => (
              <div key={s.id}>
                <button type="button" aria-expanded={!!open[s.id]} onClick={() => setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))} className={`flex w-full items-center gap-1 py-0.5 pl-5 text-left hover:bg-sqd-select`}>
                  {open[s.id] ? <ChevronDown className="h-3.5 w-3.5 text-sqd-muted" /> : <ChevronRight className="h-3.5 w-3.5 text-sqd-muted" />}
                  <Database className="h-3.5 w-3.5 text-sqd-accent" /> {s.label}
                </button>
                {open[s.id] && (
                  <>
                    <div className="flex items-center gap-1 py-0.5 pl-9"><ChevronDown className="h-3.5 w-3.5 text-sqd-muted" /><Table2 className="h-3.5 w-3.5 text-sqd-link" /> Tables (Filtered)</div>
                    {s.tables.map((t) => {
                      const id = `${s.id}.${t.name}`;
                      return (
                        <div key={id}>
                          <div className="flex items-center py-0.5 pl-13 pr-2 hover:bg-sqd-select">
                            <button type="button" aria-expanded={!!open[id]} aria-label={`Show columns of ${t.name}`} onClick={() => setOpen((o) => ({ ...o, [id]: !o[id] }))} className="shrink-0 pr-1">
                              {open[id] ? <ChevronDown className="h-3.5 w-3.5 text-sqd-muted" /> : <ChevronRight className="h-3.5 w-3.5 text-sqd-muted" />}
                            </button>
                            <button type="button" title={`Insert ${t.name} into the worksheet`} onClick={() => insert(t.name)} className="flex min-w-0 flex-1 items-center gap-1 text-left">
                              <Table2 className="h-3.5 w-3.5 shrink-0 text-sqd-link" /> <span className="truncate">{t.name}</span>
                            </button>
                          </div>
                          {open[id] && t.columns.map((c) => (
                            <button type="button" key={c.name} onClick={() => insert(c.name)} title={`Insert ${c.name} — ${c.type}${c.key ? ` (${c.key})` : ""}`} className="flex w-full items-center gap-1 py-0.5 pl-[4.6rem] pr-2 text-left hover:bg-sqd-select">
                              {c.key ? <KeyRound className={`h-3 w-3 shrink-0 ${c.key === "PK" ? "text-sqd-key" : "text-sqd-muted"}`} /> : <Columns3 className="h-3 w-3 shrink-0 text-sqd-muted" />}
                              <span className="truncate">{c.name}</span>
                              <span className="ml-auto shrink-0 pl-2 text-[11px] text-sqd-muted">{c.type}</span>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            ))}
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          {/* Worksheet tabs */}
          <div className="flex h-7 shrink-0 items-stretch overflow-x-auto border-b border-sqd-line bg-sqd-bar" role="tablist" aria-label="Worksheets">
            <button type="button" role="tab" aria-selected={worksheetTab === "worksheet"} onClick={() => setWorksheetTab("worksheet")} className={`flex min-w-0 items-center gap-1.5 border-r border-sqd-line px-3 ${worksheetTab === "worksheet" ? "bg-sqd-bg font-medium" : "text-sqd-muted hover:bg-sqd-bg/60"}`}>
              <ScrollText className="h-3.5 w-3.5 shrink-0 text-sqd-accent" /> <span className="truncate">car mechanic</span>
            </button>
            <button type="button" role="tab" aria-selected={worksheetTab === "solutions"} onClick={() => setWorksheetTab("solutions")} className={`flex shrink-0 items-center gap-1.5 border-r border-sqd-line px-3 ${worksheetTab === "solutions" ? "bg-sqd-bg font-medium" : "text-sqd-muted hover:bg-sqd-bg/60"}`}>
              <Check className="h-3.5 w-3.5 text-sqd-run" /> Solved<span className="hidden sm:inline">Exercises</span>
            </button>
            {worksheetTab === "solutions" && (
              <div className="ml-auto flex shrink-0 items-center gap-1 pr-1.5">
                {SOLVED_SHEETS.map((s, i) => (
                  <button key={s.label} type="button" aria-pressed={sheet === i} onClick={() => setSheet(i)} className={`flex h-6 items-center rounded-sm border border-sqd-line px-2 ${sheet === i ? "bg-sqd-select font-medium" : "bg-sqd-bg hover:bg-sqd-select"}`}>
                    {s.label}
                  </button>
                ))}
                <button type="button" onClick={() => void copySolutions()} className="flex h-6 items-center gap-1.5 rounded-sm border border-sqd-line bg-sqd-bg px-2.5 hover:bg-sqd-select">
                  <Copy className="h-3.5 w-3.5 text-sqd-muted" /> Copy<span className="hidden sm:inline">solutions</span>
                </button>
              </div>
            )}
          </div>

          {/* Exercise prompt drawer */}
          {worksheetTab === "worksheet" && (
          <section className="shrink-0 border-b border-sqd-line bg-sqd-chrome">
            <div className="flex h-8 items-center gap-2 px-2">
              <button type="button" aria-expanded={drawer} onClick={() => setDrawer((d) => !d)} className="flex items-center gap-1 font-medium">
                {drawer ? <ChevronDown className="h-3.5 w-3.5 text-sqd-muted" /> : <ChevronRight className="h-3.5 w-3.5 text-sqd-muted" />} Exercise Prompt / Batch Input
              </button>
              {fileName && <span className="truncate text-sqd-muted">{fileName}</span>}
              <div className="ml-auto flex items-center gap-1.5">
                <button type="button" onClick={() => fileRef.current?.click()} className={textButton}><FolderOpen className="h-4 w-4 text-sqd-key" /> Open file…</button>
                {running ? (
                  <button type="button" onClick={() => abortRef.current?.abort()} className={textButton}><Square className="h-3.5 w-3.5 fill-current text-destructive" /> Cancel</button>
                ) : (
                  <button type="button" onClick={runScript} disabled={!canGenerate} className={textButton}><Play className="h-4 w-4 fill-current text-sqd-run" /> Generate Complete .SQL File</button>
                )}
              </div>
            </div>
            {drawer && (
              <textarea
                value={exercise}
                readOnly={!!attachment || running}
                onChange={(e) => setExercise(e.target.value)}
                spellCheck={false}
                aria-label="Exercise prompt"
                placeholder={"Paste one or several SQL tasks here (English or Hungarian), then press Generate Complete .SQL File (F5).\nYou can also drag a file onto this window: .txt, .md, .pdf or a photo of the exercise sheet."}
                className="block h-32 w-full resize-y border-t border-sqd-line bg-sqd-bg p-2.5 font-mono text-[13px] leading-5 text-sqd-text outline-hidden placeholder:text-sqd-muted"
              />
            )}
          </section>
          )}

          {/* SQL worksheet */}
          <div className="min-h-0 flex-1">
            {worksheetTab === "worksheet" ? (
              <CodeEditor ref={editorRef} value={sql} onChange={setSql} readOnly={running} label="SQL Worksheet" placeholder={running ? "Generating script…" : "The generated .sql file appears here. You can edit it before downloading."} />
            ) : (
              <CodeEditor key={sheet} value={solvedSql} onChange={() => {}} readOnly label="Solved exercises, ready to copy and paste" />
            )}
          </div>

          {/* Bottom pane */}
          <section className="flex h-52 shrink-0 flex-col border-t border-sqd-line">
            <div className="flex h-7 shrink-0 items-stretch overflow-x-auto border-b border-sqd-line bg-sqd-bar" role="tablist">
              <button type="button" role="tab" aria-selected={pane === "result"} onClick={() => setPane("result")} className={paneTab(pane === "result")}><Table2 className="h-3.5 w-3.5 text-sqd-link" /> Query Result</button>
              <button type="button" role="tab" aria-selected={pane === "output"} onClick={() => setPane("output")} className={paneTab(pane === "output")}><ScrollText className="h-3.5 w-3.5 text-sqd-link" /> Script Output</button>
              <div className="ml-auto flex items-center pr-1.5">
                <button type="button" onClick={saveSql} disabled={!hasSql} className="flex h-6 items-center gap-1.5 rounded-sm bg-sqd-link px-2.5 font-medium text-primary-foreground hover:brightness-110 disabled:opacity-40">
                  <Download className="h-3.5 w-3.5" /> Download .sql File
                </button>
              </div>
            </div>
            {pane === "output" ? (
              <div className="min-h-0 flex-1 overflow-auto bg-sqd-bg px-3 py-1.5 font-mono text-xs leading-5" aria-live="polite">
                {log.map((l, i) => (
                  <div key={i} className={l.startsWith("ORA-") ? "text-destructive" : l.startsWith(">") ? "text-sqd-link" : "text-sqd-text"}>{l}</div>
                ))}
                {running && <div className="animate-pulse text-sqd-muted">Generating script…</div>}
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col bg-sqd-bg">
                <div className="min-h-0 flex-1 overflow-auto">
                  {fetching ? (
                    <div className="animate-pulse p-3 text-sqd-muted">Executing statement…</div>
                  ) : grid ? (
                    <ResultGrid grid={grid} />
                  ) : (
                    <div className="p-3 text-sqd-muted">Place the cursor in a SELECT statement and press Run Statement (F9) to see a sample result.</div>
                  )}
                </div>
                {grid && !fetching && (
                  <div className="shrink-0 border-t border-sqd-line bg-sqd-chrome px-2 py-0.5 text-[11px] text-sqd-muted">
                    Fetched {grid.rows.length} row{grid.rows.length === 1 ? "" : "s"} in {grid.seconds} seconds — simulated sample data, not the real database
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
      </div>

      <footer className="flex h-6 shrink-0 items-center gap-4 border-t border-sqd-line bg-sqd-bar px-2.5 text-[11px] text-sqd-muted">
        <span>{connLabel}</span><span>Oracle 19c</span><span>UTF-8</span>
        <span className="ml-auto">{running ? "Running…" : fetching ? "Executing…" : status === "done" ? "Done" : status === "error" ? "Error" : "Idle"}</span>
      </footer>
    </div>
  );
}

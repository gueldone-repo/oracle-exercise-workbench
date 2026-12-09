import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  ChevronDown, ChevronRight, Columns3, Copy, Database, Download, Eraser, FileText, FolderOpen, KeyRound, Play, Plug, Save, ScrollText, Square, Table2,
} from "lucide-react";
import { highlightSql } from "@/components/sqldev/highlight";
import { SCHEMA } from "@/lib/schema";
import { cleanSql, countStatements, sqlFileName } from "@/lib/sql-output";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Oracle SQL Developer" },
      { name: "description", content: "SQL worksheet for the CAR_MECHANIC database: open an exercise and get the Oracle SQL script ready to save as .sql." },
      { property: "og:title", content: "Oracle SQL Developer" },
      { property: "og:description", content: "Open an exercise and get the Oracle SQL script for the CAR_MECHANIC database." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Tab = "input" | "solution";
type Status = "idle" | "running" | "done" | "error";
const MENUS = ["File", "Edit", "View", "Navigate", "Run", "Team", "Tools", "Window", "Help"];
const ACCEPT = ".txt,.md,.sql,.csv,.pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*,text/*";

function SqlView({ text, placeholder }: { text: string; placeholder: string }) {
  if (!text) return <div className="flex h-full items-center justify-center p-8 text-center text-sm text-sqd-muted">{placeholder}</div>;
  return (
    <div className="h-full overflow-auto font-mono text-[13px] leading-6">
      <table className="w-full border-collapse">
        <tbody>
          {text.replace(/\n$/, "").split("\n").map((l, i) => (
            <tr key={i}>
              <td className="w-12 select-none border-r border-sqd-line bg-sqd-chrome pr-2 text-right align-top text-sqd-muted">{i + 1}</td>
              <td className="whitespace-pre pl-3 text-sqd-text">{highlightSql(l)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ToolButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled} className="grid h-7 w-7 place-items-center rounded-sm border border-transparent hover:border-sqd-line hover:bg-sqd-bg disabled:opacity-35 disabled:hover:border-transparent disabled:hover:bg-transparent">
      {children}
    </button>
  );
}

function Index() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [solution, setSolution] = useState("");
  const [tab, setTab] = useState<Tab>("input");
  const [status, setStatus] = useState<Status>("idle");
  const [log, setLog] = useState<string[]>(["Connected to CAR_MECHANIC. Open an exercise file or type it in the worksheet, then press Run Script."]);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const addLog = (s: string) => setLog((l) => [...l, s]);
  const running = status === "running";
  const outName = sqlFileName(fileName);
  const sourceName = fileName ?? "exercise.txt";
  const canRun = !running && (!!attachment || !!input.trim());
  const canSave = !!solution && !running;

  async function solve(content: string, name: string, att: string | null) {
    setSolution("");
    setTab("solution");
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
        setSolution(acc.split("\x00ERROR:")[0] ?? "");
      }
      const parts = acc.split("\x00ERROR:");
      const sql = cleanSql(parts[0] ?? "");
      setSolution(sql);
      if (parts[1] || !sql) {
        setStatus("error");
        addLog(`ORA-error: ${parts[1] ?? "No SQL was generated."}`);
      } else {
        setStatus("done");
        const n = countStatements(sql);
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
      text = `-- ${f.name} (${Math.round(f.size / 1024)} KB)\n-- The full file is sent to be solved.`;
    } else {
      text = await f.text();
    }
    setFileName(f.name);
    setInput(text);
    setAttachment(att);
    addLog(`Opened: ${f.name}`);
    void solve(text, f.name, att);
  }

  function saveSql() {
    const url = URL.createObjectURL(new Blob([solution], { type: "application/sql" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    addLog(`Saved: ${outName}`);
  }

  const run = () => void solve(input, sourceName, attachment);
  const tabCls = (active: boolean) =>
    `flex h-full shrink-0 items-center gap-1.5 border-r border-sqd-line px-3 ${active ? "bg-sqd-bg font-medium" : "text-sqd-muted hover:bg-sqd-bg/60"}`;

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
        <h1 className="truncate text-[13px] font-normal">Oracle SQL Developer : CAR_MECHANIC</h1>
      </div>

      {/* Menu bar */}
      <nav className="flex h-6 shrink-0 items-center gap-0.5 px-1.5" aria-label="Menu">
        {MENUS.map((m) => <span key={m} className="rounded-sm px-2 py-0.5 hover:bg-sqd-select">{m}</span>)}
      </nav>

      {/* Main toolbar */}
      <div className="flex h-9 shrink-0 items-center gap-1 border-y border-sqd-line bg-sqd-bar px-2">
        <ToolButton label="Open exercise file" onClick={() => fileRef.current?.click()}><FolderOpen className="h-4 w-4 text-sqd-key" /></ToolButton>
        <ToolButton label="Save script as .sql" onClick={saveSql} disabled={!canSave}><Save className="h-4 w-4 text-sqd-link" /></ToolButton>
        <span className="mx-1 h-5 w-px bg-sqd-line" />
        <button type="button" onClick={() => fileRef.current?.click()} className="flex h-7 items-center gap-1.5 rounded-sm border border-sqd-line bg-sqd-bg px-2.5 hover:bg-sqd-select">
          <FolderOpen className="h-4 w-4 text-sqd-key" /> Open exercise…
        </button>
        <button type="button" onClick={saveSql} disabled={!canSave} className="flex h-7 items-center gap-1.5 rounded-sm border border-sqd-line bg-sqd-bg px-2.5 hover:bg-sqd-select disabled:opacity-40 disabled:hover:bg-sqd-bg">
          <Download className="h-4 w-4 text-sqd-link" /> Export .sql
        </button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Connections */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-sqd-line bg-sqd-bg md:flex">
          <div className="flex h-7 shrink-0 items-center border-b border-sqd-line bg-sqd-bar px-2 font-medium">Connections</div>
          <div className="min-h-0 flex-1 overflow-auto py-1 text-[12.5px]">
            <div className="flex items-center gap-1 px-1.5 py-0.5"><ChevronDown className="h-3.5 w-3.5 text-sqd-muted" /><Plug className="h-3.5 w-3.5 text-sqd-run" /> Oracle Connections</div>
            <div className="flex items-center gap-1 py-0.5 pl-5"><ChevronDown className="h-3.5 w-3.5 text-sqd-muted" /><Database className="h-3.5 w-3.5 text-sqd-accent" /> CAR_MECHANIC</div>
            <div className="flex items-center gap-1 py-0.5 pl-9"><ChevronDown className="h-3.5 w-3.5 text-sqd-muted" /><Table2 className="h-3.5 w-3.5 text-sqd-link" /> Tables (Filtered)</div>
            {SCHEMA.map((t) => (
              <div key={t.name}>
                <button type="button" aria-expanded={!!open[t.name]} onClick={() => setOpen((o) => ({ ...o, [t.name]: !o[t.name] }))} className="flex w-full items-center gap-1 py-0.5 pl-13 pr-2 text-left hover:bg-sqd-select">
                  {open[t.name] ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-sqd-muted" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-sqd-muted" />}
                  <Table2 className="h-3.5 w-3.5 shrink-0 text-sqd-link" /> <span className="truncate">{t.name}</span>
                </button>
                {open[t.name] && t.columns.map((c) => (
                  <div key={c.name} className="flex items-center gap-1 py-0.5 pl-[4.6rem] pr-2" title={`${c.name} ${c.type}${c.key ? ` (${c.key})` : ""}`}>
                    {c.key ? <KeyRound className={`h-3 w-3 shrink-0 ${c.key === "PK" ? "text-sqd-key" : "text-sqd-muted"}`} /> : <Columns3 className="h-3 w-3 shrink-0 text-sqd-muted" />}
                    <span className="truncate">{c.name}</span>
                    <span className="ml-auto shrink-0 pl-2 text-[11px] text-sqd-muted">{c.type}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </aside>

        {/* Worksheet */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-7 shrink-0 items-stretch overflow-x-auto border-b border-sqd-line bg-sqd-bar" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "input"} onClick={() => setTab("input")} className={tabCls(tab === "input")}>
              <FileText className="h-3.5 w-3.5 text-sqd-muted" /> {sourceName}
            </button>
            <button type="button" role="tab" aria-selected={tab === "solution"} onClick={() => setTab("solution")} className={tabCls(tab === "solution")}>
              <ScrollText className="h-3.5 w-3.5 text-sqd-accent" /> {outName}
            </button>
          </div>

          {/* Worksheet toolbar */}
          <div className="flex h-8 shrink-0 items-center gap-1 border-b border-sqd-line bg-sqd-chrome px-2">
            {running ? (
              <ToolButton label="Cancel" onClick={() => abortRef.current?.abort()}><Square className="h-3.5 w-3.5 fill-current text-destructive" /></ToolButton>
            ) : (
              <ToolButton label="Run Script (F5)" onClick={run} disabled={!canRun}><Play className="h-4 w-4 fill-current text-sqd-run" /></ToolButton>
            )}
            <ToolButton label="Copy script" onClick={() => { void navigator.clipboard.writeText(solution); addLog("Script copied to clipboard."); }} disabled={!canSave}><Copy className="h-4 w-4 text-sqd-muted" /></ToolButton>
            <ToolButton label="Clear" onClick={() => { setFileName(null); setInput(""); setAttachment(null); setSolution(""); setStatus("idle"); setTab("input"); }} disabled={running}><Eraser className="h-4 w-4 text-sqd-muted" /></ToolButton>
            <span className="ml-1 text-sqd-muted">{running ? "Generating script…" : tab === "input" ? "Worksheet" : "Query Builder"}</span>
            <span className="ml-auto flex h-6 items-center gap-1.5 rounded-sm border border-sqd-line bg-sqd-bg px-2 text-[12px]">
              <Database className="h-3.5 w-3.5 text-sqd-accent" /> CAR_MECHANIC <ChevronDown className="h-3 w-3 text-sqd-muted" />
            </span>
          </div>

          <div className="min-h-0 flex-1 bg-sqd-bg">
            {tab === "input" ? (
              <textarea
                value={input}
                readOnly={!!attachment}
                onChange={(e) => setInput(e.target.value)}
                spellCheck={false}
                aria-label="Exercise"
                placeholder={"Type or paste the exercise here, then press Run Script (F5).\nYou can also drag a file onto this window (.txt, .md, .pdf or a photo of the exercise)."}
                className="h-full w-full resize-none bg-sqd-bg p-3 font-mono text-[13px] leading-6 text-sqd-text outline-hidden placeholder:text-sqd-muted"
              />
            ) : (
              <SqlView text={solution} placeholder={running ? "Generating script…" : "The SQL script appears here after you run an exercise."} />
            )}
          </div>

          {/* Script output */}
          <section className="flex h-40 shrink-0 flex-col border-t border-sqd-line">
            <div className="flex h-7 shrink-0 items-center gap-1.5 border-b border-sqd-line bg-sqd-bar px-2">
              <ScrollText className="h-3.5 w-3.5 text-sqd-link" /> <span className="font-medium">Script Output</span>
              <span className="ml-auto text-[12px] text-sqd-muted">{running ? "Running…" : status === "done" ? "Task completed" : status === "error" ? "Failed" : ""}</span>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-sqd-bg px-3 py-1.5 font-mono text-xs leading-5" aria-live="polite">
              {log.map((l, i) => (
                <div key={i} className={l.startsWith("ORA-") ? "text-destructive" : l.startsWith(">") ? "text-sqd-link" : "text-sqd-text"}>{l}</div>
              ))}
              {running && <div className="animate-pulse text-sqd-muted">Generating script…</div>}
            </div>
          </section>
        </main>
      </div>

      <footer className="flex h-6 shrink-0 items-center gap-4 border-t border-sqd-line bg-sqd-bar px-2.5 text-[11px] text-sqd-muted">
        <span>CAR_MECHANIC</span><span>Oracle Database</span><span>UTF-8</span>
        <span className="ml-auto">{running ? "Running…" : status === "done" ? "Done" : status === "error" ? "Error" : "Idle"}</span>
      </footer>
    </div>
  );
}

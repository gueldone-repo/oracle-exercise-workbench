/** Turns raw AI output into the contents of a .sql file: no markdown fences, one trailing newline. */
export function cleanSql(raw: string): string {
  const body = raw
    .split("\n")
    .filter((l) => !/^\s*```/.test(l))
    .join("\n")
    .trim();
  return body ? body + "\n" : "";
}

/** Counts executable statements (semicolon-terminated, ignoring semicolons inside string literals). */
export function countStatements(sql: string): number {
  return (sql.replace(/'(?:[^']|'')*'/g, "''").match(/;/g) ?? []).length;
}

export function sqlFileName(source: string | null): string {
  const base = (source ?? "").replace(/\.[^.]+$/, "").replace(/[^\w.-]+/g, "_");
  return (base || "solution") + ".sql";
}

/** The statement the caret is in (SQL Developer's "Run Statement"), without its header comment or semicolon. */
export function statementAt(sql: string, offset: number): string {
  let start = 0;
  let inString = false;
  let found = "";
  for (let i = 0; i <= sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") inString = !inString;
    if ((ch === ";" && !inString) || i === sql.length) {
      const stmt = sql.slice(start, i).replace(/^\s*(--.*(\n|$)\s*)*/, "").trim();
      if (stmt) found = stmt;
      if (stmt && offset <= i + 1) return stmt;
      start = i + 1;
    }
  }
  return found;
}

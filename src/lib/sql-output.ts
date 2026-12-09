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

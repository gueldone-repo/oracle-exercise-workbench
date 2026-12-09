import { describe, it, expect } from "vitest";
import { cleanSql, countStatements, sqlFileName, statementAt } from "@/lib/sql-output";
import { SCHEMAS } from "@/lib/schema";

describe("sql output", () => {
  it("removes markdown fences so the file is executable SQL", () => {
    expect(cleanSql("```sql\nSELECT 1 FROM dual;\n```\n")).toBe("SELECT 1 FROM dual;\n");
  });
  it("keeps task headers and the blank line between queries", () => {
    expect(cleanSql("-- 1.\nSELECT 1 FROM dual;\n\n-- 2.\nSELECT 2 FROM dual;")).toBe("-- 1.\nSELECT 1 FROM dual;\n\n-- 2.\nSELECT 2 FROM dual;\n");
  });
  it("counts statements, ignoring semicolons in strings", () => {
    expect(countStatements("SELECT 'a;b' FROM dual;\n\nSELECT 2 FROM dual;\n")).toBe(2);
  });
  it("names the export after the uploaded exercise, solution.sql otherwise", () => {
    expect(sqlFileName("lab 3.pdf")).toBe("lab_3.sql");
    expect(sqlFileName(null)).toBe("solution.sql");
  });
  it("runs the statement the caret is in, without its task header", () => {
    const sql = "-- 1.\nSELECT 1 FROM dual;\n\n-- 2.\nSELECT 'x;y' FROM m_car;\n";
    expect(statementAt(sql, 8)).toBe("SELECT 1 FROM dual");
    expect(statementAt(sql, sql.indexOf("m_car"))).toBe("SELECT 'x;y' FROM m_car");
    expect(statementAt(sql, sql.length)).toBe("SELECT 'x;y' FROM m_car");
  });
  it("offers only the 10 CAR_MECHANIC tables", () => {
    expect(SCHEMAS).toHaveLength(1);
    expect(SCHEMAS[0]!.tables.map((t) => t.name).sort()).toEqual(
      ["M_CAR", "M_CAR_BRAND", "M_CAR_OWNER", "M_CAR_REVALUATION", "M_CAR_TYPE", "M_MECHANIC", "M_OWNER", "M_REPAIR", "M_WORKS", "M_WORKSHOP"],
    );
  });
});

import { SOLVED_SHEETS } from "@/lib/solved-exercises";

describe("solved sheets", () => {
  it("each sheet answers its six tasks", () => {
    for (const s of SOLVED_SHEETS) expect(countStatements(s.sql)).toBe(6);
  });
});

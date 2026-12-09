import { describe, it, expect } from "vitest";
import { cleanSql, countStatements, sqlFileName } from "@/lib/sql-output";

describe("sql output", () => {
  it("removes markdown fences so the file is executable SQL", () => {
    expect(cleanSql("```sql\nSELECT 1 FROM dual;\n```\n")).toBe("SELECT 1 FROM dual;\n");
  });
  it("keeps a blank line between queries", () => {
    expect(cleanSql("SELECT 1 FROM dual;\n\nSELECT 2 FROM dual;")).toBe("SELECT 1 FROM dual;\n\nSELECT 2 FROM dual;\n");
  });
  it("counts statements, ignoring semicolons in strings", () => {
    expect(countStatements("SELECT 'a;b' FROM dual;\n\nSELECT 2 FROM dual;\n")).toBe(2);
  });
  it("names the export after the uploaded exercise", () => {
    expect(sqlFileName("lab 3.pdf")).toBe("lab_3.sql");
    expect(sqlFileName(null)).toBe("solution.sql");
  });
});

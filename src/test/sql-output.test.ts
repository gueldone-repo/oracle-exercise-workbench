import { describe, it, expect } from "vitest";
import { cleanSql, countStatements, sqlFileName, statementAt } from "@/lib/sql-output";
import { detectSchema } from "@/lib/schema";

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
    const sql = "-- 1.\nSELECT 1 FROM dual;\n\n-- 2.\nSELECT 'x;y' FROM book;\n";
    expect(statementAt(sql, 8)).toBe("SELECT 1 FROM dual");
    expect(statementAt(sql, sql.indexOf("book"))).toBe("SELECT 'x;y' FROM book");
    expect(statementAt(sql, sql.length)).toBe("SELECT 'x;y' FROM book");
  });
  it("detects which schema a script reads", () => {
    expect(detectSchema("SELECT title FROM book b JOIN writing w ON w.book_id = b.book_id;")).toBe("LIBRARY");
    expect(detectSchema("SELECT c.license_plate FROM m_car c;")).toBe("CAR_MECHANIC");
    expect(detectSchema("SELECT SYSDATE FROM DUAL;")).toBeNull();
  });
});

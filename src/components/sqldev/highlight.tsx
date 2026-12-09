import type { ReactNode } from "react";

const KW = new Set(
  "SELECT FROM WHERE AND OR NOT IN IS NULL LIKE BETWEEN EXISTS JOIN INNER LEFT RIGHT FULL OUTER CROSS NATURAL ON USING GROUP BY HAVING ORDER ASC DESC NULLS FIRST LAST DISTINCT UNIQUE AS UNION ALL INTERSECT MINUS INSERT INTO VALUES UPDATE SET DELETE MERGE CREATE OR REPLACE VIEW TABLE ALTER DROP TRUNCATE ADD MODIFY COLUMN CONSTRAINT PRIMARY FOREIGN KEY REFERENCES CHECK DEFAULT CASE WHEN THEN ELSE END WITH FETCH NEXT ROWS ROW ONLY OFFSET TIES OVER PARTITION ANY SOME COMMIT ROLLBACK GRANT REVOKE TO DATE NUMBER VARCHAR2 CHAR INTERVAL YEAR MONTH DAY CASCADE INDEX SEQUENCE FORCE READ".split(" "),
);
const FN = new Set(
  "COUNT SUM AVG MIN MAX NVL NVL2 COALESCE EXTRACT TO_CHAR TO_DATE TO_NUMBER SYSDATE MONTHS_BETWEEN ADD_MONTHS LISTAGG ROUND TRUNC UPPER LOWER INITCAP SUBSTR INSTR LENGTH TRIM LTRIM RTRIM REPLACE DECODE ROWNUM RANK DENSE_RANK ROW_NUMBER LPAD RPAD CONCAT MOD ABS FLOOR CEIL LAST_DAY NEXT_DAY NULLIF GREATEST LEAST WITHIN".split(" "),
);
const TOKEN = /(--.*$)|('(?:[^']|'')*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w$#]*)/g;

/** Colors one line of Oracle SQL the way the SQL Developer worksheet does. */
export function highlightSql(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    const i = m.index;
    if (i > last) out.push(line.slice(last, i));
    const t = m[0];
    const up = t.toUpperCase();
    let cls = "";
    if (m[1]) cls = "text-sqd-comment italic";
    else if (m[2]) cls = "text-sqd-string";
    else if (m[3]) cls = "text-sqd-number";
    else if (KW.has(up)) cls = "text-sqd-keyword font-bold";
    else if (FN.has(up)) cls = "text-sqd-func";
    out.push(cls ? <span key={i} className={cls}>{t}</span> : t);
    last = i + t.length;
  }
  if (last < line.length) out.push(line.slice(last));
  if (!out.length) out.push(" ");
  return out;
}

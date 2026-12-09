export type Column = { name: string; type: string; key?: "PK" | "FK" };
export type Table = { name: string; columns: Column[] };

const CAR_MECHANIC: Table[] = [
  { name: "M_CAR", columns: [
    { name: "ID", type: "NUMBER(5)", key: "PK" },
    { name: "COLOR", type: "VARCHAR2(20)" },
    { name: "FIRST_BUYING_DATE", type: "DATE" },
    { name: "FIRST_BUYING_PRICE", type: "NUMBER(20)" },
    { name: "TYPE_ID", type: "NUMBER(5)", key: "FK" },
    { name: "LICENSE_PLATE", type: "VARCHAR2(10)" },
  ] },
  { name: "M_CAR_BRAND", columns: [{ name: "NAME", type: "VARCHAR2(20)", key: "PK" }] },
  { name: "M_CAR_OWNER", columns: [
    { name: "CAR_ID", type: "NUMBER(5)", key: "PK" },
    { name: "BUYING_DATE", type: "DATE", key: "PK" },
    { name: "OWNER_ID", type: "NUMBER(5)", key: "FK" },
  ] },
  { name: "M_CAR_REVALUATION", columns: [
    { name: "CAR_ID", type: "NUMBER(5)", key: "PK" },
    { name: "BUYING_DATE", type: "DATE", key: "PK" },
    { name: "PRICE", type: "NUMBER(20)" },
  ] },
  { name: "M_CAR_TYPE", columns: [
    { name: "ID", type: "NUMBER(5)", key: "PK" },
    { name: "NAME", type: "VARCHAR2(20)" },
    { name: "BRAND", type: "VARCHAR2(20)", key: "FK" },
    { name: "DESCRIPTION", type: "VARCHAR2(100)" },
  ] },
  { name: "M_MECHANIC", columns: [
    { name: "ID", type: "NUMBER(5)", key: "PK" },
    { name: "NAME", type: "VARCHAR2(50)" },
    { name: "CITY", type: "VARCHAR2(20)" },
    { name: "ADDRESS", type: "VARCHAR2(100)" },
    { name: "PHONE", type: "VARCHAR2(15)" },
    { name: "BIRTH_DATE", type: "DATE" },
    { name: "TAX_NUMBER", type: "CHAR(10)" },
  ] },
  { name: "M_OWNER", columns: [
    { name: "ID", type: "NUMBER(5)", key: "PK" },
    { name: "NAME", type: "VARCHAR2(50)" },
    { name: "CITY", type: "VARCHAR2(20)" },
    { name: "ADDRESS", type: "VARCHAR2(100)" },
  ] },
  { name: "M_REPAIR", columns: [
    { name: "CAR_ID", type: "NUMBER(5)", key: "PK" },
    { name: "WORKSHOP_ID", type: "NUMBER(5)", key: "PK" },
    { name: "REPAIR_START", type: "DATE", key: "PK" },
    { name: "REPAIR_FINISH", type: "DATE" },
    { name: "REPAIR_PRICE", type: "NUMBER(10)" },
  ] },
  { name: "M_WORKS", columns: [
    { name: "MECHANIC_ID", type: "NUMBER(5)", key: "PK" },
    { name: "WORKSHOP_ID", type: "NUMBER(5)", key: "PK" },
    { name: "BEGINNING_OF_EMPLOYMENT", type: "DATE", key: "PK" },
    { name: "END_OF_EMPLOYMENT", type: "DATE" },
    { name: "SALARY_PER_MONTH", type: "NUMBER(10)" },
  ] },
  { name: "M_WORKSHOP", columns: [
    { name: "ID", type: "NUMBER(5)", key: "PK" },
    { name: "NAME", type: "VARCHAR2(50)" },
    { name: "CITY", type: "VARCHAR2(20)" },
    { name: "ADDRESS", type: "VARCHAR2(100)" },
    { name: "MANAGER_ID", type: "NUMBER(5)", key: "FK" },
  ] },
];

const LIBRARY: Table[] = [
  { name: "AUTHOR", columns: [
    { name: "AUTHOR_ID", type: "NUMBER(5)", key: "PK" },
    { name: "NAME", type: "VARCHAR2(50)" },
    { name: "NATIONALITY", type: "VARCHAR2(30)" },
    { name: "BIRTH_DATE", type: "DATE" },
  ] },
  { name: "BOOK", columns: [
    { name: "BOOK_ID", type: "NUMBER(10)", key: "PK" },
    { name: "TITLE", type: "VARCHAR2(100)" },
    { name: "ISBN", type: "VARCHAR2(20)" },
    { name: "TOPIC", type: "VARCHAR2(30)" },
    { name: "NUMBER_OF_PAGES", type: "NUMBER(5)" },
    { name: "PRICE", type: "NUMBER(10,2)" },
    { name: "PUBLISHER", type: "VARCHAR2(50)" },
    { name: "RELEASE_DATE", type: "DATE" },
  ] },
  { name: "BOOK_ITEM", columns: [
    { name: "BOOK_ITEM_ID", type: "NUMBER(10)", key: "PK" },
    { name: "BOOK_ID", type: "NUMBER(10)", key: "FK" },
    { name: "THEORETICAL_VALUE", type: "NUMBER(10,2)" },
  ] },
  { name: "BORROWING", columns: [
    { name: "BORROWING_ID", type: "NUMBER(10)", key: "PK" },
    { name: "CUSTOMER_ID", type: "NUMBER(5)", key: "FK" },
    { name: "BOOK_ITEM_ID", type: "NUMBER(10)", key: "FK" },
    { name: "BORROWING_DATE", type: "DATE" },
    { name: "BRINGING_BACK_DATE", type: "DATE" },
  ] },
  { name: "CUSTOMER", columns: [
    { name: "CUSTOMER_ID", type: "NUMBER(5)", key: "PK" },
    { name: "NAME", type: "VARCHAR2(50)" },
    { name: "BIRTH_DATE", type: "DATE" },
    { name: "ADDRESS", type: "VARCHAR2(100)" },
    { name: "CATEGORY", type: "VARCHAR2(20)" },
    { name: "GENDER", type: "VARCHAR2(10)" },
  ] },
  { name: "WRITING", columns: [
    { name: "BOOK_ID", type: "NUMBER(10)", key: "PK" },
    { name: "AUTHOR_ID", type: "NUMBER(5)", key: "PK" },
  ] },
];

export type SchemaId = "CAR_MECHANIC" | "LIBRARY";
export type Schema = { id: SchemaId; label: string; tables: Table[] };

/** Connections shown in the tree; the generator knows the same two schemas. */
export const SCHEMAS: Schema[] = [
  { id: "CAR_MECHANIC", label: "CAR_MECHANIC_DB", tables: CAR_MECHANIC },
  { id: "LIBRARY", label: "LIBRARY_DB", tables: LIBRARY },
];

/** Which connection a script reads: the schema whose table names appear most often, or null when none do. */
export function detectSchema(sql: string): SchemaId | null {
  let best: SchemaId | null = null;
  let top = 0;
  for (const s of SCHEMAS) {
    const re = new RegExp(`\\b(${s.tables.map((t) => t.name).join("|")})\\b`, "gi");
    const n = (sql.match(re) ?? []).length;
    if (n > top) { top = n; best = s.id; }
  }
  return best;
}

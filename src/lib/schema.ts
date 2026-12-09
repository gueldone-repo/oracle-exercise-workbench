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
    { name: "OWNER_ID", type: "NUMBER(5)", key: "PK" },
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

export type Schema = { id: string; label: string; tables: Table[] };

/** The single connection: the app is locked to CAR_MECHANIC, in the tree and in the generator. */
export const SCHEMAS: Schema[] = [{ id: "CAR_MECHANIC", label: "CAR_MECHANIC_DB", tables: CAR_MECHANIC }];

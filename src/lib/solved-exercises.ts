/** Hand-written Oracle answers to the first photographed worksheet. */
const SHEET_1 = `-- 1.
SELECT *
FROM m_mechanic
WHERE phone LIKE '+36305%'
   OR phone LIKE '+36304%'
ORDER BY name ASC;

-- 2.
SELECT c.license_plate, cr.buying_date, cr.price
FROM m_car_revaluation cr
JOIN m_car c ON cr.car_id = c.id
ORDER BY cr.price ASC;

-- 3.
SELECT ct.name, AVG(c.first_buying_price)
FROM m_car_type ct
JOIN m_car c ON ct.id = c.type_id
WHERE ct.brand = 'Suzuki'
GROUP BY ct.name;

-- 4.
SELECT license_plate
FROM m_car
WHERE first_buying_price > (
  SELECT AVG(first_buying_price)
  FROM m_car
);

-- 5.
SELECT ct.id, ct.brand, ct.name, SUM(r.repair_price)
FROM m_car_type ct
JOIN m_car c ON ct.id = c.type_id
JOIN m_repair r ON c.id = r.car_id
GROUP BY ct.id, ct.brand, ct.name
ORDER BY SUM(r.repair_price) ASC
FETCH FIRST 5 ROWS ONLY;

-- 6.
CREATE TABLE technical_inspection (
  inspection_id NUMBER(6) CONSTRAINT technical_inspection_pk PRIMARY KEY,
  car_id NUMBER(6) NOT NULL,
  inspection_date DATE,
  result_code CHAR(1)
);
`;

/** Hand-written Oracle answers to the second photographed worksheet (tasks 3 and 4 were cut off in the photo). */
const SHEET_2 = `-- 1.
SELECT name
FROM m_car_brand
WHERE name LIKE 'M%'
  AND LENGTH(name) >= 5;

-- 2.
SELECT AVG(cr.price)
FROM m_car_revaluation cr
JOIN m_car c ON cr.car_id = c.id
WHERE EXTRACT(YEAR FROM c.first_buying_date) = 2003;

-- 3.
SELECT ct.name
FROM m_car_type ct
JOIN m_car c ON ct.id = c.type_id
GROUP BY ct.id, ct.name
HAVING AVG(c.first_buying_price) > 2000000;

-- 4.
SELECT license_plate
FROM m_car
WHERE first_buying_price < ALL (
  SELECT first_buying_price
  FROM m_car
  WHERE color = 'red'
    AND first_buying_price IS NOT NULL
);

-- 5.
SELECT c.license_plate, cr.price
FROM m_car_revaluation cr
JOIN m_car c ON cr.car_id = c.id
ORDER BY cr.price DESC
FETCH FIRST 5 ROWS ONLY;

-- 6.
CREATE TABLE spare_part (
  part_id NUMBER(6) CONSTRAINT spare_part_pk PRIMARY KEY,
  part_name VARCHAR2(60) NOT NULL,
  unit_price NUMBER(8),
  in_stock NUMBER(5)
);
`;

/** Solved worksheets, oldest first; the Solved Exercises tab opens on the last one. */
export const SOLVED_SHEETS: { label: string; sql: string }[] = [
  { label: "Sheet 1", sql: SHEET_1 },
  { label: "Sheet 2", sql: SHEET_2 },
];

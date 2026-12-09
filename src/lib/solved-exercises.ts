/** Hand-written Oracle answers to the six exercises in the uploaded worksheet photo. */
export const SOLVED_EXERCISES_SQL = `-- 1.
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

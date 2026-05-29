-- ข้อ 2: หารายชื่อแพทย์ที่ว่าง วันที่ 19 มี.ค. 2026 เวลา 10:00-11:00
-- เงื่อนไข:
--   1. ไม่มีนัด status='confirmed' ที่ overlap ช่วง 10:00-11:00
--   2. ไม่อยู่ในช่วงพักกะ
--   3. รองรับนัดก่อนหน้าที่กินเวลาล้นมา (overlap)

-- สมมติ Schema:
-- doctors(id, name, specialty)
-- appointments(id, doctor_id, patient_id, start_time, end_time, status)
-- doctor_shifts(id, doctor_id, shift_date, break_start, break_end)

SELECT d.id, d.name, d.specialty
FROM doctors d
WHERE
  -- ไม่มีนัด confirmed ที่ overlap กับ 10:00-11:00
  NOT EXISTS (
    SELECT 1 FROM appointments a
    WHERE a.doctor_id = d.id
      AND a.status = 'confirmed'
      AND a.start_time < '2026-03-19 11:00:00'
      AND a.end_time   > '2026-03-19 10:00:00'
  )
  -- ไม่อยู่ในช่วงพักกะ
  AND NOT EXISTS (
    SELECT 1 FROM doctor_shifts ds
    WHERE ds.doctor_id = d.id
      AND ds.shift_date = '2026-03-19'
      AND ds.break_start < '11:00:00'
      AND ds.break_end   > '10:00:00'
  );

-- Overlap Logic:
-- สองช่วงเวลา [A_start, A_end] กับ [B_start, B_end] overlap กัน
-- ก็ต่อเมื่อ A_start < B_end AND B_start < A_end
--
-- ตัวอย่าง: นัด 08:30-10:30 กับช่วง 10:00-11:00
-- 08:30 < 11:00 ✓ AND 10:00 < 10:30 ✓ → overlap → แพทย์ไม่ว่าง

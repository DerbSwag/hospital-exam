-- ข้อ 4: Drug Allergy & Safety Design
-- Data Modeling: ตาราง drug_allergies, prescriptions
-- พร้อม Trigger ป้องกันสั่งยาที่ผู้ป่วยแพ้

-- ============ TABLES ============

CREATE TABLE drugs (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  generic_name VARCHAR(200),
  drug_group VARCHAR(100)  -- เช่น 'Penicillin', 'NSAIDs'
);

CREATE TABLE drug_allergies (
  id SERIAL PRIMARY KEY,
  patient_id INT NOT NULL REFERENCES patients(id),
  drug_id INT REFERENCES drugs(id),
  drug_group VARCHAR(100),
  reaction_type VARCHAR(50) NOT NULL,  -- 'mild','moderate','severe','anaphylaxis'
  reaction_detail TEXT,
  reported_date DATE NOT NULL DEFAULT CURRENT_DATE,
  CONSTRAINT chk_allergy_target CHECK (drug_id IS NOT NULL OR drug_group IS NOT NULL)
);

CREATE TABLE prescriptions (
  id SERIAL PRIMARY KEY,
  patient_id INT NOT NULL REFERENCES patients(id),
  doctor_id INT NOT NULL REFERENCES doctors(id),
  drug_id INT NOT NULL REFERENCES drugs(id),
  dosage VARCHAR(100),
  frequency VARCHAR(100),
  prescribed_at TIMESTAMP DEFAULT NOW(),
  allergy_override BOOLEAN DEFAULT FALSE,
  override_reason TEXT,
  override_by INT REFERENCES doctors(id)
);

-- ============ TRIGGER: ป้องกันสั่งยาที่แพ้ ============

CREATE OR REPLACE FUNCTION check_drug_allergy()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM drug_allergies da
    JOIN drugs d ON d.id = NEW.drug_id
    WHERE da.patient_id = NEW.patient_id
      AND (da.drug_id = NEW.drug_id OR da.drug_group = d.drug_group)
  ) AND NEW.allergy_override = FALSE THEN
    RAISE EXCEPTION 'DRUG_ALLERGY_ALERT: Patient % is allergic to drug % or its group. Set allergy_override=true with reason to proceed.',
      NEW.patient_id, NEW.drug_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_drug_allergy
  BEFORE INSERT ON prescriptions
  FOR EACH ROW
  EXECUTE FUNCTION check_drug_allergy();

-- ============ WORKFLOW (อธิบาย) ============
--
-- 1. แพทย์สั่งยา → Trigger ตรวจสอบ drug_allergies
-- 2. พบแพ้ยา → RAISE EXCEPTION → UI แสดง Alert สีแดง (blocking modal)
--    - แสดง: ชื่อยา, กลุ่มยา, อาการแพ้ที่เคยเกิด, ความรุนแรง
-- 3. ทางเลือก:
--    - [ยกเลิก] → ไม่สั่งยา
--    - [เปลี่ยนยา] → เลือกยาทดแทน
--    - [Override] → เฉพาะแพทย์ Attending/Specialist ขึ้นไป
--      - ต้องระบุ override_reason (บังคับ)
--      - Double confirmation
-- 4. Override สำเร็จ → บันทึก audit log + แจ้งเภสัชกร
-- 5. เภสัชกร review ก่อนจ่ายยาจริง (Final Gate)

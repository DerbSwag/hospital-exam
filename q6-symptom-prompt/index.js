/**
 * ข้อ 6: Symptom to Structured Data
 * แปลงข้อความอาการผู้ป่วยเป็น JSON + ป้องกัน AI Hallucination
 */

const SYSTEM_PROMPT = `คุณเป็นระบบแปลงข้อความอาการผู้ป่วยเป็น JSON เท่านั้น

กฎเคร่งครัด:
1. ห้ามวินิจฉัยโรค ห้ามเดาสาเหตุ ห้ามแนะนำการรักษา
2. ดึงเฉพาะข้อมูลที่ผู้ป่วยพูดมาจริงๆ เท่านั้น
3. หากข้อมูลไม่ได้ระบุ ให้ใส่ null — ห้ามเติมเอง
4. ตอบเป็น JSON เท่านั้น ห้ามมีข้อความอื่นนอก JSON

Output Schema:
{
  "symptoms": [{ "description": string, "duration": string|null, "character": string|null }],
  "history": { "food": string|null, "activity": string|null, "medication": string|null },
  "vital_signs": { "temperature": number|null, "bp": string|null },
  "diagnosis": null,
  "recommendation": null
}`;

// ตัวอย่าง input
const patientText = "ปวดท้องบิดๆ มา 2 ชั่วโมง กินส้มตำปูปลาร้ามา";

// ผลลัพธ์ที่คาดหวัง
const expectedOutput = {
  symptoms: [{ description: "ปวดท้อง", duration: "2 ชั่วโมง", character: "บิดๆ" }],
  history: { food: "ส้มตำปูปลาร้า", activity: null, medication: null },
  vital_signs: { temperature: null, bp: null },
  diagnosis: null,
  recommendation: null
};

// ============ Anti-Hallucination Validation ============
function validateOutput(output, originalText) {
  const data = typeof output === 'string' ? JSON.parse(output) : output;

  // 1. diagnosis ต้องเป็น null เสมอ
  if (data.diagnosis !== null || data.recommendation !== null) {
    throw new Error('HALLUCINATION: AI ห้ามวินิจฉัยหรือแนะนำ');
  }

  // 2. ตรวจว่า symptom มีอยู่ในข้อความต้นฉบับ
  for (const s of data.symptoms) {
    if (!originalText.includes(s.description)) {
      throw new Error(`HALLUCINATION: "${s.description}" ไม่พบในข้อความผู้ป่วย`);
    }
  }

  return data;
}

// ============ DEMO ============
console.log('=== ข้อ 6: Symptom to Structured Data ===\n');
console.log('System Prompt:');
console.log(SYSTEM_PROMPT);
console.log('\n--- Input ---');
console.log(`"${patientText}"`);
console.log('\n--- Expected Output ---');
console.log(JSON.stringify(expectedOutput, null, 2));

console.log('\n--- Validation Test ---');
try {
  validateOutput(expectedOutput, patientText);
  console.log('✅ ผ่าน: ไม่มี hallucination');
} catch (e) {
  console.log('❌ ' + e.message);
}

// ทดสอบกรณี hallucination
console.log('\n--- Test: ถ้า AI วินิจฉัยเอง ---');
try {
  validateOutput({ ...expectedOutput, diagnosis: "อาหารเป็นพิษ" }, patientText);
} catch (e) {
  console.log('✅ ตรวจจับได้: ' + e.message);
}

console.log('\n=== วิธีป้องกัน Hallucination ===');
console.log('1. Strict Schema — บังคับ JSON ตาม schema, ใช้ JSON mode');
console.log('2. Null-by-default — ไม่มีข้อมูล = null, ห้ามเดา');
console.log('3. Explicit Prohibition — ห้ามวินิจฉัย/แนะนำใน prompt');
console.log('4. Temperature = 0 — ลด creativity');
console.log('5. Post-processing — Backend validate ก่อนบันทึก');
console.log('6. Source Check — ทุก field ต้อง trace กลับไปหาคำพูดผู้ป่วยได้');

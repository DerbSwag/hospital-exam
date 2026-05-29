# ข้อ 7: Smart Drug Interaction Checker

## Architecture Diagram

```
┌──────────────┐         ┌──────────────────────────┐
│  Doctor UI   │────────▶│   Prescription Service   │
│  (สั่งยา)    │         └────────────┬─────────────┘
└──────────────┘                      │
                                      ▼
                       ┌──────────────────────────────┐
                       │  Drug Interaction Check Engine│
                       │                              │
                       │  Step 1: Query Known DB      │
                       │  Step 2: AI (if not in DB)   │
                       │  Step 3: Confidence Scoring  │
                       └──────┬──────────────┬────────┘
                              │              │
               ┌──────────────┘              └──────────────┐
               ▼                                            ▼
┌─────────────────────────────┐       ┌──────────────────────────┐
│   Drug Interaction DB       │       │      AI Model (LLM)      │
│   (Verified/FDA/WHO)        │       │                          │
│                             │       │  Output:                 │
│  - drug_a_id, drug_b_id    │       │  - interaction: T/F      │
│  - severity (1-5)          │       │  - severity: 1-5         │
│  - effect, mechanism       │       │  - confidence: 0.0-1.0   │
│  - evidence_level          │       │  - explanation            │
│  - source                  │       │  - sources[]             │
└─────────────────────────────┘       └──────────────┬───────────┘
               │                                      │
               │ Found → Direct Alert                 ▼
               │                          ┌────────────────────┐
               │                          │ Confidence Router  │
               │                          │                    │
               │                          │ ≥ 0.9 → Alert     │
               │                          │ 0.7-0.9 → Warning │
               │                          │ < 0.7 → Suppress  │
               │                          └────────┬───────────┘
               │                                   │
               └───────────────┬───────────────────┘
                               ▼
                    ┌──────────────────────┐
                    │   Doctor Dashboard   │
                    │  🔴 Confirmed Risk   │
                    │  🟡 Possible Risk    │
                    │  🟠 Needs Review     │
                    └──────────────────────┘
```

## Safety First: Human-in-the-Loop Design

### Confidence-Based Routing

| Confidence | Action | แสดงแพทย์? |
|-----------|--------|-----------|
| **≥ 0.9** + มี source | 🔴 Alert ทันที พร้อม reference | ✅ ใช่ |
| **0.7 – 0.9** | 🟡 Warning + ส่งเภสัชกร review 30 นาที | ✅ แสดงเป็น warning |
| **< 0.7** (ไม่มั่นใจ) | 🟠 Suppress — ส่ง review queue เท่านั้น | ❌ ไม่แสดง |

### เมื่อ AI ไม่มั่นใจ (confidence < 0.7):

1. **ไม่แสดงผลให้แพทย์/ผู้ป่วย** — ป้องกัน misinformation
2. **ส่งเข้า Review Queue** → Clinical Pharmacist ตรวจสอบ
3. **Pharmacist ค้น literature** แล้วตัดสิน:
   - ยืนยัน → เพิ่มเข้า Drug Interaction DB (verified)
   - ปฏิเสธ → Log เป็น false positive สำหรับ model training
   - ไม่แน่ใจ → Escalate ให้ Drug Committee
4. **Feedback Loop** — ผลการ review ถูก feed กลับ improve model

### Safety Mechanisms

1. **DB-First** — ตรวจ verified DB ก่อนเสมอ ใช้ AI เฉพาะกรณีไม่มีข้อมูล
2. **Source Citation** — AI ต้องอ้างอิง source ไม่มี source = low confidence
3. **Pharmacist Gate** — ทุก AI recommendation ที่ไม่ชัดเจนต้องผ่านเภสัชกร
4. **Fallback** — AI service ล่ม → ใช้เฉพาะ DB lookup (degraded mode)
5. **Audit Trail** — บันทึกทุก recommendation + human decision

### ตัวอย่าง Flow

```
แพทย์สั่ง: Warfarin + Aspirin
→ Query DB → พบ! (severity:4, source:FDA)
→ 🔴 Alert: "เพิ่มความเสี่ยงเลือดออก"
→ แพทย์เลือก: เปลี่ยนยา

แพทย์สั่ง: ยา X + ยา Y (ยาใหม่)
→ Query DB → ไม่พบ
→ AI → { confidence: 0.65 }
→ ไม่แสดงแพทย์ → ส่ง Pharmacist review
→ Pharmacist ยืนยัน → เพิ่มเข้า DB
→ ครั้งต่อไป → Alert ทันทีจาก DB ✓
```

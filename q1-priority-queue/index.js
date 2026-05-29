-/**
 * ข้อ 1: Intelligent Priority Queue - Hospital Patient Triage
 *
 * เงื่อนไข:
 * 1. Emergency (E) มาก่อน Normal (N) เสมอ
 * 2. กลุ่มเดียวกัน → Severity Score สูงกว่าได้ก่อน
 * 3. Normal รอเกิน 60 นาที → ขยับเป็น Emergency ชั่วคราว
 */

function getUrgentPatient(queue, currentTime) {
  let urgent = null;
  let maxPriority = -1;

  for (const patient of queue) {
    const waitMinutes = (currentTime - patient.arrivalTime) / 60000;
    const effectiveType = (patient.type === 'N' && waitMinutes > 60) ? 'E' : patient.type;
    const priority = (effectiveType === 'E' ? 100 : 0) + patient.severity;

    if (priority > maxPriority) {
      maxPriority = priority;
      urgent = patient;
    }
  }

  return urgent;
}

// ==================== DEMO ====================

const now = new Date('2026-03-19T10:00:00');

const queue = [
  { id: 1, name: 'ผู้ป่วย A', type: 'N', severity: 3, arrivalTime: new Date('2026-03-19T09:50:00') },
  { id: 2, name: 'ผู้ป่วย B', type: 'E', severity: 5, arrivalTime: new Date('2026-03-19T09:55:00') },
  { id: 3, name: 'ผู้ป่วย C', type: 'N', severity: 8, arrivalTime: new Date('2026-03-19T08:30:00') }, // รอ 90 นาที → กลายเป็น E
  { id: 4, name: 'ผู้ป่วย D', type: 'E', severity: 9, arrivalTime: new Date('2026-03-19T09:58:00') },
  { id: 5, name: 'ผู้ป่วย E', type: 'N', severity: 2, arrivalTime: new Date('2026-03-19T09:00:00') }, // รอ 60 นาที พอดี (ไม่เกิน)
];

console.log('=== Hospital Intelligent Priority Queue ===\n');
console.log('เวลาปัจจุบัน:', now.toLocaleString('th-TH'));
console.log('\nผู้ป่วยในคิว:');
console.log('-'.repeat(70));

for (const p of queue) {
  const wait = Math.round((now - p.arrivalTime) / 60000);
  const promoted = p.type === 'N' && wait > 60;
  console.log(
    `  [${p.type}] ${p.name} | Severity: ${p.severity} | รอ: ${wait} นาที${promoted ? ' → ⬆️ เลื่อนเป็น Emergency' : ''}`
  );
}

console.log('-'.repeat(70));

const result = getUrgentPatient(queue, now);
console.log(`\n✅ ผู้ป่วยที่ควรได้รับการรักษาก่อน: ${result.name}`);
console.log(`   เหตุผล: type=${result.type}, severity=${result.severity}`);

// แสดง Time Complexity
console.log('\n=== Time Complexity Analysis ===');
console.log('O(n) - Linear scan ผ่านทุก patient 1 รอบ');
console.log('สำหรับ 10,000 คน: ~10,000 comparisons (< 1ms)');
console.log('เหตุผลที่ไม่ใช้ Heap: priority เปลี่ยนตาม currentTime (wait-time)');
console.log('ทำให้ heap invariant ไม่คงที่ ต้อง rebuild ทุกครั้ง = O(n) เท่ากัน');

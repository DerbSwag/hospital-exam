/**
 * ข้อ 3: แก้ไข Race Condition & SQL Injection
 * 
 * ปัญหาเดิม:
 * 1. SQL Injection - ใช้ string interpolation (${patientId})
 * 2. Race Condition - อ่านค่า → คำนวณใน app → เขียนกลับ (lost update)
 * 
 * แก้ไขด้วย:
 * 1. Parameterized Queries ($1, $2)
 * 2. Transaction + SELECT FOR UPDATE (row-level lock)
 */

// ============ โค้ดเดิมที่มีปัญหา ============
/*
async function claimInsurance(patientId, treatmentCost) {
    const p = await db.query(
        `SELECT limit FROM patients WHERE id = ${patientId}`);  // SQL Injection!
    if (p.limit >= treatmentCost) {
        const newLimit = p.limit - treatmentCost;               // Race Condition!
        await db.query(
            `UPDATE patients SET limit = ${newLimit} WHERE id = ${patientId}`);
        return true;
    }
    return false;
}
*/

// ============ โค้ดที่แก้ไขแล้ว ============
async function claimInsurance(patientId, treatmentCost) {
  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    // SELECT FOR UPDATE → ล็อค row ป้องกัน race condition
    // $1 parameterized → ป้องกัน SQL injection
    const result = await client.query(
      'SELECT insurance_limit FROM patients WHERE id = $1 FOR UPDATE',
      [patientId]
    );

    const patient = result.rows[0];
    if (!patient) {
      await client.query('ROLLBACK');
      throw new Error('Patient not found');
    }

    if (patient.insurance_limit < treatmentCost) {
      await client.query('ROLLBACK');
      return false;
    }

    // คำนวณใน DB โดยตรง ป้องกัน lost update
    await client.query(
      'UPDATE patients SET insurance_limit = insurance_limit - $1 WHERE id = $2',
      [treatmentCost, patientId]
    );

    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// ============ DEMO: จำลองการทำงาน ============
// (ใช้ mock db เพื่อแสดงผล)

const mockDB = { insurance_limit: 10000 };

const mockClient = {
  query: async (sql, params) => {
    console.log(`  SQL: ${sql}`);
    if (params) console.log(`  Params: [${params}]`);

    if (sql.includes('SELECT')) return { rows: [{ insurance_limit: mockDB.insurance_limit }] };
    if (sql.includes('UPDATE')) {
      mockDB.insurance_limit -= params[0];
      console.log(`  → วงเงินคงเหลือ: ${mockDB.insurance_limit}`);
    }
    return {};
  },
  release: () => {}
};

const db = { getClient: async () => mockClient };

async function demo() {
  console.log('=== ข้อ 3: Fix Race Condition & SQL Injection ===\n');
  console.log(`วงเงินเริ่มต้น: ${mockDB.insurance_limit}\n`);

  console.log('--- เบิก 3,000 ---');
  await claimInsurance(1, 3000);

  console.log('\n--- เบิก 5,000 ---');
  await claimInsurance(1, 5000);

  console.log(`\nวงเงินสุดท้าย: ${mockDB.insurance_limit} (ถูกต้อง: 10000-3000-5000=2000)`);

  console.log('\n=== สรุปการแก้ไข ===');
  console.log('1. SQL Injection  → Parameterized Queries ($1, $2)');
  console.log('2. Race Condition → BEGIN + SELECT FOR UPDATE + COMMIT');
  console.log('3. Lost Update    → UPDATE SET col = col - $1 (คำนวณใน DB)');
}

demo();

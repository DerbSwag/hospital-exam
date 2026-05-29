# ข้อ 5: System Scalability — Lab Results (X-Ray ความละเอียดสูงผ่าน Mobile)

## Storage Strategy

```
[X-Ray/PACS] → [Image Service] → [Object Storage (MinIO/S3 on-premise)]
                                         │
                                   ┌─────┴─────┐
                                   ▼           ▼
                             [Image Worker]  [Original DICOM]
                                   │
                         ┌─────────┼─────────┐
                         ▼         ▼         ▼
                    Thumbnail   Mid-res    Full-res
                    256px/WebP  1024px     Original
                    ~20KB       ~300KB     5-50MB
```

| Layer | Format | ขนาด | ใช้เมื่อ |
|-------|--------|------|----------|
| Thumbnail | WebP | ~20-50 KB | แสดงรายการผล Lab |
| Mid-resolution | WebP | ~200-500 KB | ดูบน Mobile ปกติ |
| Full DICOM | Original | 5-50 MB | Zoom วินิจฉัยละเอียด |

## เทคนิคส่งข้อมูลให้ลื่นไหล

1. **Progressive Loading** — แสดง thumbnail ก่อน → โหลด full เมื่อ zoom
2. **Image Compression** — DICOM → WebP (lossy สำหรับ preview, lossless สำหรับ diagnostic)
3. **Internal CDN** — Nginx cache ที่ edge node ทุกชั้นอาคาร
4. **HTTP/2 + Range Requests** — โหลดเฉพาะส่วนที่ต้องการ
5. **Client-side Cache** — เก็บภาพที่เคยดูใน device (encrypted)

## Data Privacy — PDPA

| มาตรการ | รายละเอียด |
|---------|-----------|
| **Authentication** | JWT short-lived token (15 min) + refresh token |
| **Authorization** | เฉพาะแพทย์เจ้าของ case เข้าถึงได้ |
| **Encryption at Rest** | AES-256 บน storage |
| **Encryption in Transit** | TLS 1.3 ทุก connection |
| **Network Isolation** | Lab images อยู่ใน Internal VLAN เท่านั้น |
| **Audit Log** | บันทึกทุกการเข้าถึง (who, when, what) |
| **Watermark** | ฝัง doctor_id + timestamp ในภาพที่ส่งออก |
| **Data Retention** | ลบตามกำหนด + right to erasure |
| **Consent** | บันทึกความยินยอมผู้ป่วยก่อนจัดเก็บ/แชร์ |
| **Breach Notification** | แจ้ง สคส. ภายใน 72 ชม. หากข้อมูลรั่ว |

# ChatGPT Edu vs Personal

แดชบอร์ดภาษาไทยสำหรับเปรียบเทียบคำตอบของ ChatGPT Edu และ Personal จากโจทย์ 24 ข้อในโหมด Chat และ Work รวม 96 คำตอบ เลือกข้อเพื่อดูโจทย์ คำตอบจริงของแต่ละบัญชี และคะแนนตามเกณฑ์ทั้ง 4 ข้อ [เปิดแดชบอร์ดบน Sites](https://chatgpt-edu-personal-benchmark.suphakorn-pal.chatgpt.site/)

## เปิดบนเครื่อง

รันคำสั่งนี้จากรากของ repo ด้วย Python 3 แล้วเปิด [localhost:8000](http://localhost:8000/)

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## ไฟล์ใน repo

| ไฟล์ | หน้าที่ |
| --- | --- |
| `index.html`, `style.css`, `mark.svg` | หน้าแรก รูปแบบการแสดงผล และไอคอน |
| `dashboard.js` | กราฟคะแนน ตัวกรอง และตารางผลรายข้อ |
| `evidence.js`, `evidence.css` | หน้าต่างเปรียบเทียบคำตอบ เฉลย และเกณฑ์รายข้อ |
| `benchmark.json` | โจทย์ คำตอบ และคะแนนที่ใช้แสดงบนเว็บ |
| `fonts/` | ฟอนต์ที่เว็บใช้ พร้อมไฟล์สัญญาอนุญาต |

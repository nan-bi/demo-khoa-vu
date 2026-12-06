import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,reducer,missing,reportText} from '../src/features/speech/model.mjs';


test('All speech is retained, including former commands and clinical self-corrections',()=>{
 let s=blank();const parts=['Vú phải không có tổn thương, vú trái 8 x 5 mm.','À sửa lại, 8 x 6 mm, BI-RADS 4A.','Thư ký tạm dừng.','Thư ký chuyển vú trái.'];
 for(const text of parts)s=reducer(s,{type:'append',text});
 assert.equal(s.transcript,parts.join(' '));assert.deepEqual(s.events.map(e=>e.text),parts);
 assert.equal(s.reviewed,false);
});
test('Manual correction keeps recognized source text and undo restores transcript',()=>{
 let s=reducer(blank(),{type:'append',text:'Không có hạch.'});s=reducer(s,{type:'edit',value:'Chưa ghi nhận hạch.'});
 assert.equal(s.events[0].text,'Không có hạch.');assert.equal(s.transcript,'Chưa ghi nhận hạch.');
 s=reducer(s,{type:'undo'});assert.equal(s.transcript,'Không có hạch.');assert.equal(s.events.length,1);
});
test('Review requires identity and transcript, never requires separate clinical sections',()=>{
 let s=blank();assert.equal(reducer(s,{type:'review',value:true}).reviewed,false);
 for(const key of ['pid','visit','order','doctor'])s=reducer(s,{type:'patient',key,value:'TEST'});
 s=reducer(s,{type:'append',text:'Toàn bộ nội dung bác sĩ đã đọc.'});assert.deepEqual(missing(s),[]);
 s=reducer(s,{type:'review',value:true});assert.equal(s.reviewed,true);
 s=reducer(s,{type:'append',text:'Bổ sung.'});assert.equal(s.reviewed,false);assert.equal(s.completedAt,null);
 s=reducer(s,{type:'review',value:true});s=reducer(s,{type:'patient',key:'pid',value:'OTHER'});assert.equal(s.reviewed,false);
});
test('Export is always a draft with a single complete transcript',()=>{
 const text='Vú phải 10 giờ 8 x 5 mm. Vú trái không thấy khối. BI-RADS 3.';
 const s=reducer(blank(),{type:'append',text});const report=reportText(s);
 assert.ok(report.includes(text));assert.match(report,/BẢN NHÁP/);assert.match(report,/Chưa ký bác sĩ/);assert.match(report,/NỘI DUNG LỜI ĐỌC/);
 assert.doesNotMatch(report,/VÚ TRÁI\n/);
});
test('New case clears transcript, original words and identity',()=>{
 let s=reducer(blank(),{type:'append',text:'Ca cũ'});s=reducer(s,{type:'patient',key:'pid',value:'OLD'});
 assert.deepEqual(reducer(s,{type:'reset'}),blank());
});

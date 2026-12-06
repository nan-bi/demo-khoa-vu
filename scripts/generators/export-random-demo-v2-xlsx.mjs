import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import * as XLSX from 'xlsx';

const source=new URL('../../tests/fixtures/random-demo-v2.json',import.meta.url);
const outputDirectory=new URL('../../deliverables/',import.meta.url);
const output=new URL('../../deliverables/DU_LIEU_GIA_LAP_RANDOM_DEMO_V2.xlsx',import.meta.url);
const data=JSON.parse(await readFile(source,'utf8'));

if(!Array.isArray(data.DANH_MUC_DV)||!Array.isArray(data.CANONICAL)){
 throw Error('Bộ dữ liệu V2 không đúng cấu trúc; chưa tạo workbook.');
}

const workbook=XLSX.utils.book_new();
for(const name of ['DANH_MUC_DV','CANONICAL']){
 const rows=data[name];
 if(!rows.length)throw Error(`Sheet ${name} không có dữ liệu.`);
 XLSX.utils.book_append_sheet(workbook,XLSX.utils.json_to_sheet(rows),name);
}
workbook.Props={
 Title:'Dữ liệu giả lập ngẫu nhiên V2',
 Subject:'Dữ liệu tổng hợp phục vụ kiểm thử dashboard, không phải dữ liệu bệnh viện',
 Author:'Clinic local demo'
};

await mkdir(outputDirectory,{recursive:true});
const bytes=XLSX.write(workbook,{bookType:'xlsx',type:'buffer',compression:true});
await writeFile(output,bytes);
console.log(`Created ${fileURLToPath(output)} (${data.DANH_MUC_DV.length} catalog rows, ${data.CANONICAL.length} service rows).`);

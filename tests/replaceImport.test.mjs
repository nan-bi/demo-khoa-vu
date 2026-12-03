import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as XLSX from 'xlsx';
import './helpers/pythonRunner.mjs';
import {createBackend} from '../backend/server.mjs';
import {getWorkspace,updateWorkspace} from '../backend/workspace.mjs';
import {prepareReportImport} from '../src/features/reports/ingestion/prepareImport.mjs';
import {commitImportState} from '../src/features/reports/ingestion/commitImport.mjs';
import {emptyWorkspace} from '../shared/domain/operationalState.mjs';

const seed=JSON.parse(fs.readFileSync(new URL('./fixtures/seed.json',import.meta.url)));
const catalog=seed.DANH_MUC_DV.map(row=>({code:row['Mã dịch vụ mô phỏng'],name:row['Tên đơn vị dịch vụ mô phỏng'],group:row['Nhóm'],dept:row['Khoa thực hiện mô phỏng'],price:row['Giá SIM-P2 (VND)']}));
const editor={username:'replacement-test',role:'editor'};
function workbook(count,quantityOffset=0){
 const book=XLSX.utils.book_new();
 for(let i=0;i<count;i++)XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([
  ['Mã dịch vụ','Dịch vụ','Số lượng','Giá tiền'],
  ['E45.02.0001','Khám Vú (có hẹn).',i+1+quantityOffset,690000]
 ]),`02-07 Nov_${i}`);
 const bytes=XLSX.write(book,{type:'array',bookType:'xlsx'});
 return {name:`synthetic_${count}.xlsx`,size:bytes.byteLength,arrayBuffer:async()=>bytes};
}

test('Replacing an imported workbook persists for smaller, equal and larger row counts',async()=>{
 for(const count of [1,2,3]){
  const initial=emptyWorkspace();
  const oldPreview=await prepareReportImport([workbook(2,10)],initial,catalog);
  commitImportState(initial,oldPreview);
  const app=await createBackend({databasePath:':memory:',initialState:initial,catalog});
  try{
   const current=getWorkspace(app.db);
   const inspectState={...current,rows:[],excluded:[],imports:[],hashes:[]};
   const preview=await prepareReportImport([workbook(count)],inspectState,catalog);
   assert.equal(preview.issues.length,0);
   const next=structuredClone(current);
   commitImportState(next,preview,undefined,{replaceOldFiles:true});
   const payload={expectedRevision:current.revision,state:next,operation:'replace-service-files'};
   await assert.rejects(updateWorkspace(app.db,{...payload,operation:undefined},editor,catalog),/Chỉ được sửa|Không được sửa đổi/);
   await assert.rejects(updateWorkspace(app.db,payload,{username:'viewer',role:'viewer'},catalog),/chỉ được xem/);
   const invalid=structuredClone(next);
   invalid.rows[0].source_file='wrong-source.xlsx';
   await assert.rejects(updateWorkspace(app.db,{...payload,state:invalid},editor,catalog),/nguồn nhập hợp lệ/);
   assert.deepEqual(getWorkspace(app.db),current);
   const saved=await updateWorkspace(app.db,payload,editor,catalog);
   assert.equal(saved.rows.length,count);
   assert.equal(saved.imports.length,1);
   assert.equal(saved.revision,current.revision+1);
   assert.deepEqual(saved.deptSummary,current.deptSummary);
   await assert.rejects(updateWorkspace(app.db,payload,editor,catalog),/phiên khác/);
  }finally{await app.close();}
 }
});

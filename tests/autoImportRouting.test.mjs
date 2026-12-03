import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as XLSX from 'xlsx';
import './helpers/pythonRunner.mjs';
import {prepareReportImport} from '../src/features/reports/ingestion/prepareImport.mjs';
import {commitImportState} from '../src/features/reports/ingestion/commitImport.mjs';
import {emptyWorkspace} from '../shared/domain/operationalState.mjs';
import {partitionWorkspaceStreams,STREAM_SERVICE_DETAIL,STREAM_DEPT_SUMMARY} from '../src/features/reports/domain/dualStream.mjs';

const base=JSON.parse(fs.readFileSync(new URL('../shared/data/baseCatalog.json',import.meta.url)));
const catalog=base.DANH_MUC_DV.map(row=>({code:row['Mã dịch vụ mô phỏng'],name:row['Tên đơn vị dịch vụ mô phỏng'],group:row['Nhóm'],dept:row['Khoa thực hiện mô phỏng'],price:row['Giá SIM-P2 (VND)']}));
function serviceFile(){
 const book=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([['Mã dịch vụ','Dịch vụ','Số lượng','Giá tiền'],['E45.02.0001','Khám Vú (có hẹn).',3,690000]]),'16-21 Nov');
 const bytes=XLSX.write(book,{type:'array',bookType:'xlsx'});
 return {name:'ten_bat_ky_khong_giong_mau.xlsx',size:bytes.byteLength,arrayBuffer:async()=>bytes};
}
function deptFile(){
 const bytes=new TextEncoder().encode('Thời gian,DT ngoại trú,DT nội trú,DT SKTQ,DT Upsale,DT CK khác,Chỉ tiêu,TB 6 tháng đầu năm\n16/11-21/11,100000000,20000000,30000000,5000000,10000000,300000000,200000000');
 return {name:'bao_cao_doi_ten_hoan_toan.csv',size:bytes.byteLength,arrayBuffer:async()=>bytes.buffer};
}
test('New files are classified from content before confirmation regardless of filename or open part',async()=>{
 const state=emptyWorkspace(),original=structuredClone(state);
 const preview=await prepareReportImport([serviceFile(),deptFile()],state,catalog,[],{autoRoute:true,defaultStream:STREAM_DEPT_SUMMARY});
 assert.deepEqual(state,original,'Reading files must not save anything');
 assert.equal(preview.files.find(file=>file.file.endsWith('.xlsx')).targetStream,STREAM_SERVICE_DETAIL);
 assert.equal(preview.files.find(file=>file.file.endsWith('.csv')).targetStream,STREAM_DEPT_SUMMARY);
 assert.equal(preview.targetStream,undefined);
 assert.equal(preview.issues.length,0);
 commitImportState(state,preview);
 assert.equal(state.rows.length,1);
 assert.equal(state.deptSummary.rows.length,5);
 const streams=partitionWorkspaceStreams(state);
 assert.equal(streams.deptKpiRecords[0].totalRevenue,165000000);
 const duplicate=await prepareReportImport([serviceFile(),deptFile()],state,catalog,[],{autoRoute:true,defaultStream:STREAM_SERVICE_DETAIL});
 assert.equal(duplicate.files.length,0);
});

test('The user can change the proposed destination before confirming',async()=>{
 const state=emptyWorkspace(),input=serviceFile();
 const detected=await prepareReportImport([input],state,catalog,[],{autoRoute:true,defaultStream:STREAM_DEPT_SUMMARY});
 assert.equal(detected.targetStream,STREAM_SERVICE_DETAIL);
 const hash=detected.files[0].hash;
 const confirmed=await prepareReportImport([input],state,catalog,[],{autoRoute:true,defaultStream:STREAM_DEPT_SUMMARY,destinations:{[hash]:STREAM_DEPT_SUMMARY}});
 assert.equal(confirmed.targetStream,STREAM_DEPT_SUMMARY);
 commitImportState(state,confirmed);
 assert.equal(state.rows.length,0);
 assert.equal(state.deptSummary.rows.length,1);
});

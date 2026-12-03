import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as XLSX from 'xlsx';
import './helpers/pythonRunner.mjs';
import {prepareReportImport} from '../src/features/reports/ingestion/prepareImport.mjs';
import {commitImportState} from '../src/features/reports/ingestion/commitImport.mjs';
import {emptyWorkspace} from '../shared/domain/operationalState.mjs';
import {partitionWorkspaceStreams,STREAM_SERVICE_DETAIL,STREAM_DEPT_SUMMARY} from '../src/features/reports/domain/dualStream.mjs';
import {createBackend} from '../backend/server.mjs';
import {getWorkspace,updateWorkspace} from '../backend/workspace.mjs';

const base=JSON.parse(fs.readFileSync(new URL('../shared/data/baseCatalog.json',import.meta.url)));
const catalog=base.DANH_MUC_DV.map(row=>({code:row['Mã dịch vụ mô phỏng'],name:row['Tên đơn vị dịch vụ mô phỏng'],group:row['Nhóm'],dept:row['Khoa thực hiện mô phỏng'],price:row['Giá SIM-P2 (VND)']}));
function file(){
 const book=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([['Mã dịch vụ','Dịch vụ','Số lượng','Giá tiền'],['E45.02.0001','Khám Vú (có hẹn).',3,690000]]),'16-21 Nov');
 const content=XLSX.write(book,{type:'array',bookType:'xlsx'});
 return {name:'synthetic_destination.xlsx',size:content.byteLength,arrayBuffer:async()=>content};
}
test('Upload destination overrides detection and duplicate checks stay within the chosen partition',async()=>{
 const state=emptyWorkspace(),input=file();
 commitImportState(state,await prepareReportImport([input],state,catalog,[],{targetStream:STREAM_SERVICE_DETAIL}));
 const original=structuredClone(state);
 const preview=await prepareReportImport([input],state,catalog,[],{targetStream:STREAM_DEPT_SUMMARY});
 assert.equal(preview.files.length,1,'A file in Part 1 must still be importable into Part 2');
 assert.equal(preview.rows.length,1);
 assert.equal(preview.rows[0].source_stream,STREAM_DEPT_SUMMARY);
 assert.equal(preview.files[0].targetStream,STREAM_DEPT_SUMMARY);
 const next=structuredClone(state);
 commitImportState(next,preview);
 assert.deepEqual(next.rows,original.rows);
 assert.deepEqual(next.imports,original.imports);
 assert.deepEqual(next.hashes,original.hashes);
 assert.equal(next.deptSummary.rows.length,1);
 const app=await createBackend({databasePath:':memory:',initialState:state,catalog});
 try{
  const saved=await updateWorkspace(app.db,{expectedRevision:0,state:next},{username:'destination-test',role:'editor'},catalog);
  assert.equal(getWorkspace(app.db).deptSummary.rows.length,1);
  const streams=partitionWorkspaceStreams(saved);
  assert.equal(streams.serviceRows.length,1);
  assert.equal(streams.deptSummaryRows.length,1);
  assert.equal(streams.deptKpiRecords.length,0,'Detailed source rows must not become invented 5-source KPI totals');
  const duplicate=await prepareReportImport([input],saved,catalog,[],{targetStream:STREAM_DEPT_SUMMARY});
  assert.equal(duplicate.files.length,0);
  const replacement=await prepareReportImport([input],{...saved,deptSummary:{rows:[],imports:[],hashes:[]}},catalog,[],{targetStream:STREAM_DEPT_SUMMARY});
  const replaced=structuredClone(saved);
  commitImportState(replaced,replacement,undefined,{replaceOldFiles:true});
  const result=await updateWorkspace(app.db,{expectedRevision:saved.revision,state:replaced},{username:'destination-test',role:'editor'},catalog);
  assert.deepEqual(result.rows,original.rows);
  assert.equal(result.deptSummary.rows.length,1);
 }finally{await app.close();}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {buildImportStages,sourceIdOfRow,stageIdForImportedPreview} from '../src/features/reports/ingestion/importStages.mjs';

const mkRow=(file,sheet,hash,startDate,endDate=startDate)=>({
 order_id:`ORD-${file}-${sheet}-${endDate}-${Math.random()}`,
 source_file:file,
 source_sheet:sheet,
 source_file_hash:hash,
 ordered_at:`${startDate}T08:00:00+07:00`,
 completed_at:`${endDate}T17:00:00+07:00`
});

test('Multi-day stage files and weekly sheets are strictly separated and never merged',()=>{
 const rows=[
  mkRow('Bảng số liệu 2026.xlsx','19-24 Oct','h1','2026-10-19','2026-10-24'),
  mkRow('Bảng số liệu 2026.xlsx','26-31 Oct','h1','2026-10-26','2026-10-31'),
  mkRow('File_khac.xlsx','CANONICAL','h2','2026-10-20','2026-10-24')
 ];
 const stages=buildImportStages(rows);
 assert.equal(stages.length,3);
 assert.equal(stages[0].shortLabel,'File_khac.xlsx');
 assert.equal(stages[1].shortLabel,'26-31 Oct');
 assert.equal(stages[1].from,'2026-10-26');
 assert.equal(stages[1].to,'2026-10-31');
 assert.equal(stages[2].shortLabel,'19-24 Oct');
 assert.equal(stages[2].from,'2026-10-19');
 assert.equal(stages[2].to,'2026-10-24');
 assert.deepEqual(stages[1].sourceIds,[sourceIdOfRow(rows[1])]);
 assert.deepEqual(stages[2].sourceIds,[sourceIdOfRow(rows[0])]);
 assert.equal(stageIdForImportedPreview({rows:[rows[1]]},rows),`file:${sourceIdOfRow(rows[1])}`);
});

import {businessDate} from '../../../shared/dataRules.mjs';

export function rowBusinessDate(row){
 return businessDate(row?.completed_at)||businessDate(row?.ordered_at)||null;
}

export function sourceIdOfRow(row){
 return `${row?.source_file||'Nguồn hiện tại'}::${row?.source_sheet||''}::${row?.source_file_hash||''}`;
}

export function formatViDate(dateStr){
 return /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr||''))?String(dateStr).split('-').reverse().join('/'):String(dateStr||'');
}

export function weekBounds(dateStr){
 const d=new Date(dateStr+'T00:00:00Z');
 const day=d.getUTCDay();
 const diffToMon=day===0?-6:1-day;
 const mon=new Date(d);
 mon.setUTCDate(d.getUTCDate()+diffToMon);
 const sun=new Date(mon);
 sun.setUTCDate(mon.getUTCDate()+6);
 return {
  weekStart:mon.toISOString().slice(0,10),
  weekEnd:sun.toISOString().slice(0,10)
 };
}

export function buildImportStages(rows=[],excluded=[]){
 if(!rows.length)return [];
 const excludedSet=new Set(excluded||[]);
 const fileMap=new Map();
 rows.forEach((row,index)=>{
  const sourceId=sourceIdOfRow(row);
  if(!fileMap.has(sourceId)){
   fileMap.set(sourceId,{
    sourceId,
    fileName:row?.source_file||'Nguồn hiện tại',
    sheetName:row?.source_sheet||'',
    hash:row?.source_file_hash||'',
    activeDates:new Set(),
    allDates:new Set(),
    rowsCount:0,
    orderIndex:index
   });
  }
  const entry=fileMap.get(sourceId);
  entry.rowsCount++;
  entry.orderIndex=Math.max(entry.orderIndex,index);
  const completedDay=businessDate(row?.completed_at);
  const orderedDay=businessDate(row?.ordered_at);
  for(const d of [orderedDay,completedDay]){
   if(d){
    entry.allDates.add(d);
    if(!excludedSet.has(index))entry.activeDates.add(d);
   }
  }
 });

 const stages=[];
 for(const entry of fileMap.values()){
  const dates=[...(entry.activeDates.size?entry.activeDates:entry.allDates)].sort();
  const minDate=dates[0]||null;
  const maxDate=dates.at(-1)||minDate;
  const dateLabel=minDate
   ?(maxDate&&maxDate!==minDate?`${formatViDate(minDate)} – ${formatViDate(maxDate)}`:formatViDate(minDate))
   :'Chưa rõ ngày';
  const hasSheet=entry.sheetName&&entry.sheetName!=='CANONICAL';
  const displayName=hasSheet?`${entry.sheetName} (${dateLabel}) · ${entry.fileName}`:`${entry.fileName} (${dateLabel})`;
  stages.push({
   id:`file:${entry.sourceId}`,
   kind:'stage_file',
   label:displayName,
   shortLabel:hasSheet?entry.sheetName:entry.fileName,
   sheetName:entry.sheetName||'',
   dateLabel,
   from:minDate,
   to:maxDate,
   sourceIds:[entry.sourceId],
   files:[{sourceId:entry.sourceId,fileName:hasSheet?`${entry.fileName} · ${entry.sheetName}`:entry.fileName,date:dateLabel,rowCount:entry.rowsCount}],
   rowCount:entry.rowsCount,
   orderIndex:entry.orderIndex
  });
 }

 stages.sort((a,b)=>b.orderIndex-a.orderIndex);
 return stages;
}

export function stageIdForImportedPreview(preview,allRows=[]){
 const stages=buildImportStages(allRows);
 if(!stages.length)return null;
 const lastRow=preview?.rows?.at(-1);
 if(!lastRow)return stages[0].id;
 const targetSourceId=sourceIdOfRow(lastRow);
 const preferred=stages.find(s=>s.sourceIds.includes(targetSourceId));
 return preferred?preferred.id:stages[0].id;
}

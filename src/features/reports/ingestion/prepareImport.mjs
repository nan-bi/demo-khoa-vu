import {ingestFiles} from './ingestion.mjs';
import {pythonTask} from '../../backend/pythonClient.mjs';
import {streamOfImportFile,STREAM_SERVICE_DETAIL,STREAM_DEPT_SUMMARY} from '../domain/dualStream.mjs';
export async function prepareReportImport(files,state,catalog,columnMappings=[],options={}){
 const imports=[...(state.imports||[]),...(state.deptSummary?.imports||[])];
 const learned=[...new Map(imports.flatMap(file=>(file.columnMappings||[]).map(profile=>({...profile,learned:true}))).map(profile=>[JSON.stringify([profile.columns.slice().sort(),profile.mapping]),profile])).values()];
 const knownServices=files.length?await pythonTask('price-memory',{state,catalog}):[];
 const loaded=await ingestFiles(files,{columnMappings:[...learned,...columnMappings],knownServices,folder:files.length>10||files.some(f=>!!f.webkitRelativePath)});
 if(options.autoRoute){
  const fallback=options.defaultStream||STREAM_SERVICE_DETAIL;
  const plan=loaded.files.map(file=>{
   const detected=file.schema||file.serviceSheets?.length?streamOfImportFile(file):fallback;
   return {...file,targetStream:options.destinations?.[file.hash]||detected};
  });
  const targets=[...new Set(plan.map(file=>file.targetStream))];
  if(!targets.length)targets.push(fallback);
  const results=[];
  for(const targetStream of targets){
   if(![STREAM_SERVICE_DETAIL,STREAM_DEPT_SUMMARY].includes(targetStream))throw Error('Kho nhận file không hợp lệ.');
   const targetFiles=plan.filter(file=>file.targetStream===targetStream);
   const hashes=new Set(targetFiles.map(file=>file.hash));
   results.push(await pythonTask('prepare-import',{loaded:{...loaded,files:targetFiles,rows:loaded.rows.filter(row=>hashes.has(row.source_file_hash))},state,catalog,targetStream}));
  }
  const combined={baseRevision:state.revision,targetStream:targets.length===1?targets[0]:undefined,skippedSheets:loaded.skippedSheets||[],readCount:loaded.rows.length,duplicateCount:0,classification:{included:0,excluded:0,pending:0}};
  for(const key of ['rows','files','skippedFiles','referenceTables','hashes','issues','existingConflicts','discoveredServices'])combined[key]=results.flatMap(result=>result[key]||[]);
  combined.discoveredServices=[...new Map(combined.discoveredServices.map(service=>[service.code,service])).values()];
  for(const result of results){
   combined.duplicateCount+=result.duplicateCount||0;
   for(const key of ['included','excluded','pending'])combined.classification[key]+=result.classification?.[key]||0;
  }
  return combined;
 }
 return pythonTask('prepare-import',{loaded,state,catalog,targetStream:options.targetStream});
}

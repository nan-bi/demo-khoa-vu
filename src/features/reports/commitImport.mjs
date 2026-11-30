// Store the inspected source manifest together with rows; never drop learned schemas.
export function commitImportState(state,preview,date=new Date().toLocaleString('vi-VN')){
 if(state.report||state.revision!==preview.baseRevision)throw Error('Dữ liệu đã thay đổi hoặc báo cáo đã khóa. Kiểm tra file lại trước khi lưu.');
 if(preview.discoveredServices?.length){
  const before=structuredClone(state.serviceCalculation||null);
  state.serviceCalculation=state.serviceCalculation||{rates:{},packageTypes:{},serviceKinds:{},routingExamples:[]};
  state.serviceCalculation.packageTypes=state.serviceCalculation.packageTypes||{};
  state.serviceCalculation.serviceKinds=state.serviceCalculation.serviceKinds||{};
  const existing=state.serviceCalculation.additionalServices||[];
  const codes=new Set(existing.map(s=>s.code));
  const toAdd=preview.discoveredServices.filter(s=>s?.code&&!codes.has(s.code));
  if(toAdd.length){
   state.serviceCalculation.additionalServices=[...existing,...toAdd.map(({code,name,group,dept,price})=>({code,name,group,dept,price}))];
   for(const item of toAdd){
    if(item.kind&&!state.serviceCalculation.serviceKinds[item.code]){
     state.serviceCalculation.serviceKinds[item.code]=item.kind;
    }
   }
   state.calculationHistory??=[];
   state.calculationHistory.unshift({
    time:new Date().toISOString(),
    actor:'Nhập / đối soát',
    reason:`Bổ sung ${toAdd.length} mã dịch vụ từ file nhập lên.`,
    before,
    after:structuredClone(state.serviceCalculation)
   });
  }
 }
 state.rows.push(...preview.rows);state.skippedDuplicates=(state.skippedDuplicates||0)+preview.duplicateCount;state.hashes.push(...preview.hashes);
 state.imports.unshift(...preview.files.map(file=>({...structuredClone(file),name:file.file,date})),...(preview.skippedSheets||[]).map(file=>({name:file.file+' · '+file.sheet,count:0,reason:file.reason,status:'CHUA_NHAP',date})));
 return state;
}

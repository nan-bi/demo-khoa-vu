export function effectiveSupplementalInputs(manual={},sources={}){
 const result={...manual,workDays:{...(manual.workDays||{})}};
 for(const key of ['benignCount','br4Count','br5Count','br5PlusCount','over40Count','atLeast40Count','comparisonTarget','comparisonBaseline']){
  result[key]=sources[key]?.value??(manual.decisions?.[key]==='not-needed'?null:manual[key]??null);
 }
 for(const doctor of new Set([...Object.keys(result.workDays),...Object.keys(sources.workDays||{}),...Object.keys(manual.decisions?.workDays||{})])){
  result.workDays[doctor]=sources.workDays?.[doctor]?.value??(manual.decisions?.workDays?.[doctor]==='not-needed'?null:result.workDays[doctor]??null);
 }
 return result;
}

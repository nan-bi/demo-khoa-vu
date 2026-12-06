const environmentKeys=['PATH','PATHEXT','SYSTEMROOT','TEMP','TMP','COMSPEC','USERPROFILE','WINDIR','APPDATA','LOCALAPPDATA'];
export function pythonEnvironment(extra={},environment=process.env){
 const safe={};for(const key of environmentKeys)if(environment[key]!==undefined)safe[key]=environment[key];
 return {...safe,PYTHONIOENCODING:'utf-8',PYTHONDONTWRITEBYTECODE:'1',PYTHONUNBUFFERED:'1',...extra};
}

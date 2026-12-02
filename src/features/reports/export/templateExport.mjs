import {pythonTask,bytesFromBase64} from '../../backend/pythonClient.mjs';
export const TEMPLATE_VERSION='DATA-KHOAVU-1';
export const colName=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;};
const XLSX_MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export function triggerBrowserDownload(bytes,fileName,mime=XLSX_MIME){
 const url=URL.createObjectURL(new Blob([bytes],{type:mime}));
 const link=document.createElement('a');
 link.href=url;link.download=fileName;link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function templateReport(options){return pythonTask('template-model',options);}
export async function templateWorkbook(options){
 const {report,content}=await pythonTask('template-workbook',options);
 return {report,bytes:bytesFromBase64(content)};
}
export async function sheetsWorkbook({fileName,sheets}){
 const {fileName:resolvedName,sheetNames,content}=await pythonTask('template-workbook',{mode:'sheets',fileName,sheets});
 return {fileName:resolvedName,sheetNames,bytes:bytesFromBase64(content)};
}
export async function downloadSheetsWorkbook(options){
 const {fileName,bytes}=await sheetsWorkbook(options);
 triggerBrowserDownload(bytes,fileName);
 return fileName;
}
export async function giaoBanWorkbook(options){
 const {fileName,sheetNames,content}=await pythonTask('template-workbook',{mode:'giao-ban',...options});
 return {fileName,sheetNames,bytes:bytesFromBase64(content)};
}
export async function exportStandardGiaoBanExcel(options){
 const {fileName,bytes}=await giaoBanWorkbook(options);
 triggerBrowserDownload(bytes,fileName);
 return fileName;
}

import {pythonTask,bytesFromBase64} from '../../backend/pythonClient.mjs';
import {triggerBrowserDownload} from './templateExport.mjs';
const PPTX_MIME='application/vnd.openxmlformats-officedocument.presentationml.presentation';
export async function meetingSlides(report){return pythonTask('meeting-model',report);}
export async function meetingPresentation(report){
 const {content}=await pythonTask('meeting-presentation',report),bytes=bytesFromBase64(content);
 return {
  write:async()=>bytes.buffer,
  async writeFile({fileName}){triggerBrowserDownload(bytes,fileName,PPTX_MIME);}
 };
}
export async function giaoBanPresentation(options){
 const {fileName,slideCount,content}=await pythonTask('meeting-presentation',{mode:'giao-ban',...options});
 return {fileName,slideCount,bytes:bytesFromBase64(content)};
}
export async function exportStandardGiaoBanPptx(options){
 const {fileName,bytes}=await giaoBanPresentation(options);
 triggerBrowserDownload(bytes,fileName,PPTX_MIME);
 return fileName;
}

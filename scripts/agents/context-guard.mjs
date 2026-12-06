import {createHash} from 'node:crypto';
import {appendFileSync,existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot=fileURLToPath(new URL('../../',import.meta.url));
const pauseMessage='Codex yêu cầu tự compact. Đã dừng: đọc/cập nhật AI_HANDOFF.md và chọn compact thủ công hoặc mở phiên mới. Tỷ lệ context hiện tại chưa xác định từ hook này.';

export function handleContextEvent(event,{root=repoRoot,now=new Date()}={}){
 if(event?.hook_event_name!=='PreCompact')return {};
 if(event.trigger==='manual')return {};
 if(event.trigger!=='auto')return {systemMessage:'Chưa xác định nguồn compact; hook không suy đoán tỷ lệ context.'};
 const output={continue:false,stopReason:'Automatic compaction paused for user choice.',systemMessage:pauseMessage};
 if(typeof event.session_id!=='string'||typeof event.turn_id!=='string'){
  return {...output,systemMessage:pauseMessage+' Thiếu mã run; chưa ghi được điểm bàn giao.'};
 }
 const marker=createHash('sha256').update(JSON.stringify([event.session_id,event.turn_id])).digest('hex').slice(0,16);
 const handoff=path.join(root,'AI_HANDOFF.md');
 try{
  const content=existsSync(handoff)?readFileSync(handoff,'utf8'):'';
  if(!content.includes(`Điểm dừng context: ${marker}`)){
   const stamp=now.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false});
   const entry=`\n\n## Điểm dừng context: ${marker}\n- Cập nhật: ${stamp} (Asia/Saigon).\n- Codex yêu cầu tự compact; hook đã dừng trước compact và đang chờ người dùng chọn.\n- Tỷ lệ context: chưa xác định từ payload hook; không suy ra từ token tích lũy.\n- Đây là điểm dừng tự động, không thay bản tổng kết công việc của agent.\n- Bước tiếp: đọc/cập nhật trạng thái công việc phía trên, compact thủ công hoặc mở phiên mới; không tự tiếp tục sửa code.\n`;
   appendFileSync(handoff,(content?'':'# Bàn giao hiện hành\n')+entry,'utf8');
  }
  return output;
 }catch{
  return {...output,systemMessage:pauseMessage+' Ghi bàn giao thất bại; cần cập nhật thủ công trước khi tiếp tục.'};
 }
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const event=JSON.parse(readFileSync(0,'utf8'));
  process.stdout.write(JSON.stringify(handleContextEvent(event))+'\n');
 }catch{
  process.stderr.write('Invalid context hook input; no context percentage inferred.\n');
  process.exitCode=1;
 }
}

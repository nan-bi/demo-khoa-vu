import {isDeepStrictEqual} from 'node:util';

export const notificationTypes=Object.freeze({
 DATA_UPDATED:{title:'Dữ liệu chung đã được cập nhật'},
 REPORT_CREATED:{title:'Đã tạo báo cáo nháp'},
 REPORT_UPDATED:{title:'Báo cáo đã được cập nhật'},
 REPORT_SUBMITTED:{title:'Báo cáo đã được gửi duyệt'},
 REPORT_APPROVED:{title:'Báo cáo đã được duyệt'},
 REPORT_RETURNED:{title:'Báo cáo đã được trả lại'},
 REPORT_REOPENED:{title:'Đã mở lại nhập liệu báo cáo'},
 WORKSPACE_UPDATED:{title:'Không gian làm việc đã được cập nhật'},
 REVIEW_SAVED:{title:'Đã lưu kết quả đối soát'},
 DEVICE_RESULT_SAVED:{title:'Thiết bị báo đã lưu kết quả siêu âm'},
 DEVICE_RESULT_REVIEWED:{title:'Thiết bị báo đã lưu kết quả siêu âm đã soát'},
 DEVICE_BRIEFING_UPDATED:{title:'Thiết bị báo đã lưu cấu hình giao ban'},
 USER_CREATED:{title:'Đã tạo tài khoản',admin:true},
 USER_STATUS_CHANGED:{title:'Trạng thái tài khoản đã thay đổi',admin:true},
 USER_ROLE_CHANGED:{title:'Quyền tài khoản đã thay đổi',admin:true},
 PASSWORD_CHANGED:{title:'Mật khẩu tài khoản đã thay đổi',admin:true}
});

export const deviceNotificationTypes=new Set(['DEVICE_RESULT_SAVED','DEVICE_RESULT_REVIEWED','DEVICE_BRIEFING_UPDATED']);

export const defaultNotificationType=action=>Object.hasOwn(notificationTypes,action)?action:null;

export function workspaceNotificationType(before,after,operation,sourceChanged){
 if(sourceChanged)return 'DATA_UPDATED';
 const previous=before.report,next=after.report;
 if(!previous&&next)return 'REPORT_CREATED';
 if(previous&&!next)return operation==='resume-editing'?'REPORT_REOPENED':'REPORT_UPDATED';
 if(!isDeepStrictEqual(previous,next)){
  const transitions={'draft:submitted':'REPORT_SUBMITTED','submitted:approved':'REPORT_APPROVED','submitted:draft':'REPORT_RETURNED'};
  return transitions[`${previous?.status}:${next?.status}`]||'REPORT_UPDATED';
 }
 const content=state=>Object.fromEntries(Object.entries(state).filter(([key])=>!['logs','revision'].includes(key)));
 return isDeepStrictEqual(content(before),content(after))?null:'WORKSPACE_UPDATED';
}

const visibleTypes=user=>Object.keys(notificationTypes).filter(type=>!notificationTypes[type].admin||user.role==='admin');
const placeholders=values=>values.map(()=>'?').join(',');

export function getNotifications(db,user){
 const types=visibleTypes(user),filter=`a.notification_type IN (${placeholders(types)})`;
 const items=db.prepare(`SELECT a.id,a.notification_type AS type,a.time AS createdAt,r.audit_id AS readId FROM audit a LEFT JOIN notification_reads r ON r.audit_id=a.id AND r.user_id=? WHERE ${filter} ORDER BY a.id DESC LIMIT 50`).all(user.id,...types).map(({readId,...item})=>({...item,title:notificationTypes[item.type].title,read:readId!==null}));
 const unreadCount=db.prepare(`SELECT count(*) AS count FROM audit a LEFT JOIN notification_reads r ON r.audit_id=a.id AND r.user_id=? WHERE ${filter} AND r.audit_id IS NULL`).get(user.id,...types).count;
 return {items,unreadCount,latestId:items[0]?.id||0};
}

export function markNotificationsRead(db,user,throughId){
 if(throughId===0)return;
 const types=visibleTypes(user),filter=`notification_type IN (${placeholders(types)})`;
 if(!db.prepare(`SELECT id FROM audit WHERE id=? AND ${filter}`).get(throughId,...types))throw Object.assign(Error('Mốc thông báo không hợp lệ.'),{status:400});
 db.prepare(`INSERT OR IGNORE INTO notification_reads(user_id,audit_id) SELECT ?,id FROM audit WHERE id<=? AND ${filter}`).run(user.id,throughId,...types);
}

export function markNotificationRead(db,user,id){
 const types=visibleTypes(user),filter=`notification_type IN (${placeholders(types)})`;
 if(!db.prepare(`SELECT id FROM audit WHERE id=? AND ${filter}`).get(id,...types))throw Object.assign(Error('Thông báo không hợp lệ.'),{status:400});
 db.prepare('INSERT OR IGNORE INTO notification_reads(user_id,audit_id) VALUES(?,?)').run(user.id,id);
}

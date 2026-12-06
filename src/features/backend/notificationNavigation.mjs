const data={page:'detail',description:'Đang hiển thị số liệu và cách tính hiện tại.'};
const report={page:'report',description:'Đang hiển thị báo cáo và cấu hình giao ban hiện tại.'};
const history={page:'history',description:'Đang hiển thị nhật ký thao tác hiện có.'};
const results={page:'speech',speechPage:'results',description:'Kết quả chỉ có trên trình duyệt và thiết bị đã lưu ca. Thông báo không đồng bộ dữ liệu ca sang máy khác.'};
const account={page:null,description:'Đây là thông báo về tài khoản hoặc quyền truy cập. Nội dung thông báo không chứa danh tính hay thông tin đăng nhập.'};
const destinations={
 DATA_UPDATED:data,
 REPORT_CREATED:report,REPORT_UPDATED:report,REPORT_SUBMITTED:report,REPORT_APPROVED:report,REPORT_RETURNED:report,REPORT_REOPENED:report,
 WORKSPACE_UPDATED:history,
 REVIEW_SAVED:{page:'reconcile',description:'Đang hiển thị kết quả đối soát hiện tại.'},
 DEVICE_RESULT_SAVED:results,DEVICE_RESULT_REVIEWED:results,DEVICE_BRIEFING_UPDATED:report,
 USER_CREATED:account,USER_STATUS_CHANGED:account,USER_ROLE_CHANGED:account,PASSWORD_CHANGED:account
};

export const notificationDestination=type=>Object.hasOwn(destinations,type)?{...destinations[type]}:{...history};

export async function openNotification(item,{navigate,markRead,isCurrent=()=>true}){
 if(!isCurrent()||!await navigate(item,notificationDestination(item.type))||!isCurrent())return {opened:false};
 if(item.read)return {opened:true};
 try{return {opened:true,feed:await markRead(item.id)};}
 catch{return {opened:true,readError:true};}
}

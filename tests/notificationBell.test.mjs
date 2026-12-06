import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('Notification bell and panel expose accessible Vietnamese states without automatic read',async()=>{
 const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,watch:null},appType:'custom'});
 try{
  const {default:Bell,NotificationPanel,notificationFocusLeft}=await server.ssrLoadModule('/src/components/NotificationBell.jsx');
  const inside={},outside={},host={contains:target=>target===inside};
  assert.equal(notificationFocusLeft(host,null),false);
  assert.equal(notificationFocusLeft(host,inside),false);
  assert.equal(notificationFocusLeft(host,outside),true);
  const bell=renderToStaticMarkup(React.createElement(Bell));
  assert.match(bell,/aria-label="Thông báo"/);assert.match(bell,/aria-haspopup="dialog"/);assert.match(bell,/aria-expanded="false"/);
  const panel=props=>renderToStaticMarkup(React.createElement(NotificationPanel,{throughId:0,...props}));
  const loading=panel({busy:true});assert.match(loading,/aria-busy="true"/);assert.match(loading,/Đang tải thông báo/);
  const empty=panel({feed:{items:[],unreadCount:0,latestId:0}});assert.match(empty,/Chưa có thông báo/);assert.match(empty,/disabled=""/);
  const error=panel({error:true});assert.match(error,/role="alert"/);assert.match(error,/Thử lại/);
  const pending=panel({deviceStatus:{pending:1,error:true}});assert.match(pending,/Dữ liệu đã lưu vẫn được giữ/);assert.match(pending,/1 đang chờ/);assert.match(pending,/Thử gửi lại/);
  const feed={items:[{id:7,type:'REPORT_APPROVED',title:'Báo cáo đã được duyệt',createdAt:'2026-12-06T01:00:00Z',read:false}],unreadCount:1,latestId:7};
  const current=panel({feed,throughId:7});assert.match(current,/role="dialog"/);assert.match(current,/aria-labelledby="notification-heading"/);assert.match(current,/dateTime="2026-12-06T01:00:00Z"/i);assert.match(current,/Chưa đọc/);assert.match(current,/Đánh dấu đã đọc/);assert.match(current,/Đóng thông báo/);assert.ok(!current.includes('disabled=""'));
  assert.match(panel({feed,throughId:6}),/disabled=""/);
  assert.match(current,/type="button" class="notification-item"/);
  assert.match(current,/aria-label="Xem cập nhật: Báo cáo đã được duyệt"/);
  assert.match(panel({feed,openError:'Chưa thể chuyển trang.'}),/role="alert">Chưa thể chuyển trang/);
 }finally{await server.close();}
});

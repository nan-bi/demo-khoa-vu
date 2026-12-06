import React,{useCallback,useEffect,useRef,useState} from 'react';
import {BellOutlined,CheckOutlined,CloseOutlined,ReloadOutlined} from '@ant-design/icons';
import {loadNotifications,readNotifications,readNotification} from '../features/backend/notifications.mjs';
import {openNotification} from '../features/backend/notificationNavigation.mjs';
import {subscribeBackendChanges,backendIdentity} from '../features/backend/client.mjs';
import {flushDeviceNotifications,deviceNotificationStatus,subscribeDeviceNotifications} from '../features/backend/deviceNotifications.mjs';
import './notificationBell.css';

export const notificationFocusLeft=(host,next)=>Boolean(next&&!host.contains(next));

export function NotificationPanel({feed,error,busy,throughId,onRead,onRetry,onClose,onOpen,openError,deviceStatus={pending:0,error:false}}){
 const readable=feed?.items.some(item=>!item.read&&item.id<=throughId);
 return <section className="notification-panel" id="notification-panel" role="dialog" aria-labelledby="notification-heading" aria-busy={busy}>
  <div className="notification-heading"><div><h2 id="notification-heading">Thông báo</h2><small>Cập nhật chung của không gian làm việc</small></div><button type="button" className="notification-icon" aria-label="Đóng thông báo" onClick={onClose}><CloseOutlined/></button></div>
  <div className="notification-toolbar"><span>{feed?`${feed.unreadCount} chưa đọc`:'Đang tải thông báo…'}</span><button type="button" disabled={busy||!readable} onClick={onRead}><CheckOutlined/> Đánh dấu đã đọc</button></div>
  {error&&<div className="notification-error" role="alert">Chưa tải được thông báo. <button type="button" disabled={busy} onClick={onRetry}><ReloadOutlined/> Thử lại</button></div>}
  {openError&&<div className="notification-error" role="alert">{openError}</div>}
  {deviceStatus.pending>0&&<div className="notification-error" role={deviceStatus.error?'alert':'status'}>{deviceStatus.error?'Thông báo từ thiết bị chưa gửi được. Dữ liệu đã lưu vẫn được giữ.':'Đang chờ gửi thông báo từ thiết bị.'} {deviceStatus.pending} đang chờ. <button type="button" disabled={busy} onClick={onRetry}>Thử gửi lại</button></div>}
  {!error&&!feed&&<p className="notification-empty" role="status">Đang tải thông báo…</p>}
  {feed?.items.length===0&&<p className="notification-empty">Chưa có thông báo.</p>}
  {!!feed?.items.length&&<ol className="notification-list">{feed.items.map(item=><li key={item.id} className={item.read?'':'notification-unread'}><button type="button" className="notification-item" disabled={busy} onClick={()=>onOpen?.(item)} aria-label={`Xem cập nhật: ${item.title}`}><span className="notification-dot" aria-hidden="true"/><span><span className="notification-title">{item.title}</span><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('vi-VN')}</time><small>{item.read?'Đã đọc':'Chưa đọc'}</small></span></button></li>)}</ol>}
  <p className="notification-footnote">Hiển thị tối đa 50 thông báo gần nhất. Thông báo mới đến vẫn giữ trạng thái chưa đọc.</p>
 </section>;
}

export default function NotificationBell({onOpen}){
 const [open,setOpen]=useState(false),[feed,setFeed]=useState(null),[error,setError]=useState(false),[busy,setBusy]=useState(false),[throughId,setThroughId]=useState(null);
 const [deviceStatus,setDeviceStatus]=useState(deviceNotificationStatus);
 const [openError,setOpenError]=useState('');
 const actionPending=useRef(false),focusDestination=useRef(false);
 const host=useRef(null),trigger=useRef(null),mounted=useRef(false),requestNumber=useRef(0),opened=useRef(false),watermark=useRef(null);
 const apply=useCallback(value=>{
  setFeed(value);setError(false);
  if(opened.current&&watermark.current===null){watermark.current=value.latestId;setThroughId(value.latestId);}
 },[]);
 const refresh=useCallback(async()=>{
  const number=++requestNumber.current;
  try{await flushDeviceNotifications();const value=await loadNotifications();if(mounted.current&&number===requestNumber.current)apply(value);}
  catch{if(mounted.current&&number===requestNumber.current)setError(true);}
 },[apply]);
 const close=useCallback(()=>{opened.current=false;setOpen(false);trigger.current?.focus();},[]);
 useEffect(()=>{
  if(!open&&!busy&&focusDestination.current){focusDestination.current=false;document.getElementById('notification-update')?.focus();}
 },[open,busy]);
 useEffect(()=>{
  mounted.current=true;refresh();
  const poll=setInterval(()=>{if(document.visibilityState!=='hidden')refresh();},10000);
  const unsubscribe=subscribeBackendChanges(refresh);
  const unsubscribeDevice=subscribeDeviceNotifications(()=>setDeviceStatus(deviceNotificationStatus()));
  const visible=()=>{if(document.visibilityState==='visible')refresh();};
  document.addEventListener('visibilitychange',visible);
  return()=>{mounted.current=false;requestNumber.current++;clearInterval(poll);unsubscribe();unsubscribeDevice();document.removeEventListener('visibilitychange',visible);};
 },[refresh]);
 useEffect(()=>{
  if(!open)return;
  host.current?.querySelector('.notification-panel button')?.focus();
  const outside=event=>{if(!host.current?.contains(event.target)){opened.current=false;setOpen(false);}};
  const escape=event=>{if(event.key==='Escape'){event.stopPropagation();close();}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
 },[open,close]);
 const toggle=()=>{
  if(open){close();return;}
  watermark.current=feed?.latestId??null;setThroughId(watermark.current);setOpenError('');opened.current=true;setOpen(true);refresh();
 };
 const openItem=async item=>{
  if(actionPending.current||busy)return;
  const identity=backendIdentity();
  actionPending.current=true;setBusy(true);setOpenError('');++requestNumber.current;
  try{
   const outcome=await openNotification(item,{navigate:onOpen,markRead:readNotification,isCurrent:()=>{const current=backendIdentity();return mounted.current&&identity&&current&&identity.userId===current.userId&&identity.generation===current.generation;}});
   if(!mounted.current)return;
   if(!outcome.opened){setOpenError('Chưa thể chuyển trang. Hãy lưu hoặc hoàn tất công việc đang làm rồi bấm lại thông báo.');return;}
   if(outcome.readError){setOpenError('Đã mở nội dung cập nhật, nhưng chưa lưu được trạng thái đã đọc. Bấm lại thông báo để thử lại.');return;}
   ++requestNumber.current;
   if(outcome.feed)apply(outcome.feed);
   focusDestination.current=true;opened.current=false;setOpen(false);
  }catch{if(mounted.current)setOpenError('Chưa mở được nội dung cập nhật. Bấm lại thông báo để thử lại.');}
  finally{actionPending.current=false;if(mounted.current)setBusy(false);}
 };
 const markRead=async()=>{
  if(busy||throughId===null)return;
  setBusy(true);const number=++requestNumber.current;
  try{const value=await readNotifications(throughId);if(mounted.current&&number===requestNumber.current)apply(value);}
  catch{if(mounted.current)setError(true);}
  finally{if(mounted.current)setBusy(false);}
 };
 return <div className="notification-control" ref={host} onBlur={event=>{if(notificationFocusLeft(event.currentTarget,event.relatedTarget)){opened.current=false;setOpen(false);}}}>
  <button ref={trigger} type="button" className="notification-trigger" aria-label={`Thông báo${feed?.unreadCount?`, ${feed.unreadCount} chưa đọc`:''}${deviceStatus.pending?', có thông báo từ thiết bị đang chờ gửi':''}`} aria-expanded={open} aria-controls="notification-panel" aria-haspopup="dialog" onClick={toggle}><BellOutlined/>{!!feed?.unreadCount&&<span className="notification-badge" aria-hidden="true">{feed.unreadCount>99?'99+':feed.unreadCount}</span>}{deviceStatus.pending>0&&<span className="notification-pending" aria-hidden="true">!</span>}</button>
  {open&&<NotificationPanel feed={feed} error={error} busy={busy} throughId={throughId} onRead={markRead} onRetry={refresh} onClose={close} onOpen={openItem} openError={openError} deviceStatus={deviceStatus}/>}
 </div>;
}

import {request} from './client.mjs';

export const loadNotifications=()=>request('/api/notifications',{cache:'no-store'});
export const readNotifications=throughId=>request('/api/notifications/read',{method:'POST',body:JSON.stringify({throughId})});
export const readNotification=id=>request('/api/notifications/read',{method:'POST',body:JSON.stringify({id})});

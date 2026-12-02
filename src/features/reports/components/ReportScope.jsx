import React,{useEffect,useMemo,useState} from 'react';
import {Button,Table,Tag} from 'antd';
import PENDING_RULES from '../../../../shared/data/pendingRules.json' with {type:'json'};
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import {pythonTask} from '../../backend/pythonClient.mjs';
export function PendingRules(){return <section className="panel" style={{marginTop:18}}><h2>Quy tắc nghiệp vụ cần khoa xác nhận</h2><Table rowKey="name" size="small" pagination={false} dataSource={PENDING_RULES.map(([name,description])=>({name,description}))} columns={[{title:'Nội dung',dataIndex:'name',width:210},{title:'Phạm vi hiện tại / cần xác nhận',dataIndex:'description'},{title:'Trạng thái',width:140,render:()=> <Tag color="gold">Cần khoa xác nhận</Tag>}]} scroll={{x:800}}/></section>}
export function FinanceRoutes({rows,onTrace,config,routes:precomputed=null}){
 const key=useMemo(()=>precomputed?'':JSON.stringify({rows:rows||[],config:config||{}}),[precomputed,rows,config]);
 const [fetched,setFetched]=useState(null);
 useEffect(()=>{
  if(precomputed||!key)return;
  let active=true;
  pythonTask('finance-routes',JSON.parse(key)).then(value=>{if(active)setFetched({key,value});}).catch(()=>{});
  return ()=>{active=false;};
 },[precomputed,key]);
 const dataSource=precomputed||(fetched?.key===key?fetched.value:[]);
 return <section className="panel"><h2>Phân loại tài chính theo khoa chỉ định / thực hiện</h2><Table rowKey="key" size="small" pagination={false} dataSource={dataSource} columns={[{title:'Phần dữ liệu',dataIndex:'label'},{title:'Số lượng hoàn thành',dataIndex:'qty',render:money},{title:'Trước giảm · VND',dataIndex:'gross',render:money},{title:'Nguồn',render:(_,r)=><Button type="link" disabled={!r.rows.length} onClick={()=>onTrace({name:r.label,rows:r.rows})}>Xem {r.rows.length} dòng</Button>}]} scroll={{x:760}}/></section>;
}

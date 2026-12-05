import React,{useEffect,useMemo,useState} from 'react';
import {Button,Space,Tag,message} from 'antd';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import {pythonTask} from '../../backend/pythonClient.mjs';
export default function CalculationStatus({state,checked,stats,statusData=null,page,onGo,onUseRange,onRefresh}){
 const key=useMemo(()=>statusData?'':JSON.stringify({state:{rows:state.rows,excluded:state.excluded,imports:state.imports,serviceCalculation:state.serviceCalculation},checked,stats}),[statusData,state.rows,state.excluded,state.imports,state.serviceCalculation,checked,stats]);
 const [fetched,setFetched]=useState(null);
 useEffect(()=>{
  if(statusData||!key)return;
  let active=true;
  pythonTask('calculation-status',JSON.parse(key)).then(value=>{if(active)setFetched({key,value});}).catch(()=>{});
  return ()=>{active=false;};
 },[statusData,key]);
 const d=statusData||(fetched?.key===key?fetched.value:{source:state.rows.length,valid:checked.valid.length,blocked:checked.issues.length,excluded:state.excluded.length,included:0,outside:0,pending:0,inPeriod:stats.completed.length,referenceRows:0,availableRange:null,reasons:[]});
 const [busy,setBusy]=useState(false),[updated,setUpdated]=useState(false);
 async function refresh(){setBusy(true);try{await onRefresh();setUpdated(true);message.success('Đã đọc lại nguồn và cập nhật số liệu theo bộ lọc.');}catch(e){message.error(e.message);}finally{setBusy(false);}}
 return <section className="panel" style={{marginBottom:18}}><div className="panel-head"><div><h2>Tính toán & cập nhật số liệu</h2><div className="subtle">Phiên bản nguồn {state.revision}{updated?' · vừa đọc lại từ kho':''}.</div></div><Space wrap><Button loading={busy} onClick={refresh}>Cập nhật số liệu</Button>{page!=='detail'&&<Button type="primary" onClick={()=>onGo('detail')}>Xem tính toán & doanh thu</Button>}</Space></div>
  <div className="dw-metrics"><div><span>Dòng dịch vụ đã lưu</span><b>{money(d.source)}</b></div><div><span>Hợp lệ toàn bộ nguồn</span><b>{money(d.valid)}</b></div><div><span>Đang cách ly vì lỗi</span><b>{money(d.blocked)}</b></div><div><span>Đủ điều kiện tính trong kỳ</span><b>{money(d.inPeriod)}</b></div></div>
  <div className="mutedbox">{money(d.included)} dòng hợp lệ thuộc Khoa Một chỉ định · {money(d.outside)} dòng ngoài phạm vi · {money(d.pending)} dòng chờ xác nhận khoa · {money(d.excluded)} dòng đã loại · {money(d.referenceRows)} dòng tham chiếu.</div>
  <Space wrap style={{marginTop:12}}>{d.availableRange&&<Button onClick={()=>onUseRange(d.availableRange)}>Chọn toàn kỳ có dữ liệu hợp lệ</Button>}{d.blocked>0&&page!=='reconcile'&&<Button onClick={()=>onGo('reconcile')}>Xử lý dòng bị cách ly</Button>}{d.pending>0&&<Button onClick={()=>onGo('classification')}>Xác nhận khoa với AI</Button>}{!d.source&&<Button onClick={()=>onGo('import')}>Kiểm tra dữ liệu đã nhập</Button>}{state.report&&<Tag color="gold">Báo cáo đã chốt giữ số liệu tại thời điểm chốt</Tag>}</Space>
 </section>;
}

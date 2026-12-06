import React from 'react';
import {InputNumber,Select} from 'antd';

export default function SupplementalInput({label,source,value,onChange,decision,onDecision,moneyFormat=false,step=1,conflict=false,onAddService}){
 const fromFile=source?.value!=null;
 return <div className="supplemental-input"><label>{label}<InputNumber aria-label={label} min={0} step={step} precision={step===1?0:undefined} value={fromFile?source.value:decision==='not-needed'?null:value??null} readOnly={fromFile} disabled={!fromFile&&decision==='not-needed'} placeholder={decision==='not-needed'?'Không cần bổ sung':'Chưa có dữ liệu'} formatter={moneyFormat?v=>v==null||v===''?'':new Intl.NumberFormat('vi-VN').format(v):undefined} parser={moneyFormat?v=>v==null||v===''?null:Number(String(v).replace(/[^\d]/g,'')):undefined} onChange={fromFile?undefined:onChange}/></label>
  {!fromFile&&<><small>{conflict?'Số liệu trong file chưa thống nhất · cần xác nhận':'Chưa có trong file'}</small><Select aria-label={`Xác nhận bổ sung ${label}`} placeholder="Nhập bổ sung nếu cần" allowClear value={decision||undefined} onChange={next=>next==='service'?onAddService():onDecision(next)} options={[{value:'needed',label:'Cần bổ sung'},{value:'not-needed',label:'Không cần'},...(onAddService?[{value:'service',label:'Bổ sung dịch vụ'}]:[])]}/></>}
 </div>;
}

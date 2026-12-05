import React,{useState} from 'react';
import {Alert,AutoComplete,Form,Input,InputNumber,Modal,Select} from 'antd';
import {DEPARTMENT_NAMES,money} from '../../../../shared/domain/departmentConstants.mjs';
import {grossAmount} from '../../../../shared/domain/calculationPayload.mjs';

export function SupplementalServiceFields({catalog=[],form}){
 const values=Form.useWatch([],form)||{};
 let amount=null,error='';
 if(values.quantity!=null&&values.price!=null){
  try{amount=grossAmount(values.quantity,values.price);}catch(e){error=e.message;}
 }
 const departments=Object.entries(DEPARTMENT_NAMES).map(([value,label])=>({value,label}));
 const selectCode=code=>{
  const service=catalog.find(item=>item.code===code);
  if(service)form.setFieldsValue({name:service.name,price:service.price??null,performingDept:service.dept||'VU'});
 };
 return <>
  <Form.Item name="code" label="Mã dịch vụ" rules={[{required:true,whitespace:true,message:'Nhập mã dịch vụ.'}]}><AutoComplete aria-label="Mã dịch vụ bổ sung" maxLength={300} options={catalog.map(item=>({value:item.code,label:`${item.code} · ${item.name}`}))} filterOption={(input,option)=>option.label.toLocaleLowerCase('vi').includes(input.toLocaleLowerCase('vi'))} onSelect={selectCode}/></Form.Item>
  <Form.Item name="name" label="Tên dịch vụ" rules={[{required:true,whitespace:true,message:'Nhập tên dịch vụ.'}]}><Input aria-label="Tên dịch vụ bổ sung" maxLength={300}/></Form.Item>
  <div className="supplemental-service-grid">
   <Form.Item name="price" label="Đơn giá (VND)" rules={[{required:true,message:'Nhập đơn giá.'}]}><InputNumber aria-label="Đơn giá dịch vụ bổ sung" min={0} max={Number.MAX_SAFE_INTEGER} precision={0} style={{width:'100%'}}/></Form.Item>
   <Form.Item name="quantity" label="Số lượng" rules={[{required:true,message:'Nhập số lượng.'}]}><InputNumber aria-label="Số lượng dịch vụ bổ sung" min={0.000001} max={1000000000} precision={6} stringMode style={{width:'100%'}}/></Form.Item>
   <Form.Item name="orderingDept" label="Khoa chỉ định" rules={[{required:true}]}><Select aria-label="Khoa chỉ định dịch vụ bổ sung" options={departments}/></Form.Item>
   <Form.Item name="performingDept" label="Khoa thực hiện" rules={[{required:true}]}><Select aria-label="Khoa thực hiện dịch vụ bổ sung" options={departments}/></Form.Item>
  </div>
  <div className="mutedbox" role="status">Thành tiền: <b>{amount==null?'Chưa đủ dữ liệu':`${money(amount)} VND`}</b></div>
  {error&&<Alert type="error" message={error}/>}
 </>;
}

export default function SupplementalServiceModal({context,catalog,onSave,onClose}){
 const [form]=Form.useForm(),[saving,setSaving]=useState(false),[error,setError]=useState('');
 async function save(){
  let details;
  try{details=await form.validateFields();}catch{return;}
  setSaving(true);setError('');
  try{
   grossAmount(details.quantity,details.price);
   if(await onSave({...details,id:context.id,source:context.source,from:context.from,to:context.to}))onClose();
  }catch(e){setError(e.message);}finally{setSaving(false);}
 }
 return <Modal title="Bổ sung dịch vụ vào số liệu tuần" open onCancel={()=>!saving&&onClose()} onOk={save} okText="Lưu và cập nhật số liệu" cancelText="Hủy" confirmLoading={saving} cancelButtonProps={{disabled:saving}} closable={!saving} maskClosable={!saving} width={650}>
  <p>{context.source.file} · {context.source.sheet} · {context.from.split('-').reverse().join('/')} – {context.to.split('-').reverse().join('/')}</p>
  <Form form={form} layout="vertical" initialValues={{orderingDept:'VU',performingDept:'VU'}} disabled={saving}>
   <SupplementalServiceFields catalog={catalog} form={form}/>
  </Form>
  {error&&<Alert type="error" message={error} style={{marginTop:12}}/>}
 </Modal>;
}

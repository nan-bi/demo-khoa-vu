import React, {useState} from 'react';
import {Button, ConfigProvider, DatePicker, Segmented, Tooltip} from 'antd';
import {LeftOutlined, RightOutlined} from '@ant-design/icons';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
dayjs.locale('vi');

const safeDay=date=>{
  const d=dayjs(date);
  return d.isValid()?d:dayjs();
};
const weekSpan=date=>{
  const d=safeDay(date);
  const mon=d.subtract((d.day()+6)%7,'day');
  const sun=mon.add(6,'day');
  return [mon.format('YYYY-MM-DD'),sun.format('YYYY-MM-DD')];
};
const monthSpan=date=>{
  const d=safeDay(date);
  return [d.startOf('month').format('YYYY-MM-DD'),d.endOf('month').format('YYYY-MM-DD')];
};
const isExactMonth=range=>{
  if(!range?.[0]||!range?.[1])return false;
  const [start,end]=monthSpan(range[0]);
  return range[0]===start&&range[1]===end;
};

export default function DateControls({range,onChange,disabled=false,hint}) {
  const [mode,setMode]=useState(()=>isExactMonth(range)?'month':'week');
  const activeMode=isExactMonth(range)?'month':mode;
  const baseDate=safeDay(range?.[0]);
  const shiftWeek=weeks=>{
    const [mon]=weekSpan(range[0]);
    onChange(weekSpan(dayjs(mon).add(weeks*7,'day')));
  };
  const shiftMonth=months=>{
    onChange(monthSpan(baseDate.add(months,'month')));
  };
  return <ConfigProvider locale={viVN}><div className="date-controls">
    <Segmented aria-label="Cách chọn thời gian" value={activeMode} disabled={disabled}
      options={[{value:'week',label:'Giai đoạn tuần'},{value:'month',label:'Theo tháng'}]}
      onChange={next=>{setMode(next);onChange(next==='month'?monthSpan(range[0]):weekSpan(range[0]));}}/>
    <div className="date-inputs">
      {activeMode==='week'?<>
        <Tooltip title="Tuần trước"><Button aria-label="Tuần trước" icon={<LeftOutlined/>} disabled={disabled} onClick={()=>shiftWeek(-1)}/></Tooltip>
        <DatePicker picker="week" aria-label="Chọn tuần báo cáo" value={baseDate} allowClear={false} disabled={disabled}
          format={value=>{const [mon,sun]=weekSpan(value);return `Tuần ${dayjs(mon).format('DD/MM')} – ${dayjs(sun).format('DD/MM/YYYY')}`;}}
          onChange={date=>{if(date)onChange(weekSpan(date));}}/>
        <Tooltip title="Tuần sau"><Button aria-label="Tuần sau" icon={<RightOutlined/>} disabled={disabled} onClick={()=>shiftWeek(1)}/></Tooltip>
      </>:<>
        <Tooltip title="Tháng trước"><Button aria-label="Tháng trước" icon={<LeftOutlined/>} disabled={disabled} onClick={()=>shiftMonth(-1)}/></Tooltip>
        <DatePicker picker="month" aria-label="Chọn tháng báo cáo" value={baseDate} allowClear={false} disabled={disabled}
          format={value=>`Tháng ${dayjs(value).format('MM/YYYY')}`}
          onChange={date=>{if(date)onChange(monthSpan(date));}}/>
        <Tooltip title="Tháng sau"><Button aria-label="Tháng sau" icon={<RightOutlined/>} disabled={disabled} onClick={()=>shiftMonth(1)}/></Tooltip>
      </>}
    </div>
    <div className="subtle date-hint">{disabled?'Kỳ của bản báo cáo đã chốt':hint||'Chọn tuần hoặc cả tháng trên lịch · Bao gồm cả ngày kết thúc'}</div>
  </div></ConfigProvider>;
}

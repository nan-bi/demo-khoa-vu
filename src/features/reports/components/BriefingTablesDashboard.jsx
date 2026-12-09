import React,{useMemo} from 'react';
import {Button} from 'antd';
import {computeStandardGiaoBan} from '../domain/standardGiaoBanModel.mjs';
import BriefingTables from './BriefingTables.jsx';
import PaperBriefingSupplement from './PaperBriefingSupplement.jsx';
import {buildSourceServiceTables} from '../domain/sourceServiceTables.mjs';

export default function BriefingTablesDashboard({rows,periodAgg,rangeLabel,ops,updateOps,sourceKey,sourceInputs,onAddService}){
 const activeYear=String(rangeLabel||'').match(/20\d{2}/)?.[0]||String(new Date().getFullYear());
 const scopeKey=JSON.stringify([sourceKey,rangeLabel]);
 const tableOps={...ops,paperPeriods:{[rangeLabel]:ops.paperPeriods?.[scopeKey]||{}}};
 const scopedUpdate=patch=>updateOps({...patch,paperPeriods:{...(ops.paperPeriods||{}),[scopeKey]:patch.paperPeriods[rangeLabel]}});
 const computed=useMemo(()=>computeStandardGiaoBan({rows,periodAgg,ops:{...ops,revenueOverrides:{}},activeYear,rangeLabel}),[rows,periodAgg,ops,activeYear,rangeLabel]);
 const sourceTables=useMemo(()=>buildSourceServiceTables(rows,computed),[rows,computed]);
 return <section className="panel" aria-label="Bảy bảng giao ban theo mẫu giấy">
  <div className="panel-head"><div><div className="eyebrow">DOANH THU & HOẠT ĐỘNG TRONG KỲ</div><h2>Số liệu giao ban theo từng bảng</h2></div>{onAddService&&<Button onClick={onAddService}>Bổ sung dịch vụ</Button>}</div>
  <BriefingTables computed={computed} ops={tableOps} updateOps={scopedUpdate} activeYear={activeYear} rangeLabel={rangeLabel} sourceInputs={sourceInputs} onAddService={onAddService} sourceTables={sourceTables}/>
  <PaperBriefingSupplement rows={rows} computed={computed} ops={tableOps} updateOps={scopedUpdate} rangeLabel={rangeLabel} sourceInputs={sourceInputs}/>
 </section>;
}

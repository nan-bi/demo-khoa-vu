import React, {useMemo, useState} from 'react';
import {Button, Space, Table, Tag, message} from 'antd';
import {BarChartOutlined, CloudUploadOutlined, RiseOutlined, TrophyOutlined} from '@ant-design/icons';
import {money} from '../../../../shared/domain/departmentConstants.mjs';
import {aggregateDeptKpiByMonth, rankRevenueSources, STREAM_META, STREAM_DEPT_SUMMARY} from '../domain/dualStream.mjs';
import {downloadSheetsWorkbook} from '../export/templateExport.mjs';
import ReferenceTables from './ReferenceTables.jsx';
import DeptCurrentOverview from './DeptCurrentOverview.jsx';

export default function DeptGrowthDashboard({records = [], dateRange = [], onSelectPeriod, onUpload, referenceTables=[], sourceRows=[],catalog=[]}) {
  const [timeMode, setTimeMode] = useState('week'); // 'week' | 'month' | 'selected'
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [selectedPeriodKey, setSelectedPeriodKey] = useState(null);
  const [exporting, setExporting] = useState(false);

  const inSelectedRange = useMemo(() => {
    if (!dateRange?.[0] || !dateRange?.[1]) return records;
    const matched = records.filter(r => r.to >= dateRange[0] && r.from <= dateRange[1]);
    return matched;
  }, [records, dateRange]);

  const series = useMemo(() => {
    if (timeMode === 'month') return aggregateDeptKpiByMonth(records);
    if (timeMode === 'selected') return inSelectedRange;
    return records;
  }, [timeMode, records, inSelectedRange]);

  const selectedPeriod=series.find(record=>record.key===selectedPeriodKey)||null;
  const activeSummaryRecords = selectedPeriod?[selectedPeriod]:series;
  const selectPeriod=period=>{
    setSelectedPeriodKey(period.key);
    onSelectPeriod?.([period.from,period.to]);
  };
  async function exportComparison(){
    setExporting(true);
    try{
      await downloadSheetsWorkbook({fileName:'DOANH_THU_QUAN_TRI_KHOA.xlsx',sheets:[{name:'SO_SANH_KY',rows:[
        ['Kỳ','Từ ngày','Đến ngày','DT Ngoại trú','DT Nội trú','DT SKTQ','DT Upsale','DT CK khác','Tổng doanh thu','Chỉ tiêu','TB 6 tháng đầu năm'],
        ...series.map(record=>[record.periodLabel,record.from,record.to,record.dtNgoaiTru,record.dtNoiTru,record.dtSktq,record.dtUpsale,record.dtCkKhac,record.totalRevenue,record.target,record.baseline6m])
      ]}]});
    }catch(error){message.error(error.message);}finally{setExporting(false);}
  }

  const summary = useMemo(() => {
    const totalRevenue = activeSummaryRecords.reduce((s, r) => s + r.totalRevenue, 0);
    const target = activeSummaryRecords.reduce((s, r) => s + r.target, 0);
    const baseline6m = activeSummaryRecords.reduce((s, r) => s + r.baseline6m, 0);
    const pctTarget = target > 0 ? ((totalRevenue / target) * 100) : 0;
    const pctBaseline6m = baseline6m > 0 ? ((totalRevenue / baseline6m) * 100) : 0;
    const ranked = rankRevenueSources(activeSummaryRecords);
    const latest = series.at(-1) || null;
    return {totalRevenue, target, baseline6m, pctTarget, pctBaseline6m, ranked, latest};
  }, [activeSummaryRecords, series]);

  const maxBar = Math.max(
    1,
    ...series.flatMap(r => [r.totalRevenue, r.target, r.baseline6m])
  );

  return (
    <>
      <section className="panel" style={{borderLeft: '4px solid #2b6cb0'}}>
        <div className="panel-head">
          <div>
            <Space wrap>
              <Tag color="blue">{STREAM_META[STREAM_DEPT_SUMMARY].roleBadge}</Tag>
              <Tag color="green">Tách biệt · Không cộng dồn với Bảng chi tiết dịch vụ</Tag>
            </Space>
            <h2 style={{marginTop: 6}}>Dashboard Phân tích Doanh thu vs Chỉ tiêu, Tăng trưởng & Nguồn thu Chủ lực</h2>
            <div className="subtle">{STREAM_META[STREAM_DEPT_SUMMARY].formulaSummary}</div>
          </div>
          <Space wrap>
            <Button disabled={!records.length} aria-expanded={comparisonOpen} aria-controls="dept-period-comparison" onClick={()=>setComparisonOpen(open=>!open)}>
              {comparisonOpen?'Ẩn so sánh tuần / kỳ':'So sánh qua các Tuần / Kỳ'}
            </Button>
            <Button disabled={!series.length} loading={exporting} onClick={exportComparison}>Xuất Excel</Button>
            <Button type="primary" icon={<CloudUploadOutlined />} onClick={onUpload}>
              Nạp thêm kỳ mới
            </Button>
          </Space>
        </div>

        {comparisonOpen&&<div className="metrics" style={{marginTop: 14}}>
          <div className="metric">
            <div className="metric-top">Tổng doanh thu thực đạt <BarChartOutlined className="metric-icon" /></div>
            <div className="metric-value">{money(summary.totalRevenue)}<span>VND</span></div>
            <div className="metric-note">{activeSummaryRecords.length} kỳ ({activeSummaryRecords.map(r => r.periodLabel).join(', ')})</div>
          </div>
          <div className="metric">
            <div className="metric-top">So với Chỉ tiêu đề ra <TrophyOutlined className="metric-icon" /></div>
            <div className="metric-value">{Math.round(summary.pctTarget)}%<span>({summary.pctTarget.toFixed(1)}%)</span></div>
            <div className="metric-note">Chỉ tiêu: {money(summary.target)} VND ({summary.totalRevenue >= summary.target ? '+' : ''}{money(summary.totalRevenue - summary.target)} VND)</div>
          </div>
          <div className="metric">
            <div className="metric-top">So với TB 6 tháng đầu năm <RiseOutlined className="metric-icon" /></div>
            <div className="metric-value">{Math.round(summary.pctBaseline6m)}%<span>({summary.pctBaseline6m >= 100 ? `+${(summary.pctBaseline6m - 100).toFixed(1)}%` : `${(summary.pctBaseline6m - 100).toFixed(1)}%`})</span></div>
            <div className="metric-note">Mốc TB 6T đầu năm: {money(summary.baseline6m)} VND</div>
          </div>
          <div className="metric">
            <div className="metric-top">Nguồn doanh thu chủ lực #1 <TrophyOutlined className="metric-icon" /></div>
            <div className="metric-value">{summary.ranked[0]?.sharePct || 0}%<span>tỷ trọng</span></div>
            <div className="metric-note">{summary.ranked[0]?.label}: {money(summary.ranked[0]?.amount || 0)} VND</div>
          </div>
        </div>}
      </section>

      <DeptCurrentOverview rows={sourceRows} records={records} catalog={catalog} dateRange={dateRange}/>
      <div id="dept-period-comparison" hidden={!comparisonOpen}>
      <div className="toolbar" style={{marginTop:16}}>
        <select className="data-filter-select" aria-label="Chế độ xem thời gian Quản trị Khoa" value={timeMode} onChange={event=>{setTimeMode(event.target.value);setSelectedPeriodKey(null);}}>
          <option value="week">So sánh các tuần / kỳ</option>
          <option value="month">Gộp theo tháng</option>
          <option value="selected">Kỳ đang chọn trên lịch</option>
        </select>
      </div>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, marginTop: 16}}>
        {/* Biểu đồ 1: Doanh thu vs Chỉ tiêu & Tăng trưởng */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>1. Biểu đồ Doanh thu vs Chỉ tiêu & Tăng trưởng ({timeMode === 'month' ? 'Theo Tháng' : 'Theo Tuần / Kỳ'})</h2>
              <div className="subtle">Bấm vào kỳ bất kỳ để đồng bộ lịch báo cáo.</div>
            </div>
            <Space size={12} wrap>
              <span><span style={{display: 'inline-block', width: 10, height: 10, background: '#74445b', borderRadius: 2, marginRight: 4}} />Thực đạt</span>
              <span><span style={{display: 'inline-block', width: 10, height: 10, background: '#cbd5e0', borderRadius: 2, marginRight: 4}} />Chỉ tiêu</span>
              <span><span style={{display: 'inline-block', width: 10, height: 10, background: '#d6bcfa', borderRadius: 2, marginRight: 4}} />TB 6T đầu năm</span>
            </Space>
          </div>
          <div style={{display: 'flex', flexDirection: 'column', gap: 16, marginTop: 12}}>
            {series.map(item => {
              const revPct = Math.max(2, Math.round((item.totalRevenue / maxBar) * 100));
              const tgtPct = Math.max(2, Math.round((item.target / maxBar) * 100));
              const b6Pct = Math.max(2, Math.round((item.baseline6m / maxBar) * 100));
              return (
                <div
                  key={item.key}
                  role="button"
                  tabIndex={0}
                  aria-label={`Xem kỳ ${item.periodLabel}`}
                  onClick={() => selectPeriod(item)}
                  onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectPeriod(item);}}}
                  style={{padding: 12, borderRadius: 8, border: selectedPeriodKey===item.key?'2px solid #74445b':'1px solid #eee', cursor: 'pointer', background: '#fafafa'}}
                >
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 6}}>
                    <b>{item.periodLabel}</b>
                    <Space size={6} wrap>
                      <Tag color={item.pctTarget >= 100 ? 'green' : 'gold'}>Đạt {Math.round(item.pctTarget)}% chỉ tiêu</Tag>
                      <Tag color={item.pctBaseline6m >= 100 ? 'cyan' : 'default'}>{Math.round(item.pctBaseline6m)}% vs TB 6T</Tag>
                      {item.growthVsPrevPct != null && (
                        <Tag color={item.growthVsPrevPct >= 0 ? 'green' : 'red'}>
                          {item.growthVsPrevPct >= 0 ? '▲ +' : '▼ '}{item.growthVsPrevPct}% so với kỳ trước
                        </Tag>
                      )}
                    </Space>
                  </div>
                  <div style={{display: 'grid', gap: 5, fontSize: 12}}>
                    <div style={{display: 'grid', gridTemplateColumns: '95px 1fr 130px', alignItems: 'center', gap: 8}}>
                      <span>Thực đạt</span>
                      <div style={{background: '#edf2f7', height: 12, borderRadius: 6, overflow: 'hidden'}}>
                        <div style={{width: `${revPct}%`, height: '100%', background: '#74445b', borderRadius: 6}} />
                      </div>
                      <b style={{textAlign: 'right'}}>{money(item.totalRevenue)} đ</b>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: '95px 1fr 130px', alignItems: 'center', gap: 8}}>
                      <span className="subtle">Chỉ tiêu</span>
                      <div style={{background: '#edf2f7', height: 8, borderRadius: 6, overflow: 'hidden'}}>
                        <div style={{width: `${tgtPct}%`, height: '100%', background: '#a0aec0', borderRadius: 6}} />
                      </div>
                      <span className="subtle" style={{textAlign: 'right'}}>{money(item.target)} đ</span>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: '95px 1fr 130px', alignItems: 'center', gap: 8}}>
                      <span className="subtle">TB 6T đầu năm</span>
                      <div style={{background: '#edf2f7', height: 8, borderRadius: 6, overflow: 'hidden'}}>
                        <div style={{width: `${b6Pct}%`, height: '100%', background: '#b794f4', borderRadius: 6}} />
                      </div>
                      <span className="subtle" style={{textAlign: 'right'}}>{money(item.baseline6m)} đ</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Biểu đồ 2: Phân tích nguồn doanh thu chủ yếu đến từ đâu */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>2. Phân tích Nguồn doanh thu chủ yếu đến từ đâu</h2>
              <div className="subtle">Xếp hạng tỷ trọng đóng góp của 5 nguồn doanh thu Khoa Vú.</div>
            </div>
          </div>
          {/* Thanh stacked 100% */}
          <div style={{display: 'flex', height: 22, borderRadius: 8, overflow: 'hidden', margin: '12px 0 18px', background: '#edf2f7'}}>
            {summary.ranked.filter(s => s.sharePct > 0).map(s => (
              <div
                key={s.key}
                title={`${s.label}: ${money(s.amount)} VND (${s.sharePct}%)`}
                style={{width: `${s.sharePct}%`, background: s.color, height: '100%'}}
              />
            ))}
          </div>
          <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
            {summary.ranked.map((src, idx) => (
              <div key={src.key} style={{padding: '8px 10px', borderRadius: 6, background: idx === 0 ? '#fdf2f7' : '#fafafa', border: idx === 0 ? '1px solid #d69e2e' : '1px solid #eee'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 4}}>
                  <span>
                    <span style={{display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: src.color, marginRight: 8}} />
                    <b>#{idx + 1} · {src.label}</b> {idx === 0 && <Tag color="magenta" style={{marginLeft: 6}}>Nguồn chủ lực #1</Tag>}
                  </span>
                  <span><b>{money(src.amount)} VND</b> ({src.sharePct}%)</span>
                </div>
                <div style={{background: '#edf2f7', height: 8, borderRadius: 4, overflow: 'hidden'}}>
                  <div style={{width: `${Math.max(src.amount > 0 ? 2 : 0, src.sharePct)}%`, height: '100%', background: src.color}} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {selectedPeriod&&<section className="panel" style={{marginTop:16}} aria-label="Chi tiết kỳ đang chọn">
        <div className="panel-head"><h2>Chi tiết kỳ {selectedPeriod.periodLabel}</h2><Button onClick={()=>setSelectedPeriodKey(null)}>Xem lại toàn bộ kỳ</Button></div>
        <div className="dw-metrics">{rankRevenueSources([selectedPeriod]).map(source=><div key={source.key}><span>{source.label}</span><b>{money(source.amount)} <small>VND</small></b></div>)}</div>
      </section>}
      <section className="panel" style={{marginTop: 16}}>
        <div className="panel-head">
          <h2>3. Bảng tổng hợp Nguồn doanh thu, Chỉ tiêu & Tăng trưởng theo Kỳ ({series.length} kỳ)</h2>
        </div>
        <Table
          rowKey="key"
          size="small"
          scroll={{x: 1150}}
          dataSource={series}
          pagination={{pageSize: 10}}
          columns={[
            {title: 'Thời gian', dataIndex: 'periodLabel', fixed: 'left', width: 120, render: (label,record) => <Button type="link" className="text-action" onClick={()=>selectPeriod(record)}>{label}</Button>},
            {title: 'DT Ngoại trú', dataIndex: 'dtNgoaiTru', align: 'right', render: money},
            {title: 'DT Nội trú', dataIndex: 'dtNoiTru', align: 'right', render: money},
            {title: 'DT SKTQ', dataIndex: 'dtSktq', align: 'right', render: money},
            {title: 'DT Upsale', dataIndex: 'dtUpsale', align: 'right', render: money},
            {title: 'DT CK khác', dataIndex: 'dtCkKhac', align: 'right', render: money},
            {title: 'Tổng doanh thu', dataIndex: 'totalRevenue', align: 'right', render: v => <b>{money(v)}</b>},
            {title: 'Chỉ tiêu', dataIndex: 'target', align: 'right', render: money},
            {title: 'TB 6T đầu năm', dataIndex: 'baseline6m', align: 'right', render: money},
            {title: '% Đạt chỉ tiêu', dataIndex: 'pctTarget', align: 'right', render: v => <Tag color={v >= 100 ? 'green' : 'gold'}>{Math.round(v)}% ({v}%)</Tag>},
            {title: '% vs TB 6T', dataIndex: 'pctBaseline6m', align: 'right', render: v => <Tag color={v >= 100 ? 'cyan' : 'default'}>{Math.round(v)}% ({v}%)</Tag>}
          ]}
        />
      </section>
      </div>
      <section className="panel" style={{marginTop:16}}>
        <div className="panel-head"><h2>Kho dữ liệu, bảng nguồn · Phần 2</h2><Button onClick={onUpload}>Nhập dữ liệu / quản lý file</Button></div>
        <ReferenceTables tables={referenceTables} embedded/>
      </section>
    </>
  );
}

import React, {useState} from 'react';
import {Alert, Button, Space, Table, Tag} from 'antd';
import {CalendarOutlined, TableOutlined} from '@ant-design/icons';
import {money} from '../../../../shared/domain/departmentConstants.mjs';

export default function WeeklySheetSelector({
  sheetScope,
  onSelectSheet,
  monthSelections = {},
  onChangeMonthSelection
}) {
  const [showCompare, setShowCompare] = useState(false);
  const summaries = sheetScope?.summaries || [];
  if (summaries.length <= 1 && !summaries[0]?.addedServices?.length) return null;

  const isMonth = sheetScope?.mode === 'month';
  const chosenId = sheetScope?.chosenStage?.id;
  const overlapGroups = sheetScope?.overlapGroups || [];

  return (
    <div style={{marginTop: 10, paddingTop: 10, borderTop: '1px dashed #e2d1da'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8}}>
        <Space wrap size={6}>
          <span style={{fontSize: 12, fontWeight: 600, color: '#4a3540'}}>
            <CalendarOutlined /> {isMonth ? 'Chế độ Gộp Doanh thu Tháng từ các Sheet tuần:' : 'Các Sheet giai đoạn tuần trong file (không cộng dồn giữa các tuần):'}
          </span>
          {summaries.map(s => {
            const active = !isMonth && s.id === chosenId;
            return (
              <Button
                key={s.id}
                size="small"
                type={active ? 'primary' : 'default'}
                onClick={() => onSelectSheet(s)}
              >
                {s.shortLabel} ({s.dateLabel}) · {money(s.completedGross)} đ
                {s.isLatestWorkingWeek && <Tag color={active ? 'gold' : 'purple'} style={{marginLeft: 6, marginRight: 0}}>Tuần mới nhất</Tag>}
              </Button>
            );
          })}
        </Space>
        {summaries.length > 1 && (
          <Button size="small" icon={<TableOutlined />} onClick={() => setShowCompare(v => !v)}>
            {showCompare ? 'Ẩn bảng so sánh sheet' : `So sánh ${summaries.length} sheet tuần`}
          </Button>
        )}
      </div>

      {!isMonth && sheetScope?.chosenStage && (
        <div className="subtle" style={{fontSize: 12, marginTop: 6}}>
          Đang xem riêng sheet <b>{sheetScope.chosenStage.shortLabel}</b> ({sheetScope.chosenStage.dateLabel}): phát sinh <b>{sheetScope.chosenStage.activeServiceCount}</b> dịch vụ · các dịch vụ không nhắc tới trong sheet tự tính bằng <b>0</b>
          {sheetScope.chosenStage.addedServices.length > 0 && (
            <> · đã tự cộng thêm <b>{sheetScope.chosenStage.addedServices.length}</b> dịch vụ mới ({sheetScope.chosenStage.addedServices.map(a => a.name).join(', ')})</>
          )}.
        </div>
      )}

      {isMonth && overlapGroups.length > 0 && (
        <Alert
          type={sheetScope.unresolvedOverlaps ? 'warning' : 'info'}
          showIcon
          style={{marginTop: 10}}
          message={
            sheetScope.unresolvedOverlaps
              ? 'Phát hiện nhiều sheet rơi vào cùng 1 tuần trong tháng — hệ thống tạm dừng cộng các sheet trùng kỳ để bác sĩ / nhân viên chọn bản chuẩn (chống cộng đôi):'
              : 'Đã xác nhận cách tính cho các sheet cùng tuần trong tháng:'
          }
          description={
            <div style={{display: 'grid', gap: 8, marginTop: 6}}>
              {overlapGroups.map(group => (
                <div key={group.weekKey} style={{padding: '8px 10px', background: '#fff', borderRadius: 6, border: '1px solid #ead8ad'}}>
                  <div style={{fontWeight: 600, marginBottom: 6}}>Kỳ tuần {group.weekLabel}:</div>
                  <Space wrap>
                    {group.stages.map(st => {
                      const picked = monthSelections?.[group.weekKey]?.mode === 'single' && monthSelections?.[group.weekKey]?.stageId === st.id;
                      return (
                        <Button
                          key={st.id}
                          size="small"
                          type={picked ? 'primary' : 'default'}
                          onClick={() => onChangeMonthSelection(group.weekKey, {mode: 'single', stageId: st.id})}
                        >
                          Chỉ tính sheet "{st.shortLabel}" ({money(st.completedGross)} đ)
                        </Button>
                      );
                    })}
                    <Button
                      size="small"
                      type={group.resolved && monthSelections?.[group.weekKey]?.mode === 'both' ? 'primary' : 'dashed'}
                      onClick={() => onChangeMonthSelection(group.weekKey, {mode: 'both', stageIds: group.stages.map(st => st.id)})}
                    >
                      Xác nhận gộp bổ sung cả {group.stages.length} sheet
                    </Button>
                  </Space>
                </div>
              ))}
            </div>
          }
        />
      )}

      {showCompare && (
        <Table
          size="small"
          style={{marginTop: 10}}
          rowKey="id"
          pagination={false}
          dataSource={summaries}
          columns={[
            {
              title: 'Sheet trong file',
              render: (_, s) => (
                <>
                  <b>{s.shortLabel}</b>{' '}
                  {s.isLatestWorkingWeek && <Tag color="purple">Tuần hiện tại / Mới nhất</Tag>}
                  {!isMonth && s.id === chosenId && <Tag color="green">Đang mở</Tag>}
                </>
              )
            },
            {title: 'Giai đoạn tuần', dataIndex: 'dateLabel'},
            {title: 'Số DV phát sinh', dataIndex: 'activeServiceCount', align: 'right'},
            {
              title: 'Dịch vụ mới thêm',
              render: (_, s) =>
                s.addedServices.length
                  ? s.addedServices.map(a => <Tag color="cyan" key={a.code}>{a.name} (+{money(a.gross)} đ)</Tag>)
                  : <span className="subtle">Không</span>
            },
            {title: 'Tổng sản lượng', dataIndex: 'completedQty', align: 'right', render: money},
            {title: 'Doanh thu sheet (VND)', dataIndex: 'completedGross', align: 'right', render: v => <b>{money(v)}</b>},
            {
              title: 'Thao tác',
              width: 120,
              render: (_, s) => (
                <Button size="small" type={!isMonth && s.id === chosenId ? 'primary' : 'link'} onClick={() => onSelectSheet(s)}>
                  Xem tuần này
                </Button>
              )
            }
          ]}
        />
      )}
    </div>
  );
}

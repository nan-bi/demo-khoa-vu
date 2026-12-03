import React, {useEffect, useRef, useState} from 'react';
import {Alert, Button, Checkbox, Space, Steps, Table, Tag} from 'antd';
import {SwapOutlined} from '@ant-design/icons';
import ReferenceTables from './ReferenceTables.jsx';
import LocalFilePicker from '../../../components/LocalFilePicker.jsx';
import {prepareReportImport} from '../ingestion/prepareImport.mjs';
import {detectPreviewDirection, STREAM_DEPT_SUMMARY, STREAM_SERVICE_DETAIL} from '../domain/dualStream.mjs';

export default function ReportImportPanel({
  state,
  catalog,
  canEdit,
  frozen,
  onCommit,
  targetStream=STREAM_SERVICE_DETAIL
}) {
  const [files, setFiles] = useState([]);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [columnMappings, setColumnMappings] = useState([]);
  const [replaceOldFiles, setReplaceOldFiles] = useState(false);
  const [destinations,setDestinations]=useState({});
  const running = useRef(false);

  const stale = preview && preview.baseRevision !== state.revision;
  const locked = !canEdit || frozen;
  const reason = busy
    ? 'Đang xử lý dữ liệu. Vui lòng chờ hoàn tất.'
    : frozen
      ? 'Nguồn đang có báo cáo đã chốt. Mở lại kỳ làm việc tại Báo cáo giao ban trước khi nhập thêm.'
      : 'Tài khoản cần quyền nhập / đối soát để chọn và nhập file.';

  async function inspect(mappings = columnMappings, targetFiles = files, replaceFlag = replaceOldFiles) {
    if (running.current || locked || !targetFiles.length) return;
    running.current = true;
    setBusy(true);
    setError('');
    setPreview(null);
    try {
      const stateForInspect = replaceFlag
        ? {
            ...state,
            rows:[],excluded:[],imports:[],hashes:[],deptSummary:{rows:[],imports:[],hashes:[]}
          }
        : state;
      const prepared=await prepareReportImport(targetFiles, stateForInspect, catalog, mappings,{autoRoute:true,defaultStream:targetStream,destinations});
      setPreview(prepared);
    } catch (e) {
      setError(e.message);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  // Auto-read and auto-detect direction as soon as the user drops/picks files!
  useEffect(() => {
    if (!files.length || locked) return;
    inspect(columnMappings, files, replaceOldFiles);
  }, [files, replaceOldFiles, state.revision, targetStream, destinations]);

  async function commit() {
    if (running.current || locked || !preview || stale) return;
    running.current = true;
    setBusy(true);
    try {
      if (await onCommit(preview, {replaceOldFiles,targetStream:preview.targetStream})) {
        setFiles([]);
        setPreview(null);
        setColumnMappings([]);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  const direction = detectPreviewDirection(preview);
  const allDuplicate = preview && preview.files.length === 0 && (preview.skippedFiles || []).length > 0;

  return (
    <section className="panel report-import-panel">
      <div className="panel-head">
        <div>
          <h2>Đọc file mới & xác nhận nơi lưu</h2>
          <div className="subtle">
            Nhận diện theo cấu trúc dữ liệu, không yêu cầu tên file giống mẫu.
          </div>
        </div>
        <Tag color="cyan">Đọc mẫu dữ liệu từ file mới</Tag>
      </div>

      <Steps
        size="small"
        current={preview ? 1 : 0}
        items={[
          {title: 'Chọn file / ảnh'},
          {title: 'Tự đọc & nhận diện hướng'},
          {title: 'Lưu vào kho riêng'}
        ]}
      />

      <LocalFilePicker
        allowFolder
        accept=".xlsx,.xls,.csv,.png,.jpg,.jpeg,.bmp,.webp"
        maxCount={100}
        files={files}
        disabled={locked || busy}
        reason={reason}
        onChange={next => {
          setFiles(next);
          setDestinations({});
          setPreview(null);
          setColumnMappings([]);
          setError('');
        }}
      />

      <div style={{marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10}}>
        <Checkbox
          checked={replaceOldFiles}
          disabled={locked || busy}
          onChange={e => setReplaceOldFiles(e.target.checked)}
        >
          <b>Thay thế file cũ:</b> Xoá sạch các file cũ trong đúng Phần nhận diện rồi mới lưu file mới này (chỉ giữ 1 file mới nhất)
        </Checkbox>
        <Space wrap>
          <Button type="primary" loading={busy} disabled={locked || !files.length} onClick={() => inspect()}>
            Kiểm tra & đọc lại file
          </Button>
        </Space>
      </div>

      {error && <Alert style={{marginTop: 16}} type="error" message="Chưa nhập file" description={error} />}

      {direction && (
        <Alert
          style={{marginTop: 16}}
          type={direction.stream === STREAM_DEPT_SUMMARY ? 'info' : 'success'}
          showIcon
          message={<b>{direction.badge}</b>}
          description={direction.description}
        />
      )}

      {allDuplicate && !replaceOldFiles && (
        <Alert
          style={{marginTop: 12}}
          type="warning"
          showIcon
          message="File này đã có sẵn trong kho dữ liệu nên hệ thống chặn nạp trùng để tránh cộng dồn."
          description={
            <div style={{marginTop: 6}}>
              Nếu bạn muốn xoá bản cũ và nạp lại từ đầu bằng file này, bấm nút bên dưới:
              <div style={{marginTop: 8}}>
                <Button
                  size="small"
                  type="primary"
                  icon={<SwapOutlined />}
                  disabled={locked || busy}
                  onClick={() => setReplaceOldFiles(true)}
                >
                  Xoá file cũ trong Phần này & nạp lại file vừa chọn
                </Button>
              </div>
            </div>
          }
        />
      )}

      {preview && (
        <div style={{marginTop: 20}}>
          <ReferenceTables
            tables={preview.referenceTables || []}
            preview
            disabled={locked || busy}
            onMap={profile => {
              const next = [...columnMappings.filter(p => p.file !== profile.file || p.sheet !== profile.sheet), profile];
              setColumnMappings(next);
              inspect(next, files, replaceOldFiles);
            }}
          />
          <div className="mutedbox">
            <b>
              {preview.readCount} dòng đã đọc · {preview.rows.length} dòng hợp lệ sẽ lưu vào{' '}
              {preview.targetStream===STREAM_DEPT_SUMMARY?'Phần 2':preview.targetStream===STREAM_SERVICE_DETAIL?'Phần 1':'từng kho đã chọn'} ·{' '}
              {(preview.referenceTables || []).reduce((n, t) => n + t.rows.length, 0)} dòng bảng tham chiếu
            </b>
            <div>
              Phân loại: {preview.classification.included} dòng Khoa Vú · {preview.classification.excluded} dòng ngoài phạm vi ·{' '}
              {preview.classification.pending} dòng chờ xác nhận · {preview.duplicateCount} dòng trùng đã chặn.
            </div>
          </div>
          {!!preview.skippedSheets?.length && (
            <>
              <h3>Sheet chưa nhập</h3>
              <Table
                rowKey={(_, i) => i}
                size="small"
                dataSource={preview.skippedSheets}
                pagination={{pageSize: 5}}
                columns={[
                  {title: 'File', dataIndex: 'file'},
                  {title: 'Sheet', dataIndex: 'sheet'},
                  {title: 'Lý do chưa nhập', dataIndex: 'reason'}
                ]}
              />
            </>
          )}
          <Table
            style={{marginTop: 12}}
            size="small"
            rowKey={r => r.hash + r.file}
            dataSource={[...preview.files, ...preview.skippedFiles.map(f => ({...f, skipped: true}))]}
            pagination={false}
            scroll={{x: 550}}
            columns={[
              {title: 'File đã chọn', dataIndex: 'file'},
              {title:'Kho nhận khi xác nhận',render:(_,file)=><select className="data-filter-select" aria-label={`Nơi lưu ${file.file}`} disabled={locked||busy} value={file.targetStream} onChange={event=>setDestinations(current=>({...current,[file.hash]:event.target.value}))}><option value={STREAM_SERVICE_DETAIL}>Phần 1 · Chi tiết dịch vụ</option><option value={STREAM_DEPT_SUMMARY}>Phần 2 · Quản trị khoa</option></select>},
              {
                title: 'Sheet / Nguồn',
                render: (_, f) => [f.sheet, ...(f.serviceSheets || []), ...(f.referenceTables || []).map(t => t.sheet)].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ')
              },
              {
                title: 'Dòng',
                render: (_, f) => `${f.count} dòng · ${(f.referenceTables || []).reduce((n, t) => n + t.rows.length, 0)} tham chiếu`
              },
              {
                title: 'Trạng thái',
                render: (_, f) => (
                  <Tag color={f.skipped ? 'default' : 'cyan'}>
                    {f.skipped ? 'Đã có trong kho (chặn trùng)' : replaceOldFiles ? 'Sẵn sàng thay thế file cũ' : 'Sẵn sàng lưu vào kho riêng'}
                  </Tag>
                )
              }
            ]}
          />
          <h3 style={{margin: '18px 0 10px'}}>Xem trước dòng dữ liệu</h3>
          <Table
            size="small"
            rowKey={(_, i) => i}
            dataSource={preview.rows.slice(0, 5)}
            pagination={false}
            scroll={{x: 750}}
            columns={[
              {
                title: 'Mã BN / Kỳ',
                render: (_, r) => (
                  <>
                    {r.patient_id}
                    <div className="subtle">{r.visit_id}</div>
                  </>
                )
              },
              {title: 'Mã / Tên nguồn', render: (_, r) => <>{r.service_code}<div className="subtle">{r.service_name}</div></>},
              {title: 'Thành tiền · VND', dataIndex: 'completed_gross_vnd', align: 'right', render: v => Number(v || 0).toLocaleString('vi-VN')},
              {title: 'Nguồn', render: (_, r) => `${r.source_file} · ${r.source_sheet} · dòng ${r.source_row}`}
            ]}
            locale={{emptyText: 'Không có dòng mới để nhập.'}}
          />
          <Button
            style={{marginTop: 16}}
            type="primary"
            loading={busy}
            disabled={locked || stale || !preview.files.length}
            onClick={commit}
          >
            {replaceOldFiles
              ? `Xoá file cũ & Lưu vào ${preview.targetStream===STREAM_DEPT_SUMMARY?'Phần 2':preview.targetStream===STREAM_SERVICE_DETAIL?'Phần 1':'các kho đã chọn'}`
              : `Xác nhận lưu vào ${preview.targetStream===STREAM_DEPT_SUMMARY?'Phần 2':preview.targetStream===STREAM_SERVICE_DETAIL?'Phần 1':'các kho đã chọn'}`}
          </Button>
        </div>
      )}
    </section>
  );
}

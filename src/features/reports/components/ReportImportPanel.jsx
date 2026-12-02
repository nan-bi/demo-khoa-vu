import React, {useEffect, useRef, useState} from 'react';
import {Alert, Button, Checkbox, Space, Steps, Table, Tag} from 'antd';
import {DeleteOutlined, SwapOutlined} from '@ant-design/icons';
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
  onTemplate,
  serviceFiles = [],
  deptFiles = [],
  onDeleteFile
}) {
  const [files, setFiles] = useState([]);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [columnMappings, setColumnMappings] = useState([]);
  const [replaceOldFiles, setReplaceOldFiles] = useState(false);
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
            rows: [],
            excluded: [],
            imports: [],
            hashes: [],
            deptSummary: {rows: [], imports: [], hashes: []}
          }
        : state;
      setPreview(await prepareReportImport(targetFiles, stateForInspect, catalog, mappings));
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
  }, [files, replaceOldFiles, state.revision]);

  async function commit() {
    if (running.current || locked || !preview || stale) return;
    running.current = true;
    setBusy(true);
    try {
      if (await onCommit(preview, {replaceOldFiles})) {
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
          <h2>Nhập file Excel / CSV hoặc Ảnh bảng số liệu (Tự động phân luồng Phần 1 & Phần 2)</h2>
          <div className="subtle">
            Hệ thống tự đọc cấu trúc file ngay khi chọn để đưa vào đúng Phần 1 (Chi tiết Dịch vụ) hoặc Phần 2 (Quản trị 5 nguồn datakhoa), tuyệt đối không cộng dồn chéo.
          </div>
        </div>
        <Tag color="cyan">Tự nhận diện 2 Phần độc lập</Tag>
      </div>

      {(serviceFiles.length > 0 || deptFiles.length > 0) && (
        <div className="mutedbox" style={{marginBottom: 14, background: '#fdfbfd', border: '1px solid #eadce3'}}>
          <div style={{fontWeight: 600, color: '#74445b', marginBottom: 6}}>
            Quản lý các file cũ đã đẩy (bấm Xoá để gỡ file cũ trước hoặc sau khi đẩy file mới):
          </div>
          <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center'}}>
              <Tag color="purple" style={{margin: 0}}>Phần 1 · Chi tiết DV ({serviceFiles.length} file):</Tag>
              {serviceFiles.length === 0 && <span className="subtle">Đang trống</span>}
              {serviceFiles.map(fg => (
                <Tag key={fg.key} style={{display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 8px'}}>
                  <span><b>{fg.fileName}</b> ({fg.rowCount} dòng)</span>
                  {onDeleteFile && (
                    <Button
                      type="link"
                      danger
                      size="small"
                      disabled={locked || busy}
                      style={{padding: 0, height: 'auto', fontSize: 12}}
                      icon={<DeleteOutlined />}
                      onClick={() => onDeleteFile(STREAM_SERVICE_DETAIL, fg)}
                    >
                      Xoá
                    </Button>
                  )}
                </Tag>
              ))}
            </div>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center'}}>
              <Tag color="blue" style={{margin: 0}}>Phần 2 · Quản trị datakhoa ({deptFiles.length} file):</Tag>
              {deptFiles.length === 0 && <span className="subtle">Đang trống</span>}
              {deptFiles.map(fg => (
                <Tag key={fg.key} style={{display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 8px'}}>
                  <span><b>{fg.fileName}</b> ({fg.rowCount} dòng nguồn)</span>
                  {onDeleteFile && (
                    <Button
                      type="link"
                      danger
                      size="small"
                      disabled={locked || busy}
                      style={{padding: 0, height: 'auto', fontSize: 12}}
                      icon={<DeleteOutlined />}
                      onClick={() => onDeleteFile(STREAM_DEPT_SUMMARY, fg)}
                    >
                      Xoá
                    </Button>
                  )}
                </Tag>
              ))}
            </div>
          </div>
        </div>
      )}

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
          <Button onClick={onTemplate}>Tải mẫu tham khảo</Button>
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
              {direction?.stream === STREAM_DEPT_SUMMARY ? 'Phần 2 (datakhoa)' : 'Phần 1 (Chi tiết DV)'} ·{' '}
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
              ? `Xoá file cũ & Lưu vào ${direction?.stream === STREAM_DEPT_SUMMARY ? 'Phần 2 (datakhoa)' : 'Phần 1 (Chi tiết Dịch vụ)'}`
              : `Xác nhận lưu vào ${direction?.stream === STREAM_DEPT_SUMMARY ? 'Phần 2 (datakhoa)' : 'Phần 1 (Chi tiết Dịch vụ)'} & Mở Dashboard`}
          </Button>
        </div>
      )}
    </section>
  );
}

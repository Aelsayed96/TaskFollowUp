import * as XLSX from 'xlsx';
import type { BackupPayload, TaskItem, TaskPriority, TaskStatus } from '../types';

export function downloadJSON(payload: BackupPayload, filename = 'backup.json'): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportExcelWorkbook(payload: BackupPayload): void {
  const wb = XLSX.utils.book_new();

  const tasksSheet = XLSX.utils.json_to_sheet(
    payload.tasks.map((t) => ({
      ID: t.id,
      Title: t.title,
      Project: t.project,
      Assignee: t.assignee,
      Team: t.team || '',
      Status: t.status,
      Priority: t.priority,
      'Start Date': t.startDate || '',
      'Due Date': t.dueDate || '',
      'Progress %': t.progress,
      'Est. Hours': t.estimatedHours ?? '',
      'Logged Hours': t.loggedHours ?? '',
      Product: t.product || '',
      Phase: t.projectPhase || '',
      '3DEXP Link': t.task3DEXP || '',
      Notes: t.notes || '',
    }))
  );
  XLSX.utils.book_append_sheet(wb, tasksSheet, 'Tasks');

  const projSheet = XLSX.utils.json_to_sheet(
    payload.projects.map((p) => ({
      ID: p.id,
      Name: p.name,
      PIC: p.pic || '',
      Stage: p.stage || '',
      Type: p.type || '',
      Platform: p.platform || '',
      Priority: p.priority || '',
      'Start Date': p.startDate || '',
      'End Date': p.endDate || '',
      Objectives: p.objectives || '',
      KPIs: p.kpis || '',
      '3DEXP Ref': p.project3DEXP || '',
    }))
  );
  XLSX.utils.book_append_sheet(wb, projSheet, 'Projects');

  const sampleSheet = XLSX.utils.json_to_sheet(
    payload.sampleLots.map((s) => ({
      ID: s.id,
      Project: s.project,
      Phase: s.phase || '',
      'Lot #': s.lotNumber,
      PIC: s.pic || '',
      Qty: s.qty ?? '',
      'Prod Date': s.dateProd || '',
      'Delivery Date': s.dateDelivery || '',
      Price: s.price ?? '',
      'Cost Bearer': s.costBearer || '',
      Purpose: s.purpose || '',
      Teams: (s.teams || [])
        .map((tm) => `${tm.name} (${tm.received ? 'Received' : 'Pending'}${tm.qtyDelivered ? ` · ${tm.qtyDelivered}` : ''})`)
        .join('; '),
      Notes: s.notes || '',
    }))
  );
  XLSX.utils.book_append_sheet(wb, sampleSheet, 'SampleLots');

  const vfSheet = XLSX.utils.json_to_sheet(
    payload.vfItems.map((v) => ({
      ID: v.id,
      Title: v.title,
      Project: v.project,
      Assignee: v.assignee || '',
      Status: v.status,
      'Test Type': v.testType || '',
      Lab: v.lab || '',
      'Start Date': v.startDate || '',
      'End Date': v.endDate || '',
      Result: v.result || '',
      Notes: v.notes || '',
    }))
  );
  XLSX.utils.book_append_sheet(wb, vfSheet, 'Verification');

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `TaskFollowUp_Report_${stamp}.xlsx`);
}

export async function importExcelTasks(file: File, nextId: number): Promise<TaskItem[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  const validStatuses: TaskStatus[] = ['To Do', 'In Progress', 'In Review', 'Done', 'Blocked'];
  const validPrios: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];

  return rows
    .filter((r) => String(r.Title || r.title || '').trim() !== '')
    .map((r, idx) => {
      const rawSt = String(r.Status || r.status || 'To Do') as TaskStatus;
      const rawPr = String(r.Priority || r.priority || 'Medium') as TaskPriority;
      return {
        id: nextId + idx,
        title: String(r.Title || r.title || '').trim(),
        project: String(r.Project || r.project || 'General').trim(),
        assignee: String(r.Assignee || r.assignee || '').trim(),
        team: String(r.Team || r.team || '').trim(),
        status: validStatuses.includes(rawSt) ? rawSt : 'To Do',
        priority: validPrios.includes(rawPr) ? rawPr : 'Medium',
        startDate: String(r['Start Date'] || r.startDate || '').slice(0, 10),
        dueDate: String(r['Due Date'] || r.dueDate || '').slice(0, 10),
        progress: Number(r['Progress %'] ?? r.progress ?? 0) || 0,
        notes: String(r.Notes || r.notes || ''),
        task3DEXP: String(r['3DEXP Link'] || r.task3DEXP || ''),
        product: String(r.Product || r.product || ''),
        projectPhase: String(r.Phase || r.projectPhase || ''),
        deps: [],
        lastModified: new Date().toISOString(),
        customData: {},
      };
    });
}

export function exportPDFReport(payload: BackupPayload): void {
  // Opens a clean print-formatted window so the user can Save as PDF with zero extra library bloat
  const w = window.open('', '_blank', 'width=1024,height=768');
  if (!w) {
    window.print();
    return;
  }
  const doneCount = payload.tasks.filter((t) => t.status === 'Done').length;
  const blockedCount = payload.tasks.filter((t) => t.status === 'Blocked').length;
  let logoHtml = '';
  try {
    const logo = localStorage.getItem('companyLogo');
    if (logo) logoHtml = `<img src="${logo}" alt="Logo" style="max-height:42px;max-width:140px;object-fit:contain;margin-bottom:8px" />`;
  } catch {
    // ignore
  }
  const rowsHtml = payload.tasks
    .map(
      (t) => `<tr>
        <td>#${t.id}</td>
        <td><strong>${escapeHtml(t.title)}</strong></td>
        <td>${escapeHtml(t.project)}</td>
        <td>${escapeHtml(t.assignee)}</td>
        <td>${escapeHtml(t.status)}</td>
        <td>${escapeHtml(t.priority)}</td>
        <td>${escapeHtml(t.dueDate || '—')}</td>
        <td style="text-align:right">${t.progress}%</td>
      </tr>`
    )
    .join('');

  w.document.write(`<!doctype html><html><head><title>TaskFollowUp PDF Report</title>
    <style>
      body{font-family:Segoe UI,Arial,sans-serif;padding:24px;color:#0f172a;font-size:12px}
      h1{margin:0 0 4px;font-size:20px} .sub{color:#64748b;margin-bottom:16px}
      .kpis{display:flex;gap:12px;margin-bottom:18px}
      .kpi{border:1px solid #cbd5e1;border-radius:8px;padding:10px 14px;flex:1}
      .kpi b{font-size:18px;display:block}
      table{width:100%;border-collapse:collapse;margin-top:8px}
      th,td{border:1px solid #e2e8f0;padding:6px 8px;text-align:left}
      th{background:#f1f5f9;font-weight:600}
    </style></head><body>
    ${logoHtml}
    <h1>TaskFollowUp — Engineering Status Report</h1>
    <div class="sub">Generated ${new Date().toLocaleString()}</div>
    <div class="kpis">
      <div class="kpi">Total Tasks<b>${payload.tasks.length}</b></div>
      <div class="kpi">Completed<b>${doneCount}</b></div>
      <div class="kpi">Blocked<b>${blockedCount}</b></div>
      <div class="kpi">Projects<b>${payload.projects.length}</b></div>
      <div class="kpi">Sample Lots<b>${payload.sampleLots.length}</b></div>
    </div>
    <table><thead><tr><th>ID</th><th>Title</th><th>Project</th><th>Assignee</th><th>Status</th><th>Priority</th><th>Due</th><th>Progress</th></tr></thead>
    <tbody>${rowsHtml}</tbody></table>
    <script>window.onload=()=>setTimeout(()=>window.print(),250);</script>
  </body></html>`);
  w.document.close();
}

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

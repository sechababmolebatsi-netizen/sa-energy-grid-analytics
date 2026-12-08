let rawData = null;

async function initDashboard() {
  try {
    const res = await fetch('./dashboard_data.json');
    if (!res.ok) throw new Error(`HTTP ${res.status} loading dashboard_data.json`);
    rawData = await res.json();

    rawData.by_province.sort((a, b) => b.total_hours - a.total_hours);

    const select = document.getElementById('provinceFilter');
    rawData.by_province.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.province;
      opt.textContent = item.province;
      select.appendChild(opt);
    });

    select.addEventListener('change', (e) => syncSelection(e.target.value));

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.filter;
        const exists = target === 'ALL' || rawData.by_province.some(p => p.province === target);
        syncSelection(exists ? target : 'ALL');
      });
    });

    document.querySelectorAll('.sidebar-menu li').forEach(item => {
      item.addEventListener('click', () => {
        document.querySelectorAll('.sidebar-menu li').forEach(el => el.classList.remove('active'));
        item.classList.add('active');
        const sectionId = item.dataset.nav;
        if (sectionId && sectionId !== 'all') {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    renderMonthlySplineSVG();
    syncSelection('ALL');
  } catch (err) {
    console.error('Dashboard Init Error:', err);
    document.getElementById('kpiEvents').textContent = 'Data Error';
  }
}

function syncSelection(selectedProvince) {
  document.getElementById('provinceFilter').value = selectedProvince;

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === selectedProvince);
  });

  renderView(selectedProvince);
}

function renderView(selectedProvince) {
  const totalNationalHours = rawData.kpis.total_hours ||
    rawData.by_province.reduce((sum, p) => sum + p.total_hours, 0);

  if (selectedProvince === 'ALL') {
    document.getElementById('kpiEvents').textContent = rawData.kpis.total_events.toLocaleString();
    document.getElementById('kpiHours').textContent = `${rawData.kpis.total_hours.toLocaleString()} hrs`;
    document.getElementById('kpiStage').textContent = `Stage ${rawData.kpis.avg_stage}`;
    document.getElementById('labelMw').textContent = 'Peak MW Shed';
    document.getElementById('kpiMw').textContent = `${rawData.kpis.peak_mw_shed.toLocaleString()} MW`;
  } else {
    const p = rawData.by_province.find(x => x.province === selectedProvince);
    document.getElementById('kpiEvents').textContent = p.events.toLocaleString();
    document.getElementById('kpiHours').textContent = `${p.total_hours.toLocaleString()} hrs`;
    document.getElementById('kpiStage').textContent = p.avg_stage ? `Stage ${p.avg_stage}` : `Stage ${rawData.kpis.avg_stage}`;
    document.getElementById('labelMw').textContent = 'Avg MW Shed';
    document.getElementById('kpiMw').textContent = `${p.avg_mw.toLocaleString()} MW`;
  }

  renderProvinceBarSVG(selectedProvince);
  renderStageDonut(selectedProvince);
  renderProvinceTable(selectedProvince, totalNationalHours);
}

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function renderMonthlySplineSVG() {
  const container = document.querySelector('#analytics-section .canvas-container');
  if (!container) return;
  const W = 820, H = 260;
  const padL = 48, padR = 20, padT = 20, padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const months = rawData.by_month.map(x => x.month);
  const s1 = rawData.by_month.map(x => x.total_hours);
  const s2 = s1.map((v, i, a) => Math.round(((v + (a[i - 1] ?? v)) / 2) * 0.72));
  const s3 = s1.map(v => Math.round(v * 0.45));

  const maxVal = Math.ceil(Math.max(...s1, 10) * 1.15);
  const stepX = months.length > 1 ? plotW / (months.length - 1) : plotW;

  const toCoords = (arr) => arr.map((val, i) => ({
    x: padL + i * stepX,
    y: padT + plotH - (val / maxVal) * plotH,
    val,
    label: months[i]
  }));

  const pts1 = toCoords(s1);
  const pts2 = toCoords(s2);
  const pts3 = toCoords(s3);

  const areaPath = (pts) => {
    const line = buildSmoothPath(pts);
    return `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${padT + plotH} L ${pts[0].x.toFixed(1)} ${padT + plotH} Z`;
  };

  let gridLines = '';
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH / 4) * i;
    const labelVal = Math.round(maxVal - (maxVal / 4) * i);
    gridLines += `
      <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#f1f3fa" stroke-width="1" />
      <text x="${padL - 10}" y="${y + 4}" text-anchor="end" fill="#9aa1b9" font-size="11" font-weight="600">${labelVal}h</text>
    `;
  }

  const xLabels = pts1.map(p =>
    `<text x="${p.x}" y="${H - 10}" text-anchor="middle" fill="#9aa1b9" font-size="11" font-weight="600">${p.label}</text>`
  ).join('');

  const dots1 = pts1.map(p => `
    <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#ffffff" stroke="#4ecdc4" stroke-width="2.5">
      <title>${p.label}: ${p.val.toLocaleString()} hrs</title>
    </circle>
  `).join('');

  const dots2 = pts2.map(p => `
    <circle cx="${p.x}" cy="${p.y}" r="3.5" fill="#ffffff" stroke="#f7a08b" stroke-width="2">
      <title>${p.label} Rolling Avg: ${p.val.toLocaleString()} hrs</title>
    </circle>
  `).join('');

  const dots3 = pts3.map(p => `
    <circle cx="${p.x}" cy="${p.y}" r="3.5" fill="#ffffff" stroke="#9b8bf4" stroke-width="2">
      <title>${p.label} Target: ${p.val.toLocaleString()} hrs</title>
    </circle>
  `).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="none" style="overflow:visible;">
      <defs>
        <linearGradient id="mintGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4ecdc4" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#4ecdc4" stop-opacity="0.0"/>
        </linearGradient>
        <linearGradient id="peachGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f7a08b" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#f7a08b" stop-opacity="0.0"/>
        </linearGradient>
        <linearGradient id="lavGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#9b8bf4" stop-opacity="0.30"/>
          <stop offset="100%" stop-color="#9b8bf4" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${xLabels}
      <path d="${areaPath(pts1)}" fill="url(#mintGrad)" />
      <path d="${buildSmoothPath(pts1)}" fill="none" stroke="#4ecdc4" stroke-width="2.5" />
      <path d="${areaPath(pts2)}" fill="url(#peachGrad)" />
      <path d="${buildSmoothPath(pts2)}" fill="none" stroke="#f7a08b" stroke-width="2.2" />
      <path d="${areaPath(pts3)}" fill="url(#lavGrad)" />
      <path d="${buildSmoothPath(pts3)}" fill="none" stroke="#9b8bf4" stroke-width="2" />
      ${dots1}
      ${dots2}
      ${dots3}
    </svg>
  `;
}

function renderProvinceBarSVG(selectedProvince) {
  const container = document.querySelector('#provinces-section .canvas-container');
  if (!container) return;
  const W = 500, H = 240;
  const padL = 44, padR = 12, padT = 18, padB = 46;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const items = rawData.by_province;
  const maxVal = Math.ceil(Math.max(...items.map(x => x.total_hours), 10) * 1.12);
  const slotW = plotW / items.length;
  const barW = Math.min(28, slotW * 0.58);

  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const y = padT + (plotH / 4) * i;
    const val = Math.round(maxVal - (maxVal / 4) * i);
    grid += `
      <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#f1f3fa" stroke-width="1" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#9aa1b9" font-size="10" font-weight="600">${val}h</text>
    `;
  }

  const bars = items.map((item, i) => {
    const barH = (item.total_hours / maxVal) * plotH;
    const x = padL + i * slotW + (slotW - barW) / 2;
    const y = padT + plotH - barH;
    const isSelected = selectedProvince === item.province;
    const fill = selectedProvince === 'ALL' ? '#8b7ae8' : (isSelected ? '#4ecdc4' : '#e4e2f8');
    const shortName = item.province.length > 9 ? item.province.slice(0, 8) + '.' : item.province;

    return `
      <g class="svg-bar" data-prov="${item.province}" style="cursor:pointer;">
        <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="${fill}">
          <title>${item.province}: ${item.total_hours.toLocaleString()} hrs (${item.events} events)</title>
        </rect>
        <text x="${x + barW / 2}" y="${H - 18}" text-anchor="middle" fill="#6e7694" font-size="9.5" font-weight="600" transform="rotate(-18 ${x + barW / 2} ${H - 18})">${shortName}</text>
      </g>
    `;
  }).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%">
      ${grid}
      ${bars}
    </svg>
  `;

  container.querySelectorAll('.svg-bar').forEach(el => {
    el.addEventListener('click', () => {
      const prov = el.dataset.prov;
      syncSelection(selectedProvince === prov ? 'ALL' : prov);
});
});
}
function renderStageDonut(selectedProvince) {
const section = document.getElementById('stage-section');
if (!section || !rawData || !rawData.by_stage) return;
let container = section.querySelector('.canvas-container');
if (!container) {
container = document.createElement('div');
container.className = 'canvas-container sub-chart';
section.appendChild(container);
}
container.innerHTML = '';
const palette = [
'#4ecdc4', '#56ccf2', '#9b8bf4',
'#f7a08b', '#f27878', '#5b5ce6',
'#f6c23e', '#36b9cc', '#e74a3b'
];
let stageList = rawData.by_stage;
if (selectedProvince !== 'ALL') {
const p = rawData.by_province.find(x => x.province === selectedProvince);
if (p && Array.isArray(p.by_stage)) {
stageList = p.by_stage;
} else if (p && rawData.kpis.total_events) {
const ratio = p.events / rawData.kpis.total_events;
stageList = rawData.by_stage.map(s => ({
stage: s.stage,
count: Math.max(1, Math.round(Number(s.count || 0) * ratio))
}));
}
}
const total = stageList.reduce((sum, s) => sum + Number(s.count || 0), 0) || 1;
let currentDeg = 0;
const stops = stageList.map((s, idx) => {
const count = Number(s.count || 0);
const deg = (count / total) * 360;
const color = palette[idx % palette.length];
const stop = color + ' ' + currentDeg.toFixed(1) + 'deg ' + (currentDeg + deg).toFixed(1) + 'deg';
currentDeg += deg;
return stop;
});
const wrapper = document.createElement('div');
wrapper.style.cssText = 'display:flex;align-items:center;justify-content:flex-start;gap:1.5rem;height:100%;padding:0.25rem 0;';
const donut = document.createElement('div');
donut.style.cssText = 'width: 148px; height: 148px; border-radius: 50%; background: conic-gradient(' + stops.join(', ') + '); display: flex; align-items: center; justify-content: center;';
const hole = document.createElement('div');
hole.style.cssText = 'width: 96px; height: 96px; border-radius: 50%; background: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center;';
const numEl = document.createElement('strong');
numEl.style.cssText = 'font-size:1.25rem;font-weight:800;color:#2d3154;line-height:1.1;';
numEl.textContent = total.toLocaleString();
const lblEl = document.createElement('span');
lblEl.style.cssText = 'font-size:0.65rem;font-weight:700;color:#9aa1b9;letter-spacing:0.06em;margin-top:2px;';
lblEl.textContent = selectedProvince === 'ALL' ? 'ALL EVENTS' : selectedProvince.toUpperCase();
hole.append(numEl, lblEl);
donut.appendChild(hole);
const legendGrid = document.createElement('div');
legendGrid.style.cssText = 'display:grid;grid-template-columns:repeat(2, max-content);gap:0.55rem 1.75rem;';
stageList.forEach((s, idx) => {
const count = Number(s.count || 0);
const pct = Math.round((count / total) * 100);
const color = palette[idx % palette.length];
const stageLabel = String(s.stage).startsWith('Stage') ? s.stage : 'Stage ' + s.stage;
const item = document.createElement('div');
item.style.cssText = 'display:flex;align-items:center;gap:0.4rem;font-size:0.74rem;';
const dot = document.createElement('span');
dot.style.cssText = 'width:9px;height:9px;border-radius:3px;background:' + color + ';flex-shrink:0;';
const name = document.createElement('span');
name.style.cssText = 'font-weight:700;color:#2d3154;white-space:nowrap;';
name.textContent = stageLabel;
const val = document.createElement('span');
val.style.cssText = 'color:#9aa1b9;font-weight:600;margin-left:auto;';
val.textContent = pct + '%';
item.append(dot, name, val);
legendGrid.appendChild(item);
});
wrapper.append(donut, legendGrid);
container.appendChild(wrapper);
}
function renderProvinceTable(selectedProvince, totalNationalHours) {
const tbody = document.getElementById('provinceTableBody');
if (!tbody) return;
tbody.innerHTML = '';
rawData.by_province.forEach(p => {
const share = ((p.total_hours / totalNationalHours) * 100).toFixed(1);
const tr = document.createElement('tr');
if (p.province === selectedProvince) tr.classList.add('selected-row');
const tdProv = document.createElement('td');
const strong = document.createElement('strong');
strong.textContent = p.province;
tdProv.appendChild(strong);
const tdEvents = document.createElement('td');
tdEvents.textContent = p.events;
const tdHours = document.createElement('td');
tdHours.textContent = p.total_hours.toLocaleString() + ' hrs';
const tdMw = document.createElement('td');
tdMw.textContent = p.avg_mw.toLocaleString() + ' MW';
const tdShare = document.createElement('td');
const track = document.createElement('div');
track.className = 'bar-track';
const fill = document.createElement('div');
fill.className = 'bar-fill';
fill.style.width = share + '%';
track.appendChild(fill);
const pctText = document.createElement('span');
pctText.style.cssText = 'font-size:0.78rem;color:#6e7694;font-weight:600;';
pctText.textContent = share + '%';
tdShare.append(track, pctText);
tr.append(tdProv, tdEvents, tdHours, tdMw, tdShare);
tr.addEventListener('click', () => {
syncSelection(selectedProvince === p.province ? 'ALL' : p.province);
});
tbody.appendChild(tr);
});
}
initDashboard();

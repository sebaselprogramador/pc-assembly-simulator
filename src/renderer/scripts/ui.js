import { getCompatibilityReport } from './compatibility.js';

let catalog = [];
let liveUsageTimer;
const usageHistory = {
  cpu: [],
  ram: []
};

const titles = {
  simulator: 'Laboratorio de ensamblaje',
  compatibility: 'Validador de compatibilidad',
  'my-pc': 'Deteccion de hardware',
  catalog: 'Catalogo de componentes'
};

export const bindNavigation = () => {
  document.querySelectorAll('.nav-item').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach((item) => item.classList.remove('active'));
      document.querySelectorAll('.view').forEach((view) => view.classList.remove('active'));

      button.classList.add('active');
      document.querySelector(`#${button.dataset.view}`).classList.add('active');
      document.querySelector('#view-title').textContent = titles[button.dataset.view];

      if (button.dataset.view === 'my-pc') {
        runHardwareScanOnce();
        startLiveUsageMonitor();
      } else {
        stopLiveUsageMonitor();
      }
    });
  });
};

export const setCatalog = (components) => {
  catalog = components;
};

export const renderPartsList = () => {
  const list = document.querySelector('#parts-list');
  list.innerHTML = catalog
    .filter((component) => component.slot !== 'case')
    .map(
      (component) => `
        <article class="part-row">
          <img src="${component.image}" alt="${component.name}" />
          <div>
            <strong>${component.name}</strong>
            <span>${component.description}</span>
          </div>
        </article>
      `
    )
    .join('');
};

export const renderCatalog = () => {
  const list = document.querySelector('#catalog-list');
  list.innerHTML = catalog
    .map(
      (component) => `
        <article>
          <img src="${component.image}" alt="${component.name}" />
          <strong>${component.name}</strong>
          <span>${component.type}</span>
          <p>${component.description}</p>
          <small>${renderComponentSpecs(component)}</small>
        </article>
      `
    )
    .join('');
};

const renderComponentSpecs = (component) => {
  const specs = [
    component.socket ? `Socket ${component.socket}` : null,
    component.ramType ? component.ramType : null,
    component.formFactor ? component.formFactor : null,
    component.capacityWatts ? `${component.capacityWatts}W` : null,
    component.storageInterface ? component.storageInterface : null
  ].filter(Boolean);

  return specs.length ? specs.join(' | ') : 'Sin regla especial';
};

export const renderCompatibility = (report = getCompatibilityReport()) => {
  const target = document.querySelector('#compatibility-report');
  target.innerHTML = report
    .map((item) => `<div class="report-item ${item.status}"><span>${item.status}</span><p>${item.message}</p></div>`)
    .join('');
};

export const setFeedback = (message, status = 'neutral') => {
  const feedback = document.querySelector('#build-feedback');
  feedback.textContent = message;
  feedback.dataset.status = status;
};

export const bindHardwareScan = () => {
  document.querySelector('#scan-hardware').addEventListener('click', runHardwareScan);
};

const runHardwareScanOnce = () => {
  const target = document.querySelector('#hardware-summary');
  if (!target.dataset.scanned) {
    runHardwareScan();
  }
};

const runHardwareScan = async () => {
  const target = document.querySelector('#hardware-summary');
  const progress = document.querySelector('#scan-progress');
  const scanButton = document.querySelector('#scan-hardware');
  let seconds = 0;

  scanButton.disabled = true;
  target.dataset.scanned = 'true';
  target.innerHTML = '';
  progress.textContent = 'Escaneando hardware... 0s';

  const timer = setInterval(() => {
    seconds += 1;
    progress.textContent = `Escaneando hardware... ${seconds}s`;
  }, 1000);

  try {
    const summary = await window.pcSimulator.getHardwareSummary();
    resetUsageHistory();
    target.innerHTML = renderHardwareDashboard(summary);
    updateLiveUsage(summary);
    progress.textContent = `Analisis completado en ${seconds}s.`;
    startLiveUsageMonitor();
  } catch (error) {
    target.innerHTML = '<span class="error-text">No se pudo leer el hardware local.</span>';
    progress.textContent = 'Escaneo fallido.';
  } finally {
    clearInterval(timer);
    scanButton.disabled = false;
  }
};

const startLiveUsageMonitor = () => {
  if (liveUsageTimer || !document.querySelector('#my-pc').classList.contains('active')) return;

  liveUsageTimer = setInterval(updateLiveUsageFromSystem, 2500);
};

const stopLiveUsageMonitor = () => {
  clearInterval(liveUsageTimer);
  liveUsageTimer = null;
};

const updateLiveUsageFromSystem = async () => {
  const target = document.querySelector('#hardware-summary');
  if (!target.dataset.scanned || !document.querySelector('#my-pc').classList.contains('active')) {
    stopLiveUsageMonitor();
    return;
  }

  try {
    const usage = await window.pcSimulator.getLiveUsage();
    updateLiveUsage(usage);
  } catch (error) {
    document.querySelector('#scan-progress').textContent = 'Monitoreo en tiempo real pausado por error.';
    stopLiveUsageMonitor();
  }
};

const renderHardwareDashboard = (summary) => `
  <section class="diagnostic-section">
    <h3>Componentes detectados</h3>
    <div class="hardware-grid">
      ${Object.entries(summary.components).map(([key, value]) => renderMetricCard(key, value)).join('')}
    </div>
  </section>

  <section class="diagnostic-section">
    <div class="section-heading">
      <h3>Uso de recursos</h3>
      <span id="live-updated-at">Actualizando...</span>
    </div>
    <div class="resource-grid">
      ${renderResourceCard('cpu', 'CPU', `${summary.resources.cpuLoadPercent}%`, summary.resources.cpuStatus)}
      ${renderResourceCard(
        'ram',
        'RAM',
        `${summary.resources.ramUsedGb} / ${summary.resources.ramTotalGb} GB`,
        summary.resources.ramStatus,
        `${summary.resources.ramUsedPercent}% en uso`
      )}
    </div>
  </section>

  <section class="diagnostic-section">
    <h3>Lectura rapida</h3>
    <div id="advice-box" class="advice-box ${getWorstStatus(summary)}">
      ${renderAdvice(summary)}
    </div>
  </section>

  <section class="diagnostic-section">
    <h3>Espacio en discos</h3>
    <div id="disk-list" class="disk-list">
      ${summary.disks.length ? summary.disks.map(renderDiskCard).join('') : '<p class="error-text">No se detectaron discos.</p>'}
    </div>
  </section>
`;

const renderMetricCard = (label, value) => `
  <article>
    <span>${formatLabel(label)}</span>
    <strong>${value}</strong>
  </article>
`;

const renderResourceCard = (id, label, value, status, detail = getStatusText(status)) => `
  <article id="${id}-resource-card" class="resource-card ${status}">
    <div class="resource-meta">
      <div>
        <span>${label}</span>
        <strong id="${id}-resource-value">${value}</strong>
        <small id="${id}-resource-detail">${detail}</small>
      </div>
      <b id="${id}-resource-status">${getStatusText(status)}</b>
    </div>
    <svg id="${id}-usage-chart" class="usage-chart" viewBox="0 0 220 72" preserveAspectRatio="none" role="img" aria-label="Historial de uso de ${label}">
      <path class="chart-grid" d="M0 18H220 M0 36H220 M0 54H220"></path>
      <polyline id="${id}-usage-line" points="" />
    </svg>
  </article>
`;

const renderDiskCard = (disk) => `
  <article class="disk-card ${disk.status}">
    <div class="disk-title">
      <div>
        <span>${disk.type}</span>
        <strong>${disk.name}</strong>
      </div>
      <b>${disk.usedPercent}% usado</b>
    </div>
    <div class="usage-bar"><i style="width: ${disk.usedPercent}%"></i></div>
    <p>${disk.usedGb} GB usados de ${disk.sizeGb} GB. Libre: ${disk.freeGb} GB. Ruta: ${disk.mount}</p>
  </article>
`;

const updateLiveUsage = (usage) => {
  pushUsagePoint('cpu', usage.resources.cpuLoadPercent);
  pushUsagePoint('ram', usage.resources.ramUsedPercent);

  updateResourceCard('cpu', `${usage.resources.cpuLoadPercent}%`, usage.resources.cpuStatus);
  updateResourceCard(
    'ram',
    `${usage.resources.ramUsedGb} / ${usage.resources.ramTotalGb} GB`,
    usage.resources.ramStatus,
    `${usage.resources.ramUsedPercent}% en uso`
  );

  const diskList = document.querySelector('#disk-list');
  if (diskList) {
    diskList.innerHTML = usage.disks.length
      ? usage.disks.map(renderDiskCard).join('')
      : '<p class="error-text">No se detectaron discos.</p>';
  }

  const advice = document.querySelector('#advice-box');
  if (advice) {
    advice.className = `advice-box ${getWorstStatus(usage)}`;
    advice.textContent = renderAdvice(usage);
  }

  const updatedAt = document.querySelector('#live-updated-at');
  if (updatedAt) {
    updatedAt.textContent = `Tiempo real: ${new Date(usage.capturedAt).toLocaleTimeString()}`;
  }
};

const updateResourceCard = (id, value, status, detail = getStatusText(status)) => {
  const card = document.querySelector(`#${id}-resource-card`);
  const valueElement = document.querySelector(`#${id}-resource-value`);
  const detailElement = document.querySelector(`#${id}-resource-detail`);
  const statusElement = document.querySelector(`#${id}-resource-status`);

  if (!card || !valueElement || !detailElement || !statusElement) return;

  card.className = `resource-card ${status}`;
  valueElement.textContent = value;
  detailElement.textContent = detail;
  statusElement.textContent = getStatusText(status);
  renderUsageChart(id);
};

const resetUsageHistory = () => {
  usageHistory.cpu = [];
  usageHistory.ram = [];
};

const pushUsagePoint = (id, value) => {
  usageHistory[id].push(Math.max(0, Math.min(100, Number(value) || 0)));

  if (usageHistory[id].length > 30) {
    usageHistory[id].shift();
  }
};

const renderUsageChart = (id) => {
  const line = document.querySelector(`#${id}-usage-line`);
  const points = usageHistory[id];

  if (!line || !points.length) return;

  const width = 220;
  const height = 72;
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const coordinates = points
    .map((value, index) => {
      const x = Math.round(index * step);
      const y = Math.round(height - (value / 100) * height);
      return `${x},${y}`;
    })
    .join(' ');

  line.setAttribute('points', coordinates);
};

const getStatusText = (status) => {
  const labels = {
    good: 'Bien',
    medium: 'Atencion',
    high: 'Alto'
  };

  return labels[status] || 'Sin dato';
};

const formatLabel = (label) => {
  const labels = {
    cpu: 'CPU',
    cores: 'Nucleos',
    threads: 'Hilos',
    ram: 'RAM',
    os: 'Sistema',
    gpu: 'GPU'
  };

  return labels[label] || label;
};

const getWorstStatus = (summary) => {
  const statuses = [
    summary.resources.cpuStatus,
    summary.resources.ramStatus,
    ...summary.disks.map((disk) => disk.status)
  ];

  if (statuses.includes('high')) return 'high';
  if (statuses.includes('medium')) return 'medium';
  return 'good';
};

const renderAdvice = (summary) => {
  const issues = [];

  if (summary.resources.cpuStatus === 'high') {
    issues.push('CPU con carga alta: cierra procesos pesados antes de jugar, editar o compilar.');
  }

  if (summary.resources.ramStatus === 'high') {
    issues.push('RAM muy usada: el equipo puede sentirse lento; conviene cerrar apps o ampliar memoria.');
  }

  const tightDisks = summary.disks.filter((disk) => disk.status === 'high');
  if (tightDisks.length) {
    issues.push(`Disco casi lleno: libera espacio en ${tightDisks.map((disk) => disk.mount).join(', ')}.`);
  }

  if (!issues.length) {
    return 'La computadora esta en estado saludable para uso normal. No hay senales fuertes de saturacion ahora mismo.';
  }

  return issues.join(' ');
};

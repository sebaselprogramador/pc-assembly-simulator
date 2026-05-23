const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { app, BrowserWindow, ipcMain } = require('electron');
const si = require('systeminformation');
const { initializeDatabase, listComponents, persistDatabase } = require('./database');

let previousCpuSnapshot = null;

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: '#0d1117',
    title: 'PC Assembly Simulator',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
};

ipcMain.handle('hardware:summary', async () => {
  const [cpu, mem, os, graphics, liveUsage] = await Promise.all([
    si.cpu(),
    si.mem(),
    si.osInfo(),
    si.graphics(),
    getLiveUsage()
  ]);

  return {
    components: {
      cpu: `${cpu.manufacturer || 'CPU'} ${cpu.brand || ''}`.trim(),
      cores: cpu.physicalCores || cpu.cores,
      threads: cpu.cores,
      ram: `${liveUsage.resources.ramTotalGb} GB`,
      os: `${os.distro} ${os.release}`.trim(),
      gpu: graphics.controllers?.[0]?.model || 'GPU no detectada'
    },
    ...liveUsage
  };
});

ipcMain.handle('hardware:live-usage', () => getLiveUsage());

ipcMain.handle('catalog:list-components', () => listComponents());

const bytesToGb = (bytes) => Math.round((bytes / 1024 / 1024 / 1024) * 10) / 10;

const getLiveUsage = async () => {
  const [mem, disks] = await Promise.all([si.mem(), getDiskInfo()]);
  const ramTotalGb = bytesToGb(mem.total);
  const ramUsedGb = bytesToGb(mem.used);
  const ramUsedPercent = Math.round((mem.used / mem.total) * 100);
  let cpuLoadPercent = getCpuUsagePercent();

  if (cpuLoadPercent === null) {
    await wait(350);
    cpuLoadPercent = getCpuUsagePercent();
  }

  return {
    capturedAt: new Date().toISOString(),
    resources: {
      cpuLoadPercent,
      ramUsedGb,
      ramTotalGb,
      ramUsedPercent,
      cpuStatus: getLoadStatus(cpuLoadPercent),
      ramStatus: getLoadStatus(ramUsedPercent)
    },
    disks
  };
};

const getCpuUsagePercent = () => {
  const snapshot = os.cpus().map((cpu) => {
    const total = Object.values(cpu.times).reduce((sum, time) => sum + time, 0);
    return {
      idle: cpu.times.idle,
      total
    };
  });

  if (!previousCpuSnapshot) {
    previousCpuSnapshot = snapshot;
    return null;
  }

  const totals = snapshot.reduce(
    (acc, cpu, index) => {
      const previous = previousCpuSnapshot[index];
      if (!previous) return acc;

      acc.idle += cpu.idle - previous.idle;
      acc.total += cpu.total - previous.total;
      return acc;
    },
    { idle: 0, total: 0 }
  );

  previousCpuSnapshot = snapshot;

  if (totals.total <= 0) return 0;

  const usage = 100 - (totals.idle / totals.total) * 100;
  return Math.max(0, Math.min(100, Math.round(usage)));
};

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const getDiskInfo = async () => {
  const disks = await si.fsSize();
  if (disks.length) {
    return disks.map(normalizeSystemInformationDisk);
  }

  if (process.platform === 'win32') {
    return getWindowsDiskInfo();
  }

  return [];
};

const normalizeSystemInformationDisk = (disk) => {
  const free = disk.available ?? disk.size - disk.used;
  const usedPercent = Math.round(disk.use);

  return {
    name: disk.fs || disk.mount,
    mount: disk.mount,
    type: disk.type || 'Disco',
    sizeGb: bytesToGb(disk.size),
    usedGb: bytesToGb(disk.used),
    freeGb: bytesToGb(free),
    usedPercent,
    status: getStorageStatus(usedPercent)
  };
};

const getWindowsDiskInfo = async () => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const drives = [];

  letters.forEach((letter) => {
    const root = `${letter}:\\`;

    try {
      if (!fs.existsSync(root)) return;

      const stats = fs.statfsSync(root);
      const size = Number(stats.blocks) * Number(stats.bsize);
      const free = Number(stats.bavail) * Number(stats.bsize);
      const used = size - free;
      const usedPercent = Math.round((used / size) * 100);

      drives.push({
        name: root,
        mount: root,
        type: 'Disco local',
        sizeGb: bytesToGb(size),
        usedGb: bytesToGb(used),
        freeGb: bytesToGb(free),
        usedPercent,
        status: getStorageStatus(usedPercent)
      });
    } catch (error) {
      // Some letters can exist but be inaccessible, disconnected, or virtual.
    }
  });

  return drives;
};

const getLoadStatus = (percent) => {
  if (percent >= 85) return 'high';
  if (percent >= 65) return 'medium';
  return 'good';
};

const getStorageStatus = (percent) => {
  if (percent >= 90) return 'high';
  if (percent >= 75) return 'medium';
  return 'good';
};

app.whenReady().then(async () => {
  await initializeDatabase(app.getPath('userData'));
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  persistDatabase();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

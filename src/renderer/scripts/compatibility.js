export const buildState = {
  motherboard: null,
  cpu: null,
  ram: null,
  gpu: null,
  psu: null,
  storage: null
};

export const placeComponent = (component) => {
  buildState[component.slot] = component;
  return getCompatibilityReport();
};

export const resetBuild = () => {
  Object.keys(buildState).forEach((slot) => {
    buildState[slot] = null;
  });
};

export const getCompatibilityReport = () => {
  const report = [];
  const board = buildState.motherboard;
  const cpu = buildState.cpu;
  const ram = buildState.ram;
  const psu = buildState.psu;

  if (!board) {
    report.push(createItem('pending', 'Falta seleccionar motherboard.'));
  }

  if (board && cpu) {
    report.push(
      board.socket === cpu.socket
        ? createItem('ok', `CPU compatible: socket ${cpu.socket}.`)
        : createItem('error', `CPU incompatible: motherboard ${board.socket}, CPU ${cpu.socket}.`)
    );
  }

  if (board && ram) {
    report.push(
      board.ramType === ram.ramType
        ? createItem('ok', `RAM compatible: ${ram.ramType}.`)
        : createItem('error', `RAM incompatible: motherboard ${board.ramType}, memoria ${ram.ramType}.`)
    );
  }

  if (board) {
    report.push(createItem('ok', `Factor de forma base: ${board.formFactor}.`));
  }

  if (psu) {
    const estimated = Object.values(buildState).reduce((total, item) => total + (item?.watts || 0), 0);
    const recommended = Math.ceil(estimated * 1.35);
    report.push(
      psu.capacityWatts >= recommended
        ? createItem('ok', `Fuente suficiente: ${psu.capacityWatts}W para ${estimated}W estimados.`)
        : createItem('error', `Fuente debil: se recomiendan ${recommended}W minimo.`)
    );
  }

  if (report.length === 0) {
    report.push(createItem('pending', 'Agrega componentes para evaluar compatibilidad.'));
  }

  return report;
};

const createItem = (status, message) => ({ status, message });

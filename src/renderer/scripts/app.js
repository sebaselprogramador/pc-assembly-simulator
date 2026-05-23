import { startGame, resetScene } from './game.js';
import { resetBuild, getCompatibilityReport } from './compatibility.js';
import { bindHardwareScan, bindNavigation, renderCatalog, renderCompatibility, renderPartsList, setCatalog, setFeedback } from './ui.js';

const bootApp = async () => {
  const components = await window.pcSimulator.listComponents();

  setCatalog(components);
  bindNavigation();
  bindHardwareScan();
  renderPartsList();
  renderCatalog();
  renderCompatibility();
  startGame(components);
};

document.querySelector('#reset-build').addEventListener('click', () => {
  resetBuild();
  resetScene();
  renderCompatibility(getCompatibilityReport());
  setFeedback('Build reiniciado. Vuelve a ensamblar desde cero.');
});

bootApp();

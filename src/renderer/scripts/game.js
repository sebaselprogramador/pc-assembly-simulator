import { slots } from './components.js';
import { placeComponent } from './compatibility.js';
import { renderCompatibility, setFeedback } from './ui.js';

let sceneRef;
let catalog = [];

export const startGame = (components) => {
  catalog = components;

  const config = {
    type: Phaser.AUTO,
    parent: 'game-root',
    width: 820,
    height: 620,
    backgroundColor: '#101820',
    scene: {
      preload,
      create
    }
  };

  return new Phaser.Game(config);
};

export const resetScene = () => {
  if (sceneRef) {
    sceneRef.scene.restart();
  }
};

function create() {
  sceneRef = this;
  this.add.rectangle(410, 310, 380, 520, 0x182433).setStrokeStyle(3, 0x6fb6ff);
  this.add.text(255, 65, 'Gabinete ATX', { fontFamily: 'Arial', fontSize: 20, color: '#d8e8ff' });

  slots.forEach((slot) => drawSlot(this, slot));
  catalog.filter((item) => item.slot !== 'case').forEach((item, index) => drawPart(this, item, index));
  bindDragAndDrop(this);
}

function preload() {
  catalog.forEach((component) => {
    if (component.image) {
      this.load.svg(component.id, component.image);
    }
  });
}

function drawSlot(scene, slot) {
  const zone = scene.add.zone(slot.x, slot.y, slot.width, slot.height).setRectangleDropZone(slot.width, slot.height);
  zone.slotId = slot.id;

  scene.add.rectangle(slot.x, slot.y, slot.width, slot.height, 0x223246, 0.72).setStrokeStyle(2, 0x3d5875);
  scene.add.text(slot.x - slot.width / 2 + 10, slot.y - slot.height / 2 + 10, slot.label, {
    fontFamily: 'Arial',
    fontSize: 14,
    color: '#9fb7d2'
  });
}

function drawPart(scene, component, index) {
  const x = 110;
  const y = 95 + index * 74;
  const part = component.image
    ? scene.add.image(x, y, component.id).setDisplaySize(170, 48)
    : scene.add.rectangle(x, y, 170, 48, colorFor(component.type)).setStrokeStyle(2, 0xffffff, 0.16);

  const label = scene.add.text(x - 74, y - 10, component.name, {
    fontFamily: 'Arial',
    fontSize: 12,
    color: '#ffffff',
    wordWrap: { width: 145 }
  });

  part.component = component;
  part.startX = x;
  part.startY = y;
  label.startX = x - 74;
  label.startY = y - 10;
  label.component = component;
  part.label = label;

  scene.input.setDraggable(part);
}

function bindDragAndDrop(scene) {
  scene.input.on('drag', (_pointer, gameObject, dragX, dragY) => {
    gameObject.x = dragX;
    gameObject.y = dragY;
    gameObject.label.x = dragX - 74;
    gameObject.label.y = dragY - 10;
  });

  scene.input.on('drop', (_pointer, gameObject, dropZone) => {
    if (dropZone.slotId !== gameObject.component.slot) {
      setFeedback(`No encaja: ${gameObject.component.name} debe ir en ${gameObject.component.slot}.`, 'error');
      returnToStart(gameObject);
      return;
    }

    gameObject.x = dropZone.x;
    gameObject.y = dropZone.y;
    gameObject.label.x = dropZone.x - 74;
    gameObject.label.y = dropZone.y - 10;

    const report = placeComponent(gameObject.component);
    renderCompatibility(report);
    setFeedback(`${gameObject.component.name} instalado. Revisa la compatibilidad.`, 'ok');
  });

  scene.input.on('dragend', (_pointer, gameObject, dropped) => {
    if (!dropped) {
      returnToStart(gameObject);
    }
  });
}

function returnToStart(gameObject) {
  gameObject.x = gameObject.startX;
  gameObject.y = gameObject.startY;
  gameObject.label.x = gameObject.label.startX;
  gameObject.label.y = gameObject.label.startY;
}

function colorFor(type) {
  const colors = {
    motherboard: 0x2f855a,
    cpu: 0xd69e2e,
    ram: 0x805ad5,
    gpu: 0xc53030,
    psu: 0x4a5568,
    storage: 0x3182ce
  };

  return colors[type] || 0x2d3748;
}

const fs = require('node:fs');
const path = require('node:path');
const initSqlJs = require('sql.js');

let SQL;
let db;
let dbPath;

const seedComponents = [
  {
    id: 'case-nzxt-h5-flow',
    type: 'case',
    name: 'NZXT H5 Flow',
    slot: 'case',
    brand: 'NZXT',
    model: 'H5 Flow',
    description: 'Gabinete ATX de torre media con buen flujo de aire.',
    image: './assets/components/case-nzxt-h5-flow.svg',
    formFactor: 'ATX',
    watts: 0
  },
  {
    id: 'board-msi-b650-tomahawk',
    type: 'motherboard',
    name: 'MSI B650 Tomahawk WiFi',
    slot: 'motherboard',
    brand: 'MSI',
    model: 'B650 Tomahawk WiFi',
    description: 'Motherboard AM5 compatible con Ryzen 7000/8000 y memoria DDR5.',
    image: './assets/components/board-msi-b650-tomahawk.svg',
    socket: 'AM5',
    ramType: 'DDR5',
    formFactor: 'ATX',
    watts: 60
  },
  {
    id: 'cpu-ryzen-5-7600',
    type: 'cpu',
    name: 'AMD Ryzen 5 7600',
    slot: 'cpu',
    brand: 'AMD',
    model: 'Ryzen 5 7600',
    description: 'Procesador de 6 nucleos para socket AM5.',
    image: './assets/components/cpu-ryzen-5-7600.svg',
    socket: 'AM5',
    watts: 65
  },
  {
    id: 'ram-kingston-fury-ddr5-32',
    type: 'ram',
    name: 'Kingston Fury Beast 32GB DDR5',
    slot: 'ram',
    brand: 'Kingston',
    model: 'Fury Beast 32GB',
    description: 'Kit de memoria DDR5 de 32 GB para plataformas modernas.',
    image: './assets/components/ram-kingston-fury-ddr5-32.svg',
    ramType: 'DDR5',
    watts: 12
  },
  {
    id: 'gpu-rtx-4060',
    type: 'gpu',
    name: 'NVIDIA GeForce RTX 4060',
    slot: 'gpu',
    brand: 'NVIDIA',
    model: 'GeForce RTX 4060',
    description: 'Tarjeta grafica PCIe de gama media con bajo consumo.',
    image: './assets/components/gpu-rtx-4060.svg',
    watts: 115
  },
  {
    id: 'psu-corsair-rm650e',
    type: 'psu',
    name: 'Corsair RM650e 650W',
    slot: 'psu',
    brand: 'Corsair',
    model: 'RM650e',
    description: 'Fuente modular 80 Plus Gold de 650W.',
    image: './assets/components/psu-corsair-rm650e.svg',
    capacityWatts: 650,
    watts: 0
  },
  {
    id: 'ssd-samsung-980-1tb',
    type: 'storage',
    name: 'Samsung 980 1TB NVMe',
    slot: 'storage',
    brand: 'Samsung',
    model: '980 1TB',
    description: 'Unidad SSD M.2 NVMe de 1 TB.',
    image: './assets/components/ssd-samsung-980-1tb.svg',
    storageInterface: 'M.2 NVMe',
    watts: 6
  }
];

const initializeDatabase = async (userDataPath) => {
  SQL = await initSqlJs({
    locateFile: (file) => path.join(__dirname, '../../node_modules/sql.js/dist', file)
  });

  dbPath = path.join(userDataPath, 'pc-assembly-simulator.sqlite');
  db = fs.existsSync(dbPath) ? new SQL.Database(fs.readFileSync(dbPath)) : new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS components (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      slot TEXT NOT NULL,
      brand TEXT,
      model TEXT,
      description TEXT NOT NULL,
      image TEXT NOT NULL,
      socket TEXT,
      ram_type TEXT,
      form_factor TEXT,
      storage_interface TEXT,
      watts INTEGER DEFAULT 0,
      capacity_watts INTEGER
    );
  `);

  seedComponents.forEach(upsertComponent);
  persistDatabase();
};

const listComponents = () => {
  const result = db.exec(`
    SELECT id, type, name, slot, brand, model, description, image, socket,
           ram_type, form_factor, storage_interface, watts, capacity_watts
    FROM components
    ORDER BY
      CASE type
        WHEN 'case' THEN 1
        WHEN 'motherboard' THEN 2
        WHEN 'cpu' THEN 3
        WHEN 'ram' THEN 4
        WHEN 'gpu' THEN 5
        WHEN 'psu' THEN 6
        WHEN 'storage' THEN 7
        ELSE 99
      END,
      name ASC;
  `);

  if (!result.length) return [];

  const columns = result[0].columns;
  return result[0].values.map((row) => normalizeComponent(Object.fromEntries(row.map((value, index) => [columns[index], value]))));
};

const upsertComponent = (component) => {
  const statement = db.prepare(`
    INSERT INTO components (
      id, type, name, slot, brand, model, description, image, socket,
      ram_type, form_factor, storage_interface, watts, capacity_watts
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      type = excluded.type,
      name = excluded.name,
      slot = excluded.slot,
      brand = excluded.brand,
      model = excluded.model,
      description = excluded.description,
      image = excluded.image,
      socket = excluded.socket,
      ram_type = excluded.ram_type,
      form_factor = excluded.form_factor,
      storage_interface = excluded.storage_interface,
      watts = excluded.watts,
      capacity_watts = excluded.capacity_watts;
  `);

  statement.run([
    component.id,
    component.type,
    component.name,
    component.slot,
    component.brand || null,
    component.model || null,
    component.description,
    component.image,
    component.socket || null,
    component.ramType || null,
    component.formFactor || null,
    component.storageInterface || null,
    component.watts || 0,
    component.capacityWatts || null
  ]);
  statement.free();
};

const persistDatabase = () => {
  if (!db || !dbPath) return;
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.writeFileSync(dbPath, Buffer.from(db.export()));
};

const normalizeComponent = (row) => ({
  id: row.id,
  type: row.type,
  name: row.name,
  slot: row.slot,
  brand: row.brand,
  model: row.model,
  description: row.description,
  image: row.image,
  socket: row.socket,
  ramType: row.ram_type,
  formFactor: row.form_factor,
  storageInterface: row.storage_interface,
  watts: row.watts,
  capacityWatts: row.capacity_watts
});

module.exports = {
  initializeDatabase,
  listComponents,
  persistDatabase
};

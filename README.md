# PC Assembly Simulator

App de escritorio para simular en 2D el ensamblaje y desensamblaje de computadoras, validar compatibilidad entre componentes reales y leer informacion basica del equipo del usuario.

## Enfoque brutalmente realista

La idea completa es grande. Si intentas construir un videojuego completo, una base de datos mundial de componentes, deteccion avanzada de hardware y un verificador tipo PCPartPicker al mismo tiempo, vas a dispersarte y entregar algo mediocre.

El MVP defendible para proyecto de grado es:

- Simulador 2D con gabinete, motherboard y slots interactivos.
- Flujo guiado de ensamblaje y desensamblaje.
- Catalogo inicial de componentes reales curado manualmente.
- Motor de compatibilidad con reglas claras: socket, RAM, factor de forma, PSU y almacenamiento.
- Deteccion local inicial: CPU, RAM, sistema operativo, GPU si esta disponible.
- Menu tipo videojuego: iniciar simulacion, laboratorio de compatibilidad, mi PC, catalogo y progreso.

## Stack

- Electron: app de escritorio y acceso controlado al sistema.
- Phaser: motor 2D para la escena de ensamblaje.
- systeminformation: deteccion de hardware local.
- JavaScript modular: suficiente para el MVP sin sobreingenieria.

## Instalacion

```bash
npm.cmd install
npm.cmd run dev
```

Si PowerShell bloquea `npm`, usa `npm.cmd`.

## Estructura

```text
pc-assembly-simulator/
  src/
    main/           Proceso principal de Electron
    preload/        Puente seguro entre Electron y la interfaz
    renderer/       Menu, simulador 2D, catalogo y reglas
  docs/
    scope.md        Alcance academico y fases
```

## Proxima prioridad

Primero se termina el nucleo jugable: arrastrar componentes al gabinete, validar si encajan y mostrar feedback. La deteccion real y el catalogo grande vienen despues. Ese orden importa.

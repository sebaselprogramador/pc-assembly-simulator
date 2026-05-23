# PC Assembly Simulator

Aplicacion de escritorio para simular en 2D el ensamblaje y desensamblaje de computadoras, analizar compatibilidad entre componentes reales y detectar informacion basica del equipo del usuario.

Este proyecto esta pensado como proyecto de grado: debe demostrar simulacion, diagnostico, compatibilidad y una base tecnica defendible, no solo una interfaz bonita.

## Funcionalidades actuales

- Simulador 2D de ensamblaje con piezas arrastrables.
- Slots para motherboard, CPU, RAM, GPU, PSU y almacenamiento.
- Validacion inicial de compatibilidad:
  - socket de CPU
  - tipo de RAM
  - factor de forma
  - potencia estimada de fuente
- Catalogo local de componentes con imagenes.
- Base de datos local SQLite usando `sql.js`.
- Deteccion del equipo del usuario:
  - CPU
  - nucleos e hilos
  - RAM
  - sistema operativo
  - GPU si esta disponible
  - discos y espacio disponible
- Monitoreo en tiempo real de CPU y RAM.
- Graficas historicas simples para CPU y RAM.
- Lectura rapida del estado del equipo.

## Tecnologias usadas

| Tecnologia | Uso |
| --- | --- |
| Electron | Crear la app de escritorio |
| JavaScript | Logica principal de la aplicacion |
| HTML/CSS | Interfaz visual |
| Phaser | Motor 2D del simulador |
| sql.js | Base de datos SQLite local |
| systeminformation | Deteccion de hardware del sistema |
| Git | Control de versiones |
| GitHub | Repositorio remoto del proyecto |

## Requisitos previos

Antes de instalar el proyecto se necesita:

- Windows 10/11, Linux o macOS
- Node.js 20 o superior
- npm
- Git
- Visual Studio Code recomendado

Verificar instalaciones:

```bash
node -v
npm -v
git --version
```

En Windows, si PowerShell bloquea `npm`, usar:

```bash
npm.cmd -v
```

## Instalacion desde GitHub

Clonar el repositorio:

```bash
git clone https://github.com/sebaselprogramador/pc-assembly-simulator.git
```

Entrar al proyecto:

```bash
cd pc-assembly-simulator
```

Instalar dependencias:

```bash
npm install
```

En Windows, si `npm` falla por politicas de PowerShell:

```bash
npm.cmd install
```

Ejecutar la app:

```bash
npm run dev
```

O en Windows:

```bash
npm.cmd run dev
```

## Scripts disponibles

```bash
npm run dev
```

Inicia la aplicacion de escritorio con Electron.

```bash
npm start
```

Ejecuta la app usando el mismo punto de entrada principal.

```bash
npm run lint
```

Actualmente es un placeholder. ESLint se configurara cuando el MVP este mas estable.

## Estructura del proyecto

```text
pc-assembly-simulator/
  docs/
    scope.md
  src/
    main/
      database.js
      main.js
    preload/
      preload.js
    renderer/
      assets/
        components/
      scripts/
        app.js
        compatibility.js
        components.js
        game.js
        ui.js
      styles/
        app.css
      index.html
  package.json
  package-lock.json
  README.md
```

## Carpetas importantes

`src/main/`

Contiene el proceso principal de Electron. Aqui se inicializa la ventana, se leen datos del sistema y se administra la base de datos local.

`src/preload/`

Expone funciones seguras desde Electron hacia la interfaz. Evita activar `nodeIntegration` en el frontend.

`src/renderer/`

Contiene la interfaz, el simulador 2D, el catalogo, el diagnostico del equipo y los estilos.

`src/renderer/assets/components/`

Imagenes locales de componentes usadas en el catalogo y el simulador.

## Base de datos

La app usa SQLite local mediante `sql.js`.

La base se inicializa desde:

```text
src/main/database.js
```

Tabla principal:

```text
components
```

Campos principales:

- `id`
- `type`
- `name`
- `slot`
- `brand`
- `model`
- `description`
- `image`
- `socket`
- `ram_type`
- `form_factor`
- `storage_interface`
- `watts`
- `capacity_watts`

La base persistente se guarda en el directorio de datos de usuario de Electron, no dentro del repositorio.

## Problemas comunes

### PowerShell bloquea npm

Usar `npm.cmd`:

```bash
npm.cmd install
npm.cmd run dev
```

### VS Code muestra errores de Java

Este proyecto no usa Java. Si aparece un error de Java 17, viene de una extension de VS Code, no de la app.

Solucion rapida:

- desactivar la extension de Java en este workspace, o
- instalar Java 17 si realmente se necesita para otros proyectos.

### Electron no abre

Reinstalar dependencias:

```bash
rm -rf node_modules
npm install
```

En Windows, borrar `node_modules` manualmente si el comando no funciona y luego ejecutar:

```bash
npm.cmd install
```

## Alcance actual

El proyecto esta en fase de prototipo funcional. Ya existe una base clara para:

- simulacion 2D
- deteccion del equipo
- monitoreo en tiempo real
- base de datos local
- catalogo con componentes
- reglas de compatibilidad

Todavia falta:

- formulario para agregar componentes desde la app
- imagenes reales o assets finales de componentes
- mas reglas de compatibilidad
- modo desensamblaje completo
- sistema de misiones o evaluacion
- empaquetado final como instalador

## Comandos rapidos

```bash
git clone https://github.com/sebaselprogramador/pc-assembly-simulator.git
cd pc-assembly-simulator
npm install
npm run dev
```

En Windows:

```bash
git clone https://github.com/sebaselprogramador/pc-assembly-simulator.git
cd pc-assembly-simulator
npm.cmd install
npm.cmd run dev
```

## Autor

Sebastian Rocha

Proyecto de grado enfocado en simulacion educativa de ensamblaje de computadoras.

# TABATA RAUL DANA

Mini app web en español para entrenamientos tipo Tabata, sin frameworks.

## Características

- Estado grande del entrenamiento (TRABAJO, DESCANSO, PAUSA, TERMINADO).
- Contador gigante en formato `MM:SS`.
- Progreso visible por ronda y ciclo.
- Botones **Iniciar/Pausar** y **Reiniciar**.
- Panel de **Configurar** desplegable con:
  - ciclos,
  - rondas por ciclo,
  - trabajo,
  - descanso,
  - pausa entre ciclos.
- Personalización de colores con 4 color pickers.
- Persistencia de configuración y colores en `localStorage`.
- Botón para **Descargar configuración** en archivo `.json`.

## Valores por defecto

- Ciclos: `1`
- Rondas por ciclo: `8`
- Trabajo: `20` segundos
- Descanso: `10` segundos
- Pausa entre ciclos: `30` segundos

## Cómo correrlo localmente

### Opción 1 (simple)

1. Abrí la carpeta del proyecto.
2. Hacé doble click en `index.html`.

### Opción 2 (recomendado: servidor local)

Con Python 3:

```bash
python3 -m http.server 8000
```

Luego abrí:

- `http://localhost:8000`

No requiere instalación de dependencias.

## Publicarlo gratis (GitHub Pages)

1. Subí estos archivos a un repositorio en GitHub.
2. En el repo, andá a **Settings → Pages**.
3. En **Build and deployment**, elegí:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` (o la rama que uses) y carpeta `/ (root)`
4. Guardá y esperá 1-2 minutos.
5. Tu app quedará publicada en una URL como:
   - `https://TU_USUARIO.github.io/TU_REPO/`

Tip: verificá que en `index.html` el título y encabezado ya están como **TABATA RAUL DANA**.
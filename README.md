# FrontEnd RRHH

Aplicación Angular para postulaciones y evaluaciones.

## Puesta en marcha

1. Instala una versión LTS de Node.js que incluya npm.
2. En esta carpeta ejecuta `npm install`.
3. Ejecuta `npm start` y abre `http://localhost:4200`.

## Estructura

- `src/app/`: componentes, rutas y configuración de Angular.
- `src/assets/`: recursos estáticos que se agreguen más adelante.
- `public/`: archivos públicos servidos sin procesamiento.
- `angular.json`: configuración de Angular CLI.
- `package.json`: dependencias y comandos del proyecto.

## GitHub Pages

Cada push a `main` compila y publica el frontend en
`https://jorgeruiz20.github.io/FrontEndPostulaciones/` mediante GitHub Actions.
En **Settings → Pages**, selecciona **GitHub Actions** como origen si GitHub
no lo configura automáticamente. También puedes lanzar el flujo manualmente
desde **Actions → Deploy GitHub Pages**.

Antes de usar inicio de sesión y evaluaciones, publica el backend por HTTPS y
añade la variable de repositorio **API_URL** en **Settings → Secrets and variables
→ Actions → Variables**. Su valor debe incluir `/api`, por ejemplo
`https://tu-servidor.example/api`. Luego vuelve a ejecutar el despliegue.
GitHub Pages solo aloja archivos estáticos: no ejecuta el backend y la dirección
`localhost:5000` solo funciona desde el equipo local.

La navegación usa rutas con `#` para admitir recargas y enlaces directos en
GitHub Pages. Los enlaces externos de acceso deben usar el formato
`https://jorgeruiz20.github.io/FrontEndPostulaciones/#/acceso/TOKEN`.

Para verificar el paquete localmente: `npm run build -- --configuration github-pages`.

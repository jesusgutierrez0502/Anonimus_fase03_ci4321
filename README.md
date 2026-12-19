# Proyecto Fase 03

Juego en 3D hecho con WebGL2, TypeScript y FixedFunction v1.2. Partiendo de la entrega anterior, incorpora un sistema de partículas configurable estilo Shuriken con billboards esféricos y cuatro familias de efectos: ráfagas balísticas de explosión y chispas, gases y humo flotante, estelas ancladas al proyectil y al tanque, y vórtices orbitales con campos atractores sobre los objetivos, además de interpolaciones no lineales (`easeInOutCubic`, `easeOutExpo`, `easeOutBack`) en transiciones de cámara y partículas.

## Integrantes

Jesús Gutiérrez

## Requisitos

- Node.js 18 o superior
- npm
- Un navegador con soporte de WebGL2

## Cómo correrlo

1. Instalar las dependencias:

   ```
   npm install
   ```

2. Iniciar el servidor de desarrollo:

   ```
   npm run dev
   ```

3. Abrir `http://localhost:5173` en el navegador.

## Controles

| Tecla     | Acción                                          |
| --------- | ----------------------------------------------- |
| `W` `S`   | Avanzar y retroceder la base del tanque         |
| `A` `D`   | Girar la base del tanque                        |
| `←` `→`   | Girar la torreta                                |
| `↑` `↓`   | Subir y bajar el ángulo del cañón (5° a 80°)    |
| `1` `2` `3` | Elegir el nivel de fuerza                     |
| `F`       | Pasar al siguiente nivel de fuerza              |
| `Espacio` | Disparar, solo si el proyectil está disponible  |
| `C`       | Cambiar la cámara (3ra persona, cenital, 1ra persona) |
| `V`       | Cambiar el color del tanque                     |
| `E`       | Activar explosión balística de prueba frente al tanque |
| `G`       | Activar o desactivar columnas de humo ambiental |
| `O`       | Activar o desactivar vórtices orbitales en los objetivos |
| `T`       | Activar o desactivar estelas del proyectil y tanque |
| `R`       | Reiniciar el juego                              |

## Estructura

```
index.html            página y contenedor del canvas
src/main.ts           contexto WebGL, luz, carga de texturas y game loop
src/scene.ts          escena 3D: suelo, obstáculos, tanque, objetivos, bala, skybox, billboards y HUD
src/tank.ts           tanque: jerarquía base/torreta/cañón, movimiento, color y colisiones
src/projectile.ts     bala: lanzamiento, vuelo parabólico y colisiones
src/physics.ts        fórmula de la trayectoria parabólica
src/target.ts         objetivo flotante
src/obstacle.ts       obstáculo 3D texturizado con AABB
src/collision.ts      colisión AABB (bool, vector) y esfera-AABB
src/camera.ts         cámaras: tercera persona, cenital y primera persona con transición cúbica suave
src/skybox.ts         skybox cúbico centrado en la cámara
src/billboard.ts      billboards cilíndricos distribuidos con Perlin Noise y ordenamiento back-to-front
src/particles.ts      sistema de partículas estilo Shuriken con atlas 2×2, batching dinámico y billboards esféricos
src/easing.ts         interpolaciones no lineales (Cubic, Expo, Back) con Math puro
src/noise.ts          ruido Perlin 2D para distribución orgánica de arbustos
src/font.ts           font mapping sobre atlas bitmap
src/hud.ts            interfaz 2D con cámara ortográfica y árbol de escena propio
src/scene-node.ts     nodo del árbol de jerarquía (escena 3D y HUD 2D)
src/mesh.ts           buffers y VAO de cada primitiva
src/geometry.ts       generación de cubo, esfera, cilindro, quad y skybox con UVs
src/texture.ts        carga y configuración de texturas WebGL2
src/input.ts          teclado
src/constants.ts      valores de ajuste
src/textures/         texturas e imágenes del proyecto
src/vendor/ff/        FF v1.2 (solo lectura, no se modifica)
```

## Créditos y recursos

- Camuflaje neutral (`camo.png`), arbusto (`bush.png`) y atlas de fuente (`BoldPixels-white.png`): repositorio del curso CI4321 ([computer-graphics-usb / lab / 06_texture_webgl](https://github.com/jorge-codes/computer-graphics-usb/tree/main/ci4321-computer-graphics-i/lab/06_texture_webgl)).
- Fuente bitmap `BoldPixels` (convertida a glifos blancos sobre fondo transparente en el laboratorio del curso).
- Suelo de madera (`floor.png`), bloques de muro (`wall.png`) y bloques de corcho (`crate.png`) recortados del sprite sheet de *Wii Play – Tanks!* ([The Textures Resource](https://www.textures-resource.com/wii/wiiplay/)).
- Texturas propias del juego (`target.png`, `skybox.png`, `crosshair.png`) y atlas de partículas propio (`particles.png`, 2×2 con sprites de humo, chispa, brillo suave y gota en blanco sobre fondo transparente para permitir tinte dinámico por partícula en un solo batch).
# Anonimus_fase03_ci4321

# 🎵 YTMusic Playlist Downloader

Una aplicación full-stack robusta para la descarga y gestión de listas de reproducción de YouTube Music. Construida con una arquitectura orientada a eventos para procesar descargas en segundo plano, extraer metadatos de alta precisión y ofrecer retroalimentación en tiempo real a través de una interfaz de usuario atractiva e intuitiva.

## Características Principales

* **Interfaz Intuitiva y Atractiva:** Frontend desarrollado en React con un diseño limpio, indicadores de carga dinámicos y manejo fluido de estados.
* **Procesamiento en Segundo Plano (Fire-and-Forget):** Backend en Node.js que desacopla la petición HTTP del proceso de descarga pesada usando `child_process.spawn()`, evitando bloqueos del servidor y *timeouts* en el navegador.
* **Telemetría en Tiempo Real:** Integración de **Socket.io** para transmitir el progreso exacto de la consola de `yt-dlp` directamente a la interfaz del usuario.
* **Gestión Meticulosa de Metadatos:** Lógica de *fallback* personalizada (`%(artist|uploader)s`) que garantiza la limpieza de la biblioteca musical, priorizando al artista principal o recurriendo al canal como respaldo para eliminar por completo las etiquetas vacías o "NA".
* **Generación Dinámica de Portadas:** Utiliza `sharp` para procesar en memoria RAM las miniaturas de las canciones y generar un collage 2x2 instantáneo (estilo YT Music) antes de confirmar la descarga.
* **Tolerancia a Fallos y Reanudación:** Implementación de un sistema de registro (`download-archive`) que permite pausar, cancelar y reanudar descargas masivas exactamente desde el punto de interrupción, ignorando automáticamente videos eliminados o bloqueados.

## Arquitectura Técnica

El proyecto sigue un flujo de dos pasos (Verificación -> Ejecución) para maximizar la eficiencia:

1. **Frontend (React / Vite):** Captura parámetros, valida URLs y mantiene la conexión por WebSockets.
2. **Backend (Node.js / Express):** Orquesta las herramientas de bajo nivel mediante flujos de datos (streams) para no saturar la memoria RAM.
3. **Core de Extracción:** `yt-dlp` interactuando directamente con `FFmpeg` para la conversión de formatos (MP3, M4A, WAV, FLAC, OPUS) y la incrustación nativa de miniaturas WebP.

## Requisitos Previos

Para ejecutar este proyecto en tu entorno local, asegúrate de tener instalados los siguientes binarios y agregados a las variables de entorno (PATH) de tu sistema operativo:

* [Node.js](https://nodejs.org/) (v16 o superior)
* [FFmpeg](https://ffmpeg.org/download.html)
* [yt-dlp](https://github.com/yt-dlp/yt-dlp)

## 🚀 Instalación y Uso

### 1. Clonar el repositorio
```
git clone [https://github.com/tu-usuario/playlist-downloader.git](https://github.com/tu-usuario/playlist-downloader.git)
cd playlist-downloader
```

### 2. Configurar el Backend (Servidor)
```
cd server
npm install
# Iniciar el servidor en el puerto 3000
npm run start # o node src/server.js
```
### 3. Configurar el Frontend (Cliente)
En una nueva terminal:
```
cd client
npm install
# Levantar el entorno de desarrollo de Vite (usualmente en el puerto 5173)
npm run dev
```
### 4. Flujo de Uso
Pega la URL de una lista de reproducción válida (debe contener el parámetro ?list=).

Espera a que el servidor genere el collage de previsualización y cuente las pistas.

Selecciona tus preferencias (Formato, Metadatos, Registro).

Haz clic en "Preparar Descarga" y observa el progreso en tiempo real en la terminal integrada.

Los archivos procesados se guardarán automáticamente en la carpeta server/descargas.

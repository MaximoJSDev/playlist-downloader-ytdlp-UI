const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { spawn } = require('child_process');
const path = require('path'); 
const fs = require('fs');
const sharp = require('sharp');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json()); 

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', 
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  console.log(`[Socket] Cliente conectado: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`[Socket] Cliente desconectado: ${socket.id}`);
  });
});

// Variable global para controlar la cancelación del proceso actual
let procesoDescargaActivo = null;

/* =======================================================
   RUTA 1: Obtener información de la playlist (Pre-descarga)
   ======================================================= */
app.post('/api/playlist/info', (req, res) => {
  const { url } = req.body;

  if (!url) return res.status(400).json({ error: 'La URL es requerida' });

  const ytDlpArgs = [
    '--dump-single-json', 
    '--flat-playlist', 
    '--playlist-end', '650', // Límite de seguridad
    url
  ];
  
  const ytdlp = spawn('yt-dlp', ytDlpArgs);
  let outputData = '';
  let errorData = '';

  ytdlp.stdout.on('data', (chunk) => { outputData += chunk.toString(); });
  
  ytdlp.stderr.on('data', (chunk) => {
    const errorText = chunk.toString();
    errorData += errorText;
    console.error('[yt-dlp INFO]:', errorText); 
  });

  ytdlp.on('close', async (code) => {
    if (code !== 0) {
      console.error('Error obteniendo info. Código:', code);
      return res.status(500).json({ error: 'Fallo al procesar la playlist. Revisa la consola.' });
    }

    try {
      const playlist = JSON.parse(outputData);
      
      // Miniatura por defecto (la de la playlist original)
      let finalThumbnail = playlist.thumbnails ? playlist.thumbnails[playlist.thumbnails.length - 1].url : null;

      // === LÓGICA DEL COLLAGE 2x2 ===
      // Solo hacemos el collage si la playlist tiene al menos 4 canciones
      if (playlist.entries && playlist.entries.length >= 4) {
        try {
          // Extraemos las primeras 4 canciones que tengan imágenes
          const firstFour = playlist.entries
            .filter(e => e.thumbnails && e.thumbnails.length > 0)
            .slice(0, 4);

          if (firstFour.length === 4) {
            // Descargamos las 4 imágenes en paralelo directo a la memoria Buffer (usando fetch nativo de Node)
            const imageBuffers = await Promise.all(firstFour.map(async (entry) => {
              const thumbUrl = entry.thumbnails[entry.thumbnails.length - 1].url;
              const res = await fetch(thumbUrl);
              const arrayBuffer = await res.arrayBuffer();
              return Buffer.from(arrayBuffer);
            }));

            // Usamos Sharp para recortar cada imagen de 16:9 a un cuadrado perfecto (300x300px) centrado
            const processedImages = await Promise.all(imageBuffers.map(buffer =>
              sharp(buffer).resize(300, 300, { fit: 'cover' }).toBuffer()
            ));

            // Creamos un lienzo negro de 600x600 y pegamos los 4 cuadrados en las esquinas
            const collageBuffer = await sharp({
              create: { width: 600, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } }
            })
            .composite([
              { input: processedImages[0], top: 0, left: 0 },     // Arriba Izquierda
              { input: processedImages[1], top: 0, left: 300 },   // Arriba Derecha
              { input: processedImages[2], top: 300, left: 0 },   // Abajo Izquierda
              { input: processedImages[3], top: 300, left: 300 }, // Abajo Derecha
            ])
            .jpeg({ quality: 85 })
            .toBuffer();

            // Convertimos la imagen final a texto (Base64) para enviarla a React sin guardarla en disco duro
            finalThumbnail = `data:image/jpeg;base64,${collageBuffer.toString('base64')}`;
          }
        } catch (collageError) {
          console.error("No se pudo crear el collage, usando miniatura por defecto.", collageError);
        }
      }

      // Devolvemos los datos al frontend
      res.json({
        title: playlist.title,
        uploader: playlist.uploader,
        trackCount: playlist.entries ? playlist.entries.length : 0,
        thumbnail: finalThumbnail, // Enviamos el Base64 (o el link original si falló/no hay 4 canciones)
      });
      
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Error al parsear los metadatos.' });
    }
  });
});

/* =======================================================
   RUTA 2: Iniciar la descarga (Proceso en segundo plano)
   ======================================================= */
app.post('/api/playlist/download', (req, res) => {
  const { 
    url, formato, portada, artista_principal, genero, 
    registro, 'usar-registro': usar_registro 
  } = req.body;

  if (!url) return res.status(400).json({ error: 'Falta la URL de la playlist' });

  // Respuesta asíncrona inmediata para evitar Timeout en el frontend
  res.status(202).json({ message: 'Descarga iniciada' });

  const folderPath = path.join(__dirname, 'descargas');
  if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath);

  try {
    const args = [
        '-x', 
        `--audio-format=${formato || 'mp3'}`, 
        '--audio-quality=0',
        // Fallback dinámico: Usa Artista, si no existe, usa Uploader
        '-o', path.join(folderPath, '%(artist|uploader)s - %(title)s.%(ext)s'),
        '--parse-metadata', '%(artist|uploader)s:(?P<album_artist>[^,]+)',
        '--parse-metadata', '%(release_date,upload_date)s:(?P<meta_date>^[0-9]{4})',
        '--ignore-errors', 
        '--continue'       
    ];

    if (portada === 'incluir' && formato !== 'opus') {
        args.push('--embed-thumbnail'); 
    }

    if (artista_principal === 'incluir' || genero === 'incluir') {
        args.push('--embed-metadata');
    }

    if (registro === 'incluir' || usar_registro === 'incluir') {
        args.push('--download-archive', path.join(folderPath, 'registro_descargas.txt'));
    }

    args.push(url);

    procesoDescargaActivo = spawn('yt-dlp', args);

    procesoDescargaActivo.stdout.on('data', (data) => {
        const text = data.toString().trim();
        if (!text) return; 

        if (text.includes('has already been recorded in the archive')) {
            const cancion = text.split(':')[1]?.split('has already')[0]?.trim() || "Canción";
            io.emit('download-progress', { log: `⏭️ Omitida (Ya descargada): ${cancion}` });
        } else if (text.includes('[download]') || text.includes('[ExtractAudio]') || text.includes('[Metadata]')) {
            io.emit('download-progress', { log: text });
        }
    });

    procesoDescargaActivo.on('close', (code) => {
        procesoDescargaActivo = null; // Liberar memoria
        
        if (code === null) {
            io.emit('download-error', { message: '⏹️ Descarga detenida por el usuario.' });
        } else if (code === 0 || code === 1) {
            io.emit('download-complete', { message: '¡Playlist procesada con éxito!' });
        } else {
            io.emit('download-error', { message: `Hubo un error en el proceso (Código: ${code}).` });
        }
    });

  } catch (error) {
      console.error("Error crítico al iniciar la descarga:", error);
      io.emit('download-error', { message: 'Error interno del servidor.' });
  }
});

/* =======================================================
   RUTA 3: Detener el proceso de descarga actual
   ======================================================= */
app.post('/api/playlist/stop', (req, res) => {
    if (procesoDescargaActivo) {
        procesoDescargaActivo.kill();
        procesoDescargaActivo = null;
        res.json({ message: 'Proceso detenido exitosamente' });
    } else {
        res.status(400).json({ error: 'No hay ninguna descarga en curso' });
    }
});

/* =======================================================
   Ruta de verificación de estado (Healthcheck)
   ======================================================= */
app.get('/', (req, res) => {
  res.send('¡El servidor de descargas está vivo y funcionando! 🚀');
});

server.listen(PORT, () => {
  console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});
import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client'; // Importamos socket.io
import PlaylistInput from './PlaylistInput/PlaylistInput.jsx';
import RadioOption from './ToggleOption/ToggleOption.jsx';
import CustomSelect from './CustomSelect/CustomSelect.jsx';
import PlaylistCard from './PlaylistCard/PlaylistCard.jsx';
import './Main.scss';
import '../../styles/variables.scss';

const socket = io('http://localhost:3000');

function Form() {
  const [playlistData, setPlaylistData] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    socket.on('download-progress', (data) => {
      setLogs((prevLogs) => [...prevLogs.slice(-9), data.log]);
    });

    socket.on('download-complete', (data) => {
      setLogs((prev) => [...prev, `✅ ${data.message}`]);
      setIsDownloading(false);
    });

    socket.on('download-error', (data) => {
      setLogs((prev) => [...prev, `❌ ${data.message}`]);
      setIsDownloading(false);
    });

    socket.on('disconnect', () => {
      setIsDownloading((currentlyDownloading) => {
        if (currentlyDownloading) {
          setLogs((prev) => [...prev, "❌ Se perdió la conexión con el servidor de forma inesperada."]);
        }
        return false; 
      });
    });

    return () => {
      socket.off('download-progress');
      socket.off('download-complete');
      socket.off('download-error');
      socket.off('disconnect'); 
    };
  }, []);



  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!playlistData?.url) {
      alert("Por favor verifica una playlist primero.");
      return;
    }

    const formulario = new FormData(e.target);
    const datos = Object.fromEntries(formulario.entries());
    
    datos.url = playlistData.url;

    try {
      setIsDownloading(true);
      setLogs(["Iniciando proceso en el servidor..."]);

      const response = await fetch('http://localhost:3000/api/playlist/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
      });

      if (!response.ok) throw new Error("Error al iniciar la descarga");
      
      // La respuesta llega inmediatamente gracias al status 202
      console.log("Servidor liberado, esperando WebSockets...");

    } catch (error) {
      console.error(error);
      setIsDownloading(false);
      setLogs((prev) => [...prev, "❌ Error de conexión con el servidor"]);
    }
  };
  const handleStop = async () => {
    try {
      await fetch('http://localhost:3000/api/playlist/stop', { method: 'POST' });
    } catch (error) {
      console.error("Error al intentar detener la descarga:", error);
    }
  };

  return (
    <main>

      <PlaylistInput onPlaylistLoaded={setPlaylistData} />
      <PlaylistCard {...playlistData} />

      <form onSubmit={handleSubmit} className="download-form">
        <fieldset className="download-form__fieldset">
          <legend className="download-form__title">Preferencias de Descarga</legend>

          <div className="download-form__control">
            <label className="download-form__label">Formato de audio</label>
            <CustomSelect 
              name="formato" 
              options={[
                { value: 'mp3', label: 'MP3' },
                { value: 'm4a', label: 'M4A' },
                { value: 'flac', label: 'FLAC' },
                { value: 'opus', label: 'OPUS' },
                { value: 'wav', label: 'WAV' }
              ]} 
            />
          </div>

          <div className="download-form__grid">
            <RadioOption label="Portada del álbum" name="portada" />
            <RadioOption label="Artista principal" name="artista_principal" />
            <RadioOption label="Artistas invitados" name="artistas_invitados" />
            <RadioOption label="Nombre del álbum" name="nombre_album" />
            <RadioOption label="Año de lanzamiento" name="ano_lanzamiento" />
            <RadioOption label="Género musical" name="genero" />
            <RadioOption label="Guardar un Registro de descargas" name="registro" />
            <RadioOption label="Usar Registro de descargas" name="usar-registro" />
          </div>
          
          <div className="download-form__advertencias">
            <ul>
              <li className='advertencias__text'>Limite de canciones por dia: 400</li>
              <li className='advertencias__text'>Tokens disponibles: <span style={{ color: 'var(--accent)' }}>300</span></li>
            </ul>
          </div>
        </fieldset>

      {logs.length > 0 && (
        <div className="terminal-logs" style={{
          marginTop: '2rem', backgroundColor: '#000', color: '#0f0', padding: '1rem', borderRadius: '8px', fontFamily: 'monospace', fontSize: '0.85rem'
        }}>
          {logs.map((log, index) => (
            <div key={index}>{log}</div>
          ))}
        </div>
      )}

        <div className='button__container'>
          <button 
            type="submit" 
            className="button"
            disabled={isDownloading || !playlistData}
            style={{ flex: 1 }}
          >
            {isDownloading ? 'Descargando...' : 'Preparar Descarga'}
          </button>

          {isDownloading && (
            <button 
              type="button" 
              className="button button--stop" 
              onClick={handleStop}
            >
              Detener
            </button>
          )}
        </div>
      </form>

    </main> 
);
}

export default Form;
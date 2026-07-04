import React from 'react'
import './PlaylistCard.scss'

function PlaylistCard({thumbnail, title, trackCount, uploader}) {
  return (
    <>
      <article className='playlist'>
          <img className='playlist__cover' src={thumbnail || '/cover.jpg'} width="180" height="180" alt="Cover de album" />
          <img className='playlist__cover playlist__cover--difuminado' src={thumbnail || '/cover.jpg'} width="200" height="200" alt="Cover de album" />
          <div className="playlist__content">
            <span className='playlist__title'>{title || 'Ingresa el enlace de tu Playlist'}</span>
            <span>Playlist • 2026</span>
            <span>{trackCount || 'No. Total de '} canciones</span>
            <span>{uploader || 'MaximoJSDev'}</span>
          </div>
      </article>
      <img className='playlist__cover playlist__cover--difuminado playlist__cover--design' src={thumbnail || '/cover.jpg'} width="180" height="180" alt="Cover de album" />
    </>
  )
}

export default PlaylistCard
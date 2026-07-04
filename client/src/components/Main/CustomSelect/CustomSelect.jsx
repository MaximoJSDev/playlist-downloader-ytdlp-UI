import React, { useState, useRef, useEffect } from 'react';
import './CustomSelect.scss';

function CustomSelect({ name, options }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState(options[0]); // Selecciona el primero por defecto
  const selectRef = useRef(null);

  // Cierra el menú si haces clic fuera de él
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (selectRef.current && !selectRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (option) => {
    setSelected(option);
    setIsOpen(false);
  };

  return (
    <div className="custom-select" ref={selectRef}>
      {/* Input oculto para que el formulario principal pueda leer el valor con el "name" original */}
      <input type="hidden" name={name} value={selected.value} />

      {/* Lo que el usuario ve como el select */}
      <div 
        className={`custom-select__header ${isOpen ? 'custom-select__header--open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{selected.label}</span>
        {/* Flechita SVG */}
        <svg className="custom-select__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </div>

      {/* La lista de opciones (se muestra solo si isOpen es true) */}
      {isOpen && (
        <ul className="custom-select__list">
          {options.map((option) => (
            <li 
              key={option.value}
              className={`custom-select__option ${selected.value === option.value ? 'custom-select__option--selected' : ''}`}
              onClick={() => handleSelect(option)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default CustomSelect;
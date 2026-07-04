import React from 'react'
import './ToggleOption.scss';

function RadioOption({label, name, text1='',text2=''}) {
  return (
    <fieldset className="toggle">
      <legend className="toggle__title">{label}</legend>
      <div className="toggle__options">
        <label className="toggle__label">
          <input className="toggle__input" type="radio" name={name} value="incluir" defaultChecked />
          <span className="toggle__text">{text1 || 'Incluir'}</span>
        </label>
        <label className="toggle__label">
          <input className="toggle__input" type="radio" name={name} value="omitir" />
          <span className="toggle__text">{text2 || 'Omitir'}</span>
        </label>
      </div>
    </fieldset>
  )
}

export default RadioOption
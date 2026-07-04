import { useState } from 'react'
import Header from './components/Header/Header'
import Form from './components/Main/Main'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <Header/>
      <Form />
    </>
  )
}

export default App

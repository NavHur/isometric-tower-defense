import { createRoot } from 'react-dom/client'
import { PieceStudios } from './PieceStudios'

const root = document.querySelector('#root')
if (!root) throw new Error('index.html has no #root element')
createRoot(root).render(<PieceStudios />)

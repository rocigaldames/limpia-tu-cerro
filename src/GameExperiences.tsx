import { useRef, useState, type ReactNode } from 'react'

export type GameId = 'match' | 'puzzle' | 'recycle' | 'trivia'

type GameProps = {
  game: GameId
  onBack: () => void
  onWin: () => void
}

const foxPhoto =
  'https://images.unsplash.com/photo-1749486216290-c96118c70b05?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-4.1.0&q=80&w=1080'

function GameFrame({
  title,
  subtitle,
  children,
  onBack,
}: {
  title: string
  subtitle: string
  children: ReactNode
  onBack: () => void
}) {
  return (
    <section className="game-experience" aria-live="polite">
      <button className="game-back" onClick={onBack} type="button">←</button>
      <span className="panel-eyebrow">Minijuego</span>
      <strong>{title}</strong>
      <p>{subtitle}</p>
      {children}
    </section>
  )
}

const matchShapes = ['bottle', 'can', 'leaf', 'bin'] as const
type MatchShape = (typeof matchShapes)[number]
const BOARD_SIZE = 5
const INITIAL_MOVES = 25
const scoreGoal = 1000

function randomShape(): MatchShape {
  return matchShapes[Math.floor(Math.random() * matchShapes.length)]
}

function findMatchedIndices(items: (MatchShape | null)[]): Set<number> {
  const matched = new Set<number>()

  // Horizontales
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    let col = 0
    while (col < BOARD_SIZE) {
      const idx = row * BOARD_SIZE + col
      const current = items[idx]
      if (!current) {
        col += 1
        continue
      }
      let end = col + 1
      while (end < BOARD_SIZE && items[row * BOARD_SIZE + end] === current) {
        end += 1
      }
      if (end - col >= 3) {
        for (let k = col; k < end; k += 1) {
          matched.add(row * BOARD_SIZE + k)
        }
      }
      col = end
    }
  }

  // Verticales
  for (let col = 0; col < BOARD_SIZE; col += 1) {
    let row = 0
    while (row < BOARD_SIZE) {
      const idx = row * BOARD_SIZE + col
      const current = items[idx]
      if (!current) {
        row += 1
        continue
      }
      let end = row + 1
      while (end < BOARD_SIZE && items[end * BOARD_SIZE + col] === current) {
        end += 1
      }
      if (end - row >= 3) {
        for (let k = row; k < end; k += 1) {
          matched.add(k * BOARD_SIZE + col)
        }
      }
      row = end
    }
  }

  return matched
}

function hasAnyValidMove(items: MatchShape[]): boolean {
  for (let i = 0; i < items.length; i += 1) {
    const row = Math.floor(i / BOARD_SIZE)
    const col = i % BOARD_SIZE
    const neighbors: number[] = []
    if (col < BOARD_SIZE - 1) neighbors.push(i + 1)
    if (row < BOARD_SIZE - 1) neighbors.push(i + BOARD_SIZE)

    for (const neighbor of neighbors) {
      if (items[i] === items[neighbor]) continue
      const copy = [...items]
      ;[copy[i], copy[neighbor]] = [copy[neighbor], copy[i]]
      if (findMatchedIndices(copy).size > 0) return true
    }
  }
  return false
}

function createCleanBoard(): MatchShape[] {
  let board: MatchShape[] = []
  let attempts = 0

  do {
    board = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, () => randomShape())
    // Eliminar coincidencias iniciales antes de empezar
    let matches = findMatchedIndices(board)
    while (matches.size > 0) {
      matches.forEach((idx) => {
        board[idx] = randomShape()
      })
      matches = findMatchedIndices(board)
    }
    attempts += 1
  } while (!hasAnyValidMove(board) && attempts < 30)

  return board
}

function resolveBoardMatches(initialBoard: MatchShape[]) {
  const board: (MatchShape | null)[] = [...initialBoard]
  let totalPoints = 0
  let cascades = 0

  while (true) {
    const matched = findMatchedIndices(board)
    if (matched.size === 0) break

    cascades += 1
    // 100 pts por trío base + extra por piezas adicionales o cascadas
    const extraTiles = Math.max(0, matched.size - 3)
    totalPoints += (100 + extraTiles * 30) * cascades

    matched.forEach((idx) => {
      board[idx] = null
    })

    // Gravedad por columna
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const columnItems: MatchShape[] = []
      for (let row = BOARD_SIZE - 1; row >= 0; row -= 1) {
        const val = board[row * BOARD_SIZE + col]
        if (val !== null) columnItems.push(val)
      }
      for (let row = BOARD_SIZE - 1; row >= 0; row -= 1) {
        const nextItem = columnItems[BOARD_SIZE - 1 - row]
        board[row * BOARD_SIZE + col] = nextItem ?? randomShape()
      }
    }
  }

  let finalBoard = board as MatchShape[]
  let reshuffled = false
  if (!hasAnyValidMove(finalBoard)) {
    finalBoard = createCleanBoard()
    reshuffled = true
  }

  return { finalBoard, totalPoints, cascades, reshuffled }
}

function MatchGame({ onBack, onWin }: Omit<GameProps, 'game'>) {
  const [board, setBoard] = useState<MatchShape[]>(() => createCleanBoard())
  const [selected, setSelected] = useState<number | null>(null)
  const [message, setMessage] = useState('Toca dos piezas vecinas o desliza para juntar 3 iguales.')
  const [won, setWon] = useState(false)
  const [moves, setMoves] = useState(INITIAL_MOVES)
  const [score, setScore] = useState(0)
  const [animating, setAnimating] = useState(false)
  const dragStartRef = useRef<{ index: number; x: number; y: number } | null>(null)

  const isAdjacent = (a: number, b: number) => {
    const rowA = Math.floor(a / BOARD_SIZE)
    const colA = a % BOARD_SIZE
    const rowB = Math.floor(b / BOARD_SIZE)
    const colB = b % BOARD_SIZE
    return Math.abs(rowA - rowB) + Math.abs(colA - colB) === 1
  }

  const resetGame = () => {
    setBoard(createCleanBoard())
    setSelected(null)
    setMoves(INITIAL_MOVES)
    setScore(0)
    setWon(false)
    setAnimating(false)
    setMessage('Toca dos piezas vecinas o desliza para juntar 3 iguales.')
  }

  const attemptSwap = (fromIndex: number, toIndex: number) => {
    if (won || moves <= 0 || animating || !isAdjacent(fromIndex, toIndex)) return

    const swapped = [...board]
    ;[swapped[fromIndex], swapped[toIndex]] = [swapped[toIndex], swapped[fromIndex]]

    const initialMatches = findMatchedIndices(swapped)
    if (initialMatches.size === 0) {
      // Muestra el intercambio brevemente y vuelve atrás sin gastar movimiento
      setAnimating(true)
      setBoard(swapped)
      setSelected(null)
      setMessage('Ese intercambio no junta 3 iguales. ¡Intenta con otra pieza!')
      window.setTimeout(() => {
        setBoard(board)
        setAnimating(false)
      }, 240)
      return
    }

    const { finalBoard, totalPoints, cascades, reshuffled } = resolveBoardMatches(swapped)
    const nextMoves = moves - 1
    const nextScore = score + totalPoints

    setBoard(finalBoard)
    setSelected(null)
    setMoves(nextMoves)
    setScore(nextScore)

    if (nextScore >= scoreGoal) {
      setWon(true)
      setMessage(`¡Meta alcanzada con ${nextScore.toLocaleString('es-CL')} puntos!`)
      onWin()
    } else if (nextMoves === 0) {
      setMessage('¡Se acabaron los movimientos! Pulsa reintentar para jugar de nuevo.')
    } else if (cascades > 1) {
      setMessage(`¡Combo x${cascades}! +${totalPoints} puntos${reshuffled ? ' · Tablero reordenado' : ''}`)
    } else {
      setMessage(`¡+${totalPoints} puntos!${reshuffled ? ' Sin jugadas, tablero reordenado.' : ' Sigue combinando.'}`)
    }
  }

  const handleTileClick = (index: number) => {
    if (won || moves <= 0 || animating) return
    if (selected === null) {
      setSelected(index)
      return
    }
    if (selected === index) {
      setSelected(null)
      return
    }
    if (isAdjacent(selected, index)) {
      attemptSwap(selected, index)
    } else {
      setSelected(index)
    }
  }

  const moveByDirection = (direction: 'up' | 'down' | 'left' | 'right', from = selected) => {
    if (from === null || won || moves <= 0 || animating) return
    const row = Math.floor(from / BOARD_SIZE)
    const col = from % BOARD_SIZE
    if (
      (direction === 'up' && row === 0) ||
      (direction === 'down' && row === BOARD_SIZE - 1) ||
      (direction === 'left' && col === 0) ||
      (direction === 'right' && col === BOARD_SIZE - 1)
    ) {
      setMessage('No puedes mover esa pieza fuera del tablero.')
      return
    }
    const offset =
      direction === 'up' ? -BOARD_SIZE : direction === 'down' ? BOARD_SIZE : direction === 'left' ? -1 : 1
    attemptSwap(from, from + offset)
  }

  const handlePointerDown = (index: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (won || moves <= 0 || animating) return
    dragStartRef.current = { index, x: e.clientX, y: e.clientY }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStartRef.current
    dragStartRef.current = null
    if (!start) return

    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    const threshold = 22

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) {
      return // Fue un toque normal, lo maneja onClick
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      moveByDirection(dx > 0 ? 'right' : 'left', start.index)
    } else {
      moveByDirection(dy > 0 ? 'down' : 'up', start.index)
    }
  }

  const outOfMoves = !won && moves === 0

  return (
    <GameFrame
      onBack={onBack}
      subtitle={`Toca o desliza residuos vecinos para llegar a ${scoreGoal.toLocaleString('es-CL')} puntos.`}
      title="Queule crash"
    >
      <div className="match-header">
        <span><small>Movimientos</small><strong>{moves}</strong></span>
        <span><small>Puntaje</small><strong>{score.toLocaleString('es-CL')}</strong></span>
        <span><small>Meta</small><strong>{scoreGoal.toLocaleString('es-CL')}</strong></span>
      </div>
      <div className="score-progress">
        <span>
          {Array.from({ length: 10 }, (_, index) => (
            <i className={index < Math.min(10, Math.floor(score / 100)) ? 'filled' : ''} key={index} />
          ))}
        </span>
        <b>{Math.min(100, Math.round((score / scoreGoal) * 100))}%</b>
      </div>
      <div className="match-board" style={{ touchAction: 'none' }}>
        {board.map((item, index) => (
          <button
            aria-label={`Objeto ${item}`}
            className={`match-${item} ${selected === index ? 'selected' : ''}`}
            key={`${index}-${item}`}
            onClick={() => handleTileClick(index)}
            onPointerDown={(e) => handlePointerDown(index, e)}
            onPointerUp={handlePointerUp}
            type="button"
          >
            <i />
          </button>
        ))}
      </div>
      <div className="direction-pad">
        <button aria-label="Mover arriba" disabled={selected === null || outOfMoves || won} onClick={() => moveByDirection('up')} type="button">↑</button>
        <button aria-label="Mover izquierda" disabled={selected === null || outOfMoves || won} onClick={() => moveByDirection('left')} type="button">←</button>
        <button aria-label="Mover abajo" disabled={selected === null || outOfMoves || won} onClick={() => moveByDirection('down')} type="button">↓</button>
        <button aria-label="Mover derecha" disabled={selected === null || outOfMoves || won} onClick={() => moveByDirection('right')} type="button">→</button>
      </div>
      <p className={won ? 'game-message success' : 'game-message'}>{message}</p>
      {outOfMoves && (
        <button className="retry-game-btn" onClick={resetGame} type="button">
          Volver a intentar
        </button>
      )}
    </GameFrame>
  )
}

const animalPhotos = [
  { id: 'culpeo', name: 'Zorro culpeo', image: foxPhoto, credit: 'Diego Marín' },
  { id: 'guanaco', name: 'Guanaco patagónico', image: 'https://images.unsplash.com/photo-1782333052810-6e9b58102975?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-4.1.0&q=80&w=1080', credit: 'Rafael Peier' },
  { id: 'pudu', name: 'Ciervo del bosque', image: 'https://images.unsplash.com/photo-1544028895-15df7c485276?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-4.1.0&q=80&w=1080', credit: 'Mariana Proença' },
]

function PuzzleGame({ onBack, onWin }: Omit<GameProps, 'game'>) {
  const [animal, setAnimal] = useState<(typeof animalPhotos)[number] | null>(null)
  const [pieces, setPieces] = useState([1, 0, 2, 3, 4, 5, 7, 6, 8, 9, 11, 10])
  const [selected, setSelected] = useState<number | null>(null)
  const [won, setWon] = useState(false)

  const selectPiece = (index: number) => {
    if (won) return
    if (selected === null) {
      setSelected(index)
      return
    }
    const next = [...pieces]
    ;[next[selected], next[index]] = [next[index], next[selected]]
    setPieces(next)
    setSelected(null)
    if (next.every((piece, position) => piece === position)) {
      setWon(true)
      onWin()
    }
  }

  if (!animal) {
    return (
      <GameFrame onBack={onBack} subtitle="Elige una especie para armar su rompecabezas de 12 piezas." title="Fauna nativa">
        <div className="animal-gallery">
          {animalPhotos.map((option) => (
            <button key={option.id} onClick={() => setAnimal(option)} type="button">
              <img alt={option.name} src={option.image} />
              <span><strong>{option.name}</strong><small>12 piezas</small></span>
            </button>
          ))}
        </div>
      </GameFrame>
    )
  }

  return (
    <GameFrame onBack={onBack} subtitle="Intercambia dos piezas hasta reconstruir la imagen." title={animal.name}>
      <button className="change-animal" onClick={() => { setAnimal(null); setPieces([1, 0, 2, 3, 4, 5, 7, 6, 8, 9, 11, 10]); setSelected(null); setWon(false) }} type="button">Cambiar animal</button>
      <div className={`puzzle-board ${won ? 'complete' : ''}`}>
        {pieces.map((piece, index) => (
          <button
            aria-label={`Pieza ${piece + 1}`}
            className={`puzzle-piece piece-${piece} ${selected === index ? 'selected' : ''}`}
            key={`${index}-${piece}`}
            onClick={() => selectPiece(index)}
            style={{ backgroundImage: `url("${animal.image}")` }}
            type="button"
          />
        ))}
      </div>
      <div className="photo-credit">{animal.name} · Foto de {animal.credit} en Unsplash</div>
      <p className={won ? 'game-message success' : 'game-message'}>{won ? '¡Rompecabezas completado!' : selected === null ? 'Elige la primera pieza.' : 'Ahora elige dónde intercambiarla.'}</p>
    </GameFrame>
  )
}

const recycleObjects = [
  { name: 'Botella plástica', material: 'plastic', explanation: 'El plástico debe ir al contenedor amarillo.' },
  { name: 'Frasco de vidrio', material: 'glass', explanation: 'El vidrio limpio se deposita en el contenedor verde.' },
  { name: 'Lata de bebida', material: 'metal', explanation: 'Las latas van al contenedor amarillo junto a envases.' },
  { name: 'Periódico', material: 'paper', explanation: 'El papel seco corresponde al contenedor azul.' },
  { name: 'Caja de cartón', material: 'paper', explanation: 'Aplana el cartón y llévalo al contenedor azul.' },
]

function RecycleGame({ onBack, onWin }: Omit<GameProps, 'game'>) {
  const [index, setIndex] = useState(0)
  const [message, setMessage] = useState('Selecciona el contenedor correcto.')
  const [won, setWon] = useState(false)
  const current = recycleObjects[index]

  const choose = (material: string) => {
    if (won) return
    if (material !== current.material) {
      setMessage(current.explanation)
      return
    }
    if (index === recycleObjects.length - 1) {
      setWon(true)
      setMessage('¡Los 5 residuos quedaron bien clasificados!')
      onWin()
    } else {
      setIndex((value) => value + 1)
      setMessage('¡Correcto! Continúa con el siguiente.')
    }
  }

  return (
    <GameFrame onBack={onBack} subtitle="Lleva cinco residuos a su contenedor correcto." title="Recicla correctamente">
      <div className="sort-object">
        <span className={`sort-icon sort-${current.material}`}><i /></span>
        <strong>{current.name}</strong>
        <small>{index + 1}/5</small>
      </div>
      <div className="bin-grid">
        <button className="bin yellow" onClick={() => choose('plastic')} type="button"><span>Envases</span><small>Plástico</small></button>
        <button className="bin green" onClick={() => choose('glass')} type="button"><span>Vidrio</span><small>Botellas</small></button>
        <button className="bin blue" onClick={() => choose('paper')} type="button"><span>Papel</span><small>Cartón</small></button>
        <button className="bin gray" onClick={() => choose('metal')} type="button"><span>Metales</span><small>Latas</small></button>
      </div>
      <p className={won ? 'game-message success' : 'game-message'}>{message}</p>
    </GameFrame>
  )
}

const questions = [
  { question: '¿Qué aves son típicas de la costa de Valparaíso?', options: ['Cóndor, ñandú y flamenco', 'Gaviota, pelícano, yeco y pingüino de Humboldt', 'Carpintero negro, tiuque y loro tricahue', 'Cisne, garza y águila real'], correct: 1 },
  { question: '¿Por qué se le dice “Plan” al centro de Valparaíso?', options: ['Porque sus calles forman un plano perfecto', 'Por el antiguo Plan de Navegación del puerto', 'Por el plan de reconstrucción posterior al terremoto de 1960', 'Porque fue diseñado por urbanistas franceses'], correct: 2 },
  { question: '¿Con qué fuente de agua se abastece Valparaíso?', options: ['Río Aconcagua', 'Río Maipo', 'Lago Peñuelas únicamente', 'Río Mapocho'], correct: 0 },
  { question: '¿Cuál es el ascensor funcional más antiguo?', options: ['Ascensor Artillería, inaugurado en 1920', 'Ascensor Polanco, inaugurado en 1850', 'Ascensor Barón, inaugurado en 1940', 'Ascensor Concepción, inaugurado en 1883'], correct: 3 },
  { question: 'Tengo cuatro patas, vivo en el bosque y soy el más pequeño de los ciervos en extinción. ¿Quién soy?', options: ['Pudú', 'Huemul', 'Zorro culpeo', 'Guanaco'], correct: 1 },
]

function TriviaGame({ onBack, onWin }: Omit<GameProps, 'game'>) {
  const [question, setQuestion] = useState(0)
  const [message, setMessage] = useState('Elige una respuesta.')
  const [won, setWon] = useState(false)

  const answer = (option: number) => {
    if (option !== questions[question].correct) {
      setMessage('Esa no es la respuesta. Revisa las opciones e intenta otra vez.')
      return
    }
    if (question === questions.length - 1) {
      setWon(true)
      setMessage('¡Todas las respuestas son correctas!')
      onWin()
    } else {
      setQuestion((value) => value + 1)
      setMessage('¡Correcto! Vamos con la siguiente.')
    }
  }

  return (
    <GameFrame onBack={onBack} subtitle={`Pregunta ${question + 1} de ${questions.length}`} title="Trivia verde">
      <div className="quiz-progress"><span><i className={`quiz-step-${question + 1}`} /></span><b>{question + 1}/{questions.length}</b></div>
      <div className="quiz-card">
        <strong>{questions[question].question}</strong>
        <div>
          {questions[question].options.map((option, index) => <button disabled={won} key={option} onClick={() => answer(index)} type="button"><span>{String.fromCharCode(65 + index)}</span>{option}</button>)}
        </div>
      </div>
      <p className={won ? 'game-message success' : 'game-message'}>{message}</p>
    </GameFrame>
  )
}

export default function GameExperience({ game, onBack, onWin }: GameProps) {
  if (game === 'match') return <MatchGame onBack={onBack} onWin={onWin} />
  if (game === 'puzzle') return <PuzzleGame onBack={onBack} onWin={onWin} />
  if (game === 'recycle') return <RecycleGame onBack={onBack} onWin={onWin} />
  return <TriviaGame onBack={onBack} onWin={onWin} />
}
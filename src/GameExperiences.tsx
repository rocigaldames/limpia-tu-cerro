import { useEffect, useRef, useState, type ReactNode } from 'react'
import { defaultTriviaQuestions, type NewsArticle } from './newsData'
import { playSfx } from './soundEffects'

export type GameId = 'match' | 'puzzle' | 'recycle' | 'trivia'

type GameProps = {
  game: GameId
  onBack: () => void
  onWin: () => void
}

const foxPhoto =
  'https://images.unsplash.com/photo-1749486216290-c96118c70b05?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-4.1.0&q=80&w=600'

function GameFrame({
  title,
  subtitle,
  eyebrow = 'Minijuego',
  children,
  onBack,
}: {
  title: string
  subtitle: string
  eyebrow?: string
  children: ReactNode
  onBack: () => void
}) {
  return (
    <section className="game-experience" aria-live="polite">
      <button
        className="game-back"
        onClick={() => {
          playSfx('tap')
          onBack()
        }}
        type="button"
      >
        ←
      </button>
      <span className="panel-eyebrow">{eyebrow}</span>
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

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

type FloatingPopup = {
  id: number
  index: number
  text: string
  isCombo: boolean
}

function MatchGame({ onBack, onWin }: Omit<GameProps, 'game'>) {
  const [board, setBoard] = useState<MatchShape[]>(() => createCleanBoard())
  const [selected, setSelected] = useState<number | null>(null)
  const [message, setMessage] = useState('Desliza o toca dos residuos vecinos para juntar 3 iguales.')
  const [won, setWon] = useState(false)
  const [moves, setMoves] = useState(INITIAL_MOVES)
  const [score, setScore] = useState(0)
  const [animating, setAnimating] = useState(false)

  const [matchedIndices, setMatchedIndices] = useState<number[]>([])
  const [droppingIndices, setDroppingIndices] = useState<number[]>([])
  const [swappingPair, setSwappingPair] = useState<[number, number] | null>(null)
  const [invalidPair, setInvalidPair] = useState<[number, number] | null>(null)
  const [floatingPopups, setFloatingPopups] = useState<FloatingPopup[]>([])
  const [dragOffset, setDragOffset] = useState<{ index: number; dx: number; dy: number } | null>(null)

  const dragStartRef = useRef<{ index: number; x: number; y: number; pointerId: number } | null>(null)
  const runIdRef = useRef(0)

  useEffect(() => {
    return () => {
      runIdRef.current += 1
    }
  }, [])

  const isAdjacent = (a: number, b: number) => {
    const rowA = Math.floor(a / BOARD_SIZE)
    const colA = a % BOARD_SIZE
    const rowB = Math.floor(b / BOARD_SIZE)
    const colB = b % BOARD_SIZE
    return Math.abs(rowA - rowB) + Math.abs(colA - colB) === 1
  }

  const spawnPopup = (index: number, text: string, isCombo: boolean) => {
    const id = Date.now() + Math.random()
    setFloatingPopups((prev) => [...prev, { id, index, text, isCombo }])
    window.setTimeout(() => {
      setFloatingPopups((prev) => prev.filter((item) => item.id !== id))
    }, 850)
  }

  const resetGame = () => {
    playSfx('tap')
    runIdRef.current += 1
    setBoard(createCleanBoard())
    setSelected(null)
    setMoves(INITIAL_MOVES)
    setScore(0)
    setWon(false)
    setAnimating(false)
    setMatchedIndices([])
    setDroppingIndices([])
    setSwappingPair(null)
    setInvalidPair(null)
    setFloatingPopups([])
    setDragOffset(null)
    setMessage('Desliza o toca dos residuos vecinos para juntar 3 iguales.')
  }

  const runCascadeSequence = async (
    startBoard: MatchShape[],
    startingScore: number,
    remainingMoves: number,
    runId: number,
  ) => {
    let currentBoard = [...startBoard]
    let accumulatedScore = startingScore
    let cascadeStep = 0

    while (true) {
      const matches = findMatchedIndices(currentBoard)
      if (matches.size === 0) break

      cascadeStep += 1
      playSfx('match', cascadeStep)

      const matchList = Array.from(matches)
      const extraTiles = Math.max(0, matchList.length - 3)
      const pts = (100 + extraTiles * 30) * cascadeStep
      accumulatedScore += pts

      const anchorIndex = matchList[Math.floor(matchList.length / 2)]
      setMatchedIndices(matchList)
      setScore(accumulatedScore)
      spawnPopup(
        anchorIndex,
        cascadeStep > 1 ? `+${pts} ¡Combo x${cascadeStep}!` : `+${pts}`,
        cascadeStep > 1,
      )

      await wait(290)
      if (runIdRef.current !== runId) return

      const nextBoard: MatchShape[] = [...currentBoard]
      const newDropping: number[] = []

      for (let col = 0; col < BOARD_SIZE; col += 1) {
        const surviving: { shape: MatchShape; fromRow: number }[] = []
        for (let row = BOARD_SIZE - 1; row >= 0; row -= 1) {
          const idx = row * BOARD_SIZE + col
          if (!matches.has(idx)) {
            surviving.push({ shape: currentBoard[idx], fromRow: row })
          }
        }

        for (let row = BOARD_SIZE - 1; row >= 0; row -= 1) {
          const targetIdx = row * BOARD_SIZE + col
          const item = surviving[BOARD_SIZE - 1 - row]
          if (item) {
            nextBoard[targetIdx] = item.shape
            if (item.fromRow !== row) newDropping.push(targetIdx)
          } else {
            nextBoard[targetIdx] = randomShape()
            newDropping.push(targetIdx)
          }
        }
      }

      setMatchedIndices([])
      setBoard(nextBoard)
      setDroppingIndices(newDropping)

      await wait(290)
      if (runIdRef.current !== runId) return

      setDroppingIndices([])
      currentBoard = nextBoard
    }

    if (!hasAnyValidMove(currentBoard)) {
      const reshuffledBoard = createCleanBoard()
      setBoard(reshuffledBoard)
      setDroppingIndices(Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => i))
      await wait(280)
      if (runIdRef.current !== runId) return
      setDroppingIndices([])
    }

    if (accumulatedScore >= scoreGoal) {
      setWon(true)
      setMessage(`¡Meta alcanzada con ${accumulatedScore.toLocaleString('es-CL')} puntos!`)
      playSfx('win')
      onWin()
    } else if (remainingMoves === 0) {
      playSfx('invalid')
      setMessage('¡Se acabaron los movimientos! Pulsa reintentar para jugar de nuevo.')
    } else if (cascadeStep > 1) {
      setMessage(`¡Increíble combo x${cascadeStep}! Sigue combinando.`)
    } else {
      setMessage('¡Bien! Busca la siguiente combinación.')
    }

    setAnimating(false)
  }

  const attemptSwap = async (fromIndex: number, toIndex: number) => {
    if (won || moves <= 0 || animating || !isAdjacent(fromIndex, toIndex)) return

    const currentRunId = ++runIdRef.current
    setAnimating(true)
    setSelected(null)
    setDragOffset(null)

    const swapped = [...board]
    ;[swapped[fromIndex], swapped[toIndex]] = [swapped[toIndex], swapped[fromIndex]]

    const firstMatches = findMatchedIndices(swapped)

    if (firstMatches.size === 0) {
      playSfx('invalid')
      setBoard(swapped)
      setInvalidPair([fromIndex, toIndex])
      setMessage('Ese intercambio no junta 3 iguales. ¡Prueba otra pieza!')
      await wait(330)
      if (runIdRef.current !== currentRunId) return
      setBoard(board)
      setInvalidPair(null)
      setAnimating(false)
      return
    }

    playSfx('swap')
    const nextMoves = moves - 1
    setMoves(nextMoves)
    setBoard(swapped)
    setSwappingPair([fromIndex, toIndex])

    await wait(160)
    if (runIdRef.current !== currentRunId) return
    setSwappingPair(null)

    await runCascadeSequence(swapped, score, nextMoves, currentRunId)
  }

  const handleTileClick = (index: number) => {
    if (won || moves <= 0 || animating) return
    if (selected === null) {
      playSfx('tap')
      setSelected(index)
      return
    }
    if (selected === index) {
      playSfx('tap')
      setSelected(null)
      return
    }
    if (isAdjacent(selected, index)) {
      attemptSwap(selected, index)
    } else {
      playSfx('tap')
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
      playSfx('invalid')
      setMessage('No puedes mover esa pieza fuera del tablero.')
      return
    }
    const offset =
      direction === 'up' ? -BOARD_SIZE : direction === 'down' ? BOARD_SIZE : direction === 'left' ? -1 : 1
    attemptSwap(from, from + offset)
  }

  const handlePointerDown = (index: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (won || moves <= 0 || animating) return
    dragStartRef.current = { index, x: e.clientX, y: e.clientY, pointerId: e.pointerId }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStartRef.current
    if (!start || start.pointerId !== e.pointerId || won || moves <= 0 || animating) return

    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    const triggerThreshold = 24

    if (Math.abs(dx) > Math.abs(dy)) {
      const clampedX = Math.max(-16, Math.min(16, dx * 0.65))
      setDragOffset({ index: start.index, dx: clampedX, dy: 0 })
      if (Math.abs(dx) >= triggerThreshold) {
        dragStartRef.current = null
        setDragOffset(null)
        moveByDirection(dx > 0 ? 'right' : 'left', start.index)
      }
    } else {
      const clampedY = Math.max(-16, Math.min(16, dy * 0.65))
      setDragOffset({ index: start.index, dx: 0, dy: clampedY })
      if (Math.abs(dy) >= triggerThreshold) {
        dragStartRef.current = null
        setDragOffset(null)
        moveByDirection(dy > 0 ? 'down' : 'up', start.index)
      }
    }
  }

  const handlePointerEnd = () => {
    dragStartRef.current = null
    setDragOffset(null)
  }

  const outOfMoves = !won && moves === 0

  return (
    <GameFrame
      onBack={onBack}
      subtitle={`Desliza o toca residuos vecinos para llegar a ${scoreGoal.toLocaleString('es-CL')} puntos.`}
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
      <div className={`match-board ${won ? 'board-won' : ''}`} style={{ touchAction: 'none' }}>
        {board.map((item, index) => {
          const isMatched = matchedIndices.includes(index)
          const isDropping = droppingIndices.includes(index)
          const isSwapping = swappingPair?.includes(index) ?? false
          const isInvalid = invalidPair?.includes(index) ?? false
          const isDragging = dragOffset?.index === index

          const classes = [
            `match-${item}`,
            selected === index ? 'selected' : '',
            isMatched ? 'is-matched' : '',
            isDropping ? 'is-dropping' : '',
            isSwapping ? 'is-swapping' : '',
            isInvalid ? 'is-invalid' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              aria-label={`Objeto ${item}`}
              className={classes}
              key={`${index}-${item}`}
              onClick={() => handleTileClick(index)}
              onPointerCancel={handlePointerEnd}
              onPointerDown={(e) => handlePointerDown(index, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              style={
                isDragging && dragOffset
                  ? { transform: `translate(${dragOffset.dx}px, ${dragOffset.dy}px) scale(1.07)`, zIndex: 5 }
                  : undefined
              }
              type="button"
            >
              <i />
            </button>
          )
        })}

        {floatingPopups.map((popup) => (
          <span
            className={`floating-score-popup ${popup.isCombo ? 'is-combo' : ''}`}
            key={popup.id}
            style={{
              left: `${(popup.index % BOARD_SIZE) * 20 + 10}%`,
              top: `${Math.floor(popup.index / BOARD_SIZE) * 20 + 10}%`,
            }}
          >
            {popup.text}
          </span>
        ))}
      </div>
      <div className="direction-pad">
        <button aria-label="Mover arriba" disabled={selected === null || outOfMoves || won || animating} onClick={() => moveByDirection('up')} type="button">↑</button>
        <button aria-label="Mover izquierda" disabled={selected === null || outOfMoves || won || animating} onClick={() => moveByDirection('left')} type="button">←</button>
        <button aria-label="Mover abajo" disabled={selected === null || outOfMoves || won || animating} onClick={() => moveByDirection('down')} type="button">↓</button>
        <button aria-label="Mover derecha" disabled={selected === null || outOfMoves || won || animating} onClick={() => moveByDirection('right')} type="button">→</button>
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
  { id: 'guanaco', name: 'Guanaco patagónico', image: 'https://images.unsplash.com/photo-1782333052810-6e9b58102975?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-4.1.0&q=80&w=600', credit: 'Rafael Peier' },
  { id: 'pudu', name: 'Ciervo del bosque', image: 'https://images.unsplash.com/photo-1544028895-15df7c485276?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixlib=rb-4.1.0&q=80&w=600', credit: 'Mariana Proença' },
]

function PuzzleGame({ onBack, onWin }: Omit<GameProps, 'game'>) {
  const [animal, setAnimal] = useState<(typeof animalPhotos)[number] | null>(null)
  const [pieces, setPieces] = useState([1, 0, 2, 3, 4, 5, 7, 6, 8, 9, 11, 10])
  const [selected, setSelected] = useState<number | null>(null)
  const [justSwapped, setJustSwapped] = useState<number[]>([])
  const [won, setWon] = useState(false)

  const selectPiece = (index: number) => {
    if (won) return
    if (selected === null) {
      playSfx('tap')
      setSelected(index)
      return
    }
    if (selected === index) {
      playSfx('tap')
      setSelected(null)
      return
    }
    const next = [...pieces]
    ;[next[selected], next[index]] = [next[index], next[selected]]
    setPieces(next)
    setJustSwapped([selected, index])
    window.setTimeout(() => setJustSwapped([]), 280)
    setSelected(null)
    if (next.every((piece, position) => piece === position)) {
      setWon(true)
      playSfx('win')
      onWin()
    } else {
      playSfx('puzzle')
    }
  }

  if (!animal) {
    return (
      <GameFrame onBack={onBack} subtitle="Elige una especie para armar su rompecabezas de 12 piezas." title="Fauna nativa">
        <div className="animal-gallery">
          {animalPhotos.map((option) => (
            <button
              key={option.id}
              onClick={() => {
                playSfx('tap')
                setAnimal(option)
              }}
              type="button"
            >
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
      <button
        className="change-animal"
        onClick={() => {
          playSfx('tap')
          setAnimal(null)
          setPieces([1, 0, 2, 3, 4, 5, 7, 6, 8, 9, 11, 10])
          setSelected(null)
          setWon(false)
        }}
        type="button"
      >
        Cambiar animal
      </button>
      <div className={`puzzle-board ${won ? 'complete' : ''}`}>
        {pieces.map((piece, index) => (
          <button
            aria-label={`Pieza ${piece + 1}`}
            className={`puzzle-piece piece-${piece} ${selected === index ? 'selected' : ''} ${justSwapped.includes(index) ? 'swapped-pop' : ''}`}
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
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle')
  const [activeBin, setActiveBin] = useState<string | null>(null)
  const current = recycleObjects[index]

  const choose = (material: string) => {
    if (won) return
    setActiveBin(material)
    window.setTimeout(() => setActiveBin(null), 320)

    if (material !== current.material) {
      playSfx('invalid')
      setFeedback('wrong')
      window.setTimeout(() => setFeedback('idle'), 350)
      setMessage(current.explanation)
      return
    }

    setFeedback('correct')
    window.setTimeout(() => setFeedback('idle'), 320)

    if (index === recycleObjects.length - 1) {
      playSfx('win')
      setWon(true)
      setMessage('¡Los 5 residuos quedaron bien clasificados!')
      onWin()
    } else {
      playSfx('bin')
      setIndex((value) => value + 1)
      setMessage('¡Correcto! Continúa con el siguiente.')
    }
  }

  return (
    <GameFrame onBack={onBack} subtitle="Lleva cinco residuos a su contenedor correcto." title="Recicla correctamente">
      <div className={`sort-object ${feedback === 'wrong' ? 'anim-shake' : feedback === 'correct' ? 'anim-pop' : ''}`} key={index}>
        <span className={`sort-icon sort-${current.material}`}><i /></span>
        <strong>{current.name}</strong>
        <small>{index + 1}/5</small>
      </div>
      <div className="bin-grid">
        <button className={`bin yellow ${activeBin === 'plastic' ? 'bin-bounce' : ''}`} onClick={() => choose('plastic')} type="button"><span>Envases</span><small>Plástico</small></button>
        <button className={`bin green ${activeBin === 'glass' ? 'bin-bounce' : ''}`} onClick={() => choose('glass')} type="button"><span>Vidrio</span><small>Botellas</small></button>
        <button className={`bin blue ${activeBin === 'paper' ? 'bin-bounce' : ''}`} onClick={() => choose('paper')} type="button"><span>Papel</span><small>Cartón</small></button>
        <button className={`bin gray ${activeBin === 'metal' ? 'bin-bounce' : ''}`} onClick={() => choose('metal')} type="button"><span>Metales</span><small>Latas</small></button>
      </div>
      <p className={won ? 'game-message success' : 'game-message'}>{message}</p>
    </GameFrame>
  )
}

function TriviaGame({ onBack, onWin }: Omit<GameProps, 'game'>) {
  const [question, setQuestion] = useState(0)
  const [message, setMessage] = useState('Elige una respuesta.')
  const [won, setWon] = useState(false)
  const [wrongOption, setWrongOption] = useState<number | null>(null)
  const [correctOption, setCorrectOption] = useState<number | null>(null)

  const answer = (option: number) => {
    if (won || correctOption !== null) return
    if (option !== defaultTriviaQuestions[question].correct) {
      playSfx('invalid')
      setWrongOption(option)
      window.setTimeout(() => setWrongOption(null), 380)
      setMessage('Esa no es la respuesta. Revisa las opciones e intenta otra vez.')
      return
    }

    setCorrectOption(option)
    if (question === defaultTriviaQuestions.length - 1) {
      playSfx('win')
      window.setTimeout(() => {
        setCorrectOption(null)
        setWon(true)
        setMessage('¡Todas las respuestas son correctas!')
        onWin()
      }, 360)
    } else {
      playSfx('correct')
      setMessage('¡Correcto! Vamos con la siguiente.')
      window.setTimeout(() => {
        setCorrectOption(null)
        setQuestion((value) => value + 1)
      }, 380)
    }
  }

  return (
    <GameFrame onBack={onBack} subtitle={`Pregunta ${question + 1} de ${defaultTriviaQuestions.length}`} title="Trivia verde">
      <div className="quiz-progress"><span><i className={`quiz-step-${question + 1}`} /></span><b>{question + 1}/{defaultTriviaQuestions.length}</b></div>
      <div className="quiz-card anim-pop" key={question}>
        <strong>{defaultTriviaQuestions[question].question}</strong>
        <div>
          {defaultTriviaQuestions[question].options.map((option, index) => (
            <button
              className={`${wrongOption === index ? 'option-wrong' : ''} ${correctOption === index ? 'option-correct' : ''}`}
              disabled={won}
              key={option}
              onClick={() => answer(index)}
              type="button"
            >
              <span>{String.fromCharCode(65 + index)}</span>
              {option}
            </button>
          ))}
        </div>
      </div>
      <p className={won ? 'game-message success' : 'game-message'}>{message}</p>
    </GameFrame>
  )
}

export function NewsQuizExperience({
  readArticles,
  selectedArticleId,
  onSelectArticle,
  onBack,
  onWin,
}: {
  readArticles: NewsArticle[]
  selectedArticleId: string | null
  onSelectArticle: (id: string) => void
  onBack: () => void
  onWin: () => void
}) {
  const activeArticle =
    readArticles.find((article) => article.id === selectedArticleId) ??
    readArticles.at(-1) ??
    null

  const [question, setQuestion] = useState(0)
  const [message, setMessage] = useState('Responde según la noticia que leíste.')
  const [won, setWon] = useState(false)
  const [wrongOption, setWrongOption] = useState<number | null>(null)
  const [correctOption, setCorrectOption] = useState<number | null>(null)

  useEffect(() => {
    setQuestion(0)
    setWon(false)
    setWrongOption(null)
    setCorrectOption(null)
    setMessage('Responde según la noticia que leíste.')
  }, [activeArticle?.id])

  if (!activeArticle) {
    return (
      <GameFrame
        eyebrow="Misión · Comprensión lectora"
        onBack={onBack}
        subtitle="Primero lee una noticia en Aprende algo nuevo."
        title="Demuestra tu conocimiento"
      >
        <p className="game-message">Aún no has leído ninguna noticia.</p>
      </GameFrame>
    )
  }

  const questionsList = activeArticle.questions

  const answer = (option: number) => {
    if (won || correctOption !== null) return
    if (option !== questionsList[question].correct) {
      playSfx('invalid')
      setWrongOption(option)
      window.setTimeout(() => setWrongOption(null), 380)
      setMessage('Esa no es la respuesta. Recuerda lo que decía la noticia e intenta otra vez.')
      return
    }

    setCorrectOption(option)
    if (question === questionsList.length - 1) {
      playSfx('win')
      window.setTimeout(() => {
        setCorrectOption(null)
        setWon(true)
        setMessage('¡Misión completada! Ya puedes reclamar tus +30 hojas.')
        onWin()
      }, 360)
    } else {
      playSfx('correct')
      setMessage('¡Correcto! Vamos con la siguiente.')
      window.setTimeout(() => {
        setCorrectOption(null)
        setQuestion((value) => value + 1)
      }, 380)
    }
  }

  const progressPercent = Math.round(((question + 1) / questionsList.length) * 100)

  return (
    <GameFrame
      eyebrow="Misión · Comprensión lectora"
      onBack={onBack}
      subtitle={`Pregunta ${question + 1} de ${questionsList.length}`}
      title="Demuestra tu conocimiento"
    >
      <div className="trivia-source-box">
        <span className="trivia-source-label">Noticia leída:</span>
        <strong>{activeArticle.title}</strong>
        {readArticles.length > 1 && (
          <div className="trivia-article-pills">
            {readArticles.map((art) => (
              <button
                className={art.id === activeArticle.id ? 'active' : ''}
                key={art.id}
                onClick={() => {
                  playSfx('tap')
                  onSelectArticle(art.id)
                }}
                type="button"
              >
                {art.shortTitle}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="quiz-progress">
        <span>
          <i style={{ width: `${progressPercent}%`, transition: 'width 0.3s ease' }} />
        </span>
        <b>{question + 1}/{questionsList.length}</b>
      </div>

      <div className="quiz-card anim-pop" key={`${activeArticle.id}-${question}`}>
        <strong>{questionsList[question].question}</strong>
        <div>
          {questionsList[question].options.map((option, index) => (
            <button
              className={`${wrongOption === index ? 'option-wrong' : ''} ${correctOption === index ? 'option-correct' : ''}`}
              disabled={won}
              key={option}
              onClick={() => answer(index)}
              type="button"
            >
              <span>{String.fromCharCode(65 + index)}</span>
              {option}
            </button>
          ))}
        </div>
      </div>

      <p className={won ? 'game-message success' : 'game-message'}>{message}</p>
      {won && (
        <button className="retry-game-btn" onClick={onBack} type="button">
          Volver a Misiones para reclamar
        </button>
      )}
    </GameFrame>
  )
}

export default function GameExperience({ game, onBack, onWin }: GameProps) {
  if (game === 'match') return <MatchGame onBack={onBack} onWin={onWin} />
  if (game === 'puzzle') return <PuzzleGame onBack={onBack} onWin={onWin} />
  if (game === 'recycle') return <RecycleGame onBack={onBack} onWin={onWin} />
  return <TriviaGame onBack={onBack} onWin={onWin} />
}
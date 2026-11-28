import { useState } from 'react'

export type RecyclingPoint = {
  id: string
  name: string
  sector: string
  type: 'punto-limpio' | 'centro-reciclaje'
  materials: string
  status: string
  x: number
  y: number
}

const valparaisoPoints: RecyclingPoint[] = [
  {
    id: 'porvenir',
    name: 'Punto de reciclaje Porvenir',
    sector: 'Av. Porvenir Alto, Playa Ancha',
    type: 'centro-reciclaje',
    materials: 'Papel, cartón, latas y botellas',
    status: 'Abierto',
    x: 82,
    y: 52,
  },
  {
    id: 'pet-playa-ancha',
    name: 'Punto Limpio Plásticos PET',
    sector: 'Sector Playa Ancha / Cerro Colorado',
    type: 'punto-limpio',
    materials: 'Botellas plásticas PET 1',
    status: 'Abierto',
    x: 135,
    y: 92,
  },
  {
    id: 'pet-ruta68',
    name: 'Punto Limpio Ruta 68',
    sector: 'Bajada Placeres / Ruta 68',
    type: 'punto-limpio',
    materials: 'Plásticos PET, vidrio y aluminio',
    status: 'Abierto',
    x: 222,
    y: 105,
  },
  {
    id: 'recreo',
    name: 'Punto de Reciclaje Recreo',
    sector: 'Recreo / Límite Población Vergara',
    type: 'centro-reciclaje',
    materials: 'Vidrio, cartón y envases',
    status: 'Abierto',
    x: 318,
    y: 32,
  },
  {
    id: 'pet-placilla',
    name: 'Punto Limpio Placilla',
    sector: 'Placilla de Peñuelas',
    type: 'punto-limpio',
    materials: 'Plásticos PET y envases limpios',
    status: 'A 2 km',
    x: 245,
    y: 205,
  },
  {
    id: 'industriales-placilla',
    name: 'Centro de Reciclaje Placilla',
    sector: 'Reciclados Industriales · Placilla',
    type: 'centro-reciclaje',
    materials: 'Metales, cartón industrial y plásticos',
    status: 'A 2.3 km',
    x: 282,
    y: 198,
  },
]

export default function ValparaisoMap({
  onVisitPoint,
}: {
  onVisitPoint?: (pointName: string) => void
}) {
  const [zoomed, setZoomed] = useState(false)
  const [selectedId, setSelectedId] = useState<string>('pet-playa-ancha')
  const [visitedIds, setVisitedIds] = useState<string[]>(['porvenir', 'pet-playa-ancha', 'pet-ruta68'])

  const selectedPoint = valparaisoPoints.find((p) => p.id === selectedId) || valparaisoPoints[0]
  const isVisited = visitedIds.includes(selectedPoint.id)

  const handleCheckIn = () => {
    if (isVisited) return
    setVisitedIds((prev) => [...prev, selectedPoint.id])
    onVisitPoint?.(selectedPoint.name)
  }

  return (
    <>
      <div className="map-profile-summary">
        <span className="profile-avatar">M</span>
        <span>
          <strong>Matias</strong>
          <small>{visitedIds.length} puntos visitados · Nivel 1</small>
        </span>
        <b>7 días</b>
      </div>

      <div className={`profile-map-card ${zoomed ? 'zoomed' : ''}`}>
        <svg
          aria-label="Mapa ilustrado de puntos limpios de Valparaíso"
          className="custom-valpo-svg"
          viewBox="0 0 400 240"
        >
          {/* Océano Pacífico / Bahía de Valparaíso y Laguna Verde */}
          <rect fill="#bce3f0" height="240" width="400" />
          <path d="M18 45 Q42 38 66 45 T114 45" fill="none" stroke="#98cde0" strokeLinecap="round" strokeWidth="2.5" />
          <path d="M12 115 Q32 108 52 115" fill="none" stroke="#98cde0" strokeLinecap="round" strokeWidth="2.5" />

          {/* Continente: Península Playa Ancha, Bahía, Viña y Laguna Verde */}
          <path
            d="M82 14 C112 12, 125 38, 145 55 C175 72, 225 56, 265 34 C305 18, 355 16, 400 22 L400 240 L48 240 C54 222, 32 214, 14 202 C6 194, 24 182, 42 178 C64 172, 52 142, 44 115 C38 88, 52 55, 62 32 C68 18, 74 14, 82 14 Z"
            fill="#e4f2e7"
          />

          {/* Relieve de cerros y áreas verdes */}
          <ellipse cx="122" cy="118" fill="#d3ebd8" rx="46" ry="30" />
          <ellipse cx="295" cy="95" fill="#d3ebd8" rx="58" ry="36" />
          <ellipse cx="145" cy="185" fill="#cde6d3" rx="52" ry="26" />
          <ellipse cx="315" cy="195" fill="#d3ebd8" rx="60" ry="34" />

          {/* Borde costero */}
          <path
            d="M82 14 C112 12, 125 38, 145 55 C175 72, 225 56, 265 34 C305 18, 355 16, 400 22"
            fill="none"
            stroke="#8cc2b5"
            strokeWidth="3.5"
          />
          <path
            d="M82 14 C74 14, 68 18, 62 32 C52 55, 38 88, 44 115 C52 142, 64 172, 42 178 C24 182, 6 194, 14 202 C32 214, 54 222, 48 240"
            fill="none"
            stroke="#8cc2b5"
            strokeWidth="3.5"
          />

          {/* Red vial principal (Ruta 68, Ruta 60 La Pólvora, Camino a Laguna Verde y Borde Costero) */}
          <g fill="none" stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round">
            {/* Borde costero / España */}
            <path d="M85 24 L132 62 Q195 74 268 38 L392 34" strokeWidth="5.5" />
            {/* Ruta 68 hacia Placilla */}
            <path d="M188 64 Q218 82 226 115 Q245 148 272 178 L295 235" strokeWidth="6.5" />
            {/* Ruta 60 / La Pólvora hacia Laguna Verde */}
            <path d="M335 72 Q325 135 272 178 Q210 174 162 152 Q105 128 66 85" strokeWidth="5" />
            {/* Bajada Laguna Verde */}
            <path d="M112 132 Q72 162 28 192" strokeWidth="4" />
            {/* Trama urbana Placilla */}
            <path d="M235 196 L296 196 M235 212 L296 212 M254 182 L254 228 M276 182 L276 228" strokeWidth="3" />
          </g>

          {/* Etiquetas geográficas limpias */}
          <g fill="#5b8072" fontFamily="Nunito, sans-serif" fontSize="8.5" fontWeight="800">
            <text fill="#528aa1" x="155" y="34">BAHÍA DE VALPARAÍSO</text>
            <text x="242" y="25">RECREO</text>
            <text x="220" y="65">PLACERES</text>
            <text x="108" y="138">CERRO COLORADO</text>
            <text x="202" y="164">LA PÓLVORA</text>
            <text fill="#528aa1" fontSize="7.5" x="6" y="172">LAGUNA VERDE</text>
            <text x="234" y="233">PLACILLA</text>
          </g>

          {/* Escudos de ruta (68 y 60) */}
          <g transform="translate(202, 74)">
            <rect fill="#ffffff" height="12" rx="3" stroke="#7aa392" strokeWidth="1" width="16" />
            <text fill="#3b6656" fontSize="7" fontWeight="800" textAnchor="middle" x="8" y="8.5">68</text>
          </g>
          <g transform="translate(166, 146)">
            <rect fill="#ffffff" height="12" rx="3" stroke="#7aa392" strokeWidth="1" width="16" />
            <text fill="#3b6656" fontSize="7" fontWeight="800" textAnchor="middle" x="8" y="8.5">60</text>
          </g>

          {/* Pines interactivos */}
          {valparaisoPoints.map((point) => {
            const active = point.id === selectedId
            const visited = visitedIds.includes(point.id)
            const pinColor = point.type === 'punto-limpio' ? '#24a459' : '#e94e42'

            return (
              <g
                className="svg-map-pin"
                key={point.id}
                onClick={() => setSelectedId(point.id)}
                style={{ cursor: 'pointer' }}
                transform={`translate(${point.x}, ${point.y}) scale(${active ? 1.25 : 1})`}
              >
                {/* Sombra */}
                <ellipse cx="0" cy="3" fill="rgba(22, 65, 44, 0.25)" rx="6" ry="2.5" />
                {/* Gota del pin */}
                <path
                  d="M0 0 C-7 -8 -10 -13 -10 -18 A10 10 0 1 1 10 -18 C10 -13 7 -8 0 0 Z"
                  fill={pinColor}
                  stroke={active ? '#f4bd42' : '#ffffff'}
                  strokeWidth={active ? '2.5' : '2'}
                />
                {/* Centro blanco o check de visitado */}
                <circle cx="0" cy="-18" fill="#ffffff" r="4" />
                {visited && <circle cx="0" cy="-18" fill={pinColor} r="2" />}
              </g>
            )
          })}
        </svg>

        <div className="map-controls">
          <button aria-label="Acercar mapa" onClick={() => setZoomed(true)} type="button">+</button>
          <button aria-label="Alejar mapa" onClick={() => setZoomed(false)} type="button">−</button>
        </div>
      </div>

      <div className="map-legend">
        <span><i className="legend-clean" />Punto limpio</span>
        <span><i className="legend-recycle" />Centro de reciclaje</span>
        <span><i className="legend-visited" />Visitado</span>
      </div>

      {/* Tarjeta interactiva del punto seleccionado */}
      <div className="selected-point-card">
        <div>
          <strong>{selectedPoint.name}</strong>
          <small>{selectedPoint.sector}</small>
          <p>Recibe: {selectedPoint.materials}</p>
        </div>
        <button
          className={isVisited ? 'visited-btn' : 'visit-btn'}
          disabled={isVisited}
          onClick={handleCheckIn}
          type="button"
        >
          {isVisited ? 'Visitado ✓' : 'Registrar (+15)'}
        </button>
      </div>

      <div className="place-list">
        {valparaisoPoints.map((point) => (
          <button
            className={`place-row ${point.id === selectedId ? 'active' : ''}`}
            key={point.id}
            onClick={() => setSelectedId(point.id)}
            type="button"
          >
            <i style={{ background: point.type === 'punto-limpio' ? '#24a459' : '#e94e42' }} />
            <span>{point.name}</span>
            <b>{point.status}</b>
          </button>
        ))}
      </div>
    </>
  )
}
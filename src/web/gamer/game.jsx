import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import "./game.css";

import HomsSvg from  'web/assets/homs.svg'
import Ava from  'web/assets/ava.svg'

const colors = [
  "#BFD9FF", // голубой
  "#BFE8FF", // циан
  "#BFFFF3", // бирюзовый
  "#BFFFE0", // мятный
  "#CCFFBF", // лаймовый
  "#E6FFBF", // жёлто-зелёный
  "#FFF0BF", // светло-жёлтый
  "#FFD9BF", // персиковый
  "#FFBFBF", // мягкий красный
  "#FFBFE6", // розовый
  "#D9BFFF", // лавандовый
  "#CFCBFF"  // холодный фиолетовый
];


  /* ==== MOCK ДАННЫЕ ==== */
  const mockPlayers = [
    {
      id: "1",
      nickname: "Я",
      color: 1,
      hand: [
        { color: "red", value: "5" 
, body: `
# Атака

Сделайте одно из действий:

- Нанесите **2 урона**
- Или пропустите ход соперника

\`Спец-эффект\`: если подряд 2 атаки — +1 урон
`
        },
        { color: "blue", value: "2" },
        { color: "green", value: "+2" },
        { color: "green", value: "+2" },
        { color: "green", value: "+2" },
        { color: "green", value: "+2" },
        { color: "green", value: "+2" },
        { color: "green", value: "+2" },
        { color: "green", value: "+2" },
        { color: "green", value: "+2" },
        { color: "green", value: "+2" },
      ],
    },
    {
      id: "2",
      nickname: "Рита",
      color: 8,
      hand: new Array(5).fill({}),
    },
    {
      id: "3",
      nickname: "Оля",
      color: 5,
      hand: new Array(7).fill({}),
    },

    {
      id: "4",
      nickname: "Бот",
      color: 11,
      hand: new Array(7).fill({}),
    },

    {
      id: "5",
      nickname: "Бот",
      color: 3,
      hand: new Array(7).fill({}),
    },
  ];

  const mockTable = [
    { color: "yellow", value: "9" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
    { color: "red", value: "3" },
  ];

  const mockDeck = new Array(24).fill({ color: 'red', value: 'x'});


export default function Game({
  players = [],
  currentTurn,
  myId,
  deck = [],
  tableCards = [],
}) {
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedFrom, setSelectedFrom] = useState(null); // "hand" | "table"
  const [selectedCardMeta, setSelectedCardMeta] = useState(null);
  const [flyingCard, setFlyingCard] = useState(null);


  const playersSafe = players.length ? players : mockPlayers;
  const tableSafe = tableCards.length ? tableCards : mockTable;
  const deckSafe = deck.length ? deck : mockDeck;
  const myIdSafe = myId || "1";

  const [gamePlayers, setGamePlayers] = useState(playersSafe);
  const [gameTable, setGameTable] = useState(tableSafe);
  const tableRef = useRef(null);

  const me = gamePlayers.find(
    (p) => String(p.id) === String(myIdSafe)
  );

  function noCard() {
        setSelectedCard(null);
        setSelectedFrom(null);
        setSelectedCardMeta(null);
  }

const playCard = () => {
  if (selectedFrom !== "hand" || !selectedCard || !selectedCardMeta) return;

  const cardToPlay = selectedCard;
  const { x, y, width, height, index } = selectedCardMeta;

  const tableRect = tableRef.current.getBoundingClientRect();

  const last = {
    x: tableRect.left + tableRect.width / 2 - width / 2,
    y: tableRect.top + tableRect.height / 2 - height / 2,
  };

  // 👉 INVERT (разница)
  const deltaX = x - last.x;
  const deltaY = y - last.y;

  noCard();

  setFlyingCard({
    card: cardToPlay,
    x: last.x,
    y: last.y,
    width,
    height,
    deltaX,
    deltaY,
    index,
    ownerId: myIdSafe
  });
};

const handleFlyEnd = () => {
  if (!flyingCard) return;

  const { card, index, ownerId } = flyingCard;

  setGamePlayers(prev =>
    prev.map(player => {
      if (String(player.id) !== String(ownerId)) return player;

      const newHand = [...player.hand];
      newHand.splice(index, 1);

      return { ...player, hand: newHand };
    })
  );

  setGameTable(prev => [...prev, card]);

  setFlyingCard(null);
  noCard();
};

const getCurrentList = () => {
  if (selectedFrom === "hand") {
    const me = gamePlayers.find(p => String(p.id) === String(myIdSafe));
    return me?.hand || [];
  }
  if (selectedFrom === "table") {
    return gameTable;
  }
  return [];
};

const goPrev = () => {
  if (!selectedCardMeta) return;

  const list = getCurrentList();
  const newIndex = selectedCardMeta.index - 1;

  if (newIndex < 0) return;

  setSelectedCard(list[newIndex]);
  setSelectedCardMeta(prev => ({
    ...prev,
    index: newIndex,
  }));
};

const goNext = () => {
  if (!selectedCardMeta) return;

  const list = getCurrentList();
  const newIndex = selectedCardMeta.index + 1;

  if (newIndex >= list.length) return;

  setSelectedCard(list[newIndex]);
  setSelectedCardMeta(prev => ({
    ...prev,
    index: newIndex,
  }));
};

const list = getCurrentList();
const index = selectedCardMeta?.index ?? -1;

const hasPrev = index > 0;
const hasNext = index < list.length - 1;

const swipeRef = useRef({
  startX: 0,
  startY: 0,
  isSwiping: false,
});

const onTouchStart = (e) => {
  const touch = e.touches ? e.touches[0] : e;

  swipeRef.current.startX = touch.clientX;
  swipeRef.current.startY = touch.clientY;
  swipeRef.current.isSwiping = true;
};

const onTouchEnd = (e) => {
  if (!swipeRef.current.isSwiping) return;

  const touch = e.changedTouches ? e.changedTouches[0] : e;

  const dx = touch.clientX - swipeRef.current.startX;
  const dy = touch.clientY - swipeRef.current.startY;

  swipeRef.current.isSwiping = false;

  // игнорируем вертикальный свайп
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;

  if (dx > 0) {
    goPrev(); // 👉 свайп вправо
  } else {
    goNext(); // 👉 свайп влево
  }
};


  return (
    <div className="game-root">

      {/* HEADER */}
      <div className="game-header">
		<div className="logo-bar">
		    <span className="rounded-icon"
		    	style={{width:56, height: 56, marginTop:20}}
		    ><HomsSvg width="80px" height="80px" /></span>
		    {Logo}
		  </div>

        <div className="deck">
          {Array.from({ length: Math.min(deckSafe.length, 5) }).map((_, i) => (
            <div
              key={i}
              className="deck-card-layer card-back"
              style={{
                transform: `translate(${i * 2}px, ${-i * 2}px)`
              }}
            ><CardBack/></div>
          ))}
          <div className="deck-count">{deckSafe.length}</div>
        </div>
      </div>

      {/* ✅ ПАНЕЛЬ ИГРОКОВ (ЕДИНСТВЕННАЯ!) */}
      <div className="players-panel">
        {gamePlayers.map((player) => {
          const isCurrent =
            String(player.id) === String(currentTurn);
          const isMe =
            String(player.id) === String(myIdSafe);

          return (
            <div
              key={player.id}
              className={`player-panel-item 
                ${isCurrent ? "current-turn" : ""} 
                ${isMe ? "me" : ""}`}
            >
              <span className="rounded-icon player-avatar"
              	style={{width:30, height: 30
              		, background: colors[player.color]
              		, border: `3px solid ${colors[player.color]}`
              	}}
              ><Ava width="36" height="36"
              /></span>

              <div className="player-info">
                <div className="player-name">
                  {player.nickname}
                </div>

                <div className="player-hand-count">
                  🃏 {player.hand.length}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* СТОЛ */}
      <div className="game-area">
		<div className="table-area" ref={tableRef}>
		  {gameTable.map((card, i) => (
		    <div
		      key={i}
		      className={`card table-card card-${card.color}`}
				onClick={() => {
				  setSelectedCard(card);
				  setSelectedFrom("table");
				  setSelectedCardMeta({
				    index: i
				  });
  				}}
			>
		      <div className="card-stamp">№{card.value}</div>
		    </div>
		  ))}
		</div>
      </div>

		{flyingCard && (
		  <div
		    className={`flying-card card hand-card card-${flyingCard.card.color}`}
		    style={{
		      left: flyingCard.x,
		      top: flyingCard.y,
		      width: flyingCard.width,
		      height: flyingCard.height,
		      transform: `translate(${flyingCard.deltaX}px, ${flyingCard.deltaY}px)`
		    }}
		    ref={(el) => {
		      if (!el) return;

		      // 👉 PLAY (убираем transform)
		      requestAnimationFrame(() => {
		        el.style.transform = "translate(0, 0)";
		      });
		    }}
		    onTransitionEnd={(e) => {
		      if (e.propertyName !== "transform") return;
		      handleFlyEnd();
		    }}
		  >
		    {flyingCard.card.value}
		  </div>
		)}

      {/* РУКА */}
		<div className="hand-wrapper">
		  <div className="hand-area">
		    {me?.hand?.length ? (
		      me.hand.map((card, i) => (
		        <div
		          key={i}
		          className={`card hand-card card-${card.color}`}
					onClick={(e) => {
					  setSelectedCard(card);
					  setSelectedFrom("hand");
					  const rect = e.currentTarget.getBoundingClientRect();
						setSelectedCardMeta({
						    x: rect.left,
						    y: rect.top,
						    width: rect.width,
						    height: rect.height,
						    index: i,
						  });
  					}}
		        >
		          <div className="card-stamp">№{card.value}</div>
		        </div>
		      ))
		    ) : (
		      <div className="empty-hand">Нет карт</div>
		    )}
		  </div>
		</div>

      {/* МОДАЛКА */}
		{selectedCard && (
		  <div
		    className="modal-overlay"
		    onClick={() => noCard()}
		  >
		    <div
		      className={`modal-card card-${selectedCard.color}`}
		      onClick={(e) => e.stopPropagation()}
		    >
		      {/* HEADER */}
		      <div className="modal-header">
		        <span>№{selectedCard.value}</span>

		        <button
		          className="modal-close"
		          onClick={() => noCard()}
		        >
		          ✕
		        </button>
		      </div>

		      {/* BODY */}
				<div className="modal-body"
				  onTouchStart={onTouchStart}
				  onTouchEnd={onTouchEnd}
				  onMouseDown={onTouchStart}
				  onMouseUp={onTouchEnd}
				>
					<div className="modal-markdown">
					  <ReactMarkdown>
					    {selectedCard.body??''}
					  </ReactMarkdown>
					</div>
				</div>

		      {/* FOOTER */}
				<div className="modal-footer">
				  <button
				    className={`nav-btn ${hasPrev ? "visible" : "hidden"}`}
				    onClick={goPrev}
				    disabled={selectedCardMeta?.index <= 0}
				  >
				    <IconArrowLeft />
				  </button>

				  {selectedFrom === "hand" && (
				    <button className="play-button" onClick={playCard}>
				      Сделать ход
				    </button>
				  )}

				  <button
				     className={`nav-btn ${hasNext ? "visible" : "hidden"}`}
				    onClick={goNext}
				    disabled={
				      selectedCardMeta?.index >= getCurrentList().length - 1
				    }
				  >
				    <IconArrowRight />
				  </button>
				</div>
		    </div>
		  </div>
		)}
    </div>
  );
}

const IconArrowLeft = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M15 6 L9 12 L15 18"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconArrowRight = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M9 6 L15 12 L9 18"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Logo = <div className="logo-block">
  <div className="logo-content">
    <div className="logo-title">Mr.Хомс</div>
    <div className="logo-subtitle">карта — улика</div>
  </div>
  <div className="tracks-bg">
    {/* SVG сюда */}
    <svg
      viewBox="0 0 220 140"
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      preserveAspectRatio="none"
    >
     <g transform="scale(1)">
      <g transform="translate(20,110)">
        <ellipse rx="6" ry="10"/>
        <circle cx="-4" cy="-10" r="2"/>
        <circle cx="0" cy="-12" r="2"/>
        <circle cx="4" cy="-10" r="2"/>
      </g>

      <g transform="translate(50,108)">
        <ellipse rx="6" ry="10"/>
        <circle cx="-4" cy="-10" r="2"/>
        <circle cx="0" cy="-12" r="2"/>
        <circle cx="4" cy="-10" r="2"/>
      </g>

      <g transform="translate(80,100)">
        <ellipse rx="6" ry="10"/>
        <circle cx="-4" cy="-10" r="2"/>
        <circle cx="0" cy="-12" r="2"/>
        <circle cx="4" cy="-10" r="2"/>
      </g>

      <g transform="translate(110,85)">
        <ellipse rx="6" ry="10"/>
        <circle cx="-4" cy="-10" r="2"/>
        <circle cx="0" cy="-12" r="2"/>
        <circle cx="4" cy="-10" r="2"/>
      </g>

      <g transform="translate(140,60)">
        <ellipse rx="6" ry="10"/>
        <circle cx="-4" cy="-10" r="2"/>
        <circle cx="0" cy="-12" r="2"/>
        <circle cx="4" cy="-10" r="2"/>
      </g>

      <g transform="translate(170,30)">
        <ellipse rx="6" ry="10"/>
        <circle cx="-4" cy="-10" r="2"/>
        <circle cx="0" cy="-12" r="2"/>
        <circle cx="4" cy="-10" r="2"/>
      </g>

      <g transform="translate(200,5)">
        <ellipse rx="6" ry="10"/>
        <circle cx="-4" cy="-10" r="2"/>
        <circle cx="0" cy="-12" r="2"/>
        <circle cx="4" cy="-10" r="2"/>
      </g>
     </g>
    </svg>
  </div>
</div>

const CardBack = () => (
  <svg width="60" height="90" viewBox="0 0 60 90">
    <defs>
      <pattern id="pattern" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="#f8f5ef" />
        <path d="M0 16 L16 0" stroke="#d6cfc2" strokeWidth="1"/>
        <circle cx="8" cy="10" r="1.5" fill="#c8bfae" />
      </pattern>
    </defs>

    <rect
      x="0"
      y="0"
      width="80"
      height="120"
      rx="10"
      fill="url(#pattern)"
      stroke="#d6cfc2"
      strokeWidth="2"
    />

	<g transform="translate(30,45) scale(0.6)">
      
      <g transform="translate(-0.8,-0.8)" opacity="0.35" fill="#ffffff">
        <ellipse cx="0" cy="5" rx="18" ry="20"/>
        <circle cx="-12" cy="-10" r="6"/>
        <circle cx="12" cy="-10" r="6"/>
      </g>

      <g transform="translate(0.8,0.8)" opacity="0.25" fill="#b8ae98">
        <ellipse cx="0" cy="5" rx="18" ry="20"/>
        <circle cx="-12" cy="-10" r="6"/>
        <circle cx="12" cy="-10" r="6"/>
      </g>

      <g fill="#c8bfae" opacity="0.6">
        <ellipse cx="0" cy="5" rx="18" ry="20"/>
        <circle cx="-12" cy="-10" r="6"/>
        <circle cx="12" cy="-10" r="6"/>

        <circle cx="-6" cy="2" r="2.5" fill="#f8f5ef"/>
        <circle cx="6" cy="2" r="2.5" fill="#f8f5ef"/>

        <ellipse cx="0" cy="10" rx="2.5" ry="2"/>

        <g stroke="#c8bfae" strokeWidth="1.2" strokeLinecap="round">
          <line x1="-8" y1="10" x2="-16" y2="8"/>
          <line x1="-8" y1="12" x2="-16" y2="12"/>
          <line x1="8" y1="10" x2="16" y2="8"/>
          <line x1="8" y1="12" x2="16" y2="12"/>
        </g>
      </g>
    </g>

    <rect
      x="2"
      y="2"
      width="56"
      height="86"
      rx="7"
      fill="none"
      stroke="#d6cfc2"
      strokeWidth="1.5"
    />

    <rect
      x="5"
      y="5"
      width="50"
      height="80"
      rx="6"
      fill="none"
      stroke="#c8bfae"
      strokeWidth="1"
    />

    <g stroke="#c8bfae" strokeWidth="1" fill="none" strokeLinecap="round">
      <path d="M8 18 Q8 8 18 8" />
      <path d="M42 8 Q52 8 52 18" />
      <path d="M8 72 Q8 82 18 82" />
      <path d="M42 82 Q52 82 52 72" />
    </g>

 </svg>
);

const CardBase = ({ children }) => (
  <svg width="60" height="90" viewBox="0 0 60 90">
    <defs>
      {/* шум */}
      <filter id="noise">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2"/>
        <feColorMatrix type="saturate" values="0"/>
        <feComponentTransfer>
          <feFuncA type="linear" slope="0.06"/>
        </feComponentTransfer>
      </filter>

      {/* виньетка */}
      <radialGradient id="vignette" cx="50%" cy="50%" r="70%">
        <stop offset="60%" stopColor="rgba(0,0,0,0)" />
        <stop offset="100%" stopColor="rgba(0,0,0,0.25)" />
      </radialGradient>

      {/* бумажный градиент */}
      <linearGradient id="paper">
        <stop offset="0%" stopColor="#f6f1e6"/>
        <stop offset="100%" stopColor="#e8dfcf"/>
      </linearGradient>
    </defs>

    {/* база */}
    <rect width="60" height="90" rx="8" fill="url(#paper)" />

    {/* шум */}
    <rect width="60" height="90" filter="url(#noise)" />

    {/* виньетка */}
    <rect width="60" height="90" fill="url(#vignette)" />

    {/* контент */}
    <foreignObject x="0" y="0" width="60" height="90">
      <div
        xmlns="http://www.w3.org/1999/xhtml"
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "14px",
          color: "#3e3a33"
        }}
      >
        {children}
      </div>
    </foreignObject>
  </svg>
);
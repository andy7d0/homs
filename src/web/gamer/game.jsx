import { useState, useRef, useEffect } from "react";
import { useParams } from "react-router-dom";
import { get as getKV } from 'idb-keyval';
import { api_get } from 'azlib/api.mjs';
import { customStore } from 'azlib/common.mjs';

import CardModal from "./CardModal";
import PlayersPopup from "./playersPopup.jsx";
import RulesPopup from './rules.jsx'
import CaseFileButton from './case.jsx'

import Button from 'web/cmn/button.jsx'

// oxlint-disable-next-line import/no-unassigned-import
import "./game.css";


import HomsSvg from  'web/assets/homs.svg'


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
      hand: Array.from({ length: 5 }).fill({}),
    },
    {
      id: "3",
      nickname: "Оля",
      color: 5,
      hand: Array.from({ length: 7 }).fill({}),
    },

    {
      id: "4",
      nickname: "Бот",
      color: 11,
      hand: Array.from({ length: 7 }).fill({}),
    },

    {
      id: "5",
      nickname: "Бот",
      color: 3,
      hand: Array.from({ length: 7 }).fill({}),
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

  const mockDeck = Array.from({ length: 24 }).fill({ color: 'red', value: 'x'});

const SESSION_SEED = Math.floor(Math.random() * 1000000);

const pseudoRandom = (seed) => {
  const x = Math.sin((seed + SESSION_SEED) * 9999) * 10000;
  return x - Math.floor(x);
};

export default function Game() {
  const { b: gameId } = useParams();

  const [loading, setLoading] = useState(true);
  const [gameData, setGameData] = useState(null);
  const [accessToken, setAccessToken] = useState(null);

  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedFrom, setSelectedFrom] = useState(null); // "hand" | "table"
  const [selectedCardMeta, setSelectedCardMeta] = useState(null);
  const [flyingCard, setFlyingCard] = useState(null);

  const [gamePlayers, setGamePlayers] = useState(mockPlayers);
  const [gameTable, setGameTable] = useState(mockTable);
  const [gameTrash, setGameTrash] = useState([
    { color: "red", value: "3" },
  ]);

  const tableRef = useRef(null);

  useEffect(() => {
    if (!gameId) return;

    let cancelled = false;

    const load = async () => {
      try {
        const store = await customStore();
        const tokenData = await getKV(gameId, store);
        if (!cancelled) setAccessToken(tokenData?.access_token);

        const state = await api_get('/ext/gamer/game-op~read', { game_id: gameId });
        if (cancelled) return;
        setGameData(state);

        if (state?.players) setGamePlayers(state.players);
        if (state?.table) setGameTable(state.table);
        if (state?.trash) setGameTrash(state.trash);
        if (state?.deck) /* deck state used inline */;

        setLoading(false);
      } catch (err) {
        console.error('Failed to load game:', err);
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [gameId]);

  const myId = accessToken ? gamePlayers.find(p => p.ukey)?.id : "1";
  const myIdSafe = myId || "1";

  const me = gamePlayers.find(
    (p) => String(p.id) === String(myIdSafe)
  );

  function noCard() {
        setSelectedCard(null);
        setSelectedFrom(null);
        setSelectedCardMeta(null);
  }

  function SelectCard(list, card, index, props){
          setSelectedCard(card);
          setSelectedFrom(list);
          setSelectedCardMeta({index, ...props});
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
  if (selectedFrom === "table") return gameTable;
  if(selectedFrom === "trash") return gameTrash;
  return [];
};

const go = (newIndex) => {
  if (!selectedCardMeta) return;
  const list = getCurrentList();
  if (newIndex < 0) return;
  if (newIndex >= list.length) return;
  setSelectedCard(list[newIndex]);
  setSelectedCardMeta(prev => ({
    ...prev,
    index: newIndex,
  }));
}

const goPrev = () => go(selectedCardMeta.index - 1)
const goNext = () => go(selectedCardMeta.index + 1)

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


  const [fadeIn, setFadeIn] = useState(false);
  useEffect(()=>{
    setFadeIn(true)
  },[])

  if (loading) return <div className="game-root"><div className="loading">Loading game...</div></div>;

  return (
    <div className="game-root"
      style={{
            transition: "opacity 1.2s ease",
            opacity: fadeIn? 1 : 0,
      }}
    >

      {/* HEADER */}
      <div className="game-header">
		<div className="logo-bar">
		    <span className="rounded-icon"
		    	style={{width:56, height: 56, marginTop:20}}
		    ><HomsSvg width="80px" height="80px" /></span>
		    {Logo}
		  </div>

        <div className="deck">
          {Array.from({ length: Math.min((gameData?.deck || mockDeck).length, 5) }).map((_, i) => (
            <div
              key={i}
              className="deck-card-layer card-back"
              style={{
                transform: `translate(${i * 2}px, ${-i * 2}px)`
              }}
            ><CardBack/></div>
          ))}
          <div className="deck-count">{(gameData?.deck || mockDeck).length}</div>
        </div>
      </div>

      <div className="players-panel">
        <PlayersPopup
          players={gamePlayers}
          currentPlayerId={gamePlayers[gameData?.currentTurn || 0]?.id}
          myPlayerId={myIdSafe}
        />

        <CaseFileButton />

        {!!gameTrash.length && <Button variant="green"
          onClick={()=>{
            SelectCard('trash', gameTrash[0], 0)
          }}
        ><TrashBinIcon size={18} /></Button>}

        <RulesPopup nickname={me.nickname} />
      </div>

      {/* СТОЛ */}
      <div className="game-area">

		<div className="table-area" ref={tableRef}>
		  {gameTable.map((card, i) => (
		    <div
		      key={i}
		      className={`card table-card card-${card.color}`}
          style={{transform:`rotate(${(pseudoRandom(i)-0.5)*2*5}deg)
                translate( ${(pseudoRandom(i)-0.5)*2*3}px, ${(pseudoRandom(i)-0.5)*2*3}px )`}}
				onClick={() => SelectCard("table", card, i)}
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
      <WoodTexture />
		  <div className="hand-area">
		    {me?.hand?.length ? (
		      me.hand.map((card, i) => (
		        <div
		          key={i}
		          className={`card hand-card card-${card.color}`}
              style={{transform:`rotate(${(pseudoRandom(i)-0.5)*2*2}deg)
                    translate( ${(pseudoRandom(i)-0.5)*2*3}px, ${(pseudoRandom(i)-0.5)*2*3}px )`}}
					onClick={(e) => {
					  const rect = e.currentTarget.getBoundingClientRect();
            SelectCard("hand", card, i, {
                x: rect.left,
                y: rect.top,
                width: rect.width,
                height: rect.height,
              })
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
    <CardModal
      selectedCard={selectedCard}
      selectedFrom={selectedFrom}
      selectedCardMeta={selectedCardMeta}

      hasPrev={hasPrev}
      hasNext={hasNext}

      onClose={noCard}
      onPrev={goPrev}
      onNext={goNext}
      onPlay={playCard}

      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    />

    </div>
  );
}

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


function WoodTexture() {
  return (
    <svg
      className="wood-bg"
      viewBox="0 0 1400 820"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* WOOD BASE */}

        <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7A4A28" />
          <stop offset="30%" stopColor="#5B341D" />
          <stop offset="65%" stopColor="#3F2415" />
          <stop offset="100%" stopColor="#28170E" />
        </linearGradient>

        {/* GRAIN */}

        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.008 0.18"
            numOctaves="3"
            seed="9"
          />

          <feColorMatrix
            type="saturate"
            values="0"
          />
        </filter>

        {/* SHADOW */}

        <filter id="shadow">
          <feDropShadow
            dx="0"
            dy="16"
            stdDeviation="26"
            floodColor="black"
            floodOpacity="0.38"
          />
        </filter>

        {/* INNER SHADOW */}

        <filter id="innerShadow">
          <feOffset dx="0" dy="2" />

          <feGaussianBlur
            stdDeviation="10"
            result="blur"
          />

          <feComposite
            in="SourceGraphic"
            in2="blur"
            operator="arithmetic"
            k2="-1"
            k3="1"
          />
        </filter>
      </defs>

      {/* PANEL */}

      <g filter="url(#shadow)">
        {/* BASE */}

        <rect
          x="24"
          y="24"
          width="1352"
          height="772"
          rx="28"
          fill="url(#wood)"
        />

        {/* WOOD TEXTURE */}

        <rect
          x="24"
          y="24"
          width="1352"
          height="772"
          rx="28"
          opacity="0.22"
          filter="url(#grain)"
        />

        {/* LIGHT WOOD LINES */}

        <g opacity="0.18">
          <path
            d="M80 120 C300 140 500 90 760 120 C980 145 1180 105 1320 130"
            stroke="#E6C79A"
            strokeWidth="2"
          />

          <path
            d="M70 220 C260 250 530 180 760 215 C1020 255 1180 205 1330 235"
            stroke="#E6C79A"
            strokeWidth="1.8"
          />

          <path
            d="M60 340 C300 360 520 310 760 340 C1010 365 1180 320 1340 350"
            stroke="#E6C79A"
            strokeWidth="2"
          />

          <path
            d="M80 470 C320 500 560 430 770 470 C980 510 1160 450 1320 490"
            stroke="#E6C79A"
            strokeWidth="1.8"
          />

          <path
            d="M90 620 C300 650 560 580 790 620 C1020 660 1170 600 1310 640"
            stroke="#E6C79A"
            strokeWidth="2"
          />
        </g>

        {/* DARK GRAIN */}

        <g opacity="0.18">
          <path
            d="M60 170 C260 150 520 210 760 180 C980 155 1180 200 1330 180"
            stroke="#1A0F0A"
            strokeWidth="3"
          />

          <path
            d="M70 410 C300 390 520 450 760 420 C1010 390 1180 445 1320 425"
            stroke="#1A0F0A"
            strokeWidth="2.5"
          />

          <path
            d="M80 700 C320 670 530 730 780 690 C980 660 1180 710 1320 680"
            stroke="#1A0F0A"
            strokeWidth="2.5"
          />
        </g>

        {/* KNOTS */}

        <g filter="url(#innerShadow)">
          {/* knot 1 */}

          <ellipse
            cx="340"
            cy="260"
            rx="42"
            ry="24"
            fill="#2A170F"
            opacity="0.45"
          />

          <ellipse
            cx="340"
            cy="260"
            rx="22"
            ry="12"
            fill="#130B07"
            opacity="0.55"
          />

          <ellipse
            cx="340"
            cy="260"
            rx="55"
            ry="34"
            stroke="#A26A3A"
            strokeWidth="2"
            opacity="0.16"
          />

          {/* knot 2 */}

          <ellipse
            cx="1080"
            cy="510"
            rx="58"
            ry="30"
            fill="#2B180F"
            opacity="0.42"
          />

          <ellipse
            cx="1080"
            cy="510"
            rx="26"
            ry="14"
            fill="#140C08"
            opacity="0.6"
          />

          <ellipse
            cx="1080"
            cy="510"
            rx="74"
            ry="40"
            stroke="#B17845"
            strokeWidth="2"
            opacity="0.14"
          />

          {/* knot 3 */}

          <ellipse
            cx="820"
            cy="170"
            rx="28"
            ry="16"
            fill="#24140D"
            opacity="0.42"
          />

          <ellipse
            cx="820"
            cy="170"
            rx="12"
            ry="7"
            fill="#0F0906"
            opacity="0.6"
          />
        </g>

        {/* GLOSS */}

        <rect
          x="24"
          y="24"
          width="1352"
          height="180"
          rx="28"
          fill="white"
          opacity="0.035"
        />
      </g>
    </svg>
  );
}

function TrashBinIcon({
  size = 72,
  className = ""
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>

        {/* polished steel */}

        <linearGradient
          id="metal-body"
          x1="0"
          y1="0"
          x2="1"
          y2="1"
        >
          <stop offset="0%" stopColor="#F5F7FA" />
          <stop offset="18%" stopColor="#D9DEE5" />
          <stop offset="40%" stopColor="#AEB7C2" />
          <stop offset="65%" stopColor="#7B8794" />
          <stop offset="100%" stopColor="#4B5563" />
        </linearGradient>

        {/* dark steel */}

        <linearGradient
          id="metal-dark"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop offset="0%" stopColor="#A8B2BD" />
          <stop offset="100%" stopColor="#5A6572" />
        </linearGradient>

        {/* paper */}

        <linearGradient
          id="paper"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DADDE2" />
        </linearGradient>

        {/* glow */}

        <filter id="shadow">
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="3"
            floodColor="black"
            floodOpacity="0.25"
          />
        </filter>

      </defs>

      <g filter="url(#shadow)">

        {/* BODY */}

        <path
          d="
            M22 18
            H50
            L47 56
            C46.7 59 44.7 61 42 61
            H30
            C27.3 61 25.3 59 25 56
            Z
          "
          fill="url(#metal-body)"
          stroke="#4A5562"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* opening */}

        <ellipse
          cx="36"
          cy="18"
          rx="14"
          ry="4"
          fill="#1E242B"
          opacity="0.32"
        />

        {/* top rim */}

        <path
          d="M22 18C26 20 46 20 50 18"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          opacity="0.6"
          strokeLinecap="round"
        />

        {/* ribs */}

        <path
          d="M29 24V54"
          stroke="url(#metal-dark)"
          strokeWidth="2"
          opacity="0.75"
          strokeLinecap="round"
        />

        <path
          d="M36 23V56"
          stroke="url(#metal-dark)"
          strokeWidth="2"
          opacity="0.75"
          strokeLinecap="round"
        />

        <path
          d="M43 24V54"
          stroke="url(#metal-dark)"
          strokeWidth="2"
          opacity="0.75"
          strokeLinecap="round"
        />

        {/* left shine */}

        <path
          d="M26 24C27 34 28 46 30 56"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          opacity="0.32"
          strokeLinecap="round"
        />

        {/* right shadow */}

        <path
          d="M46 24C45 35 44 47 42 56"
          stroke="#2A3138"
          strokeWidth="1"
          opacity="0.24"
          strokeLinecap="round"
        />

        {/* PAPER 1 */}

        <path
          d="
            M30 10
            L38 12
            L41 18
            L36 23
            L29 21
            L27 15
            Z
          "
          fill="url(#paper)"
          stroke="#B6BEC7"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        <path
          d="M34 13L36 16L33 18"
          stroke="#C8D0D8"
          strokeWidth="1"
          opacity="0.8"
          strokeLinecap="round"
        />

        {/* PAPER 2 */}

        <path
          d="
            M41 14
            L47 16
            L48 21
            L43 24
            L39 22
            L38 18
            Z
          "
          fill="url(#paper)"
          stroke="#B6BEC7"
          strokeWidth="1"
          strokeLinejoin="round"
          opacity="0.95"
        />

      </g>
    </svg>
  );
}

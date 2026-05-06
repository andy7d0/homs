import { useState, useRef } from "react";
import "./game.css";

  /* ==== MOCK ДАННЫЕ ==== */
  const mockPlayers = [
    {
      id: "1",
      nickname: "Ты",
      avatar: "https://i.pravatar.cc/40?img=1",
      hand: [
        { color: "red", value: "5" },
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
      nickname: "Анна",
      avatar: "https://i.pravatar.cc/40?img=2",
      hand: new Array(5).fill({}),
    },
    {
      id: "3",
      nickname: "Бот",
      avatar: "https://i.pravatar.cc/40?img=3",
      hand: new Array(7).fill({}),
    },

    {
      id: "4",
      nickname: "Бот",
      avatar: "https://i.pravatar.cc/40?img=3",
      hand: new Array(7).fill({}),
    },

    {
      id: "5",
      nickname: "Бот",
      avatar: "https://i.pravatar.cc/40?img=3",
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

  return (
    <div className="game-root">

      {/* HEADER */}
      <div className="game-header">
		<div className="logo-bar">
		    <img
		      src="/hamster.png"
		      alt="logo"
		      className="logo-img"
		    />
		    <span className="logo-text">Mr.Хомс</span>
		  </div>

        <div className="deck">
          {Array.from({ length: Math.min(deckSafe.length, 5) }).map((_, i) => (
            <div
              key={i}
              className="deck-card-layer"
              style={{
                transform: `translate(${i * 2}px, ${-i * 2}px)`
              }}
            />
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
              <img
                src={player.avatar}
                className="player-avatar"
              />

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
		      className={`card card-${card.color}`}
				onClick={() => {
				  setSelectedCard(card);
				  setSelectedFrom("table");
				}}
			>
		      {card.value}
		    </div>
		  ))}
		</div>
      </div>

		{flyingCard && (
		  <div
		    className={`flying-card card card-${flyingCard.card.color}`}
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
		          className={`card card-${card.color}`}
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
		          {card.value}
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
		        <span>{selectedCard.value}</span>

		        <button
		          className="modal-close"
		          onClick={() => noCard()}
		        >
		          ✕
		        </button>
		      </div>

		      {/* BODY */}
		      <div className="modal-body">
		        <div className="modal-value">
		          {selectedCard.value}
		        </div>
		      </div>

		      {/* FOOTER */}
		      {selectedFrom === "hand" && <div className="modal-footer">
		        <button
		          className="play-button"
			      onClick={playCard}
		        >
		          Сделать ход
		        </button>
		      </div>}
		    </div>
		  </div>
		)}
    </div>
  );
}
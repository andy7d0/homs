import React, { useState, useRef } from 'react';
import './game.css';

const createCard = (id) => ({
  id,
  name: `Card ${id}`,
  color: ['red', 'blue', 'green', 'yellow'][id % 4],
});

const generateDeck = (size = 60) => Array.from({ length: size }, (_, i) => createCard(i + 1));

const Card = ({ card, onClick, innerRef }) => (
  <div
    className={`card card-${card.color}`}
    onClick={() => onClick(card)}
    ref={innerRef}
  >
    {card.name}
  </div>
);

export default function CardGameFinal() {
  const [deck] = useState(generateDeck(60));
  const [playerHand, setPlayerHand] = useState(deck.slice(0, 10));
  const [tableCards, setTableCards] = useState(deck.slice(10, 40));

  const players = [
    { id: 1, name: 'Alice', handCount: 5, avatarColor: '#f44336' },
    { id: 2, name: 'Bob', handCount: 4, avatarColor: '#2196f3' },
    { id: 3, name: 'Charlie', handCount: 6, avatarColor: '#4caf50' },
    { id: 4, name: 'Diana', handCount: 3, avatarColor: '#9c27b0' },
    { id: 5, name: 'Eve', handCount: 7, avatarColor: '#ff5722' },
  ];
  const currentTurn = 2;

  const [modalCard, setModalCard] = useState(null);
  const [modalFromHand, setModalFromHand] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [flyCard, setFlyCard] = useState(null);

  const handRefs = useRef({});
  const tableRef = useRef(null);

  const openCard = (card, fromHand = false) => {
    setModalCard(card);
    setModalFromHand(fromHand);
    setAnimating(true);
  };

  const closeModal = () => {
    setAnimating(false);
    setTimeout(() => {
      setModalCard(null);
      setModalFromHand(false);
    }, 300);
  };

  const playCard = () => {
    if (!modalCard) return;
    if (!handRefs.current[modalCard.id] || !tableRef.current) {
      setPlayerHand((prev) => prev.filter((c) => c.id !== modalCard.id));
      setTableCards((prev) => [...prev, modalCard]);
      closeModal();
      return;
    }

    const cardRect = handRefs.current[modalCard.id].getBoundingClientRect();
    const tableRect = tableRef.current.getBoundingClientRect();

    const fly = {
      ...modalCard,
      style: {
        position: 'fixed',
        top: `${cardRect.top}px`,
        left: `${cardRect.left}px`,
        width: `${cardRect.width}px`,
        height: `${cardRect.height}px`,
        transition: 'all 0.5s ease-in-out',
        zIndex: 2000,
      },
    };
    setFlyCard(fly);
    closeModal();

    requestAnimationFrame(() => {
      setFlyCard((prev) => ({
        ...prev,
        style: {
          ...prev.style,
          top: `${tableRect.top + tableRect.height / 2 - cardRect.height / 2}px`,
          left: `${tableRect.left + tableRect.width / 2 - cardRect.width / 2}px`,
        },
      }));
    });

    setTimeout(() => {
      setPlayerHand((prev) => prev.filter((c) => c.id !== modalCard.id));
      setTableCards((prev) => [...prev, modalCard]);
      setFlyCard(null);
    }, 500);
  };

  return (
    <div className="game-independent-container">

	  {/* Логотип хомяка сверху */}
	  <div className="logo-bar">
	    🐹 <span className="logo-text">CardGame</span>
	  </div>

      {/* Верхняя панель: колода + игроки */}
      <div className="top-bar-fixed">
        <div className="deck-fixed">
          <div className="deck">{deck.length} cards left</div>
        </div>
        <div className="players-inline-area">
          {players.map((p) => (
            <div
              key={p.id}
              className={`player-block ${p.id === currentTurn ? 'current-turn' : ''}`}
            >
              <div className="player-avatar" style={{ backgroundColor: p.avatarColor }}></div>
              <div className="player-name">{p.name}</div>
              <div className="player-hand-count">{p.handCount} cards</div>
            </div>
          ))}
        </div>
      </div>

      {/* Стол */}
      <div className="table-area-fixed" ref={tableRef}>
        {tableCards.map((card) => (
          <Card key={card.id} card={card} onClick={() => openCard(card, false)} />
        ))}
      </div>

      {/* Рука игрока */}
      <div className="hand-area-fixed">
        {playerHand.map((card) => (
          <Card
            key={card.id}
            card={card}
            innerRef={(el) => (handRefs.current[card.id] = el)}
            onClick={() => openCard(card, true)}
          />
        ))}
      </div>

      {/* Модальное окно */}
      {modalCard && (
        <div className={`modal-overlay ${animating ? 'open' : 'close'}`} onClick={closeModal}>
          <div className="modal-card-fixed" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal-button" onClick={closeModal}>
              ✕
            </button>
            <div className={`card card-${modalCard.color} modal-card-inner-fixed`}>
              <span className="modal-card-text">{modalCard.name}</span>
            </div>
            {modalFromHand && (
              <button className="play-card-button" onClick={playCard}>
                Сделать ход
              </button>
            )}
          </div>
        </div>
      )}

      {/* Летающая карта */}
      {flyCard && (
        <div
          className={`card card-${flyCard.color}`}
          style={flyCard.style}
        >
          {flyCard.name}
        </div>
      )}
    </div>
  );
}
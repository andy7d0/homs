import React, { useState } from 'react';
import './game.css';

const createCard = (id) => ({
  id,
  name: `Card ${id}`,
  color: ['red', 'blue', 'green', 'yellow'][id % 4],
});

const generateDeck = (size = 60) => Array.from({ length: size }, (_, i) => createCard(i + 1));

const Card = ({ card, onClick }) => (
  <div className={`card card-${card.color}`} onClick={() => onClick(card)}>
    {card.name}
  </div>
);

export default function CardGameWithActions() {
  const [deck] = useState(generateDeck(60));
  const [playerHand, setPlayerHand] = useState(deck.slice(0, 10));
  const [tableCards, setTableCards] = useState(deck.slice(10, 40));

  const players = [
    { id: 1, name: 'Alice', handCount: 5, avatarColor: '#f44336' },
    { id: 2, name: 'Bob', handCount: 4, avatarColor: '#2196f3' },
    { id: 3, name: 'Charlie', handCount: 6, avatarColor: '#4caf50' },
  ];
  const currentTurn = 2;

  const [modalCard, setModalCard] = useState(null);
  const [modalFromHand, setModalFromHand] = useState(false);
  const [animating, setAnimating] = useState(false);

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

    // Перемещаем карту из руки на стол
    setPlayerHand((prev) => prev.filter((c) => c.id !== modalCard.id));
    setTableCards((prev) => [...prev, modalCard]);
    closeModal();
  };

  return (
    <div className="game-container">
      <div className="deck-area">
        <div className="deck">{deck.length} cards left</div>
      </div>

      <div className="other-players-area">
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

      <div className="table-area">
        {tableCards.map((card) => (
          <Card key={card.id} card={card} onClick={() => openCard(card, false)} />
        ))}
      </div>

      <div className="hand-area">
        {playerHand.map((card) => (
          <Card key={card.id} card={card} onClick={() => openCard(card, true)} />
        ))}
      </div>

      {modalCard && (
        <div className={`modal-overlay ${animating ? 'open' : 'close'}`} onClick={closeModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            {/* Закрывающий крестик */}
            <button className="close-modal-button" onClick={closeModal}>✕</button>

            {/* Модальная карта */}
            <div className={`card card-${modalCard.color} modal-card-inner`}>
              <span className="modal-card-text">{modalCard.name}</span>
            </div>

            {/* Кнопка "Сделать ход" если карта из руки */}
            {modalFromHand && (
              <button className="play-card-button" onClick={playCard}>
                Сделать ход
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
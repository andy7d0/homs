import { useState, useRef, useEffect } from "react";
import { pseudoRandom, Logo, CardBack, WoodTexture, TrashBinIcon } from './gameAssets.jsx';

import CardModal from "./CardModal";
import PlayersPopup from "./playersPopup.jsx";
import RulesPopup from './rules.jsx';
import Button from 'web/cmn/button.jsx';
import CaseFileButton from './case.jsx';
import HomsSvg from 'web/assets/homs.svg';
import useSwipe from 'web/cmn/useSwipe.js';

export default function GamePlay({
  gameData,
  myIdSafe,
  isMaster,
  onCommitPlay,
}) {
  const me = gameData?.players?.find(p => String(p.id) === String(myIdSafe));

  const [fadeIn, setFadeIn] = useState(false);
  useEffect(() => { setFadeIn(true); }, []);

  const tableRef = useRef(null);

  const [flyingCard, setFlyingCard] = useState(null);
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedFrom, setSelectedFrom] = useState(null);
  const [selectedCardMeta, setSelectedCardMeta] = useState(null);

  function noCard() {
    setSelectedCard(null);
    setSelectedFrom(null);
    setSelectedCardMeta(null);
  }

  function SelectCard(list, card, index, props) {
    setSelectedCard(card);
    setSelectedFrom(list);
    setSelectedCardMeta({ index, ...props });
  }

  const getCurrentList = () => {
    if (selectedFrom === "line") return gameData?.line ?? [];
    if (selectedFrom === "table") return gameData?.table ?? [];
    if (selectedFrom === "trash") return gameData?.trash ?? [];
    return [];
  };

  const go = (newIndex) => {
    if (!selectedCardMeta) return;
    const list = getCurrentList();
    if (newIndex < 0 || newIndex >= list.length) return;
    setSelectedCard(list[newIndex]);
    setSelectedCardMeta(prev => ({ ...prev, index: newIndex }));
  };

  function goPrev() { go((selectedCardMeta?.index ?? -1) - 1); }
  function goNext() { go((selectedCardMeta?.index ?? -1) + 1); }

  const list = getCurrentList();
  const index = selectedCardMeta?.index ?? -1;
  const hasPrev = index > 0;
  const hasNext = index < list.length - 1;

  const { onTouchStart, onTouchEnd } = useSwipe({
    onSwipeLeft: goNext,
    onSwipeRight: goPrev,
  });

  const handlePlay = () => {
    if (selectedFrom !== "line" || !selectedCard || !selectedCardMeta) return;

    const { x, y, width, height, index } = selectedCardMeta;
    const tableRect = tableRef.current.getBoundingClientRect();
    const last = {
      x: tableRect.left + tableRect.width / 2 - width / 2,
      y: tableRect.top + tableRect.height / 2 - height / 2,
    };

    noCard();

    setFlyingCard({
      card: selectedCard,
      x: last.x,
      y: last.y,
      width,
      height,
      deltaX: x - last.x,
      deltaY: y - last.y,
      index,
      ownerId: myIdSafe,
    });
  };

  const handleFlyEnd = () => {
    if (!flyingCard) return;
    const { card, index, ownerId } = flyingCard;
    onCommitPlay(card, index, ownerId);
    setFlyingCard(null);
    noCard();
  };

  return (
    <div className="game-root"
      style={{
        transition: "opacity 1.2s ease",
        opacity: fadeIn ? 1 : 0,
      }}
    >
      {/* HEADER */}
      <div className="game-header">
        <div className="logo-bar">
          <span className="rounded-icon"
            style={{ width: 56, height: 56, marginTop: 20 }}
          >
            <HomsSvg width="80px" height="80px" />
          </span>
          {Logo}
        </div>

        <div className="deck">
          {Array.from({ length: Math.min((gameData?.deck || []).length, 5) }).map((_, i) => (
            <div
              key={i}
              className="deck-card-layer card-back"
              style={{
                transform: `translate(${i * 2}px, ${-i * 2}px)`
              }}
            ><CardBack /></div>
          ))}
          <div className="deck-count">{(gameData?.deck || []).length}</div>
        </div>
      </div>

      <div className="game-case-title">
        {gameData?.title}
      </div>

      <div className="players-panel">
        <PlayersPopup
          players={gameData?.players ?? []}
          currentPlayerId={(gameData?.players ?? [])[gameData?.currentTurn || 0]?.id}
          myPlayerId={myIdSafe}
          masterId={gameData?.master}
        />

        <CaseFileButton gameData={gameData} />

        {!!(gameData?.trash ?? []).length && isMaster && (
          <Button variant="green"
            onClick={() => SelectCard('trash', (gameData?.trash ?? [])[0], 0)}
          >
            <TrashBinIcon size={18} />
          </Button>
        )}

        <RulesPopup nickname={me?.nickname} />
      </div>

      {/* СТОЛ */}
      <div className="game-area">
        <div className="table-area" ref={tableRef}>
          {(gameData?.table ?? []).map((card, i) => (
            <div
              key={i}
              className={`card table-card card-${card.color}`}
              style={{
                transform: `rotate(${(pseudoRandom(i) - 0.5) * 2 * 5}deg)
                  translate(${(pseudoRandom(i) - 0.5) * 2 * 3}px, ${(pseudoRandom(i) - 0.5) * 2 * 3}px)`
              }}
              onClick={() => SelectCard("table", card, i)}
            >
              <div className="card-stamp">№{card.value}</div>
            </div>
          ))}
        </div>
      </div>

      {flyingCard && (
        <div
          className={`flying-card card line-card card-${flyingCard.card.color}`}
          style={{
            left: flyingCard.x,
            top: flyingCard.y,
            width: flyingCard.width,
            height: flyingCard.height,
            transform: `translate(${flyingCard.deltaX}px, ${flyingCard.deltaY}px)`
          }}
          ref={(el) => {
            if (!el) return;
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

      {/* ЛИНИЯ */}
      <div className="line-wrapper">
        <WoodTexture />
        <div className="line-area">
          {(gameData?.line ?? []).length ? (
            gameData.line.map((card, i) => (
              <div
                key={i}
                className={`card line-card card-${card.color}`}
                style={{
                  transform: `rotate(${(pseudoRandom(i) - 0.5) * 2 * 2}deg)
                    translate(${(pseudoRandom(i) - 0.5) * 2 * 3}px, ${(pseudoRandom(i) - 0.5) * 2 * 3}px)`
                }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  SelectCard("line", card, i, {
                    x: rect.left,
                    y: rect.top,
                    width: rect.width,
                    height: rect.height,
                  });
                }}
              >
                <div className="card-stamp">№{card.value}</div>
              </div>
            ))
          ) : (
            <div className="empty-line">Нет карт</div>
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
        isMaster={isMaster}
        onClose={noCard}
        onPrev={goPrev}
        onNext={goNext}
        onPlay={handlePlay}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      />
    </div>
  );
}

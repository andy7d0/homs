import { useState } from "react";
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
  me,
  selectedCard,
  selectedFrom,
  selectedCardMeta,
  hasPrev,
  hasNext,
  fadeIn,
  onSelectCard,
  onNoCard,
  onGoPrev,
  onGoNext,
  onCommitPlay,
  tableRef,
}) {
  const { onTouchStart, onTouchEnd } = useSwipe({
    onSwipeLeft: onGoNext,
    onSwipeRight: onGoPrev,
  });

  const [flyingCard, setFlyingCard] = useState(null);

  const handlePlay = () => {
    if (selectedFrom !== "hand" || !selectedCard || !selectedCardMeta) return;

    const { x, y, width, height, index } = selectedCardMeta;
    const tableRect = tableRef.current.getBoundingClientRect();
    const last = {
      x: tableRect.left + tableRect.width / 2 - width / 2,
      y: tableRect.top + tableRect.height / 2 - height / 2,
    };

    onNoCard();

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
    onNoCard();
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

      <div className="players-panel">
        <PlayersPopup
          players={gameData?.players ?? []}
          currentPlayerId={(gameData?.players ?? [])[gameData?.currentTurn || 0]?.id}
          myPlayerId={myIdSafe}
          masterId={gameData?.master}
        />

        <CaseFileButton />

        {!!(gameData?.trash ?? []).length && isMaster && (
          <Button variant="green"
            onClick={() => onSelectCard('trash', (gameData?.trash ?? [])[0], 0)}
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
              onClick={() => onSelectCard("table", card, i)}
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
                style={{
                  transform: `rotate(${(pseudoRandom(i) - 0.5) * 2 * 2}deg)
                    translate(${(pseudoRandom(i) - 0.5) * 2 * 3}px, ${(pseudoRandom(i) - 0.5) * 2 * 3}px)`
                }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  onSelectCard("hand", card, i, {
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
        isMaster={isMaster}
        onClose={onNoCard}
        onPrev={onGoPrev}
        onNext={onGoNext}
        onPlay={handlePlay}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      />
    </div>
  );
}

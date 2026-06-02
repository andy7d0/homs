import { useState, useRef, useEffect } from "react";
import { pseudoRandom, Logo, CardBack, WoodTexture } from './gameAssets.jsx';
import { confirm } from 'azlib/components/controls.jsx';

import CardModal from "./CardModal";
import PlayersPopup from "./playersPopup.jsx";
import RulesPopup from './rules.jsx';
import VictorianButton from 'web/cmn/button.jsx';
import CaseFileButton from './case.jsx';
import Questions from './Questions.jsx';
// oxlint-disable-next-line import/no-unassigned-import
import './questions.css';
import HomsSvg from 'web/assets/homs.svg';
import ReactMarkdown from 'react-markdown';
import homsImg1 from 'web/assets/homses/1.png';
import homsImg2 from 'web/assets/homses/2.png';
import homsImg3 from 'web/assets/homses/3.png';
import homsImg4 from 'web/assets/homses/4.png';
import homsImg5 from 'web/assets/homses/5.png';
import homsImg6 from 'web/assets/homses/6.png';
import useSwipe from 'web/cmn/useSwipe.js';

const getRating = (score) => {
  if (score == null) return null;
  if (score >= 23) return { title: 'Великий Хомс', desc: 'блестящее расследование, почти без ошибок.', img: 1 };
  if (score >= 19) return { title: 'Смышленый Хомс', desc: 'очень хороший детектив, но пара промахов есть.', img: 2 };
  if (score >= 15) return { title: 'Проницательный Хомс', desc: 'твёрдый середняк, главное раскрыл.', img: 3 };
  if (score >= 10) return { title: 'Старательный Хомс', desc: 'кое-что понял, но многого не заметил.', img: 4 };
  if (score >= 5) return { title: 'Рассеянный Хомс', desc: 'часто ошибался, улики перепутал.', img: 5 };
  return { title: 'Хомс Тугодум', desc: 'расследование провалено.', img: 6 };
};

export default function GamePlay({
  gameData,
  myIdSafe,
  isMaster,
  onCommitTrash,
  onAnswerQuestions,
  onAnswerQuestion,
  onGoToQuestion,
  onFinishQuestions,
  onNavigate,
}) {
  const me = gameData?.players?.find(p => String(p.id) === String(myIdSafe));

  const [fadeIn, setFadeIn] = useState(false);
  useEffect(() => { setFadeIn(true); }, []);

  const lineRef = useRef(null);
  const tableRef = useRef(null);

  const [flyingCards, setFlyingCards] = useState(null);
  const flyDoneRef = useRef(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedFrom, setSelectedFrom] = useState(null);
  const [selectedCardMeta, setSelectedCardMeta] = useState(null);

  const isAnswering = gameData?.state === 'answering';
  const isDone = gameData?.state === 'done';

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

  const tableCards = gameData?.table ?? [];
  const rowsNoOverlap = 4;
  const rowsWanted = Math.max(rowsNoOverlap, Math.ceil(tableCards.length / 4));
  const [showAnswersModal, setShowAnswersModal] = useState(false);
  const [showRevelationModal, setShowRevelationModal] = useState(false);

  // Early returns AFTER all hooks — must not be before any hook call
  if (isAnswering) {
    const questions = gameData?.questions ?? [];
    if (questions.length === 0) return <div className="game-root"><div className="loading">Нет вопросов</div></div>;
    return <Questions questions={questions} initialQuestion={gameData.currentQuestion ?? 0} initialAnswers={gameData.answers ?? []} onAnswer={onAnswerQuestion} onGoToQuestion={onGoToQuestion} onFinish={onFinishQuestions} />;
  }

  if (isDone) {
    const questions = gameData?.questions ?? [];
    const checkResults = gameData?.checkResults;
    const totalScore = gameData?.totalScore;

    const rating = getRating(totalScore);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px 16px', boxSizing: 'border-box', background: 'linear-gradient(180deg, rgba(0,0,0,0.75) 0%, rgba(30,15,5,0.85) 100%)', color: '#f7f1e7' }}>


        <div style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 28, textAlign: 'center', marginBottom: 12 }}>
          Итоги
        </div>

        {rating && (
          <div style={{ marginBottom: 32, textAlign: 'center' }}>
            <div style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 64, fontWeight: 600, color: '#c4a56e', lineHeight: 1 }}>
              {totalScore}
            </div>
            <div style={{ fontFamily: '"Cinzel", serif', fontSize: 16, letterSpacing: 2, color: '#a08960', marginBottom: 16 }}>
              очков
            </div>
            {rating.img && (
              <img
                src={[null, homsImg1, homsImg2, homsImg3, homsImg4, homsImg5, homsImg6][rating.img]}
                alt={rating.title}
                style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', marginBottom: 16, border: '2px solid #c4a56e' }}
              />
            )}
            <div style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 36, color: '#c4a56e', marginBottom: 4 }}>
              Вы — {rating.title}
            </div>
            <div style={{ fontFamily: '"Libre Baskerville", serif', fontSize: 14, color: '#a08960', maxWidth: 400, margin: '0 auto' }}>
              {rating.desc}
            </div>
          </div>
        )}

        {checkResults && questions.length > 0 && (
          <>
            <VictorianButton variant="green" onClick={() => setShowAnswersModal(true)}>
              Ответы
            </VictorianButton>

            {showAnswersModal && (
              <div
                style={{
                  position: 'fixed', inset: 0, zIndex: 1000,
                  background: 'rgba(0,0,0,0.85)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: 16,
                }}
                onClick={() => setShowAnswersModal(false)}
              >
                <div
                  style={{
                    background: '#1a0f0a', border: '1px solid #c4a56e', borderRadius: 12,
                    maxWidth: 560, width: '100%', maxHeight: '80vh', overflowY: 'auto',
                    padding: 24,
                  }}
                  onClick={e => e.stopPropagation()}
                >
                  <div style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22, color: '#c4a56e', textAlign: 'center', marginBottom: 16 }}>
                    Разбор ответов
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {questions.map((q, i) => {
                      const r = checkResults[i];
                      const isCorrect = r?.correct;
                      const userAnswer = gameData?.answers?.[i];
                      const correctOptions = r?.correct_options ?? [];
                      return (
                        <div key={i} className={`questions-result-item ${isCorrect ? 'correct' : 'wrong'}`}>
                          <div className={`questions-result-number ${isCorrect ? 'correct' : 'wrong'}`}>
                            {isCorrect ? '✓' : '✗'}
                          </div>
                          <div className="questions-result-content">
                            <div className="questions-result-text">{q.text}</div>
                            {userAnswer != null && (
                              <div className={`questions-result-answer ${isCorrect ? '' : 'wrong'}`}>
                                {q.options[userAnswer]}
                              </div>
                            )}
                            {!isCorrect && correctOptions.length > 0 && (
                              <div className="questions-result-correct">
                                {correctOptions.map((ci, _idx) => q.options[ci]).join(', ')}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {gameData?.revelation && (
          <>
            <div style={{ marginTop: 12 }}>
              <VictorianButton variant="gold" onClick={() => setShowRevelationModal(true)}>
                А на самом деле…
              </VictorianButton>
            </div>

            {showRevelationModal && (
              <div
                style={{
                  position: 'fixed', inset: 0, zIndex: 1000,
                  background: 'rgba(0,0,0,0.85)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: 16,
                }}
                onClick={() => setShowRevelationModal(false)}
              >
                <div
                  style={{
                    background: '#1a0f0a', border: '1px solid #c4a56e', borderRadius: 12,
                    maxWidth: 560, width: '100%', maxHeight: '80vh', overflowY: 'auto',
                    padding: 24,
                  }}
                  onClick={e => e.stopPropagation()}
                >
                  <div style={{ fontFamily: '"Cormorant Garamond", serif', fontSize: 22, color: '#c4a56e', textAlign: 'center', marginBottom: 16 }}>
                    А на самом деле…
                  </div>
                  <div style={{ fontFamily: '"Libre Baskerville", serif', fontSize: 15, color: '#f7f1e7', lineHeight: 1.7 }}>
                    <ReactMarkdown>{gameData.revelation}</ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        <div style={{ marginTop: 24 }}>
          <VictorianButton variant="gold" onClick={() => onNavigate('/')}>
            Начать заново
          </VictorianButton>
        </div>
      </div>
    );
  }

  const handleTrash = async () => {
    if (selectedFrom !== 'line' || !selectedCard || !selectedCardMeta) return;
    if (!await confirm('Сбросить эту карту? Она уйдёт в стол и не вернётся.')) return;
    const trashIndex = selectedCardMeta.index;
    const line = gameData?.line ?? [];
    const lineEl = lineRef.current;
    const tableEl = tableRef.current;
    if (!lineEl || !tableEl) return;

    const cardEls = lineEl.querySelectorAll('.line-card');
    const tableRect = tableEl.getBoundingClientRect();

    const flights = [];
    line.forEach((card, i) => {
      const el = cardEls[i];
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const destKey = i === trashIndex ? 'trash' : 'table';
      flights.push({
        card,
        key: i,
        destKey,
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
        deltaX: 0,
        deltaY: 0,
      });
    });

    // Calculate destinations
    const tableCX = tableRect.left + tableRect.width / 2;
    const tableCY = tableRect.top + tableRect.height / 2;
    flights.forEach((f, i) => {
      if (f.destKey === 'table') {
        const dx = tableCX - f.width / 2 + (pseudoRandom(i) - 0.5) * 20;
        const dy = tableCY - f.height / 2 + (pseudoRandom(i + 100) - 0.5) * 20;
        f.deltaX = dx - f.x;
        f.deltaY = dy - f.y;
      } else {
        // trash: fly up-right corner
        f.deltaX = window.innerWidth - f.x - f.width;
        f.deltaY = -f.y - 80;
      }
    });

    noCard();
    flyDoneRef.current = false;
    setFlyingCards(flights);
  };

  const handleFlyEnd = () => {
    if (flyDoneRef.current) return;
    flyDoneRef.current = true;
    if (!flyingCards) return;
    const trashIndex = flyingCards.find(f => f.destKey === 'trash')?.key;
    setFlyingCards(null);
    if (trashIndex != null) onCommitTrash(trashIndex);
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
          {(gameData?.deck || []).length > 0 && (
            <div className="deck-count">{(gameData?.deck || []).length}</div>
          )}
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

        {!!(gameData?.trash ?? []).length  && (
          <button type="button"
            className="players-toggle wine"
            onClick={() => SelectCard('trash', (gameData?.trash ?? [])[0], 0)}
          >
            Сброс
            <span className="corner tl" />
            <span className="corner tr" />
            <span className="corner bl" />
            <span className="corner br" />
          </button>
        )}

        <RulesPopup nickname={me?.nickname} />
      </div>

      {/* СТОЛ */}
      <div className="game-area">
        <div className="table-area" ref={tableRef} style={{ '--rows-wanted': rowsWanted }}>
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

      {flyingCards && (
        <>
          {flyingCards.map((f) => (
            <div
              key={f.key}
              className={`flying-card card line-card card-${f.card.color}`}
              style={{
                left: f.x,
                top: f.y,
                width: f.width,
                height: f.height,
                transform: `translate(${f.deltaX}px, ${f.deltaY}px)`,
                transitionDelay: `${f.key * 50}ms`,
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
              <div className="card-stamp">№{f.card.value}</div>
            </div>
          ))}
        </>
      )}

      {/* ЛИНИЯ */}
      <div className="line-wrapper">
        <WoodTexture />
        <div className="line-area" ref={lineRef} style={flyingCards ? { visibility: 'hidden' } : undefined}>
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
          ) : !(gameData?.deck ?? []).length && onAnswerQuestions ? (
            <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
              <VictorianButton variant="green" onClick={onAnswerQuestions}>
                Ответить на вопросы
              </VictorianButton>
            </div>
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
        onTrash={handleTrash}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      />
    </div>
  );
}

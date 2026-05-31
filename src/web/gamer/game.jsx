import { useState, useRef, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { api_get, api_post } from 'azlib/api.mjs';
import { getPeerCode, getGlobalUniqueCode } from 'azlib/common.mjs';

import useSwipe from 'web/cmn/useSwipe.js';
import { confirm } from 'azlib/components/controls.jsx';

import WaitingRoom from './WaitingRoom.jsx';
import LateScreen from './LateScreen.jsx';
import GamePlay from './GamePlay.jsx';

import HomsSvg from 'web/assets/homs.svg';

// oxlint-disable-next-line import/no-unassigned-import
import "./game.css";

import { Logo } from './gameAssets.jsx';

export default function Game() {
  const { b: gameId } = useParams();
  const [copied, setCopied] = useState(false);
  const [late, setLate] = useState(false);

  const [loading, setLoading] = useState(true);
  const [gameData, setGameData] = useState(null);

  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedFrom, setSelectedFrom] = useState(null); // "hand" | "table"
  const [selectedCardMeta, setSelectedCardMeta] = useState(null);
  const [flyingCard, setFlyingCard] = useState(null);



  const tableRef = useRef(null);
  const myIdSafe = getPeerCode();
  const pollIntervalRef = useRef(null);
  const versionRef = useRef('');

  const mutateWithCAS = useCallback(async (route, buildNewState, startFrom) => {
    let current = startFrom;
    while (true) {
      const oldVersion = current?.version ?? "";
      const newVersion = getGlobalUniqueCode();
      const newState = buildNewState(current);
      newState.version = newVersion;

      const result = await api_post(route, {
        game_id: gameId,
        new_state: newState,
        old_version: oldVersion,
      });

      if (result.version === newVersion) {
        versionRef.current = result.version;
        setGameData(result);
        return result;
      }
      // conflict — rebase on server's state and retry
      current = result;
    }
  }, [gameId]);

  useEffect(() => {
    if (!gameId) return;

    let cancelled = false;

    const load = async () => {
      try {
        const state = await api_get('/ext/gamer/game-op~read', { game_id: gameId });
        if (cancelled) return;

        const myId = getPeerCode();
        const alreadyIn = state?.players?.some(p => String(p.id) === String(myId));

        if (state?.state === 'waiting' && !alreadyIn && String(state?.master) !== String(myId)) {
          // попробуем присоединиться через CAS
          try {
            await mutateWithCAS('/ext/gamer/game-op~join', s => ({
              ...s,
              players: [...(s.players ?? []), { id: myId, hand: [] }]
            }), state);
            if (cancelled) return;
            setLoading(false);
            return;
          } catch (joinErr) {
            console.error('Failed to join game:', joinErr);
            // fall through — покажем что есть
          }
        }

        if (state?.state !== 'waiting' && !alreadyIn) {
          setLate(true);
        }

        setGameData(state);
        setLoading(false);
      } catch (err) {
        console.error('Failed to load game:', err);
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [gameId, mutateWithCAS]);

  // — periodic pool from server —
  useEffect(() => {
    if (!gameId || loading || late) return;

    const poll = async () => {
      try {
        const state = await api_get('/ext/gamer/game-op~read', { game_id: gameId });
        if (!state || state.version === versionRef.current) return;

        // перепроверим, не стали ли мы опоздавшими
        const myId = getPeerCode();
        const inPlayers = state?.players?.some(p => String(p.id) === String(myId));
        if (state?.state !== 'waiting' && !inPlayers) {
          setLate(true);
          return;
        }

        versionRef.current = state.version;
        setGameData(state);
      } catch (err) {
        // тихий сбой — повторим в следующем тике
        console.debug('poll failed', err);
      }
    };

    pollIntervalRef.current = setInterval(poll, 2000);
    return () => { clearInterval(pollIntervalRef.current); };
  }, [gameId, loading, late, mutateWithCAS]);

  // обновляем versionRef при ручных мутациях (CAS уже вернул свежий state)
  useEffect(() => {
    if (gameData?.version) versionRef.current = gameData.version;
  }, [gameData?.version]);

  const me = gameData?.players?.find(
    (p) => String(p.id) === String(myIdSafe)
  );

  const isMaster = String(gameData?.master) === String(myIdSafe);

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

  setGameData(prev => ({
    ...prev,
    players: prev.players?.map(p =>
      String(p.id) !== String(ownerId) ? p
        : { ...p, hand: p.hand?.toSpliced(index, 1) ?? [] }
    ),
    table: [...(prev.table ?? []), card]
  }));

  setFlyingCard(null);
  noCard();
};

const getCurrentList = () => {
  if (selectedFrom === "hand") {
    const me = gameData?.players?.find(p => String(p.id) === String(myIdSafe));
    return me?.hand || [];
  }
  if (selectedFrom === "table") return gameData?.table ?? [];
  if(selectedFrom === "trash") return gameData?.trash ?? [];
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

const { onTouchStart, onTouchEnd } = useSwipe({
  onSwipeLeft: goNext,
  onSwipeRight: goPrev,
});


  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const [fadeIn, setFadeIn] = useState(false);
  useEffect(()=>{
    setFadeIn(true)
  },[])

  if (loading) return <div className="game-root"><div className="loading">Loading game...</div></div>;

  if (late) {
    return (
      <div className="game-root">
        <div className="game-header">
          <div className="logo-bar">
            <span className="rounded-icon" style={{width:56, height: 56, marginTop:20}}>
              <HomsSvg width="80px" height="80px" />
            </span>
            {Logo}
          </div>
        </div>
        <LateScreen />
      </div>
    );
  }

  const startInvestigation = async () => {
    if (!gameData) return;
    if (!await confirm('Все игроки в сборе? Начать расследование?')) return;
    try {
      await mutateWithCAS('/ext/gamer/game-op~save', s => ({
        ...s,
        state: 'investigation'
      }), gameData);
    } catch (err) {
      console.error('Failed to start investigation:', err);
    }
  };

  if (gameData?.state === 'waiting') {
    return (
      <div className="game-root">
        <div className="game-header">
          <div className="logo-bar">
            <span className="rounded-icon" style={{width:56, height: 56, marginTop:20}}>
              <HomsSvg width="80px" height="80px" />
            </span>
            {Logo}
          </div>
        </div>
        <WaitingRoom
          players={gameData?.players ?? []}
          currentPlayerId={gameData?.currentTurn}
          myPlayerId={myIdSafe}
          masterId={gameData?.master}
          isMaster={isMaster}
          copied={copied}
          onCopyLink={handleCopyLink}
          onStartInvestigation={startInvestigation}
        />
      </div>
    );
  }

  return (
    <GamePlay
      gameData={gameData}
      gamePlayers={gameData?.players ?? []}
      gameTable={gameData?.table ?? []}
      gameTrash={gameData?.trash ?? []}
      myIdSafe={myIdSafe}
      isMaster={isMaster}
      me={me}
      selectedCard={selectedCard}
      selectedFrom={selectedFrom}
      selectedCardMeta={selectedCardMeta}
      hasPrev={hasPrev}
      hasNext={hasNext}
      fadeIn={fadeIn}
      flyingCard={flyingCard}
      onSelectCard={SelectCard}
      onNoCard={noCard}
      onPlayCard={playCard}
      onGoPrev={goPrev}
      onGoNext={goNext}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onFlyEnd={handleFlyEnd}
      tableRef={tableRef}
    />
  );
}

import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api_get, api_post } from 'azlib/api.mjs';
import { getPeerCode, getGlobalUniqueCode } from 'azlib/common.mjs';

import { confirm } from 'azlib/components/controls.jsx';

import WaitingRoom from './WaitingRoom.jsx';
import LateScreen from './LateScreen.jsx';
import GamePlay from './GamePlay.jsx';

import { setMasterActiveGame, clearMasterActiveGame } from 'web/user/masterGameStore.mjs';

import HomsSvg from 'web/assets/homs.svg';

// oxlint-disable-next-line import/no-unassigned-import
import "./game.css";
// oxlint-disable-next-line import/no-unassigned-import
import "./case.css";

import { Logo } from './gameAssets.jsx';
import ReactMarkdown from 'react-markdown';
import VictorianButton from 'web/cmn/button.jsx';
import {Stars} from 'web/cmn/Stars.jsx';

export default function Game() {
  const { b: gameId } = useParams();
  const navigate = useNavigate();
  const [late, setLate] = useState(false);

  const [loading, setLoading] = useState(true);
  const [gameData, setGameData] = useState(null);

  const myIdSafe = getPeerCode();
  const pollIntervalRef = useRef(null);
  const versionRef = useRef('');
  const historyRef = useRef([]);

  useEffect(() => {
    window.step_back = async () => {
      const history = historyRef.current;
      if (history.length === 0) {
        console.warn('step_back: история пуста');
        return;
      }
      const prev = history.pop();
      prev.version = getGlobalUniqueCode();
      try {
        const result = await api_post('/ext/gamer/game-op~save', {
          game_id: gameId,
          new_state: prev,
          old_version: gameData?.version ?? '',
        });
        versionRef.current = result.version;
        setGameData(result);
        console.log('step_back: откат выполнен');
      } catch (err) {
        console.error('step_back: ошибка', err);
        historyRef.current.push(prev); // вернуть обратно в историю
      }
    };
    return () => { delete window.step_back; };
  }, [gameId, gameData]);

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
        // сохраняем состояние до мутации для step_back
        historyRef.current.push(JSON.parse(JSON.stringify(current)));
        if (historyRef.current.length > 50) historyRef.current.shift();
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
              players: [...(s.players ?? []), { id: myId }]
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

  // запоминаем/чистим активную игру мастера в IndexedDB
  useEffect(() => {
    if (!gameData || !gameId) return;
    const myId = getPeerCode();
    const isMaster = String(gameData.master) === String(myId);
    if (!isMaster) return;
    if (gameData.state === 'done') {
      clearMasterActiveGame().catch(err => console.debug('clear active game', err));
    } else {
      setMasterActiveGame(gameId, gameData.game_type).catch(err => console.debug('save active game', err));
    }
  }, [gameId, gameData]);

  const isMaster = String(gameData?.master) === String(myIdSafe);

const LINE_SIZE = 5;

const commitTrash = async (index) => {
  try {
    await mutateWithCAS('/ext/gamer/game-op~save', s => {
      const line = s.line ?? [];
      const card = line[index];
      const rest = line.filter((_, i) => i !== index);
      const dealt = (s.deck ?? []).slice(0, LINE_SIZE);
      const deck = (s.deck ?? []).slice(LINE_SIZE);
      return {
        ...s,
        deck,
        trash: [...(s.trash ?? []), card],
        table: [...(s.table ?? []), ...rest],
        line: dealt,
      };
    }, gameData);
  } catch (err) {
    console.error('Failed to commit trash:', err);
  }
};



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

  const openCaseFile = async () => {
    if (!gameData) return;
    if (!await confirm('Все игроки в сборе? Начать расследование?')) return;
    try {
      await mutateWithCAS('/ext/gamer/game-op~save', s => ({
        ...s,
        state: 'description',
      }), gameData);
    } catch (err) {
      console.error('Failed to open case file:', err);
    }
  };

  const startInvestigation = async () => {
    if (!gameData) return;
    try {
      await mutateWithCAS('/ext/gamer/game-op~save', s => {
        const dealt = (s.deck ?? []).slice(0, LINE_SIZE);
        const rest = (s.deck ?? []).slice(LINE_SIZE);
        return {
          ...s,
          state: 'investigation',
          deck: rest,
          line: dealt,
        };
      }, gameData);
    } catch (err) {
      console.error('Failed to start investigation:', err);
    }
  };

  const answerQuestions = async () => {
    if (!gameData) return;
    try {
      await mutateWithCAS('/ext/gamer/game-op~save', s => ({
        ...s,
        state: 'answering',
        currentQuestion: 0,
        answers: [],
      }), gameData);
    } catch (err) {
      console.error('Failed to start answering:', err);
    }
  };

  const answerQuestion = async (questionIndex, optionIndex) => {
    if (!gameData) return;
    try {
      await mutateWithCAS('/ext/gamer/game-op~save', s => {
        const answers = [...(s.answers ?? [])];
        answers[questionIndex] = optionIndex;
        return { ...s, answers };
      }, gameData);
    } catch (err) {
      console.error('Failed to save answer:', err);
    }
  };

  const goToQuestion = async (questionIndex) => {
    if (!gameData) return;
    try {
      await mutateWithCAS('/ext/gamer/game-op~save', s => ({
        ...s,
        currentQuestion: questionIndex,
      }), gameData);
    } catch (err) {
      console.error('Failed to go to question:', err);
    }
  };

  const checkAnswers = async (answers) => {
    if (!gameId || !answers) return null;
    try {
      console.log('checkAnswers: calling API', gameId, answers);
      const result = await api_post('/ext/gamer/game-check~check', {
        game_id: gameId,
        answers: answers,
      });
      console.log('checkAnswers: result', result);
      return result;
    } catch (err) {
      console.error('checkAnswers: FAILED', err);
      return null;
    }
  };

  const finishQuestions = async (answers) => {
    if (!gameData) return;
    console.log('finishQuestions: called with answers', answers);
    const checkResult = await checkAnswers(answers);
    console.log('finishQuestions: checkResult', checkResult);
    try {
      const newState = await mutateWithCAS('/ext/gamer/game-op~save', s => ({
        ...s,
        state: 'done',
        checkResults: checkResult?.results ?? null,
        correctCount: checkResult?.correct_count ?? null,
        totalScore: checkResult?.total_score ?? null,
        trashScore: checkResult?.trash_score ?? null,
        revelation: checkResult?.revelation ?? null,
      }), gameData);
      console.log('finishQuestions: newState saved', newState?.state, newState?.checkResults);
    } catch (err) {
      console.error('finishQuestions: CAS failed', err);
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
          myPlayerId={myIdSafe}
          masterId={gameData?.master}
          isMaster={isMaster}
          onStartInvestigation={openCaseFile}
        />
      </div>
    );
  }

  if (gameData?.state === 'description') {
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
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px 24px 32px',
          background: 'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(20,10,5,0.9) 100%)',
        }}>
          <div className="case-popup" style={{
            position: 'static',
            maxHeight: 'none',
            width: 'min(92vw, 760px)',
            animation: 'none',
          }}>
            <div className="case-topline" />
            <div className="case-stamp">CONFIDENTIAL</div>
            <div className="case-header">
              <div className="case-label">CASE FILE</div>
              <h1>{gameData?.title}</h1>
              {gameData?.difficulty && <Stars count={gameData.difficulty} size={16} />}
            </div>
            <div className="case-content">
              {gameData?.description ? (
                <ReactMarkdown>{gameData.description}</ReactMarkdown>
              ) : (
                <p>No description available.</p>
              )}
            </div>
            <div className="case-footer">
              <div className="case-seal">Detective Bureau</div>
            </div>
          </div>
          <div style={{marginTop: 24}}>
            <VictorianButton variant="gold" onClick={startInvestigation}>
              Взять дело
            </VictorianButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <GamePlay
      gameData={gameData}
      myIdSafe={myIdSafe}
      isMaster={isMaster}
      onCommitTrash={commitTrash}
      onAnswerQuestions={answerQuestions}
      onAnswerQuestion={answerQuestion}
      onGoToQuestion={goToQuestion}
      onFinishQuestions={finishQuestions}
      onNavigate={navigate}
    />
  );
}

import { useState } from "react";

// oxlint-disable-next-line import/no-unassigned-import
import './playersPopup.css'

import PlayerList from 'web/cmn/PlayerList.jsx';

export default function PlayersPopup({
  players,
  currentPlayerId,
  myPlayerId,
  masterId
}) {
  const [open, setOpen] = useState(false);

  // const [aa,]

  const currentPlayer = players.find(
    (p) => p.id === currentPlayerId
  );

  const isMaster = String(currentPlayerId) === String(masterId);

  return (
    <>
      {/* BUTTON */}
      <button
        className="players-toggle"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="players-toggle-label">
          Ход:
        </span>

        <span className="players-toggle-name">
          {currentPlayer?.nickname ?? "—"}
        </span>

        {isMaster && (
          <span className="master-badge">
            M
          </span>
        )}

        <span className="corner tl" />
        <span className="corner tr" />
        <span className="corner bl" />
        <span className="corner br" />
      </button>

      {/* OVERLAY */}
      {open && (
        <div
          className="players-popup-overlay"
          onClick={() => setOpen(false)}
        >
          <div
            className="players-popup"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="players-popup-header">
              Детективы <span className="players-count" key={players.length}>{players.length}</span>
            </div>

            <PlayerList
                players={players}
                currentPlayerId={currentPlayerId}
                myPlayerId={myPlayerId}
                masterId={masterId}
              />
          </div>
        </div>
      )}
    </>
  );
}

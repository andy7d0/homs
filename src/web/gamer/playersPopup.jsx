import { useState } from "react";

// oxlint-disable-next-line import/no-unassigned-import
import './playersPopup.css'

import Ava from  'web/assets/ava.svg'

const colors = [
  "#BFD9FF", // голубой
  "#BFE8FF", // циан
  "#BFFFF3", // бирюзовый
  "#BFFFE0", // мятный
  "#CCFFBF", // лаймовый
  "#E6FFBF", // жёлто-зелёный
  "#FFF0BF", // светло-жёлтый
  "#FFD9BF", // персиковый
  "#FFBFBF", // мягкий красный
  "#FFBFE6", // розовый
  "#D9BFFF", // лавандовый
  "#CFCBFF"  // холодный фиолетовый
];

export default function PlayersPopup({
  players,
  currentPlayerId,
  myPlayerId
}) {
  const [open, setOpen] = useState(false);

  // const [aa,]
  const [search, setSearch] = useState("");
  const [playerData, setPlayerData] = useState({});
  const currentPlayer = players.find(
    (p) => p.id === currentPlayerId
  );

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
              Игроки
            </div>

            <div className="players-popup-list">
              {players.map((player) => (
                <div
                  key={player.id}
                  className={[
                    "player-popup-item",
                    player.id === myPlayerId ? "me" : "",
                    player.id === currentPlayerId
                      ? "current-turn"
                      : ""
                  ].join(" ")}
                >
                  <span className="rounded-icon player-avatar"
                    style={{width:44, height: 44
                      , background: colors[player.color]
                      , border: `3px solid ${colors[player.color]}`
                    }}
                  ><Ava width="50" height="50"
                  /></span>

                  <div className="player-info">
                    <div className="player-name">
                      {player.nickname}
                    </div>
                  </div>

                  {player.id === currentPlayerId && (
                    <div className="turn-badge">
                      ●
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import Ava from 'web/assets/ava.svg';

const colors = [
  "#BFD9FF", "#BFE8FF", "#BFFFF3", "#BFFFE0",
  "#CCFFBF", "#E6FFBF", "#FFF0BF", "#FFD9BF",
  "#FFBFBF", "#FFBFE6", "#D9BFFF", "#CFCBFF"
];

export default function PlayerList({ players, currentPlayerId, myPlayerId, masterId }) {
  return (
    <div className="players-popup-list">
      {players.map((player, i) => (
        <div
          key={player.id}
          className={[
            "player-popup-item",
            player.id === myPlayerId ? "me" : "",
            player.id === currentPlayerId ? "current-turn" : ""
          ].filter(Boolean).join(" ")}
          style={{ animationDelay: `${0.03 + i * 0.04}s` }}
        >
          <span className="rounded-icon player-avatar"
            style={{
              width: 44, height: 44,
              background: colors[player.color],
              border: `3px solid ${colors[player.color]}`
            }}
          ><Ava width="50" height="50" /></span>

          <div className="player-info">
            <div className="player-name">
              {player.nickname}
              {String(player.id) === String(masterId) && (
                <span className="master-badge">M</span>
              )}
            </div>
          </div>

          {player.id === currentPlayerId && (
            <div className="turn-badge">●</div>
          )}
        </div>
      ))}
    </div>
  );
}

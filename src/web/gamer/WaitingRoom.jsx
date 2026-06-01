import { useState } from "react";
import PlayerList from 'web/cmn/PlayerList.jsx';
import Button from 'web/cmn/button.jsx';

export default function WaitingRoom({
  players,
  myPlayerId,
  masterId,
  isMaster,
  onStartInvestigation,
}) {
  const [copied, setCopied] = useState(false);
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="waiting-players">
        <div className="players-popup-header">Ожидание детективов</div>

        <PlayerList
          players={players}
          myPlayerId={myPlayerId}
          masterId={masterId}
        />

        {isMaster && (
          <div className="master-actions">
            <Button variant="gold" onClick={handleCopyLink}>
              {copied ? 'Скопировано!' : 'Копировать ссылку'}
            </Button>
            <Button onClick={onStartInvestigation}>
              Все в сборе
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

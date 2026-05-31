import PlayerList from 'web/cmn/PlayerList.jsx';
import Button from 'web/cmn/button.jsx';

export default function WaitingRoom({
  players,
  currentPlayerId,
  myPlayerId,
  masterId,
  isMaster,
  copied,
  onCopyLink,
  onStartInvestigation,
}) {
  return (
    <>
      <div className="waiting-players">
        <div className="players-popup-header">Ожидание детективов</div>

        <PlayerList
          players={players}
          currentPlayerId={currentPlayerId}
          myPlayerId={myPlayerId}
          masterId={masterId}
        />

        {isMaster && (
          <div className="master-actions">
            <Button variant="gold" onClick={onCopyLink}>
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

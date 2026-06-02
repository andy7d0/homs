import PlayerList from 'web/cmn/PlayerList.jsx';
import Button from 'web/cmn/button.jsx';
import { alert } from 'azlib/components/controls.jsx';

export default function WaitingRoom({
  players,
  myPlayerId,
  masterId,
  isMaster,
  onStartInvestigation,
}) {
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert('ссылка-приглашение скопирована. отправьте ее другим участникам. перейдя по ней они присоединятся к игре.', { noButton: true });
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
              Копировать ссылку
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

import { useNavigate } from 'react-router-dom';
import VictorianButton from '../cmn/button.jsx';
import { clearMasterActiveGame } from './masterGameStore.mjs';

// баннер уведомления о текущем (незавершённом) расследовании мастера на этом устройстве
// показывает название активной игры + действия:
//   - вернуться к расследованию (всегда)
//   - закрыть дело (всегда)
//   - вернуться к списку игр (если задан пропс backTo)
export default function ActiveGameBanner({ activeGame, games, backTo, backLabel = 'К списку игр' }) {
	const navigate = useNavigate();
	if (!activeGame?.gameId) return null;

	const activeTitle = games?.find(g => g.key === activeGame.gameType)?.title
		?? activeGame.gameType;

	return (
		<div style={{
			margin: '0 0 16px 0',
			padding: '12px 16px',
			background: 'linear-gradient(180deg, rgba(40,25,10,0.95), rgba(25,15,5,0.95))',
			border: '1px solid rgba(180,140,80,0.45)',
			borderRadius: 8,
			color: '#f7f1e7',
			boxShadow: '0 4px 14px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,220,160,0.12)',
		}}>
			<div style={{
				fontFamily: '"Cinzel", serif',
				fontSize: 12,
				letterSpacing: 2,
				textTransform: 'uppercase',
				color: '#c4a56e',
				marginBottom: 6,
			}}>
				Текущее расследование
			</div>
			<div style={{
				fontFamily: '"Cormorant Garamond", serif',
				fontSize: 22,
				fontWeight: 600,
				marginBottom: 12,
				color: '#f7f1e7',
			}}>
				{activeTitle}
			</div>
			<div style={{display:'flex', gap: 8, flexWrap: 'wrap'}}>
				<VictorianButton
					variant="gold"
					style={{flex: 1, minWidth: 160, textAlign: 'center'}}
					onClick={() => navigate(`/g/${activeGame.gameId}`)}
				>
					Вернуться к расследованию
				</VictorianButton>
				<VictorianButton
					variant="wine"
					style={{flex: 1, minWidth: 140, textAlign: 'center'}}
					onClick={() => clearMasterActiveGame().catch(err => console.debug('clear active game', err))}
				>
					Закрыть дело
				</VictorianButton>
				{backTo && (
					<VictorianButton
						variant="green"
						style={{flex: 1, minWidth: 140, textAlign: 'center'}}
						onClick={() => navigate(backTo)}
					>
						← {backLabel}
					</VictorianButton>
				)}
			</div>
		</div>
	);
}

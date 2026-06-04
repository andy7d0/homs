import { Routes, Route } from "react-router-dom"
import AviablePage from './aviable.jsx'
import GameCard from './GameCard.jsx'
import LoginPage from './LoginPage.jsx'


export default function InitPage() {
	return <Routes>
			<Route path="login" element={<LoginPage/>} />

			<Route path="aviable" element={<AviablePage/>} />
			<Route path="aviable/:id" element={<GameCard/>} />
	</Routes>
}


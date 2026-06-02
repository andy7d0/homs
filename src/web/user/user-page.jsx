import {useState, useEffect} from 'react'
import { Routes, Route, Outlet, useParams, Link, useOutletContext } from "react-router-dom"
import AviablePage from './aviable.jsx'
import GameCard from './GameCard.jsx'
import LoginPage from './LoginPage.jsx'
import ProfileCreatePage from './ProfileCreatePage.jsx'

export default function InitPage() {
	return <Routes>
			<Route path="login" element={<LoginPage/>} />
			<Route path="register" element={<ProfileCreatePage/>} />
			<Route path="register/:link" element={<InitRegister/>} />
			<Route path="aviable" element={<AviablePage/>} />
			<Route path="aviable/:id" element={<GameCard/>} />
	</Routes>
}

export function InitRegister() {
	const {link} = useParams()
	const [st,setSt] = useState()
	useEffect(()=>{
		//performRegister(link).then(setSt)
	}, [setSt,link])
	return st === undefined && <div>--- wait ---</div>
				|| st && <div>зарегистрировано! <Link to='/login'>Войти</Link></div>
				|| <div>--- уже есть такой пользователь! <Link to='/login'>Войти</Link></div>
}

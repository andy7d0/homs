import {useState} from 'react'
import {useSearchParams, Link} from "react-router-dom"
import {setAuthToken} from 'azlib/common.mjs'

export default function ProfileCreatePage() {
	const [sp] = useSearchParams()
	const [err, setErr] = useState()

	return (
		<div style={{
			 width: 250
		}}>
			<form onSubmit={async (event)=> {
				event.preventDefault();
				setErr(null)
				const data = new FormData(event.target);
				const pass = data.get('pass')
				if (pass !== data.get('pass2')) {
					setErr('Пароли не совпадают')
					return;
				}
				//await registerLink(login, pass)
			}}>
				Логин: <input name="login" className="padded" wide=""/>
				<br/>
				пароль: <input name="pass" type="password" className="padded" wide=""/>
				<br/>
				пароль еще раз: <input name="pass2" type="password" className="padded" wide=""/>
				<br/><br/><br/>
				<div style={{display:"flex", flexDirection:"column", gap: 10}}>
					<button>Зарегистрироваться</button>
					<div style={{color:"red"}}>{err}</div>
				</div>
			</form>
			<div style={{marginTop: 16}}>
				<Link to="/login">Войти</Link>
			</div>
		</div>
	)
}

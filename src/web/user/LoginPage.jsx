import {useState} from 'react'
import {useSearchParams} from "react-router-dom"
import {setAuthToken} from 'azlib/common.mjs'

export default function LoginPage() {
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
				try {
					const login = data.get('login')
					const {ukey,token} = {}
					await setAuthToken({
						authorization: `Bearer: ${token}`,
						uinfo: {login, ukey}
					});
				} catch(error) {
					console.log(error)
					setErr('неверное имя или пароль')
				}
			}}>
				Логин: <br/> <input name="login" className="padded" wide=""/>
				<br/>
				пароль: <br/> <input name="pass" type="password" className="padded" wide=""/>
				<br/><br/><br/>
				<div style={{display:"flex", flexDirection:"column", gap: 10}}>
					<button>Войти</button>
					<div style={{color:"red"}}>{err}</div>
				</div>
			</form>
		</div>
	)
}

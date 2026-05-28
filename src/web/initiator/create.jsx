import {useState, useEffect, useMemo} from 'react'
import { Routes, Route, Outlet, useOutletContext, useParams, Link, useNavigate, useSearchParams } from "react-router-dom"

import {setAuthToken, subscribe, getLoggedState} from 'azlib/common.mjs'
import AviablePage from './aviable.jsx'
import GameCard from './GameCard.jsx'


//import {getGlobalUniqueCode} from 'azlib/common.mjs'

import {useLocalState, debugSync} from 'azlib/local-db-item.mjs'

export default function InitPage() {
	return <Routes>
		<Route element={<InitiatorLayout/>}>
			<Route index element={<InitiatorIndex/>} />
			<Route path="aviable" element={<AviablePage/>} />
			<Route path="aviable/:id" element={<GameCard/>} />
		</Route>
	</Routes>
}

/*
	данные пользователя
	1) всегда читаем локальную версию
	2) подписываемся на обновление ключа (?)
	3) вертим цикл опроса
	4) в цикле, если данные пришли, делаем merge
*/

function DbgSync() {
	return debugSync && <button type="button" onClick={async ()=>{
			const registration = await navigator.serviceWorker.ready;
			registration.active.postMessage('checkKeys', self.location.origin)
		}}
	>Sync</button>
}

function InitiatorLayout() {
	const [auth, setAuth] = useState(getLoggedState())
  useEffect(() => subscribe('auth', setAuth), [setAuth])

  return <Outlet context={{}} />;
/*
	const login = auth?.uinfo?.login
	const ukey = auth?.uinfo?.ukey

	const [hasIndex, index, produceIndex] = useLocalState(`index-${login}`
		, {}
		, {suspend:!auth})

	const ctx = useMemo(()=>({index,produceIndex,login,ukey}), [index,produceIndex,login,ukey])

	return 	!login && <main><LoginPage/></main>
		|| login && hasIndex
		&& <><DbgSync/><Outlet context={ctx} /></>
    || <div>--- wait ---</div>
*/
}

function LoginPage() {
	const [sp] = useSearchParams()
	const [reg, setReg] = useState(sp.get('register')==='')
  const [err, setErr] = useState()
  return <div style={{position:"absolute", left:"50%", top:"50%", transform:"translate(-50%,-50%)"
  	, width: 250
  	}}>
    {!reg && <form onSubmit={async (event)=> {
      event.preventDefault();
      setErr(null)
      const data = new FormData(event.target);
      try {
      	const login = data.get('login')
      	const {ukey,token} = {}//await tryLogin(login, data.get('pass'))
        await setAuthToken({
          authorization: `Bearer: ${token}`,
          uinfo: {login, ukey}
        });
      } catch(error) {
          console.log(error)
          //if(typeof error === 'string') setErr(error)
          setErr('неверное имя или пароль')
      }
    }} >
    Логин: <br/> <input name="login"  className="padded" wide=""/>
    <br/>
    пароль: <br/> <input name="pass" type="password"  className="padded"  wide=""/>
    <br/>
    <br/>
    <br/>
    <div style={{display:"flex", flexDirection:"column", gap: 10, }}>
    <button>Войти</button>
    <div style={{color:"red"}}>
    {err}
 		</div>
      <div className="flexBox gap toRegister" >Нет аккаунта?
        <button className="link" onClick={()=>setReg(true)}>Создать профиль</button>
      </div>
 		</div>
    </form>}
    {reg && <form
    onSubmit={async (event)=> {
      event.preventDefault();
      setErr(null)
      const data = new FormData(event.target);
      const pass = data.get('pass')
      if(pass !== data.get('pass2')) {
      	setErr('Пароли не совпадают')
      	return;
      }
    	//await registerLink(login, pass)
    }}>
    Логин: <input name="login" className="padded"  wide=""/>
    <br/>
    пароль: <input name="pass" type="password" className="padded"   wide=""/>
    <br/>
    пароль еще раз: <input name="pass2" type="password"  className="padded"  wide=""/>
    <br/>
    <br/>
    <br/>
    <br/>
    <div style={{display:"flex", flexDirection:"column", gap: 10, }}>
    <button>Зарегистрироваться</button>
    <div style={{color:"red"}}>
    {err}
 		</div>
 		<button type="button" onClick={()=>{setReg()}}>Войти</button>
 		</div>
    </form>}
  </div>
}

export function InitRegister() {
	const {link} = useParams()
	const [st,setSt] = useState()
	useEffect(()=>{
		//performRegister(link).then(setSt)
	}, [setSt,link])
	return st === undefined && <div>--- wait ---</div>
				|| st && <div>зарегистрировано! <Link to='/tr'>Войти</Link></div>
				|| <div>--- уже есть такой пользователь! <Link to='/tr'>Войти</Link></div>
}

function InitiatorIndex() {
	const {index, produceIndex} = useOutletContext()
	const children = Object.values(index?.children??{})
	const navigate = useNavigate()
	return <main className="childrenPage">
		<h1>Игры</h1>
		<button type="button" onClick={()=>{setAuthToken(null); navigate('/')} }
				style={{position:"fixed", right:"1em", bottom:"1em"}}
			>Выйти</button>
	</main>
}

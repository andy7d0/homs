import { BrowserRouter as Router, Routes,Route, Link} from "react-router-dom"

import GamePage from './gamer/game.jsx'
import SpashPage from './gamer/splash.jsx'
import InitPage, {InitRegister} from './initiator/create.jsx'

// eslint-disable-next-line no-unassigned-import
import './App.css';

// eslint-disable-next-line no-unassigned-import
import "@fontsource/cinzel/400.css";
// eslint-disable-next-line no-unassigned-import
import "@fontsource/cinzel/600.css";

// eslint-disable-next-line no-unassigned-import
import "@fontsource/cormorant-garamond/500.css";
// eslint-disable-next-line no-unassigned-import
import "@fontsource/cormorant-garamond/600.css";

// eslint-disable-next-line no-unassigned-import
import "@fontsource/libre-baskerville/400.css";
// eslint-disable-next-line no-unassigned-import
import "@fontsource/libre-baskerville/700.css";

import {Baby} from 'lucide-react';
import {LogIn} from 'lucide-react';


function DefApp() {
  return (
    <div className="App">
      <br/><br/><br/>
      <div className="topDeco"/>
      <div className="firstPageLogo"><Baby color="black" style={{fill:"transparent"}} size={48}/></div>
      <div><center className="appTitle">НОМС - детективчики</center></div>
      <div><center className="appSubTitle">хе-хе</center></div>
      <br/><br/><br/><br/>
      <center><Link className="button flexBox gap flexCenter toLogin" to="/tr">
          <LogIn color="black" size="1em" />
          <span>Войти</span>
        </Link></center>
      <div className="flexBox gap toRegister" >Нет аккаунта?

        <Link to="/tr?register">Создать профиль</Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
    <Routes>
      <Route path="/" element={<DefApp/>} />
      <Route path='/register/:link' element={<InitRegister/>} />
      <Route path='g/:b?'>
        <Route index element={<SpashPage/>} />
        <Route path="go" element={<GamePage/>} />
      </Route>
      <Route path="/init/*" element={<InitPage/>} />
    </Routes>
   </Router>
  );

}


export default App;

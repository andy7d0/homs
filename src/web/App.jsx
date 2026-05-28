import { BrowserRouter as Router, Routes,Route, Link} from "react-router-dom"

import GamePage from './gamer/game.jsx'
import SpashPage from './gamer/splash.jsx'
import InitPage, { InitRegister } from './initiator/create.jsx'

// oxlint-disable-next-line import/no-unassigned-import
import './App.css'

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


const appStyle = { position: 'relative', overflowX: 'hidden' };
const buttonStyle = {
  WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none',
  textRendering: 'auto', letterSpacing: 'normal', wordSpacing: 'normal',
  lineHeight: 'normal', textTransform: 'none', textIndent: '0px',
  textShadow: 'none', textAlign: 'center', cursor: 'pointer',
  margin: '0em', font: 'inherit', padding: '1em', border: '1px solid black'
};
const flexBoxStyle = { display: 'flex' };
const gapStyle = { gap: 'var(--gap)' };
const flexCenterStyle = { alignItems: 'center', justifyContent: 'center' };
const linkButtonStyle = { ...buttonStyle, ...flexBoxStyle, ...gapStyle, ...flexCenterStyle };

const flexGap = { ...flexBoxStyle, ...gapStyle };

function DefApp() {
  return (
    <div style={appStyle}>
      <br/><br/><br/>
      <div/>
      <div><Baby color="black" style={{fill:"transparent"}} size={48}/></div>
      <div><center>НОМС - детективчики</center></div>
      <div><center>хе-хе</center></div>
      <br/><br/><br/><br/>
      <center><Link style={linkButtonStyle} to="/tr">
          <LogIn color="black" size="1em" />
          <span>Войти</span>
        </Link></center>
      <div style={flexGap}>Нет аккаунта?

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

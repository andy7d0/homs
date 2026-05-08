import { useEffect, useRef, useState } from "react";
import {Link, useParams, useNavigate} from 'react-router'

import videoFile from "web/assets/splash-homs-c.mp4";
import videoFileOut from "web/assets/splash-homs-out.mp4";

export default function SpashPage() {
  const {b} = useParams()
  const navigate = useNavigate()

  const [phase, setPhase] = useState("intro");
  const [blinkVisible, setBlinkVisible] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  // мигание кружка
  useEffect(() => {
    if (phase !== "blink") return;

    let count = 0;

    const interval = setInterval(() => {
      setBlinkVisible((v) => !v);

      count++;

      // 3 мигания = 6 переключений
      if (count >= 6) {
        clearInterval(interval);

        setTimeout(() => {
          setPhase("outro");
        }, 400);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [phase]);

  const handleOutroEnded = () => {
    setFadeOut(true);

    setTimeout(() => {
      navigate(`/g/${b}/go`);
    }, 1200);
  };

  return (<div>
    {phase === "intro" && <><div className="splash-wrapper"
    	onClick={()=>setPhase('blink')}
    >
      <video
        src={videoFile}
        autoPlay
        loop
        muted
        playsInline
        controls={false}
      />
    </div>
      <div className="splash-link-container">
        <button className="link" onClick={()=>setPhase('blink')}>играть</button>
  	  </div>
    </>}
    {phase === "blink" && (
        <div style={blinkScreen}>
          <div
            style={{
              ...circle,
              opacity: blinkVisible ? 1 : 0
            }}
          />
        </div>
      )}
     {phase === "outro" && (
        <div className="splash-wrapper">
          <video
            src={videoFileOut}
            autoPlay
            muted
            playsInline
            onEnded={handleOutroEnded}
            controls={false}
          />
          <div
            style={{
              ...fadeOverlay,
              opacity: fadeOut ? 1 : 0
            }}
          />
        </div>
      )}
  </div>);
}

const blinkScreen = {
    width: "100%",
    height: "100vh",
    background: "#000",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  }

const circle = {
    width: "64px",
    height: "64px",
    borderRadius: "999px",
    background: "#fff",
    transition: "opacity 0.5s ease"
  }

const fadeOverlay = {
    position: "absolute",
    inset: 0,
    background: "#000",
    opacity: 0,
    transition: "opacity 1.2s ease",
    pointerEvents: "none",
    zIndex: 5
  }

/*
A serious anthropomorphic hamster detective (Hamster Holmes) sitting in a Victorian-style armchair by a fireplace, slowly smoking a pipe. Warm firelight flickers across the room, casting soft shadows. The hamster wears a classic British detective outfit: tweed coat, waistcoat, and deerstalker hat.

The environment is a cozy Victorian study: wooden shelves, old books, dim lighting, subtle foggy atmosphere. The hamster occasionally blinks, gently exhales smoke, and slightly moves the pipe.

Style: vintage engraving meets soft cinematic realism, muted elegant colors (warm browns, soft gold, dark green), not too saturated.

Camera: static, slight slow zoom-in.
Lighting: warm fireplace glow, soft shadows.
Mood: calm, intelligent, mysterious.

9:16, mobile aspect ratio.
Duration: 5–8 seconds.
High detail, cinematic, smooth motion. orientation: portrait
Loop
Infinite repeat
*/
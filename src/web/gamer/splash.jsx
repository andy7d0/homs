import { useEffect, useState } from "react";
import { useParams, useNavigate } from 'react-router-dom';
import videoFile from "web/assets/splash-homs-c.mp4";
import videoFileOut from "web/assets/splash-homs-out.mp4";

const SplashVideo = ({ src, onClick, autoPlay = true, loop = true, muted = true, playsInline = true, controls = false, onEnded }) => (
  // oxlint-disable-next-line jsx_a11y/media-has-caption
  <video
    src={src}
    autoPlay={autoPlay}
    loop={loop}
    muted={muted}
    playsInline={playsInline}
    controls={controls}
    onClick={onClick}
    onEnded={onEnded}
  />
);

const BlinkCircle = ({ visible }) => (
  <div style={blinkScreen}>
    <div style={{ ...circle, opacity: visible ? 1 : 0 }} />
  </div>
);

const FadeOverlay = ({ fadeOut }) => (
  <div style={{ ...fadeOverlay, opacity: fadeOut ? 1 : 0 }} />
);

export default function SpashPage() {
  const { b } = useParams();
  const navigate = useNavigate();

  const [phase, setPhase] = useState("intro");
  const [blinkVisible, setBlinkVisible] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  // Blinking effect
  useEffect(() => {
    if (phase !== "blink") return;

    let count = 0;
    const interval = setInterval(() => {
      setBlinkVisible((v) => !v);
      count++;

      // 3 blinks = 6 transitions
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
      console.log('GO!')
      navigate(`/g/${b}/go`);
    }, 1200);
  };

  const handlePlayClick = () => setPhase('blink');

  return (
    <div>
      {phase === "intro" && (
        <>
          <div className="splash-wrapper" onClick={handlePlayClick}>
            <SplashVideo src={videoFile} onClick={handlePlayClick} />
          </div>
          <div className="splash-link-container">
            <button className="link" onClick={handlePlayClick}>Play</button>
          </div>
        </>
      )}
      {phase === "blink" && <BlinkCircle visible={blinkVisible} />}
      {phase === "outro" && (
        <div className="splash-wrapper">
          <SplashVideo
            src={videoFileOut}
            autoPlay={true}
            loop={false}
            onEnded={handleOutroEnded}
          />
          <FadeOverlay fadeOut={fadeOut} />
        </div>
      )}
    </div>
  );
}

const blinkScreen = {
  width: "100%",
  height: "100vh",
  background: "#000",
  display: "flex",
  alignItems: "center",
  justifyContent: "center"
};

const circle = {
  width: "64px",
  height: "64px",
  borderRadius: "999px",
  background: "#fff",
  transition: "opacity 0.5s ease"
};

const fadeOverlay = {
  position: "absolute",
  inset: 0,
  background: "#000",
  opacity: 0,
  transition: "opacity 1.2s ease",
  pointerEvents: "none",
  zIndex: 5
};

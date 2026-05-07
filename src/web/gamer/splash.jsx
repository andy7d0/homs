import {Link, useParams, useNavigate} from 'react-router'

import videoFile from "web/assets/splash-homs-c.mp4";

export default function SpashPage() {
  const {b} = useParams()
  const navigate = useNavigate()
  return (<div>
    <div className="splash-wrapper"
    	onClick={()=>navigate(`/go/${b}`)}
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
        <Link to={`/go/${b}`}>играть</Link>
  	  </div>
  </div>);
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
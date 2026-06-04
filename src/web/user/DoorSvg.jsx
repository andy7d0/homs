export default function DoorSvg({ label, icon, style }) {
	return (
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 945 1650" style={style}>
			<defs>
				<linearGradient id="wood-base" x1="0%" y1="0%" x2="100%" y2="0%">
					<stop offset="0%" stopColor="#3A2312" />
					<stop offset="50%" stopColor="#4A311C" />
					<stop offset="100%" stopColor="#2D1A0B" />
				</linearGradient>

				<linearGradient id="wood-vert" x1="0%" y1="0%" x2="100%" y2="0%">
					<stop offset="0%" stopColor="#2D1A0B" />
					<stop offset="20%" stopColor="#422A17" />
					<stop offset="80%" stopColor="#3A2312" />
					<stop offset="100%" stopColor="#1F1106" />
				</linearGradient>

				<linearGradient id="wood-horiz" x1="0%" y1="0%" x2="0%" y2="100%">
					<stop offset="0%" stopColor="#4A311C" />
					<stop offset="50%" stopColor="#3A2312" />
					<stop offset="100%" stopColor="#241408" />
				</linearGradient>

				<linearGradient id="panel-sink" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stopColor="#1F1106" />
					<stop offset="10%" stopColor="#2D1A0B" />
					<stop offset="90%" stopColor="#4A311C" />
					<stop offset="100%" stopColor="#5C3E25" />
				</linearGradient>

				<linearGradient id="brass" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stopColor="#A37A3E" />
					<stop offset="30%" stopColor="#E9D18F" />
					<stop offset="50%" stopColor="#FFF2CD" />
					<stop offset="70%" stopColor="#D4AF37" />
					<stop offset="100%" stopColor="#7A5825" />
				</linearGradient>

				<linearGradient id="brass-horiz" x1="0%" y1="0%" x2="100%" y2="0%">
					<stop offset="0%" stopColor="#7A5825" />
					<stop offset="50%" stopColor="#E9D18F" />
					<stop offset="100%" stopColor="#543D17" />
				</linearGradient>

				<linearGradient id="glass" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stopColor="#D1E6F0" stopOpacity="0.6" />
					<stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.8" />
					<stop offset="70%" stopColor="#A9CDDE" stopOpacity="0.5" />
					<stop offset="100%" stopColor="#73AEC9" stopOpacity="0.7" />
				</linearGradient>

				<filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
					<feDropShadow dx="2" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.6"/>
				</filter>
				<filter id="soft-shadow" x="-10%" y="-10%" width="120%" height="120%">
					<feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000" floodOpacity="0.7"/>
				</filter>
				<filter id="inset-bevel" x="-10%" y="-10%" width="120%" height="120%">
					<feDropShadow dx="1" dy="1" stdDeviation="1" floodColor="#FFF" floodOpacity="0.15"/>
					<feDropShadow dx="-1" dy="-1" stdDeviation="1" floodColor="#000" floodOpacity="0.5"/>
				</filter>
			</defs>

		<g transform="scale(1.05, 1.5)">
			<rect width="900" height="1100" fill="#1A222D"/>

			<g id="door-frame">
				<rect x="90" y="30" width="720" height="1070" fill="url(#wood-horiz)" rx="5" filter="url(#shadow)"/>
				<rect x="110" y="50" width="680" height="1050" fill="#241408" />
				<rect x="120" y="60" width="660" height="1040" fill="url(#wood-base)" />
			</g>

			<g id="door-leaf">
				<rect x="130" y="70" width="640" height="1030" fill="url(#wood-vert)" stroke="#1F1106" strokeWidth="2"/>
				<line x1="132" y1="70" x2="132" y2="1100" stroke="#FFF" strokeOpacity="0.1" strokeWidth="1"/>
				<line x1="768" y1="70" x2="768" y2="1100" stroke="#000" strokeOpacity="0.4" strokeWidth="1"/>

				<g id="upper-framing" filter="url(#shadow)">
					<rect x="180" y="110" width="540" height="400" fill="url(#panel-sink)" rx="8"/>
					<rect x="192" y="122" width="516" height="376" fill="url(#wood-horiz)" />

					<rect x="205" y="135" width="490" height="350" fill="url(#glass)" stroke="#1F1106" strokeWidth="3"/>

					<rect x="340" y="135" width="16" height="350" fill="url(#wood-vert)" filter="url(#inset-bevel)"/>
					<rect x="544" y="135" width="16" height="350" fill="url(#wood-vert)" filter="url(#inset-bevel)"/>
					<rect x="205" y="240" width="490" height="16" fill="url(#wood-horiz)" filter="url(#inset-bevel)"/>
					<rect x="205" y="380" width="490" height="16" fill="url(#wood-horiz)" filter="url(#inset-bevel)"/>

					<polygon points="348,135 385,175 348,215 311,175" fill="url(#wood-base)" opacity="0.4" stroke="#2D1A0B"/>
					<polygon points="552,135 589,175 552,215 515,175" fill="url(#wood-base)" opacity="0.4" stroke="#2D1A0B"/>
					<polygon points="348,380 385,420 348,460 311,420" fill="url(#wood-base)" opacity="0.4" stroke="#2D1A0B"/>
					<polygon points="552,380 589,420 552,460 515,420" fill="url(#wood-base)" opacity="0.4" stroke="#2D1A0B"/>
				</g>

				<g id="coat-of-arms" filter="url(#soft-shadow)">
					<g transform="translate(450, 240) scale(1.25, 0.85) translate(-450, -240)">
					<path d="M 355 145 Q 450 135 525 145 Q 528 290 450 355 Q 372 290 355 145 Z" fill="url(#brass)" stroke="#4A3413" strokeWidth="3"/>
					{icon ? (
						<g transform="translate(390, 160) scale(6)">{icon}</g>
					) : (
						<path d="M 367 157 Q 450 149 513 157 Q 515 275 450 335 Q 385 275 367 157 Z" fill="#7A1F1F" stroke="#FFF2CD" strokeWidth="2"/>
					)}
					<path d="M 370 135 L 355 90 L 395 105 L 450 75 L 505 105 L 545 90 L 530 135 Z" fill="url(#brass)" stroke="#4A3413" strokeWidth="2"/>
					<circle cx="355" cy="90" r="4" fill="#FFF2CD"/>
					<circle cx="395" cy="105" r="4" fill="#FFF2CD"/>
					<circle cx="450" cy="75" r="5" fill="#FFF2CD"/>
					<circle cx="505" cy="105" r="4" fill="#FFF2CD"/>
					<circle cx="545" cy="90" r="4" fill="#FFF2CD"/>

					<path d="M 390 190 L 410 170 M 490 190 L 510 170" stroke="#FFF2CD" strokeWidth="1.5" opacity="0.4"/>
					</g>
				</g>

				<g id="owner-plate" filter="url(#shadow)"
				  transform="scale(1.75) translate(-200,-250)">
					<rect x="330" y="540" width="240" height="65" fill="url(#panel-sink)" rx="4"/>
					<rect x="336" y="546" width="228" height="53" fill="url(#wood-horiz)" />

					<rect x="350" y="553" width="200" height="40" fill="url(#brass)" rx="2" stroke="#543D17" strokeWidth="1.5"/>
					<rect x="354" y="557" width="192" height="32" fill="none" stroke="#664C1E" strokeWidth="1" strokeDasharray="4 2"/>
					<circle cx="358" cy="573" r="1.5" fill="#3D2B0F"/>
					<circle cx="542" cy="573" r="1.5" fill="#3D2B0F"/>

					<text x="450" y="578" fontFamily="'Georgia', serif" fontSize="14" fontWeight="bold" fontStyle="italic" letterSpacing="2" fill="#2C1E0A" textAnchor="middle">{label}</text>
				</g>

				<g id="lower-panels">
					<g filter="url(#shadow)">
						<rect x="180" y="640" width="230" height="400" fill="url(#panel-sink)" rx="6"/>
						<rect x="195" y="655" width="200" height="370" fill="url(#wood-vert)"/>
						<rect x="205" y="665" width="180" height="350" fill="none" stroke="#FFF" strokeOpacity="0.05" strokeWidth="2"/>
					</g>

					<g filter="url(#shadow)">
						<rect x="450" y="640" width="230" height="400" fill="url(#panel-sink)" rx="6"/>
						<rect x="465" y="655" width="200" height="370" fill="url(#wood-vert)"/>
						<rect x="475" y="665" width="180" height="350" fill="none" stroke="#FFF" strokeOpacity="0.05" strokeWidth="2"/>
					</g>
				</g>

				<g id="door-lock-hardware" filter="url(#shadow)">
					<rect x="705" y="550" width="44" height="160" fill="url(#brass)" rx="6" stroke="#543D17" strokeWidth="1.5"/>
					<rect x="710" y="555" width="34" height="150" fill="none" stroke="#FFF2CD" strokeOpacity="0.4" strokeWidth="1"/>

					<circle cx="727" cy="560" r="2" fill="#543D17"/>
					<circle cx="727" cy="700" r="2" fill="#543D17"/>

					<circle cx="727" cy="650" r="5" fill="#1A1105"/>
					<polygon points="723,652 731,652 733,668 721,668" fill="#1A1105"/>

					<circle cx="727" cy="595" r="14" fill="url(#brass-horiz)" stroke="#4A3413" strokeWidth="1"/>
					<circle cx="727" cy="595" r="8" fill="#2D1F0A"/>

					<g id="lever-arm">
						<path d="M 727 591 C 727 591 716 588 710 590 L 710 600 C 716 602 727 599 727 599 Z" fill="url(#brass-horiz)" stroke="#4A3413" strokeWidth="1"/>
						<path d="M 710 590 C 675 588, 635 595, 625 607 C 619 613, 625 621, 635 621 C 652 621, 680 610, 710 600 Z" fill="url(#brass)" filter="url(#soft-shadow)" stroke="#543D17" strokeWidth="1.2"/>
						<path d="M 705 596 C 682 595, 648 602, 634 612" fill="none" stroke="#FFF2CD" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
					</g>
				</g>
			</g>
		</g>
	</svg>
	)
}

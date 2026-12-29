// Decorative projection of three partially observed feature grids.
(() => {
  const palettes = [
    ["#2665ee", "#2958e5", "#193cc4", "#679bff"],
    ["#36a8fc", "#387ffa", "#1b58ec", "#abe3ff"],
    ["#8be0ff", "#51b6ff", "#1c71ee", "#d1f6ff"]
  ];
  const fixed = [
    [4,5,11,16,26,29,33,43,52,55,60,64,69,71],
    [2,10,17,18,21,31,32,39,42,50,57,63,64],
    [1,8,13,19,22,23,30,36,37,43,44,50,56,65,68]
  ];
  const spots = [4, 11, 18, 29, 31, 40, 45, 53, 62, 69];
  const grid = z => {
    let tiles = "";
    for(let i=0; i<72; i++) {
      const x = 9+(i%9)*19, y = 9+Math.floor(i/9)*19;
      const missing = fixed[z].includes(i);
      const color = spots.includes(i) ? "#fff" : (i*13+z)%7<3 ? "#2565df" : "#efffff";
      const intensity = color==="#fff" ? .63 : .07+((i*7+z)%13)/43;
      tiles += '<rect x="'+x+'" y="'+y+'" width="16.7" height="16.7" rx="2.7" fill="'+(missing?"#f3fbff":color)+'" fill-opacity="'+(missing ? .92 : intensity)+'" stroke="#fff" stroke-opacity=".54" stroke-width=".65"/>';
    }
    return tiles;
  };
  const plane = (z) => {
    const [a,b,c,h]=palettes[z], top=109-45*z;
    return `<g transform="translate(238 ${top})">
      <defs>
        <linearGradient id="tile${z}" x1="0" y1=".4" x2="1" y2=".9"><stop stop-color="${a}"/><stop offset=".68" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
        <linearGradient id="edge${z}"><stop stop-color="${b}"/><stop offset=".53" stop-color="${h}"/><stop offset="1" stop-color="${c}"/></linearGradient>
      </defs>
      <rect transform="matrix(.89 .414 -.85 .45 0 6)" x="1" width="185" height="166" rx="12" fill="url(#edge${z})" fill-opacity=".86" stroke="${c}" stroke-width=".9"/>
      <rect transform="matrix(.89 .414 -.85 .45 0 3)" width="187" height="167" rx="12" fill="url(#edge${z})" fill-opacity=".97" stroke="${h}"/>
      <g transform="matrix(.89 .414 -.85 .45 0 0)">
        <rect width="187" height="167" rx="12" fill="url(#tile${z})" fill-opacity=".94" stroke="${h}" stroke-width="2"/>
        ${grid(z)}
        <rect width="183" height="163" x="2" y="2" rx="11" fill="url(#gloss)" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>
      </g>
    </g>`;
  };
  document.getElementById("art").innerHTML=`<svg viewBox="0 0 500 300" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="1" fill="#92b9eb"/></pattern>
      <radialGradient id="cloud"><stop offset=".16" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
      <mask id="fade"><ellipse cx="250" cy="155" rx="270" ry="152" fill="url(#cloud)"/></mask>
      <linearGradient id="gloss" x1=".1" y1=".2" x2=".85" y2=".8"><stop stop-color="#fff" stop-opacity=".36"/><stop offset=".65" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient>
      <filter id="blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="12"/></filter>
    </defs>
    <rect width="500" height="300" fill="url(#dots)" opacity=".83" mask="url(#fade)"/>
    <path d="M72 186 238 107 428 194 264 279Z" fill="#2164ff" opacity=".16" filter="url(#blur)"/>
    <path d="M51 180 241 88 456 193 264 288Z" stroke="#5795f3" stroke-width=".95" stroke-dasharray="3 5" stroke-opacity=".45" fill="none"/>
    <path d="M96 94V183M405 96V186M263 174V276" stroke="#4484ee" stroke-width="1.2" stroke-dasharray="2 4" stroke-opacity=".63"/>
    ${[0,1,2].map(plane).join('')}
    <path d="M96 94V183M405 96V186M263 174V276" stroke="#619ff9" stroke-width="1.25" stroke-dasharray="2 4" stroke-opacity=".58"/>
    ${[[96,94],[405,96],[263,174],[96,183],[405,186],[263,264]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#6ca8fe" stroke-width="1.25"/>`).join('')}
  </svg>`;
})();

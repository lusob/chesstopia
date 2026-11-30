// Genera el icono de la app (SVG) en dos variantes: redondeado («any») y a sangre («maskable»).
// Rey dorado low-poly sobre una islita isométrica en el mar, con la misma luz que el mapa.
export function appIconSvg({ rounded = true } = {}) {
  // Coordenadas del caballo en el espacio 0–100 de las piezas, ampliadas al icono
  const tx = (x) => (256 + (x - 47) * 4.3).toFixed(1);
  const ty = (y) => (52 + (y - 6) * 4.3).toFixed(1);
  const K = (pts, fill) => `<polygon points="${pts.split(' ').map((p) => { const [x, y] = p.split(',').map(Number); return `${tx(x)},${ty(y)}`; }).join(' ')}" fill="${fill}"/>`;
  const L = (d, light, dark) => `<path d="${d}" fill="${dark}"/><path d="${d}" fill="${light}" clip-path="url(#L)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
<clipPath id="L"><rect x="0" y="0" width="256" height="512"/></clipPath>
<clipPath id="bg"><rect width="512" height="512" rx="${rounded ? 112 : 0}"/></clipPath>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fd0ff"/><stop offset=".55" stop-color="#2b8fd6"/><stop offset="1" stop-color="#1d5fa3"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#fff6c2" stop-opacity=".75"/><stop offset="1" stop-color="#fff6c2" stop-opacity="0"/></radialGradient>
</defs>
<g clip-path="url(#bg)">
<rect width="512" height="512" fill="url(#sky)"/>
<circle cx="256" cy="215" r="210" fill="url(#glow)"/>
<g transform="${rounded ? '' : 'translate(256 270) scale(.78) translate(-256 -270)'}">
<!-- olas -->
<path d="M40 452 q24 -12 48 0 t48 0 M376 452 q24 -12 48 0 t48 0 M70 488 q24 -12 48 0 M394 488 q24 -12 48 0" fill="none" stroke="#bfefff" stroke-width="9" stroke-linecap="round" opacity=".7"/>
<!-- isla isométrica -->
<polygon points="76,388 256,478 256,512 76,422" fill="#b7834f"/>
<polygon points="436,388 256,478 256,512 436,422" fill="#8f6237"/>
<polygon points="76,388 256,298 436,388 256,478" fill="#95dc5e"/>
<polygon points="256,298 436,388 256,478" fill="#7cc64e"/>
<polygon points="76,388 256,478 256,486 76,396" fill="#fff" opacity=".5"/>
<polygon points="436,388 256,478 256,486 436,396" fill="#fff" opacity=".35"/>
<!-- arbolitos -->
${L('M118 394 L136 340 L154 394 Z', '#5aa83c', '#3f8a2a')}
${L('M376 400 L394 350 L412 400 Z', '#5aa83c', '#3f8a2a')}
<ellipse cx="256" cy="420" rx="96" ry="22" fill="#000" opacity=".2"/>
<!-- caballo dorado low-poly -->
${L('M150 424 L362 424 L348 390 L164 390 Z', '#f8c94a', '#c98d12')}
${L('M172 390 L340 390 L330 368 L182 368 Z', '#ffd866', '#dca21f')}
${K('28,81 73,81 73,60 68,40 62,26 56,15 52,6 47,15 39,18 27,30 17,44 19,53 31,55 41,48 46,52 34,68', '#f3bc35')}
${K('28,81 50,81 46,62 34,68', '#ffd866')}
${K('34,68 46,52 50,66 46,81 28,81', '#fbd257')}
${K('50,66 46,52 41,48 54,40 60,60 58,81 46,81', '#e9ad26')}
${K('58,81 60,60 54,40 62,26 68,40 73,60 73,81', '#cf9216')}
${K('41,48 31,55 19,53 17,44 30,44', '#e9ad26')}
${K('17,44 27,30 39,18 33,36 30,44', '#ffe08a')}
${K('39,18 47,15 52,6 54,22 44,30 33,36', '#ffd866')}
${K('33,36 44,30 54,22 54,40 41,48 30,44', '#f8c94a')}
${K('52,6 56,15 62,26 68,40 73,60 66,60 61,40 55,27 54,22', '#e53e3e')}
${K('52,6 56,15 62,26 58,25 55,17', '#ff7a7a')}
${K('66,60 73,60 68,40 61,40', '#b52a2a')}
${K('38,25 45,26 42,33 36,31', '#3a2a10')}
<circle cx="${tx(40.5)}" cy="${ty(28)}" r="4" fill="#fff"/>
${K('20,48 24,47 23,50', '#7a5410')}
</g>
</g>
</svg>`;
}

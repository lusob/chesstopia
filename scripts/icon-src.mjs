// Genera el icono de la app (SVG) en dos variantes: redondeado («any») y a sangre («maskable»).
// Rey dorado low-poly sobre una islita isométrica en el mar, con la misma luz que el mapa.
export function appIconSvg({ rounded = true } = {}) {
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
<!-- rey dorado low-poly -->
${L('M160 420 L352 420 L340 388 L172 388 Z', '#f8c94a', '#c98d12')}
${L('M184 388 L328 388 L316 366 L196 366 Z', '#ffd866', '#dca21f')}
${L('M204 366 L308 366 L290 236 L222 236 Z', '#f8c94a', '#dca21f')}
${L('M192 236 L320 236 L330 216 L182 216 Z', '#ffd866', '#d0961a')}
${L('M188 216 L324 216 L304 150 L256 136 L208 150 Z', '#f8c94a', '#dca21f')}
${L('M240 136 L272 136 L272 100 L240 100 Z', '#ffd866', '#dca21f')}
${L('M222 112 L290 112 L290 84 L222 84 Z', '#ffd866', '#dca21f')}
${L('M240 84 L272 84 L272 54 L240 54 Z', '#ffd866', '#dca21f')}
<!-- facetas y brillo -->
<polygon points="222,236 238,236 232,366 214,366" fill="#fff" opacity=".35"/>
<polygon points="208,150 256,136 236,216 194,216" fill="#fff" opacity=".22"/>
<rect x="244" y="58" width="10" height="22" fill="#fff" opacity=".55"/>
<circle cx="256" cy="186" r="15" fill="#e53e3e"/>
<circle cx="251" cy="181" r="5" fill="#ff9a9a"/>
<circle cx="214" cy="404" r="8" fill="#4b9be6"/><circle cx="298" cy="404" r="8" fill="#48bb78"/>
</g>
</g>
</svg>`;
}

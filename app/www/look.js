const PAL={
 Princess:['#0d0509','#ffe3f0','#b8849c','#ff4f9e','#a8125c','#ffd9ec','#22000f','Hot pink on black, with a pink lily.'],
 'Cherry matcha':['#670626','#e4f0d3','#bad797','#bad797','#7f9a62','#f1f8e6','#670626','Cherry and matcha, from your pin.'],
 'Raspberry lemon':['#c8154b','#fff8b6','#ffd9c4','#fff8b6','#f277a8','#ffffff','#a80f3e','Raspberry and lemon, from your pin. The loudest one.'],
 'Cherry blush':['#670626','#f8dfe5','#e8b7c2','#e8b7c2','#b0506c','#fff0f3','#670626','Cherry and blush, from your pin.'],
 Ember:  ['#0a0605','#fbeee0','#a58e80','#ff7a1a','#8f2d06','#ffe0b0','#1a0800','Warm on black: the energy to start, without a bright screen.'],
 Terracotta:['#17100d','#f6e9df','#a89387','#d9774f','#6e2f22','#f7d3bd','#1c0c05','Muted clay: warm but less urgent than pure orange.'],
 Sage:   ['#0c100d','#e9efe4','#8d9a89','#a3bf8f','#3f5a40','#eef6dc','#0e1a0c','Low-saturation green: nature cue, easy to look at for 25 minutes.'],
 Dusk:   ['#0c0b14','#ece9f7','#918ca8','#a99bf0','#463a8c','#efe8ff','#110c28','Deep blue-violet: an evening, wind-down mood.'],
 'Blush noir':['#110a0d','#f8e8ea','#a98d93','#e8919f','#7c2b45','#ffe3e0','#240a10','Dusty pink on plum black: soft, the most Pinterest one.'],
 Cream:  ['#f4ebe0','#2b1c14','#80695b','#c4571f','#e8a06a','#fff6e8','#fff8f0','Light mode: paper and burnt orange, for daytime.']
};
const turn=(n,f)=>[...Array(n)].map((_,i)=>f(i*360/n,i)).join('');
const grad='<defs><radialGradient id="pg" gradientUnits="userSpaceOnUse" r="62"><stop offset=".05" style="stop-color:var(--l)"/><stop offset=".55" style="stop-color:var(--a)"/><stop offset="1" style="stop-color:var(--b)"/></radialGradient></defs>';
const petal='M0 0C-8-9-24-22-19-42C-15-54-4-55 2-66C3-55 17-50 19-37C21-21 8-9 0 0Z';
const open=a=>`style="transform:rotate(calc(${a>180?a-360:a}deg * var(--p,1))) scale(calc(.4 + .6 * var(--p,1)))"`;
const stamen=(a,len)=>`<g ${open(a)} opacity=".95"><path d="M0 0Q${len*.2} ${-len*.55} 3 ${-len}" fill="none" style="stroke:var(--l)" stroke-width="1"/><ellipse cx="3" cy="${-len}" rx="1.6" ry="4" transform="rotate(65 3 ${-len})" style="fill:var(--b)"/></g>`;
const STYLE={
 Stargazer:turn(3,a=>`<g ${open((a+60)%360)} opacity=".72"><path d="${petal}" fill="url(#pg)"/></g>`)
  +turn(3,a=>`<g ${open(a)}><path d="${petal}" fill="url(#pg)"/><path d="M0-6C-3-24 3-40 2-58" fill="none" style="stroke:var(--l)" stroke-width="1.3" opacity=".8"/>`
  +[[-6,-18],[5,-22],[-8,-29],[7,-33],[-3,-25],[3,-14]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1" style="fill:var(--b)"/>`).join('')+'</g>')
  +[-35,8,50,150,215,268].map((a,i)=>stamen(a,30+i%3*5)).join(''),
 'Spider lily':turn(9,(a,i)=>`<g ${open(a)}><path d="M0 0C-4-22-2-48 16-54C28-57 34-46 27-40C28-48 22-51 16-48C5-42 5-20 0 0Z" fill="url(#pg)" transform="scale(${i%2?.86:1})"/></g>`)
  +turn(7,a=>`<g ${open((a+17)%360)}><path d="M0 0C-3-34 8-62 30-63" fill="none" style="stroke:var(--a)" stroke-width=".8"/><circle cx="30" cy="-63" r="1.8" style="fill:var(--l)"/></g>`),
 Calla:'<path d="M-3 62C-4 46-2 34 2 22" fill="none" style="stroke:var(--b)" stroke-width="5" stroke-linecap="round"/>'
  +'<g transform="translate(0 -10)"><g style="transform-origin:2px 36px;transform:scale(calc(.25 + .75 * var(--p,1)),calc(.6 + .4 * var(--p,1)))"><path d="M2 36C-30 24-48-8-34-32C-20-54 14-40 34-58C36-30 44-6 26 16C18 27 10 32 2 36Z" fill="url(#pg)"/>'
  +'<path d="M2 36C-18 14-20-14-6-30C6-42 22-38 30-50C24-24 30-2 18 16C12 26 6 32 2 36Z" style="fill:var(--l)" opacity=".85"/>'
  +'<path d="M4 24C-2 6 0-12 8-22C13-25 14-20 12-14C9-2 8 12 4 24Z" style="fill:var(--a)"/></g></g>'
};
const flower=s=>`<symbol id="lily" viewBox="-70 -70 140 140">${STYLE[s]}</symbol>`;

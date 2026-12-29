const ink='#513995',violet='#8855e8',blue='#24b9f4',mint='#25cda2',yellow='#ffbe39',pink='#f46988';
const colors=[violet,blue,mint,yellow,pink];
const box=(x,y,w,h,c,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const stroke=(d,c=ink,w=3)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const svg=s=>'<svg viewBox="0 0 56 46" aria-hidden="true">'+s+'</svg>';
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
export function icon(k){
  const bars=many(4,i=>box(4+i*13,40-[16,29,21,36][i],10,[16,29,21,36][i],colors[i]));
  const graph=stroke('M4 33L17 17L30 24L51 5',violet,4);
  const pie=dot(27,23,20,blue)+'<path d="M27 23V3A20 20 0 0 1 47 23Z" fill="'+yellow+'"/><path d="M27 23H47A20 20 0 0 1 11 35Z" fill="'+violet+'"/>';
  const court=many(4,i=>many(3,j=>box(7+11*i,7+11*j,10,10,[blue,mint,yellow,pink,violet][[0,0,1,0,1,2,1,3,4,0,1,2][i*3+j]],2)));
  const spots=many(7,i=>dot([6,14,18,27,34,40,48][i],[34,19,28,12,23,15,6][i],k==='bubble'?[4,6,3,6,7,3,5][i]:3,colors[i%5]));
  let s;
  switch(k){
    case 'boxScore':s=box(3,4,50,38,violet,5)+many(3,i=>box(7,14+i*9,42,6,i===2?mint:'white',2))+many(3,i=>box(21+i*10,13,2,26,violet,0));break;
    case 'bar':s=bars;break;
    case 'histogram':s=many(6,i=>box(2+i*9,40-[9,21,35,28,16,6][i],8,[9,21,35,28,16,6][i],i<3?violet:blue,1));break;
    case 'line':s=graph+dot(17,17,4,yellow)+dot(30,24,4,pink);break;
    case 'multiLine':s=graph+stroke('M4 15L17 28L30 9L51 23',blue)+stroke('M4 41L17 34L30 38L51 30',pink);break;
    case 'area':case 'stackArea':s='<path d="M3 40V25L16 8L31 21L53 5V40Z" fill="'+blue+'"/><path d="M3 40V34L16 21L31 29L53 18V40Z" fill="'+violet+'"/>';break;
    case 'scatter':case 'bubble':case 'trend':s=spots+(k==='trend'?stroke('M3 38L53 7',ink,2):'');break;
    case 'box':case 'candle':s=many(3,i=>stroke('M'+(12+16*i)+' 4v38',ink,2)+box(6+16*i,[12,21,7][i],12,15,colors[i]));break;
    case 'cloud':s='<text x="2" y="33" font-size="33" font-weight="900" fill="'+violet+'">A<tspan fill="'+blue+'">a</tspan></text>';break;
    case 'treemap':case 'cards':s=box(3,4,23,k==='cards'?18:38,violet)+box(28,4,24,18,blue)+box(28,24,24,18,mint)+(k==='cards'?box(3,24,23,18,yellow):'');break;
    case 'profile':s=box(5,5,46,37,violet,6)+box(8,15,40,24,'white',3)+stroke('M21 15V39 M35 15V39 M8 27H48','#bcb0fb',2)+dot(13,10,2,'white')+dot(20,10,2,yellow);break;
    case 'number':s='<text x="5" y="35" font-size="35" font-weight="900" fill="'+violet+'">42</text>';break;
    case 'pie':case 'donut':s=pie+(k==='donut'?dot(27,23,10,'white'):'');break;
    case 'horizontal':case 'groupHorizontal':case 'gantt':case 'bullet':s=many(4,i=>box(k==='gantt'?3+i*6:4,4+i*10,[24,34,19,30][i],7,colors[i])+(k==='bullet'?stroke('M26 '+(3+i*10)+'v9',ink,2):''));break;
    case 'groupBar':s=many(6,i=>box(3+i*8+Math.floor(i/2)*2,40-[22,31,35,21,16,28][i],6,[22,31,35,21,16,28][i],colors[i%2],1));break;
    case 'stackBar':s=many(3,i=>box(5+17*i,19+i*4,13,22-i*4,violet,1)+box(5+17*i,5+i*6,13,13-i*2,mint,1));break;
    case 'combo':s=bars+stroke('M4 22L17 8L30 16L51 3',ink);break;
    case 'venn':s='<g opacity=".8">'+dot(18,17,14,blue)+dot(37,17,14,pink)+dot(28,29,14,yellow)+'</g>';break;
    case 'radar':s='<path d="M28 3L51 17L42 41H14L5 17Z" fill="#e7daff" stroke="'+violet+'" stroke-width="2"/><path d="M28 8L43 18L32 30L15 39L13 19Z" fill="'+mint+'"/>';break;
    case 'stream':s=stroke('M5 20Q12 4 28 19T51 19',violet,7)+stroke('M5 30Q12 14 28 29T51 29',blue,7);break;
    case 'pictogram':s=many(3,i=>dot(11+i*17,10,6,colors[i])+box(4+i*17,18,14,21,colors[i],6));break;
    case 'pyramid':s='<path d="M28 3L52 42H4Z" fill="'+violet+'"/><path d="M28 3L44 29H12Z" fill="'+mint+'"/><path d="M28 3L36 16H20Z" fill="'+yellow+'"/>';break;
    case 'waterfall':case 'diverging':s=many(4,i=>box(4+i*13,k==='waterfall'?28-i*8:i%2?23:6,10,15,i%2?pink:violet));break;
    case 'skyline':s=many(5,i=>box(3+10*i,40-[12,28,36,19,30][i],8,[12,28,36,19,30][i],['#25cda2','#0c9587'][i%2],1))+stroke('M2 41H53',ink,2);break;
    case 'story':
      s=box(3,5,50,36,ink,8)+box(7,9,42,28,violet,5)+
        many(4,i=>box(10+i*10,6,6,3,yellow,1)+box(10+i*10,37,6,3,yellow,1))+
        '<path d="M22 14L38 23L22 32Z" fill="white" stroke="white" stroke-linejoin="round" stroke-width="2"/>';break;
    case 'pin':
      s='<ellipse cx="28" cy="41" rx="15" ry="3" fill="#bce9ff"/>'+
        '<path d="M28 40C24 35 12 24 12 17a16 16 0 1 1 32 0c0 7-12 18-16 23Z" fill="'+pink+'" stroke="'+ink+'" stroke-width="2"/>'+
        dot(28,17,7,ink)+dot(28,17,5,'white');break;
    case 'basketball':s=dot(28,23,20,'#ffac48')+stroke('M8 23H48M28 3V43M15 8Q31 23 15 38M41 8Q25 23 41 38',ink,2);break;
    case 'football':case 'soccer':case 'tennis':case 'serve':case 'yards':s=box(2,6,52,34,mint)+stroke('M28 7V39M3 13H53M3 33H53M14 13V33M42 13V33','white',2)+dot(38,15,5,yellow);break;
    default:s=court;
  }
  return svg(s);
}

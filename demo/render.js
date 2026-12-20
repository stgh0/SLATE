export function bounds(strokes) {
  const b = {left:Infinity, top:Infinity, right:-Infinity, bottom:-Infinity};
  for (const s of strokes) for (const [x,y] of s) {
    b.left=Math.min(x,b.left);
    b.right=Math.max(x,b.right);
    b.top=Math.min(y,b.top);
    b.bottom=Math.max(y,b.bottom);
  }
  return { ...b, w:b.right-b.left, h:b.bottom-b.top };
}

export function fit(strokes, width, height, maxScale = Infinity) {
  if (!strokes.length) return { x:0, y:0, scale:1 };
  const b = bounds(strokes);
  const scale = Math.min(maxScale, width / Math.max(b.w,1), height / Math.max(b.h,1));
  return { x:(width-b.w*scale)/2-b.left*scale, y:(height-b.h*scale)/2-b.top*scale, scale };
}

export function inkPaths(ctx, strokes, color, thickness) {
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.lineJoin = ctx.lineCap = "round";
  for (const s of strokes) {
    ctx.beginPath();
    ctx.moveTo(...s[0]);
    for (let i=1; i<s.length-1; i++) {
      const [x,y] = s[i], [u,v] = s[i+1];
      ctx.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2);
    }
    ctx.lineTo(...s.at(-1));
    ctx.stroke();
  }
}

export function resize(canvas) {
  const pixelRatio = Math.min(devicePixelRatio || 1, 3);
  const w = Math.round(canvas.clientWidth*pixelRatio), h = Math.round(canvas.clientHeight*pixelRatio);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
  return ctx;
}

export function graph(ctx,w,h,math,zoom) {
  const [c,b,a] = math.p;
  ctx.fillStyle = "white";
  ctx.fillRect(0,0,w,h);
  const span = Math.min(1000,Math.max(5, ...math.roots.map(n=>Math.abs(n)*1.32))) * 2 ** zoom;
  const xScale = w/(span*2);
  const yScale = h/(span*2);
  const x = n => w/2+n*xScale;
  const y = n => h/2-n*yScale;
  const rough = span*2/Math.max(5,Math.min(w/45,h/30));
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = base * [1,2,5,10].find(n=>n*base >= rough);
  function line(x1,y1,x2,y2) {
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }
  ctx.save();
  ctx.font = "12px system-ui";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#475c72";
  const count=Math.floor(span/step);
  for(let i=-count; i<=count; i++) {
    const n=i*step;
    ctx.strokeStyle = i ? "#e5edf2" : "#778597";
    line(x(n),0,x(n),h);
    line(0,y(n),w,y(n));
  }
  ctx.beginPath();
  ctx.strokeStyle="#1d5fd1";
  ctx.lineWidth=2.8;
  for(let i=0;i<=w;i++){
    const t=(i-w/2)/xScale;
    ctx.lineTo(i,Math.min(h*10, Math.max(-h*10,y((a*t+b)*t+c))));
  }
  ctx.stroke();
  // Draw the axis labels last so that the curve cannot obscure a number.
  ctx.font = "12px system-ui";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#fff";
  function label(n,x,y) {
    const text = String(+n.toFixed(3));
    ctx.strokeText(text,x,y);
    ctx.fillText(text,x,y);
  }
  for (let i=-count; i<=count; i++) {
    const n=i*step;
    if (i && x(n)>16 && x(n)<w-16) label(n,x(n)-5,h/2+17);
    if (i && y(n)>12 && y(n)<h-12) label(n,w/2+6,y(n)+4);
  }
  for (const root of math.roots) {
    ctx.beginPath();
    ctx.arc(x(root),y(0),4,0,Math.PI*2);
    ctx.fillStyle="#033f35";
    ctx.fill();
    ctx.lineWidth=1.5;
    ctx.strokeStyle="white";
    ctx.stroke();
  }
  ctx.restore();
}

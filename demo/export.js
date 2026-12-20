import {PDFDocument, StandardFonts, rgb} from "./vendor/pdf-lib.js";
import {fit, inkPaths, graph} from "./render.js";

function picture(width,height,draw) {
  const canvas=document.createElement("canvas");
  canvas.width=width*2;
  canvas.height=height*2;
  const ctx=canvas.getContext("2d");
  ctx.scale(2,2);
  ctx.fillStyle="white";
  ctx.fillRect(0,0,width,height);
  draw(ctx);
  return canvas.toDataURL("image/png");
}

export async function exportLesson({strokes, equation, result, plot, zoom}) {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Slate · Class notes");
  const type = await pdf.embedFont(StandardFonts.Helvetica);
  const addPage = title => {
    const page=pdf.addPage([842,595]);
    page.drawText("Slate   /   "+title,{x:38,y:554,size:15,font:type,color:rgb(.02,.24,.20)});
    page.drawLine({start:{x:38,y:539},end:{x:804,y:539},color:rgb(.82,.88,.9),thickness:1});
    return page;
  };
  const page = addPage("Class notes");
  const note = picture(766,480,ctx=>{
    if (strokes.length) {
      ctx.save();
      const {x,y,scale}=fit(strokes,730,equation?230:440);
      ctx.translate(x+18,y+12);
      ctx.scale(scale,scale);
      inkPaths(ctx,strokes,"#102a3a",3/scale);
      ctx.restore();
    }
    ctx.textAlign="center";
    ctx.font="italic 46px Georgia, serif";
    ctx.fillStyle="#101926";
    const line = strokes.length?334:214;
    ctx.fillText(equation,383,line,724);
    ctx.fillStyle="#104bad";
    ctx.fillText(result,383,line+84,724);
  });
  page.drawImage(await pdf.embedPng(note),{x:38,y:30,width:766,height:480});
  if (plot) {
    const second = addPage("Graph");
    const image=picture(766,500,ctx=>{
      ctx.font="italic 25px Georgia, serif";
      ctx.fillStyle="#172938";
      ctx.fillText(plot.graphLabel,4,31,750);
      ctx.translate(0,56);
      graph(ctx,766,440,plot,zoom);
    });
    second.drawImage(await pdf.embedPng(image),{x:38,y:26,width:766,height:500});
  }
  const file=new Blob([await pdf.save()],{type:"application/pdf"});
  const link=document.createElement("a");
  link.href=URL.createObjectURL(file);
  link.download="Slate-class-notes.pdf";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}

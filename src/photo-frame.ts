// Snapshot the visible HUD synchronously. The city has a shadow tree, the
// speedometer is a separate 2D canvas, and CSS transforms position the dial,
// so capturing the WebGL canvas alone loses important bug-report evidence.
const properties=`display visibility opacity position z-index top right bottom left
 width height min-width max-width min-height max-height box-sizing margin padding
 overflow overflow-x overflow-y border border-radius border-top border-bottom border-left border-right
 box-shadow outline outline-offset background background-clip color font font-size font-weight font-family font-style
 line-height text-align text-indent text-shadow letter-spacing word-spacing text-transform text-decoration
 white-space overflow-wrap text-overflow vertical-align -webkit-text-stroke -webkit-text-fill-color
 flex flex-flow align-items align-content align-self justify-content justify-items justify-self gap
 grid-template-columns grid-template-rows grid-area grid-auto-flow order
 transform transform-origin translate scale rotate clip-path filter isolation object-fit aspect-ratio
 mask-image mask-size mask-repeat mask-position fill fill-rule stroke stroke-width stroke-linecap stroke-linejoin
 stroke-dasharray stroke-dashoffset paint-order`.split(/\s+/);

function appearance(style:CSSStyleDeclaration){
 let text='';
 for(const key of properties){
  const value=style.getPropertyValue(key);
  if(value)text+=key+':'+value+';';
 }
 return text;
}

function snapshotHud(scene:HTMLCanvasElement,width:number,height:number){
 let index=0,pseudos='';
 const copy=(source:Node):Node|null=>{
  if(source.nodeType===Node.TEXT_NODE)return source.cloneNode();
  // The shell's readout belongs to a different window, so instanceof
  // Element would reject it even though it is a same-origin element.
  if(source.nodeType!==Node.ELEMENT_NODE)return null;
  const node=source as Element;
  if(node.matches('style,script,link,iframe,noscript,#gamepad-status,[data-photo-ignore]'))return null;
  const view=node.ownerDocument.defaultView!;
  const style=view.getComputedStyle(node);
  if(style.display==='none'||style.opacity==='0'||style.visibility==='hidden')return null;
  const clone=node.cloneNode(false) as HTMLElement;
  clone.removeAttribute('autofocus');
  clone.setAttribute('style',appearance(style));
  if(node===scene||node===document.body||node===document.documentElement||node.contains(scene)||
    node.shadowRoot?.contains(scene)){
   clone.style.background='transparent';
  }
  if(node instanceof HTMLCanvasElement){
   if(node!==scene&&node.width&&node.height){
    clone.style.backgroundImage='url('+node.toDataURL()+')';
    clone.style.backgroundSize='100% 100%';
   }
   return clone;
  }
  if(node instanceof HTMLInputElement){
   clone.toggleAttribute('checked',node.checked);
   if(node.type!=='password')clone.setAttribute('value',node.value);
  }
  if(node instanceof HTMLOptionElement)clone.toggleAttribute('selected',node.selected);
  if(node instanceof HTMLElement){
   for(const part of ['::before','::after']){
    const pseudo=view.getComputedStyle(node,part);
    if(pseudo.content==='none'||pseudo.content==='normal'||pseudo.display==='none')continue;
    const id=clone.dataset.photoId??=String(++index);
    pseudos+='[data-photo-id="'+id+'"]'+part+'{content:'+pseudo.content+';'+appearance(pseudo)+'}';
   }
  }
  for(const child of Array.from((node.shadowRoot??node).childNodes)){
   const item=copy(child);
   if(item)clone.appendChild(item);
  }
  if(node.scrollTop||node.scrollLeft){
   // Scroll offsets aren't attributes and are lost in a DOM clone.
   for(const item of Array.from(clone.children))(item as HTMLElement).style.translate=(-node.scrollLeft)+'px '+(-node.scrollTop)+'px';
  }
  return clone;
 };
 const root=copy(document.documentElement) as HTMLElement;
 // Only this game-owned layer is drawn outside the Homeward iframe.
 if(window.frameElement?.id==='homeward-stage'){
  const readout=parent.document.getElementById('runtime-readout');
  const layer=readout&&copy(readout);
  if(layer)root.querySelector('body')?.appendChild(layer);
 }
 const css=document.createElement('style');css.textContent=pseudos;
 root.prepend(css);
 const markup=new XMLSerializer().serializeToString(root);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><foreignObject width="100%" height="100%">'+markup+'</foreignObject></svg>';
}

export async function raceFrame(scene:HTMLCanvasElement){
 const out=document.createElement('canvas');
 // Match the physical viewport even when the game lowers its 3D render
 // resolution. Bound the temporary canvas to a 4K frame.
 const scale=Math.min(devicePixelRatio,Math.sqrt((3840*2160)/(innerWidth*innerHeight)));
 out.width=Math.round(innerWidth*scale);out.height=Math.round(innerHeight*scale);
 const ctx=out.getContext('2d');
 if(!ctx||!out.width||!out.height)throw Error('No frame');
 // Read the rendered camera now, before the browser clears the back buffer.
 ctx.drawImage(scene,0,0,out.width,out.height);
 const svg=snapshotHud(scene,innerWidth,innerHeight);
 const image=new Image();
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 await image.decode();
 ctx.drawImage(image,0,0,out.width,out.height);
 return new Promise<Blob>((resolve,reject)=>out.toBlob(blob=>blob?resolve(blob):reject(Error('PNG encoding failed')),'image/png'));
}

/** Keeps surviving controls and reading position attached to their real DOM nodes. */
export function dawnText(node:HTMLElement,text:string){if(node.textContent!==text)node.textContent=text;}
export function preserveDawnInteraction(root:HTMLElement){
 const active=root.ownerDocument.activeElement instanceof HTMLElement?root.ownerDocument.activeElement:null,inside=!!active&&root.contains(active);
 const scrolls:{node:HTMLElement;top:number;left:number}[]=[];for(let e:HTMLElement|null=root;e;e=e.parentElement)scrolls.push({node:e,top:e.scrollTop,left:e.scrollLeft});
 return(fallback?:HTMLElement|null)=>{if(inside&&active){const target=active.isConnected&&!active.hidden&&!active.closest('[hidden]')&&!active.matches(':disabled')?active:fallback;if(target&&root.ownerDocument.activeElement!==target)target.focus({preventScroll:true});}for(const s of scrolls){if(s.node.scrollTop!==s.top)s.node.scrollTop=s.top;if(s.node.scrollLeft!==s.left)s.node.scrollLeft=s.left;}};
}
export function dawnKeyed<T,N extends HTMLElement>(host:HTMLElement,items:readonly T[],key:(item:T)=>string,nodes:Map<string,N>,create:(item:T)=>N,update:(node:N,item:T,index:number)=>void){
 const keep=new Set(items.map(key));for(const[id,node]of nodes)if(!keep.has(id)){node.remove();nodes.delete(id);}
 let previous:Element|null=null;items.forEach((item,index)=>{const id=key(item);let node=nodes.get(id);if(!node){node=create(item);nodes.set(id,node);}update(node,item,index);const expected=previous?previous.nextElementSibling:host.firstElementChild;if(expected!==node)host.insertBefore(node,expected);previous=node;});
}

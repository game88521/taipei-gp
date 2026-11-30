// Rex <game88521@gmail.com>. One immutable wire representation per identical broadcast.
export function prepareOrbitMessage(message){
 const raw=JSON.stringify(message);
 return{raw,bytes:Buffer.byteLength(raw)};
}

export function apiRequestSource(method:string,path:string,body:string,headers:Record<string,string>,base='http://127.0.0.1:3000'):string{
 const spec={url:base+path,method,headers,...(['GET','HEAD'].includes(method)?{}:{body})};
 return `const request=${JSON.stringify(spec)};\n(async()=>{const r=await fetch(request.url,{method:request.method,headers:request.headers,body:request.body,signal:AbortSignal.timeout(10000)});console.log(r.status,r.statusText);console.log(await r.text());})().catch(error=>{console.error(error.message);process.exitCode=1;});\n`;
}

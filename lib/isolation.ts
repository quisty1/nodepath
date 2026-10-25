export function withIsolation(response:Response):Response{
 const headers=new Headers(response.headers);
 headers.set('Cross-Origin-Opener-Policy','same-origin');
 headers.set('Cross-Origin-Embedder-Policy','require-corp');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}

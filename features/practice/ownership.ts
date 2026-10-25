export function assertOwned(current:()=>boolean):void{if(!current())throw new Error('Запуск остановлен');}
export async function ownedPreparation<T>(prepare:()=>Promise<T>,current:()=>boolean):Promise<T>{assertOwned(current);const value=await prepare();assertOwned(current);return value;}
export async function acquireProcess<T extends {kill:()=>void}>(pending:Promise<T>,current:()=>boolean):Promise<T>{const process=await pending;if(!current()){process.kill();throw new Error('Запуск остановлен');}return process;}
export function withBootDeadline<T>(pending:Promise<T>,timeout:number,disposeLate:(value:T)=>void):Promise<T>{
 return new Promise((resolve,reject)=>{let expired=false;const timer=setTimeout(()=>{expired=true;reject(new Error('Среда Node.js не загрузилась за 45 секунд. Проверь соединение и открой сайт отдельной вкладкой. Если браузер блокирует среду, попробуй актуальный Chrome или Edge.'));},timeout);void pending.then(value=>{clearTimeout(timer);if(expired)disposeLate(value);else resolve(value);},error=>{clearTimeout(timer);reject(error);});});
}

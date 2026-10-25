import type {Draft} from './model';
const DB='nodepath-projects';
export class WriteQueue {
 private pending:Promise<unknown>=Promise.resolve();
 enqueue<T>(write:()=>Promise<T>):Promise<T>{const result=this.pending.then(write);this.pending=result.catch(()=>{});return result;}
 async drain():Promise<void>{await this.pending;}
}
const writes=new WriteQueue();
async function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('Не удалось открыть хранилище черновиков. Разреши хранение данных для сайта.'));});}
export async function getDraft(key:string):Promise<Draft|undefined>{await writes.drain();const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readonly'),r=tx.objectStore('drafts').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
export function setDraft(key:string,draft:Draft):Promise<void>{return writes.enqueue(()=>writeDraft(key,draft));}
async function writeDraft(key:string,draft:Draft):Promise<void>{const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(draft,key);tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
export async function allDrafts():Promise<Record<string,Draft>>{await writes.drain();const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('drafts','readonly'),s=tx.objectStore('drafts'),a=s.getAll(),k=s.getAllKeys();tx.oncomplete=()=>resolve(Object.fromEntries(k.result.map((key,i)=>[String(key),a.result[i]])));tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export function replaceDrafts(drafts:Record<string,Draft>):Promise<void>{return writes.enqueue(()=>writeReplacement(drafts));}
async function writeReplacement(drafts:Record<string,Draft>):Promise<void>{const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('drafts','readwrite'),s=tx.objectStore('drafts');s.clear();for(const [key,d] of Object.entries(drafts))s.put(d,key);tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);});}finally{db.close();}}

import type { ProjectFiles } from './runtime';
export const compilerConfig=JSON.stringify({compilerOptions:{module:'commonjs',target:'ES2022',outDir:'dist',experimentalDecorators:true,emitDecoratorMetadata:true,esModuleInterop:true,strict:true,skipLibCheck:true},include:['src/**/*.ts']},null,2);
export async function runtimeBase():Promise<ProjectFiles>{
  const paths=['package.json','package-lock.json'];
  const values=await Promise.all(paths.map(async p=>{const r=await fetch('/runtime/'+p,{cache:'no-store'});if(!r.ok)throw new Error('Не удалось загрузить '+p);return r.text();}));
  return {...Object.fromEntries(paths.map((p,i)=>[p,values[i]])),'tsconfig.json':compilerConfig};
}
export const smokeSource=`import 'reflect-metadata';
import {Controller,Get,Module,Injectable,OnModuleInit,OnModuleDestroy} from '@nestjs/common';
import {NestFactory} from '@nestjs/core';
import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import request from 'supertest';
@Injectable()
class Database implements OnModuleInit,OnModuleDestroy {
  db=new PGlite();
  async onModuleInit(){await this.db.exec('CREATE TABLE tasks(id serial primary key,title text not null)');}
  async onModuleDestroy(){await this.db.close();}
}
@Controller('tasks') class TasksController {
  constructor(private readonly database:Database){}
  @Get() async list(){return (await this.database.db.query('SELECT * FROM tasks ORDER BY id')).rows;}
}
@Module({controllers:[TasksController],providers:[Database]}) class AppModule{}
async function main(){
 console.log('Node.js '+process.version);
 const app=await NestFactory.create(AppModule,{logger:false});
 await app.init();
 try{
  const db=app.get(Database).db;
  await db.transaction(async tx=>{await tx.query('INSERT INTO tasks(title) VALUES ($1)',['Ship API']);});
  await assert.rejects(()=>db.transaction(async tx=>{await tx.query('INSERT INTO tasks(title) VALUES ($1)',['Rollback']);throw new Error('rollback');}));
  const response=await request(app.getHttpServer()).get('/tasks').expect(200);
  assert.deepEqual(response.body,[{id:1,title:'Ship API'}]);
  console.log('NODEPATH_SMOKE_OK: NestJS / SQL / commit / rollback / HTTP');
 }finally{await app.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
`;
export async function smokeFiles():Promise<ProjectFiles>{const base=await runtimeBase();const pkg=JSON.parse(base['package.json']);pkg.scripts.smoke='tsc && node dist/smoke.js';return {...base,'package.json':JSON.stringify(pkg),'src/smoke.ts':smokeSource};}

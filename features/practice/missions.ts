import type {ProjectFiles} from './runtime';
export {missionChecks} from './checks';
export const missions=[
{id:1,title:'Первый рабочий API',subtitle:'Маршруты и контракт',afterModule:2,minutes:25,description:'Подключи контроллер задач к готовому сервису. Создавай, читай и завершай задачи; отклоняй неверный вход.',criteria:['POST /tasks возвращает 201 и задачу','GET и PATCH работают по контракту','Неверный title и лишний ownerId дают 400','Нечисловой id — 400; неизвестный — 404'],hints:['В контроллере используй this.tasks.create/list/get/update.','Текущий пользователь доступен в req.actor. DTO уже подключены.'],file:'src/tasks.controller.ts'},
{id:2,title:'Данные, которые остаются',subtitle:'Настоящий PostgreSQL',afterModule:4,minutes:35,description:'Замени память на PGlite: добавь схему, ограничения и параметризованные SQL-запросы. Проверь сохранение и rollback.',criteria:['Задачи действительно записываются в PostgreSQL','Параметры сохраняют кавычки как данные','Пустой title запрещён CHECK-ограничением','Есть индекс tasks_owner_idx; транзакция откатывается'],hints:['В Database.onModuleInit допиши DDL; примеры схемы есть в уроке «Данные и инварианты».','В TasksRepository используй database.db.query(sql, parameters). RETURNING даёт созданную строку.'],file:'src/tasks.repository.ts'},
{id:3,title:'Доступ только своим',subtitle:'Сессии и авторизация',afterModule:6,minutes:35,description:'Реализуй вход, проверку сессии и выход. Права на задачи уже проверяются сервисом — осталось передать ему проверенного пользователя.',criteria:['Пароль сверяется с scrypt-хешем','Случайный токен хранится как SHA-256 verifier','Просроченные и отозванные сессии отклоняются','Чужие задачи закрыты; администратору разрешён доступ'],hints:['Функция derive уже готова. Соль и хеш лежат в users, сравнение выполняй через timingSafeEqual.','authenticate должна найти пользователя через sessions, проверить expires_at и вернуть только id/role.'],file:'src/auth.service.ts'},
{id:4,title:'API, готовый к повторам',subtitle:'Надёжность и диагностика',afterModule:8,minutes:40,description:'Сделай создание идемпотентным. Сохраняй результат и ключ в одной транзакции, добавь health checks и requestId.',criteria:['Повтор запроса возвращает тот же результат','Изменённый payload с прежним ключом — 409','Ключи изолированы по пользователю','Health checks отвечают; каждый ответ содержит requestId'],hints:['В Database.db.transaction используй tx для всех запросов, иначе можно заблокировать единственное подключение.','Таблица idempotency уже есть. Сравни fingerprint, затем создай задачу и сохрани её id в той же транзакции.'],file:'src/reliability.service.ts'}];
export function editableFiles(stage:number){return stage===1?['src/tasks.controller.ts']:stage===2?['src/database.ts','src/tasks.repository.ts']:stage===3?['src/auth.service.ts']:['src/reliability.service.ts','src/health.controller.ts'];}
const database=(stage:number,solution:boolean)=>`import {Injectable,OnModuleInit,OnModuleDestroy} from '@nestjs/common';
import {PGlite} from '@electric-sql/pglite';
import {randomBytes} from 'node:crypto';
import {scryptAsync} from '@noble/hashes/scrypt';
// Тот же scrypt, чистый JS для совместимости с браузерной средой.
export async function derive(password:string,salt:string,length:number):Promise<Buffer>{return Buffer.from(await scryptAsync(password,salt,{N:16384,r:8,p:1,dkLen:length}));}
@Injectable()
export class Database implements OnModuleInit,OnModuleDestroy {
 readonly db=new PGlite();
 async onModuleInit(){
 ${stage===2&&!solution?`// TODO: создай tasks с id serial primary key, title с CHECK(trim),
 // owner_id integer NOT NULL, status text DEFAULT 'open' с CHECK.
 // Создай индекс tasks_owner_idx по owner_id,id.
 await this.db.exec('SELECT 1');`:`await this.db.exec(\`CREATE TABLE tasks (
 id serial PRIMARY KEY,title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 120),
 owner_id integer NOT NULL,status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','done')));
 CREATE INDEX tasks_owner_idx ON tasks(owner_id,id);\`);`}
 await this.db.exec(\`CREATE TABLE users(id serial PRIMARY KEY,email text UNIQUE NOT NULL,password_hash text NOT NULL,salt text NOT NULL,role text NOT NULL);
 CREATE TABLE sessions(token_hash text PRIMARY KEY,user_id integer NOT NULL REFERENCES users(id),expires_at double precision NOT NULL);
 CREATE TABLE idempotency(actor_id integer NOT NULL,key text NOT NULL,fingerprint text NOT NULL,task_id integer NOT NULL REFERENCES tasks(id),PRIMARY KEY(actor_id,key));\`);
 for(const [index,name] of ['alice','bob','admin'].entries()){
  const salt=randomBytes(16).toString('hex');const hash=await derive('nodepath-demo-42',salt,64) as Buffer;
  await this.db.query('INSERT INTO users(email,password_hash,salt,role) VALUES ($1,$2,$3,$4)',[name+'@nodepath.test',hash.toString('hex'),salt,index===2?'admin':'member']);
 }
 }
 async onModuleDestroy(){await this.db.close();}
}
`;
const memoryRepo=`import {Injectable} from '@nestjs/common';
import type {Task} from './domain';
@Injectable() export class TasksRepository {
 private tasks:Task[]=[];private nextId=1;
 async create(title:string,ownerId:number):Promise<Task>{const task:Task={id:this.nextId++,title,status:'open',ownerId};this.tasks.push(task);return {...task};}
 async list(ownerId:number,admin:boolean):Promise<Task[]>{return this.tasks.filter(t=>admin||t.ownerId===ownerId).map(t=>({...t}));}
 async get(id:number):Promise<Task|undefined>{return this.tasks.find(t=>t.id===id);}
 async update(id:number,status:string):Promise<Task>{const task=this.tasks.find(t=>t.id===id)!;task.status=status;return {...task};}
}
`;
const sqlRepo=(solution:boolean)=>`import {Injectable} from '@nestjs/common';
import {Database} from './database';
import type {Task} from './domain';
export function taskRow(row:Record<string,unknown>):Task{return {id:Number(row.id),title:String(row.title),status:String(row.status),ownerId:Number(row.owner_id)};}
@Injectable() export class TasksRepository {
 constructor(private database:Database){}
 async create(title:string,ownerId:number):Promise<Task>{
 ${solution?`const result=await this.database.db.query('INSERT INTO tasks(title,owner_id) VALUES ($1,$2) RETURNING *',[title,ownerId]);return taskRow(result.rows[0] as Record<string,unknown>);`:`throw new Error('TODO: INSERT с параметрами и RETURNING');`}
 }
 async list(ownerId:number,admin:boolean):Promise<Task[]>{
 ${solution?`const result=await this.database.db.query('SELECT * FROM tasks WHERE ($1::boolean OR owner_id=$2) ORDER BY id',[admin,ownerId]);return result.rows.map(r=>taskRow(r as Record<string,unknown>));`:`throw new Error('TODO: SELECT с фильтром владельца и ORDER BY id');`}
 }
 async get(id:number):Promise<Task|undefined>{const r=await this.database.db.query('SELECT * FROM tasks WHERE id=$1',[id]);return r.rows[0]?taskRow(r.rows[0] as Record<string,unknown>):undefined;}
 async update(id:number,status:string):Promise<Task>{const r=await this.database.db.query('UPDATE tasks SET status=$1 WHERE id=$2 RETURNING *',[status,id]);return taskRow(r.rows[0] as Record<string,unknown>);}
}
`;
const authSource=(solution:boolean)=>`import {Injectable,UnauthorizedException} from '@nestjs/common';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {Database,derive} from './database';
import type {Actor} from './domain';
@Injectable() export class AuthService {
 constructor(private database:Database){}
 async login(email:string,password:string):Promise<{token:string}>{
 ${solution?`const r=await this.database.db.query('SELECT * FROM users WHERE email=$1',[email]);const user=r.rows[0] as Record<string,unknown>|undefined;
 if(!user)throw new UnauthorizedException('Неверные учётные данные');
 const actual=await derive(password,String(user.salt),64) as Buffer;const expected=Buffer.from(String(user.password_hash),'hex');
 if(actual.length!==expected.length||!timingSafeEqual(actual,expected))throw new UnauthorizedException('Неверные учётные данные');
 const token=randomBytes(32).toString('hex');const hash=createHash('sha256').update(token).digest('hex');
 await this.database.db.query('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES ($1,$2,$3)',[hash,user.id,Date.now()+30*60*1000]);return {token};`:`throw new Error('TODO: проверь пароль и создай сессию');`}
 }
 async authenticate(token:string):Promise<Actor>{
 ${solution?`const hash=createHash('sha256').update(token).digest('hex');const r=await this.database.db.query('SELECT u.id,u.role,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1',[hash]);const row=r.rows[0] as Record<string,unknown>|undefined;
 if(!row||Number(row.expires_at)<=Date.now())throw new UnauthorizedException();return {id:Number(row.id),role:String(row.role)};`:`throw new UnauthorizedException('TODO: проверь токен и срок сессии');`}
 }
 async logout(token:string):Promise<void>{const hash=createHash('sha256').update(token).digest('hex');await this.database.db.query('DELETE FROM sessions WHERE token_hash=$1',[hash]);}
}
`;
const reliability=(solution:boolean)=>`import {Injectable,BadRequestException,ConflictException} from '@nestjs/common';
import {createHash} from 'node:crypto';
import {Database} from './database';
import type {Actor,Task} from './domain';
@Injectable() export class ReliabilityService {
 constructor(private database:Database){}
 async createTask(actor:Actor,title:string,key:string|undefined):Promise<Task>{
 ${solution?`if(!key||key.length>120)throw new BadRequestException('Нужен Idempotency-Key до 120 символов');
 const fingerprint=createHash('sha256').update(JSON.stringify({title})).digest('hex');
 return this.database.db.transaction(async tx=>{
  const existing=await tx.query('SELECT i.fingerprint,t.* FROM idempotency i JOIN tasks t ON t.id=i.task_id WHERE i.actor_id=$1 AND i.key=$2',[actor.id,key]);
  if(existing.rows[0]){const row=existing.rows[0] as Record<string,unknown>;if(row.fingerprint!==fingerprint)throw new ConflictException('Ключ уже использован с другим входом');return {id:Number(row.id),title:String(row.title),status:String(row.status),ownerId:Number(row.owner_id)};}
  const inserted=await tx.query('INSERT INTO tasks(title,owner_id) VALUES ($1,$2) RETURNING *',[title,actor.id]);const row=inserted.rows[0] as Record<string,unknown>;
  await tx.query('INSERT INTO idempotency(actor_id,key,fingerprint,task_id) VALUES ($1,$2,$3,$4)',[actor.id,key,fingerprint,row.id]);
  return {id:Number(row.id),title:String(row.title),status:String(row.status),ownerId:Number(row.owner_id)};
 });`:`throw new Error('TODO: атомарная проверка ключа и создание задачи');`}
 }
}
`;
export function missionSources(stage:number,solution:boolean):ProjectFiles{
return {
 'src/stage.ts':`export const STAGE:number=${stage};\n`,
 'src/domain.ts':`export type Actor={id:number;role:string};\nexport type Task={id:number;title:string;status:string;ownerId:number};\n`,
 'src/database.ts':database(stage,stage!==2||solution),
 'src/tasks.repository.ts':stage<2?memoryRepo:sqlRepo(stage!==2||solution),
 'src/auth.service.ts':authSource(stage!==3||solution),
 'src/reliability.service.ts':reliability(stage!==4||solution),
 'src/tasks.dto.ts':`import {IsString,Length,IsIn,IsEmail} from 'class-validator';
import {Transform} from 'class-transformer';
export class CreateTaskDto{@Transform(({value})=>typeof value==='string'?value.trim():value) @IsString() @Length(1,120) title!:string;}
export class UpdateTaskDto{@IsIn(['open','done']) status!:string;}
export class LoginDto{@IsEmail() email!:string;@IsString() @Length(8,128) password!:string;}
`,
 'src/auth.guard.ts':`import {Injectable,CanActivate,ExecutionContext,UnauthorizedException} from '@nestjs/common';
import {AuthService} from './auth.service';import {STAGE} from './stage';
@Injectable() export class AuthGuard implements CanActivate {
 constructor(private auth:AuthService){}
 async canActivate(context:ExecutionContext){const req=context.switchToHttp().getRequest();if(STAGE<3){req.actor={id:1,role:'member'};return true;}
 const header=req.headers.authorization;if(typeof header!=='string'||!header.startsWith('Bearer '))throw new UnauthorizedException();req.actor=await this.auth.authenticate(header.slice(7));return true;}
}
`,
 'src/tasks.service.ts':`import {Injectable,ForbiddenException,NotFoundException} from '@nestjs/common';import {TasksRepository} from './tasks.repository';import {ReliabilityService} from './reliability.service';import {STAGE} from './stage';import type {Actor} from './domain';
@Injectable() export class TasksService{
 constructor(private repo:TasksRepository,private reliability:ReliabilityService){}
 list(actor:Actor){return this.repo.list(actor.id,actor.role==='admin');}
 create(title:string,actor:Actor,key?:string){return STAGE>=4?this.reliability.createTask(actor,title,key):this.repo.create(title,actor.id);}
 async get(id:number,actor:Actor){const task=await this.repo.get(id);if(!task)throw new NotFoundException();if(task.ownerId!==actor.id&&actor.role!=='admin')throw new ForbiddenException();return task;}
 async update(id:number,status:string,actor:Actor){await this.get(id,actor);return this.repo.update(id,status);}
}
`,
 'src/tasks.controller.ts':`import {Body,Controller,Get,Post,Patch,Param,ParseIntPipe,Req,Headers,UseGuards,NotImplementedException} from '@nestjs/common';import {TasksService} from './tasks.service';import {CreateTaskDto,UpdateTaskDto} from './tasks.dto';import {AuthGuard} from './auth.guard';import type {Actor} from './domain';
@Controller('tasks') @UseGuards(AuthGuard)
export class TasksController {
 constructor(private tasks:TasksService){}
 @Get() list(@Req() req:{actor:Actor}){${stage===1&&!solution?`throw new NotImplementedException('TODO: список задач');`:`return this.tasks.list(req.actor);`}}
 @Post() create(@Body() dto:CreateTaskDto,@Req() req:{actor:Actor},@Headers('idempotency-key') key?:string){${stage===1&&!solution?`throw new NotImplementedException('TODO: создать задачу');`:`return this.tasks.create(dto.title,req.actor,key);`}}
 @Get(':id') get(@Param('id',ParseIntPipe) id:number,@Req() req:{actor:Actor}){${stage===1&&!solution?`throw new NotImplementedException('TODO: получить задачу');`:`return this.tasks.get(id,req.actor);`}}
 @Patch(':id') update(@Param('id',ParseIntPipe) id:number,@Body() dto:UpdateTaskDto,@Req() req:{actor:Actor}){${stage===1&&!solution?`throw new NotImplementedException('TODO: изменить статус');`:`return this.tasks.update(id,dto.status,req.actor);`}}
}
`,
 'src/auth.controller.ts':`import {Body,Controller,Post,HttpCode,Req,UseGuards} from '@nestjs/common';import {AuthService} from './auth.service';import {AuthGuard} from './auth.guard';import {LoginDto} from './tasks.dto';
@Controller('auth') export class AuthController{
 constructor(private auth:AuthService){}
 @Post('login') login(@Body() dto:LoginDto){return this.auth.login(dto.email,dto.password);}
 @UseGuards(AuthGuard) @Post('logout') @HttpCode(204) logout(@Req() req:{headers:{authorization:string}}){return this.auth.logout(req.headers.authorization.slice(7));}
}
`,
 'src/health.controller.ts':`import {Controller,Get} from '@nestjs/common';import {Database} from './database';
@Controller('health') export class HealthController {
 constructor(private database:Database){}
 @Get('live') live(){return {status:'ok'};}
 @Get('ready') async ready(){${stage===4&&!solution?`throw new Error('TODO: проверь базу и верни ready');`:`await this.database.db.query('SELECT 1');return {status:'ready'};`}}
}
`,
 'src/configure.ts':`import {INestApplication,ValidationPipe} from '@nestjs/common';import {randomUUID} from 'node:crypto';
export function configureApp(app:INestApplication){
 app.useGlobalPipes(new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true}));
 app.use((req:any,res:any,next:()=>void)=>{const requestId=randomUUID(),started=performance.now();res.setHeader('X-Request-Id',requestId);res.on('finish',()=>{console.log(JSON.stringify({event:'request',requestId,method:req.method,path:req.path,status:res.statusCode,durationMs:Math.round(performance.now()-started)}));});next();});
}
`,
 'src/app.module.ts':`import 'reflect-metadata';import {Module} from '@nestjs/common';import {Database} from './database';import {TasksRepository} from './tasks.repository';import {TasksService} from './tasks.service';import {TasksController} from './tasks.controller';import {AuthService} from './auth.service';import {AuthGuard} from './auth.guard';import {AuthController} from './auth.controller';import {ReliabilityService} from './reliability.service';import {HealthController} from './health.controller';
@Module({controllers:[TasksController,AuthController,HealthController],providers:[Database,TasksRepository,TasksService,AuthService,AuthGuard,ReliabilityService]})export class AppModule{}
`,
 'src/main.ts':`import 'reflect-metadata';import {NestFactory} from '@nestjs/core';import {AppModule} from './app.module';import {configureApp} from './configure';
async function main(){const app=await NestFactory.create(AppModule);configureApp(app);app.enableShutdownHooks();await app.listen(3000,'0.0.0.0');console.log('NODEPATH_SERVER_READY');}main().catch(error=>{console.error(error);process.exitCode=1;});
`,
};}
export function nextMissionSources(stage:number,previous:ProjectFiles|undefined):ProjectFiles{
 const generated=missionSources(stage,false);
 if(!previous||stage===1)return generated;
 const replacements=new Set(['src/stage.ts',...editableFiles(stage)]);
 return {...generated,...Object.fromEntries(Object.entries(previous).filter(([path])=>!replacements.has(path))),...Object.fromEntries(Object.entries(generated).filter(([path])=>replacements.has(path)))};
}

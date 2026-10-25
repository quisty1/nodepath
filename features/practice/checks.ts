export function missionChecks(stage:number):string{return `
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const request=require('supertest');
const {Test}=require('@nestjs/testing');
const {AppModule}=require('../dist/app.module');
const {configureApp}=require('../dist/configure');
const {Database}=require('../dist/database');
const STAGE=${stage};
let app,http,db,alice='',bob='',admin='',seq=0;
const auth=(req,token=alice)=>token?req.set('Authorization','Bearer '+token):req;
const create=(title='Ship API',token=alice,key)=>{
 const req=auth(http.post('/tasks'),token);
 if(STAGE>=4)req.set('Idempotency-Key',key??'check-'+(++seq));
 return req.send({title});
};
before(async()=>{
 const ref=await Test.createTestingModule({imports:[AppModule]}).compile();
 app=ref.createNestApplication();configureApp(app);await app.init();
 http=request(app.getHttpServer());db=app.get(Database).db;
 if(STAGE>=3){
  for(const email of ['alice','bob','admin']){
   const r=await http.post('/auth/login').send({email:email+'@nodepath.test',password:'nodepath-demo-42'}).expect(201);
   assert.equal(typeof r.body.token,'string');
   if(email==='alice')alice=r.body.token;if(email==='bob')bob=r.body.token;if(email==='admin')admin=r.body.token;
  }
 }
});
after(async()=>{if(app)await app.close();});
test('POST /tasks создаёт задачу со статусом open',async()=>{
 const r=await create().expect(201);assert.equal(r.body.title,'Ship API');assert.equal(r.body.status,'open');assert.equal(r.body.ownerId,1);assert.equal(typeof r.body.id,'number');
});
test('GET /tasks возвращает созданную задачу',async()=>{
 const created=await create('List test').expect(201);const r=await auth(http.get('/tasks')).expect(200);
 assert.ok(r.body.some(t=>t.id===created.body.id&&t.title==='List test'));
});
test('Пустой и слишком длинный title отклоняются без записи',async()=>{
 const before=await auth(http.get('/tasks')).expect(200);
 await create('   ').expect(400);await create('x'.repeat(121)).expect(400);
 const after=await auth(http.get('/tasks')).expect(200);assert.equal(after.body.length,before.body.length);
});
test('ownerId из body не принимается',async()=>{
 await auth(http.post('/tasks')).send({title:'Hack',ownerId:2}).expect(400);
});
test('Нечисловой id — 400; отсутствующий ресурс — 404',async()=>{
 await auth(http.get('/tasks/nope')).expect(400);await auth(http.get('/tasks/999999')).expect(404);
});
test('PATCH сохраняет статус done',async()=>{
 const created=await create('Complete me').expect(201);
 const r=await auth(http.patch('/tasks/'+created.body.id)).send({status:'done'}).expect(200);assert.equal(r.body.status,'done');
 await auth(http.patch('/tasks/'+created.body.id)).send({status:'invalid'}).expect(400);
});
if(STAGE>=2){
 test('Настоящий PostgreSQL сохраняет строку; SQL-параметры защищают значения',async()=>{
  const title="quote'; DROP TABLE tasks; --";const r=await create(title).expect(201);
  const rows=await db.query('SELECT title FROM tasks WHERE id=$1',[r.body.id]);assert.equal(rows.rows[0].title,title);
 });
 test('Транзакция откатывает вставку при ошибке',async()=>{
  await assert.rejects(()=>db.transaction(async tx=>{await tx.query("INSERT INTO tasks(title,owner_id) VALUES ('rollback-check',1)");throw new Error('abort');}));
  const r=await db.query("SELECT id FROM tasks WHERE title='rollback-check'");assert.equal(r.rows.length,0);
 });
 test('Схема защищена CHECK и индексирована по владельцу',async()=>{
  await assert.rejects(()=>db.query("INSERT INTO tasks(title,owner_id) VALUES ('',1)"));
  const r=await db.query("SELECT indexname FROM pg_indexes WHERE tablename='tasks'");assert.ok(r.rows.some(x=>x.indexname==='tasks_owner_idx'));
 });
}
if(STAGE>=3){
 test('Без сессии и с поддельной сессией доступ закрыт',async()=>{
  await http.get('/tasks').expect(401);await http.get('/tasks').set('Authorization','Bearer forged').expect(401);
 });
 test('Неверный пароль не создаёт сессию',async()=>{
  await http.post('/auth/login').send({email:'alice@nodepath.test',password:'wrong-password'}).expect(401);
 });
 test('Пользователь B не читает и не меняет задачу A',async()=>{
  const r=await create('Alice private').expect(201);
  await auth(http.get('/tasks/'+r.body.id),bob).expect(403);
  await auth(http.patch('/tasks/'+r.body.id),bob).send({status:'done'}).expect(403);
  const list=await auth(http.get('/tasks'),bob).expect(200);assert.ok(!list.body.some(t=>t.id===r.body.id));
  const original=await auth(http.get('/tasks/'+r.body.id)).expect(200);assert.equal(original.body.status,'open');
 });
 test('Администратор получает доступ к чужой задаче',async()=>{
  const r=await create('Admin visible').expect(201);await auth(http.get('/tasks/'+r.body.id),admin).expect(200);
 });
 test('Просроченная и отозванная сессии не проходят',async()=>{
  let r=await http.post('/auth/login').send({email:'alice@nodepath.test',password:'nodepath-demo-42'}).expect(201);
  const {createHash}=require('node:crypto');let hash=createHash('sha256').update(r.body.token).digest('hex');
  await db.query('UPDATE sessions SET expires_at=0 WHERE token_hash=$1',[hash]);await auth(http.get('/tasks'),r.body.token).expect(401);
  r=await http.post('/auth/login').send({email:'alice@nodepath.test',password:'nodepath-demo-42'}).expect(201);
  await auth(http.post('/auth/logout'),r.body.token).expect(204);await auth(http.get('/tasks'),r.body.token).expect(401);
 });
}
if(STAGE>=4){
 test('Повтор ключа возвращает ту же задачу и одну запись',async()=>{
  const a=await create('Idempotent',alice,'same-operation').expect(201);const b=await create('Idempotent',alice,'same-operation').expect(201);assert.equal(a.body.id,b.body.id);
  const rows=await db.query("SELECT id FROM tasks WHERE title='Idempotent'");assert.equal(rows.rows.length,1);
 });
 test('Тот же ключ с другим входом — 409',async()=>{
  await create('Payload A',alice,'conflict-key').expect(201);await create('Payload B',alice,'conflict-key').expect(409);
 });
 test('Ключи изолированы между пользователями',async()=>{
  const a=await create('Per-user',alice,'per-user').expect(201);const b=await create('Per-user',bob,'per-user').expect(201);assert.notEqual(a.body.id,b.body.id);assert.equal(b.body.ownerId,2);
 });
 test('Без Idempotency-Key создание отклоняется',async()=>{
  await auth(http.post('/tasks')).send({title:'No key'}).expect(400);
 });
 test('Liveness, readiness и requestId работают',async()=>{
  const live=await http.get('/health/live').expect(200);assert.equal(live.body.status,'ok');
  const ready=await http.get('/health/ready').expect(200);assert.equal(ready.body.status,'ready');assert.ok(ready.headers['x-request-id']);
 });
}
`}

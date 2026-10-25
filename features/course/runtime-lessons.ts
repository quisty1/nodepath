import {lesson as l,q,c} from './types';
export const runtimeLessons=[
l(1,'runtime-loop','Один поток. Много запросов.','Пойми, что на самом деле делает await.',[
'JavaScript обработчиков выполняется на event loop. Пока один callback считает или синхронно читает файл, остальные запросы ждут. Сетевой I/O обслуживается механизмами ОС; часть операций, например некоторые файловые и криптографические, использует worker pool.',
'await приостанавливает текущую async-функцию до результата Promise. Он не переносит вычисление в другой поток. Даже async-функция с большим циклом блокирует обработку других клиентов. Для I/O выбирай асинхронный API; тяжёлые CPU-задачи выноси в worker threads или отдельный процесс.'
],`import { readFile } from 'node:fs/promises';
async function handler() {
  const data = await readFile('./config.json', 'utf8');
  return JSON.parse(data); // этот разбор всё ещё на event loop
}`,'Node.js обслуживает много I/O-запросов благодаря освобождению event loop во время ожидания. async/await не делает CPU-код параллельным.','https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop',[
q('Обработчик async считает большой JSON 800 мс без await. Что происходит с другими запросами?',['Обрабатываются параллельно в новых потоках','Ждут освобождения event loop','Автоматически отправляются в worker pool'],1,'Ключевое слово async меняет возвращаемый результат на Promise, но не место выполнения синхронного кода.'),
q('Как исправить блокирующее чтение файла в обработчике?',['Добавить await перед readFileSync','Завернуть readFileSync в Promise.resolve','Использовать readFile из node:fs/promises'],2,'Аргумент Promise.resolve вычисляется синхронно. Нужен действительно асинхронный API.','bug',`const config = await fs.readFileSync('./config.json');`),
q('Где выполняется JSON.parse после await readFile?',['На основном потоке JavaScript','Всегда в worker pool','В потоке файловой системы'],0,'После завершения I/O продолжение async-функции снова выполняется как JavaScript на event loop.')]),
l(1,'runtime-order','Очереди и порядок выполнения','Раздели синхронный код, microtasks и таймеры.',[
'Promise callbacks и queueMicrotask выполняются после текущего синхронного стека, до перехода к следующему этапу event loop. В Node.js есть отдельная очередь process.nextTick; её поведение зависит и от контекста ESM/CJS, поэтому практичнее понимать модель, чем учить одну универсальную последовательность.',
'Таймер задаёт минимальный порог задержки, а не точное время запуска. Порядок setTimeout(0) и setImmediate на верхнем уровне не стоит считать контрактом. Длинная цепочка microtasks тоже может задержать I/O: она не даёт потоку вернуться в event loop.'
],`console.log('A');
setTimeout(() => console.log('D'), 0);
Promise.resolve().then(() => console.log('C'));
console.log('B'); // A, B, C, D`,'Объясняй порядок через стек и очереди. Не обещай точное время таймера и универсальный порядок setImmediate/setTimeout.','https://nodejs.org/en/learn/asynchronous-work/understanding-setimmediate',[
q('Какой вывод у примера?',['A C B D','A B C D','A B D C'],1,'Сначала завершается синхронный стек, затем Promise microtask, затем таймер.'),
q('setTimeout(fn, 100) гарантирует запуск ровно через 100 мс?',['Да, event loop резервирует время','Да, если функция async','Нет, callback может запуститься позже'],2,'Если поток занят, callback ждёт, даже когда порог задержки уже прошёл.'),
q('Что опасно в бесконечной цепочке queueMicrotask?',['Она может не дать event loop перейти к I/O','Она создаёт отдельный поток для каждой задачи','Она обязательно завершает процесс'],0,'Асинхронная постановка microtask не гарантирует справедливость по отношению к таймерам и I/O.','bug')]),
l(1,'runtime-concurrency','Конкурентность с ограничением','Не превращай Promise.all в DDoS своей базы.',[
'Два независимых запроса можно начать вместе и дождаться Promise.all. Но запуск 10000 операций сразу перегружает пул базы, внешнюю API и память. Ограничение конкурентности определяет число одновременно выполняемых задач; rate limit дополнительно ограничивает число стартов за период.',
'Promise.all отклоняется при первой ошибке и не отменяет уже запущенные операции. Promise.allSettled собирает все исходы. Для отмены нужна поддержка AbortSignal у конкретной операции. Выбирай поведение по бизнес-смыслу: частичный отчёт отличается от атомарного платежа.'
],`const [user, tasks] = await Promise.all([
  users.findById(id),
  tasksRepo.findByOwner(id),
]);
// Для большого массива добавь пул с лимитом,
// а не items.map(expensiveRequest) без ограничения.`,'Promise.all — ожидание нескольких результатов, а не пул потоков и не механизм отмены. Обсуди лимиты, частичный успех и таймауты.','https://nodejs.org/api/globals.html#class-abortcontroller',[
q('Одна из операций Promise.all упала. Что с остальными?',['Автоматически отменены','Продолжаются, если ты не отменил их отдельно','Откатываются как транзакция'],1,'Отклонение агрегирующего Promise не отменяет побочные эффекты запущенных задач.'),
q('Как собрать результаты всех независимых задач, включая ошибки?',['Promise.race','Promise.allSettled','await в try без catch'],1,'allSettled возвращает статус fulfilled/rejected для каждого исходного Promise.','fill'),
c('Реализуй collect: дождись всех задач и верни только успешные значения в исходном порядке.',`export async function collect(tasks: Promise<number>[]): Promise<number[]> {
  return []; // TODO
}`,`export async function collect(tasks: Promise<number>[]): Promise<number[]> {
  const results = await Promise.allSettled(tasks);
  return results.flatMap(r => r.status === 'fulfilled' ? [r.value] : []);
}`,`assert.deepEqual(await subject.collect([Promise.resolve(2),Promise.reject(new Error('x')),Promise.resolve(5)]),[2,5]);assert.deepEqual(await subject.collect([]),[]);assert.deepEqual(await subject.collect([Promise.reject(new Error('x'))]),[]);`,'allSettled обрабатывает отказы всех переданных Promise; фильтрация сохраняет порядок исходных задач.',['Начни с Promise.allSettled(tasks).','У fulfilled есть value. У rejected — reason.'])]),
l(1,'runtime-errors','Ошибки, которые не теряются','Закрывай ресурсы и передавай ошибки владельцу операции.',[
'Ошибка в async-функции становится отклонённым Promise. try/catch перехватит её, только если ты await-ишь Promise внутри try. Fire-and-forget требует явного catch и решения, где сохраняется результат. Не запускай важную работу после ответа без очереди или другого надёжного владельца.',
'finally освобождает ресурс и при успехе, и при ошибке. Не подменяй сбой пустым массивом: клиент примет неполный результат за корректный. Неожиданная ошибка процесса требует логирования и контролируемого перезапуска; продолжать работу после uncaughtException может быть небезопасно.'
],`async function load() {
  const connection = await pool.connect();
  try {
    return await connection.query('SELECT 1');
  } finally {
    connection.release();
  }
}`,'У каждой async-операции должен быть владелец результата и ошибки. Catch без await не ловит будущий reject; finally отвечает за освобождение ресурсов.','https://nodejs.org/api/process.html#event-unhandledrejection',[
q('Почему этот catch не ловит reject?', ['В try нет await у save()','async запрещает try/catch','Нужно добавить setTimeout'],0,'Promise отклонится после выхода из синхронного try. Используй await save() либо return save().catch(...).','bug',`try { save(); } catch (error) { log(error); }`),
q('Где освобождать соединение, если запрос может упасть?',['Только после успешного query','В finally','В сборщике мусора'],1,'Освобождение в finally предотвращает истощение пула при ошибках.'),
q('Что лучше для важной отправки письма после оплаты?',['Неожидаемый Promise после HTTP-ответа','Проглотить ошибку отправки','Надёжная очередь или outbox с повторной обработкой'],2,'Закрытие процесса между оплатой и отправкой не должно терять работу. Outbox связывает бизнес-событие с транзакцией.')])];

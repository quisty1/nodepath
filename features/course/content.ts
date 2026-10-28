import type {CourseModule} from './types';
import {attachTheory} from './theory-content';
import runtimeTheory from './theory/runtime.json';
import httpTheory from './theory/http.json';
import nestTheory from './theory/nest.json';
import databaseTheory from './theory/database.json';
import authTheory from './theory/auth.json';
import testingTheory from './theory/testing.json';
import reliabilityTheory from './theory/reliability.json';
import productionTheory from './theory/production.json';
const theory:Record<string,unknown>={...runtimeTheory,...httpTheory,...nestTheory,...databaseTheory,...authTheory,...testingTheory,...reliabilityTheory,...productionTheory};
import {runtimeLessons} from './runtime-lessons';import {httpLessons} from './http-lessons';import {nestLessons} from './nest-lessons';import {databaseLessons} from './database-lessons';import {authLessons} from './auth-lessons';import {testingLessons} from './testing-lessons';import {reliabilityLessons} from './reliability-lessons';import {productionLessons} from './production-lessons';
export const modules:CourseModule[]=[
{id:1,title:'Как работает Node.js',description:'Event loop, асинхронность и конкурентность',icon:'runtime'},
{id:2,title:'Проектируем HTTP API',description:'Контракты, валидация и понятные ошибки',icon:'http'},
{id:3,title:'Архитектура NestJS',description:'Модули, зависимости и бизнес-логика',icon:'nest'},
{id:4,title:'Данные и PostgreSQL',description:'SQL, индексы и целостность данных',icon:'database'},
{id:5,title:'Авторизация и безопасность',description:'Сессии, права и границы доверия',icon:'security'},
{id:6,title:'Тесты, которым можно доверять',description:'Unit, интеграция и проверка API',icon:'testing'},
{id:7,title:'Надёжность под нагрузкой',description:'Дедлайны, повторы и наблюдаемость',icon:'reliability'},
{id:8,title:'Готовность к продакшену',description:'Запуск, выкладка и собеседование',icon:'production'}];
export const lessons=[...runtimeLessons,...httpLessons,...nestLessons,...databaseLessons,...authLessons,...testingLessons,...reliabilityLessons,...productionLessons].map(l=>attachTheory(l,theory[l.id]));
export const lessonIds=lessons.map(l=>l.id);
export const exercises=lessons.flatMap(l=>l.exercises);
export const exerciseIds=exercises.map(e=>e.id);

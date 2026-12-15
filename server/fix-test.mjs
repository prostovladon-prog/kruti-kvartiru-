// Регрессии рынка дракона, Цитадели и недели.
// Запуск: python tools/build_worker.py && node server/fix-test.mjs
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const {default:worker, weekKey,boss,dgmApi,citApi,dgNewItem,duncTop,fxOffTick,CIT} = await import("data:text/javascript;base64," + Buffer.from(readFileSync(path.join(dir, "worker.js"), "utf8") + "\nexport {weekKey,boss,dgmApi,citApi,dgNewItem,duncTop,fxOffTick,CIT};").toString("base64"));

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(path.join(dir, "schema.sql"), "utf8"));
class Stmt {
  constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...a) { return new Stmt(this.sql, a.map(x => x === undefined ? null : typeof x === "boolean" ? +x : x)); }
  async first() { return db.prepare(this.sql).get(...this.args) ?? null; }
  async all() { return { results: db.prepare(this.sql).all(...this.args) }; }
  async run() { return this._exec(); }
  _exec() {
    if (/^\s*(select|with)/i.test(this.sql)) return { results: db.prepare(this.sql).all(...this.args), meta: { changes: 0 } };
    const r = db.prepare(this.sql).run(...this.args); return { results: [], meta: { changes: Number(r.changes) } };
  }
}
const DB = {
  prepare: sql => new Stmt(sql),
  async batch(list) { db.exec("BEGIN"); try { const out = list.map(s => s._exec()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } }
};
const env = { DB, DEV: "1", TEST: "1", BOT_TOKEN: "123:TEST", NO_RARE: "1" };
db.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)");
db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('chal',?)").run(JSON.stringify({ id: "off", start: 0, end: 0, prizes: [], slots: [] }));

const call = async (uid, a, p = {}) => {
  const r = await worker.fetch(new Request("https://x/api", { method: "POST", headers: { "Content-Type": "application/json", "X-Dev-User": String(uid) }, body: JSON.stringify({ a, p }) }), env);
  return r.json();
};
import assert from "node:assert/strict";
globalThis.fetch=async()=>{throw Error("offline")};
const mon=Date.parse("2026-12-21T00:00:00+03:00"),st={boss:{w:"2026-51",dmg:70,got:[1]}};
for(let i=1;i<=110;i++)assert.equal(boss(st,mon-i*3600000).dmg,70);
assert.equal(boss(st,mon).dmg,0);assert.equal(weekKey(mon),"2026-12-21");assert.equal(weekKey(mon+7*864e5),"2026-12-28");
const q=(s,...p)=>db.prepare(s).get(...p), run=(s,...p)=>db.prepare(s).run(...p);
for(const id of [101,102,103]){
 await call(id,"sync");
 const D={b:0,name:"",lv:1,xp:0,sat:80,satAt:Date.now(),inv:[],eq:{},sh:60,nid:0,t:Date.now(),ap:1};
 if(id===101)D.inv.push(dgNewItem(D,0));
 run("UPDATE users SET state=json_set(state,'$.dg',json(?)),cash=10000,clan=1 WHERE id=?",JSON.stringify(D),id)
}
const m=(id,a,p)=>dgmApi(env,{id,name:"Test"},"dgm_"+a,p),inv=id=>JSON.parse(q("SELECT state FROM users WHERE id=?",id).state).dg.inv;
const funds=id=>q("SELECT cash FROM users WHERE id=?",id).cash;
const lot=()=>q("SELECT id FROM dg_lots")?.id;
await m(101,"list",{id:1,price:1000});assert.equal(inv(101).length,0);
await m(101,"cancel",{lot:lot()});assert.equal(inv(101).length,1);
await m(101,"list",{id:inv(101)[0].id,price:1000});
const l=lot();
db.exec("CREATE TRIGGER crash BEFORE UPDATE OF cash ON users WHEN OLD.id=101 BEGIN SELECT RAISE(ABORT,'forced'); END");
await assert.rejects(m(102,"buy",{lot:l}),/forced/);
assert.equal(lot(),l);assert.equal(funds(102),10000);assert.equal(inv(102).length,0);
db.exec("DROP TRIGGER crash");
const buys=await Promise.allSettled([102,103].map(i=>m(i,"buy",{lot:l})));
assert.equal(buys.filter(x=>x.status==="fulfilled").length,1);
assert.equal(funds(101),10920);assert.equal(funds(102)+funds(103),19000);assert.equal(inv(102).length+inv(103).length,1);assert.equal(lot(),undefined);
db.exec("INSERT INTO clans(id,name,name_key,owner,deputy) VALUES(1,'A','a',101,102);INSERT INTO cit(clan,fund) VALUES(1,100000000)");
const build=id=>citApi(env,{id},"cit_build",{k:"wall",level:0});
const builds=await Promise.allSettled([build(101),build(102)]);
assert.equal(builds.filter(x=>x.status==="fulfilled").length,1);
const row=q("SELECT * FROM cit");assert.equal(JSON.parse(row.b).wall,1);assert.equal(row.fund,99700000);
await assert.rejects(build(102));assert.equal(row.fund,q("SELECT fund FROM cit").fund);
await fxOffTick(env);await fxOffTick(env);
await duncTop(env,10);
console.log("PASS week, market, rollback, race, citadel, top");

"""One-off World Thief reconciliation. Never overwrite live state from backups."""
import datetime as dt
import json
import sqlite3
import sys
from pathlib import Path

DAY = '2026-12-13'
START = int(dt.datetime.fromisoformat(DAY+'T17:45:00+03:00').timestamp()*1000)
END = START + 374*60000
KEY = 'wt1213:refund:v1:'

def read(path):
    return sqlite3.connect(path.resolve().as_uri()+'?mode=ro', uri=True)

def earned(s):
    q = s.get('dq') or {}
    n = s.get('dspN',0) if s.get('dspD') == DAY else 0
    if q.get('d') == DAY:
        n += len(set(q.get('got',[]))) + int(bool(q.get('all'))) + 3*q.get('buy',0)
        n += sum((q.get('rg') or {}).values())
    return n

def pass_amount(level):
    return int(level%3==0) if level<=50 else 1+int(level%2==0)

def scan(db):
    if db.execute('pragma quick_check').fetchone()[0]!='ok':
        raise ValueError('Повреждена копия')
    paid = dict(db.execute("""SELECT uid,6*count(*) FROM payments WHERE item='starg'
        AND status='done' AND paid>=? AND paid<? GROUP BY uid""",(START,END)))
    fields = ['dq','dspD','dspN','dsp','passGot','vipD']
    sql = "SELECT id,vip_t,json_extract(state," + ','.join("'$."+k+"'" for k in fields) + ") FROM users"
    for uid,tier,raw in db.execute(sql):
        s = {k:v for k,v in zip(fields,json.loads(raw)) if v is not None}
        yield uid,(earned(s)+paid.get(uid,0),s.get('dsp',0),set(s.get('passGot',[])),s.get('vipD'),tier)

def plan(first,last):
    before = dict(scan(first))
    out = {}
    for uid,(n,b,p,v,t) in scan(last):
        a,x,old,v0,t0 = before.get(uid,(0,0,set(),None,None))
        # Only count VIP and pass increments observable between snapshots.
        extra = sum(pass_amount(i) for i in p-old) if uid in before else 0
        if v==DAY and v0!=DAY and t==t0 and t in (2,3):
            extra += t-1
        amount = max(0,a-x) + max(0,x+n-a+extra-b)
        if amount:
            out[uid]=amount
    return out

def grant(db,rows):
    db.execute('BEGIN IMMEDIATE')
    with db:
        total=count=0
        for uid,n in rows.items():
            if not db.execute("INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)",(KEY+str(uid),str(n))).rowcount:
                continue
            if db.execute("""UPDATE users SET state=json_set(state,'$.dsp',coalesce(json_extract(state,'$.dsp'),0)+?),
                ver=ver+1 WHERE id=?""",(n,uid)).rowcount!=1:
                raise ValueError('Игрок отсутствует, транзакция отменена')
            count+=1
            total+=n
        return count,total

if __name__=='__main__':
    root=Path('/root/wt1213')
    current=Path('/var/lib/voiny/game.db')
    last=root/'cut.db'
    if not last.exists():
        last=root/'before-update.db'
    stamp=dt.datetime.fromisoformat(json.loads((root/'manifest.json').read_text())['created_utc'].replace('Z','+00:00')).timestamp()*1000
    if not START<=stamp<=START+30*60000 or not stamp<=last.stat().st_mtime*1000<END:
        sys.exit('Проверь время обеих копий')
    a,z=read(root/'game.db'),read(last)
    if z.execute("SELECT 1 FROM kv WHERE k GLOB 'wt1213:entry:*' LIMIT 1").fetchone():
        sys.exit('В копии уже есть новые участники. Нужна копия до обновления.')
    rows=plan(a,z)
    print('Снимок',last,'кандидатов',len(rows),'попыток',sum(rows.values()),'максимум',max(rows.values(),default=0))
    if sys.argv[1:]==['--apply']:
        if not START<=dt.datetime.now().timestamp()*1000<END:
            sys.exit('Вне окна Вора')
        db=sqlite3.connect(current.as_uri()+'?mode=rw',uri=True,timeout=15)
        if db.execute("SELECT 1 FROM kv WHERE k GLOB 'dc:claimed:*:dspin' AND json_extract(v,'$.t')>=? LIMIT 1",(START,)).fetchone():
            sys.exit('Есть выданная карта дня. Проверь вручную.')
        print('Начислено (игроки, попытки)',grant(db,rows))


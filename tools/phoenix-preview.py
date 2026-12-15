"""Read-only aggregate. Partial-level XP is not a payment ledger."""
import sqlite3, sys, pathlib, json
def estimate(f):
    lv,xp=f.get('lv'),f.get('xp',0)
    if type(lv)!=int or type(xp)!=int or not 1<=lv<50 or not 0<xp<80+30*lv:
        return 0
    return xp//60*2000*lv
if __name__=='__main__':
    db=sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True)
    db.execute('PRAGMA query_only=ON')
    amounts=[]
    for state, in db.execute("SELECT state FROM users WHERE json_valid(state)"):
        f=json.loads(state).get('fxOld')
        if isinstance(f,dict): amounts.append(estimate(f))
    print(dict(archived=len(amounts),estimated_accounts=sum(x>0 for x in amounts),estimated_gold=sum(amounts),max_estimate=max(amounts,default=0),credited=0))

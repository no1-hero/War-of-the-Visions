import json,zipfile,pathlib
p=pathlib.Path(__file__).resolve().parent
collection=p.parents[1]
z=zipfile.ZipFile(collection/'wotv-data-tables.zip')
def load(n):return json.loads(z.read(n+'.json'))
def tab(n):return {x['iname']:x for x in load('tables/'+n)}
def txt(n):return load('text/'+n)
U=tab('Unit'); B=tab('UnitAbilityBoard'); S=tab('Skill'); F=tab('Buff'); J=txt('JobName'); N=txt('SkillName'); E=txt('SkillExpr'); UN=txt('UnitName'); C=json.loads((collection/'Game data and tables'/'Wotv-Calc Units.json').read_text(encoding='utf-8-sig'))['units']; cm={x['dataId']:x for x in C}; D=tab('UnitExStar');
def name(c):return c.get('names',{}).get('en','').split(' - ')[-1]
def skillname(i):
 if N.get(i):return N[i]
 return None
units=[]
custom={'UN_PRS5_P_JOKR':'Persona 5','UN_PRS5_P_QUEN':'Persona 5','UN_PRS5_P_VOLT':'Persona 5','UN_FF15_P_ARNT':'Final Fantasy XV','UN_FF15_P_GLDS':'Final Fantasy XV','UN_FF15_P_IGNS':'Final Fantasy XV','UN_FF15_P_NCTT':'Final Fantasy XV','UN_FF15_P_PRMT':'Final Fantasy XV','UN_LW_P_MONT_10':'Leonis','UN_LW_P_STRN_10':'Leonis','UN_FF1_P_WROL':'Final Fantasy'}
for i,u in U.items():
 if i not in B and i not in cm:continue
 c=cm.get(i,{}); repl={a['oldSkill']:a['newSkill'] for v in c.get('replacedSkills',{}).values() for a in v};
 def resolve(k):
  seen=set()
  while k in repl and k not in seen:seen.add(k);k=repl[k]
  return k
 ids=[]; groups={}
 def add(k,g):
  if not k:return
  k=resolve(k)
  if k not in ids:ids.append(k);groups[k]=g
 add(u.get('limit'),'Limit Break');add(u.get('atkskl'),'Basic Attack')
 for a in B.get(i,{}).get('panels',[]):
  k=a.get('value','');
  if isinstance(k,str) and k.startswith('SK_'):add(k,'Support' if '_P_' in k else 'Reaction' if '_R_' in k else 'Main Job' if a.get('applicable_job')==1 else 'Subjobs / Other')
 for k in u.get('mstskl',[]):add(k,'Master Abilities')
 for k in c.get('dream',{}).get('skills',[]):add(k,'Dream Enhancements')
 units.append(dict(id=i,name=name(c) or UN.get(i,i),element=c.get('element','unknown'),rarity=c.get('rarity',str(u.get('rare',''))),cost=u.get('cost'),jobs=[J.get(k,k) for k in u.get('jobsets',[])],stats=u.get('status',[]),dream=D.get(u.get('ex_star',{}).get('id'),{}).get('status',[]),abilities=ids,groups=groups,custom=custom.get(i,''),notes=''))
# use exact known live names
for u in units:
 if u['id']=='UN_LW_P_STRN_10':u['name']="Sterne, the Lion's Blade"
 if u['id']=='UN_LW_P_MONT_10':u['name']='Mont, Guardian of Leonis'
abilities={i:dict(name=skillname(i),description=E.get(i,''),data={k:v for k,v in s.items() if k not in ['iname','motnm','effnm']}) for i,s in S.items()}
items={}
for kind,t in [('Equipment','Artifact'),('Vision Cards','VisionCard')]:
 names=txt(t+'Name'); desc=txt(t+'Expr');items[kind]=[dict(id=i,name=names.get(i,i),description=desc.get(i,''),data=x) for i,x in tab(t).items() if i in names]
data=dict(units=units,abilities=abilities,effects=F,items=items,effectNames=txt('BuffName'))
(p/'data.js').write_text('window.DB='+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';',encoding='utf8');print(len(units),len(abilities),len(F))

import collections,gzip,json,openpyxl,re,sys,unicodedata
src=sys.argv[1]
units=json.load(gzip.open('worker/api-data/units.json.gz'))
workbook=openpyxl.load_workbook(src,data_only=True,read_only=True)
elements=['Fire','Ice','Wind','Earth','Lightning','Water','Light','Dark']
def key(s):
 return re.sub(r'[^a-z0-9]+','',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower())
index=collections.defaultdict(list)
for id,u in units.items():
 if u.get('elementIds'):index[(key(u['name']),u['elementIds'][0])].append(id)
# Sheet translations/spellings checked against the exact archived element and variant.
aliases={
 'Oldoa the Tactician':'UN_LW_P_ORDR_01','Volke':'UN_LW_P_VOLK','Sadali Chrystea':'UN_LW_P_SDLE','Abbot':'UN_LW_P_ABOT',
 'Reisz':'UN_MN03_P_RIES','Volke of the Benevolent Fist':'UN_LW_P_VOLK_01','Elsirelle of Blazing Blossoms':'UN_LW_P_ELSR_02',
 'Christmas Exia':'UN_LW_P_EXIA_02','Alaya of the Silver Waves':'UN_LW_P_ALIA_03','Jayden the Wanderer of Rainbow Light':'UN_LW_P_JEDN_04',
 'Bell':'UN_LW_P_BELL','Glaciela, Sea Priestess':'UN_LW_P_GRSR_04',"Lu'Cia of the Martial Bow":'UN_LW_P_LUCA_02',
 'Garrousa, Devoured by a Cursed Blade':'UN_LW_P_GRZA_01','Summer Amnelis':'UN_LW_P_AMNR_01','Halloween Salire':'UN_LW_P_THLA_02',
 'Summer Melnia':'UN_LW_P_MLNA_02','Little Leela of Keen Eyes':'UN_LW_P_RYER_03','Aldore King Rain':'UN_LW_P_RAIN_01',
 'Freya (Valkyrie Profile)':'UN_VKPF_P_FREY','Rufus (FFVII)':'UN_FF7R_P_RFUS','Oldoa, Knight of the Serpent Soul':'UN_LW_P_ORDR_03',
 'Zack (FFVII)':'UN_FF7R_P_ZACK','Lenneth (Valkyrie Profile)':'UN_VKPF_P_LNTH','Moore, Guardian of Astrology':'UN_LW_P_MORE_02'
}
matched={}; unmatched=[]
for sheet in ['WBEL Units Cost Sheet','Banned Units']:
 for row in workbook[sheet].iter_rows(min_row=3,values_only=True):
  name,element,group,cost,tier,role,status,_=row[:8]
  if not (name and status in ['Yes','No'] and element in elements):continue
  candidates=index[key(name),elements.index(element)+1]
  if not candidates and name in aliases:
   alias=aliases[name]
   assert units[alias]['elementIds'][0]==elements.index(element)+1,(name,alias)
   candidates=[alias]
  if len(candidates)!=1:
   unmatched.append((name,element,status,candidates));continue
  id=candidates[0]
  entry={'tier':int(tier[-1]) if tier else None,'cost':int(cost) if isinstance(cost,(int,float)) and cost>=0 else None,'eligible':status=='Yes'}
  if id in matched and matched[id]!=entry:
   unmatched.append((name,element,'conflicting rows',candidates))
   entry={'tier':None,'cost':None,'eligible':None}
  matched[id]=entry
# Organizer ruling supersedes the historical workbook row for this exact variant.
if 'UN_LW_P_ALIA_01' in matched:
 matched['UN_LW_P_ALIA_01'].update(eligible=False,tier=None)
print(json.dumps(matched,ensure_ascii=False,sort_keys=True,indent=2))
print('matched',len(matched),'unmatched or conflicting',len(unmatched),file=sys.stderr)
for x in unmatched: print(x,file=sys.stderr)

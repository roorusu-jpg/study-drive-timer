#!/usr/bin/env python3
import csv,json,sys,zipfile
from pathlib import Path
from collections import defaultdict

def rows(zf,name):
    try: return list(csv.DictReader(zf.read(name).decode('utf-8-sig').splitlines()))
    except KeyError: return []

def import_feed(zip_path,output_path,review_path):
    review=json.loads(Path(review_path).read_text(encoding='utf-8'))
    for key in ('feedSourceUrl','licenseUrl'):
        if not str(review.get(key,'')).startswith('https://'): raise ValueError(key+' must be https')
    if not review.get('operator'): raise ValueError('operator is required')
    license_ok=review.get('specificTermsReviewed') is True and review.get('coordinateReuseApproved') is True and bool(review.get('license')) and bool(review.get('attribution'))
    approvals=review.get('terminalApprovals',{})
    with zipfile.ZipFile(zip_path) as z:
        stops=rows(z,'stops.txt'); routes=rows(z,'routes.txt'); trips=rows(z,'trips.txt'); times=rows(z,'stop_times.txt'); shapes=rows(z,'shapes.txt'); calendar=rows(z,'calendar.txt'); dates=rows(z,'calendar_dates.txt')
    if not stops or not routes or not trips or not times: raise ValueError('GTFS required files missing')
    stopmap={s['stop_id']:s for s in stops if s.get('stop_id')}; routemap={r['route_id']:r for r in routes if r.get('route_id')}; tripmap={t['trip_id']:t for t in trips if t.get('trip_id')}
    bytrip=defaultdict(list)
    for t in times:
        if t.get('trip_id') in tripmap: bytrip[t['trip_id']].append(t)
    byshape=defaultdict(list)
    for p in shapes:
        try: byshape[p['shape_id']].append((int(p['shape_pt_sequence']),{'lat':float(p['shape_pt_lat']),'lon':float(p['shape_pt_lon'])}))
        except (KeyError,ValueError): pass
    for s in byshape: byshape[s].sort(key=lambda x:x[0])
    terminals=[]
    for sid,s in stopmap.items():
        try: lat,lon=float(s['stop_lat']),float(s['stop_lon'])
        except (KeyError,ValueError): continue
        if not (20<=lat<=50 and 120<=lon<=155): continue
        a=approvals.get(sid,{})
        verified=license_ok and a.get('approved') is True and len(str(a.get('municipalityId','')))==5
        terminals.append({'id':'gtfs:'+str(review.get('feedId','feed'))+':'+sid,'sourceStopId':sid,'name':s.get('stop_name') or sid,'municipalityId':a.get('municipalityId'),'coordinate':{'lat':lat,'lon':lon},'coordinateEvidence':{'sourceUrl':review['feedSourceUrl'],'accessedOn':review.get('accessedOn'),'license':review.get('license') or 'pending','attribution':review.get('attribution') or 'pending'},'status':'verified' if verified else 'candidate'})
    route_trips=[]
    for tid,t in tripmap.items():
        route=routemap.get(t.get('route_id')); calls=sorted(bytrip.get(tid,[]),key=lambda x:int(x.get('stop_sequence') or 0))
        if not route or len(calls)<2: continue
        ordered=[{'stopId':c['stop_id'],'arrivalTime':c.get('arrival_time'),'departureTime':c.get('departure_time'),'sequence':int(c.get('stop_sequence') or 0)} for c in calls if c.get('stop_id') in stopmap]
        if len(ordered)<2: continue
        shapeid=t.get('shape_id')
        route_trips.append({'tripId':tid,'routeId':t.get('route_id'),'routeName':route.get('route_long_name') or route.get('route_short_name') or t.get('route_id'),'routeUrl':route.get('route_url'),'serviceId':t.get('service_id'),'shapeId':shapeid,'stops':ordered,'shape':[p for _,p in byshape.get(shapeid,[])]})
    out={'schemaVersion':1,'status':'research_only','playable':False,'feed':{'feedId':review.get('feedId'),'operator':review['operator'],'sourceUrl':review['feedSourceUrl'],'accessedOn':review.get('accessedOn'),'license':review.get('license'),'licenseUrl':review['licenseUrl'],'attribution':review.get('attribution'),'specificTermsReviewed':license_ok},'terminalCandidates':terminals,'trips':route_trips,'calendar':{'weekly':calendar,'exceptions':dates},'counts':{'terminals':len(terminals),'verifiedTerminals':sum(t['status']=='verified' for t in terminals),'trips':len(route_trips),'tripsWithShape':sum(bool(t['shape']) for t in route_trips)},'limitations':['GTFS shapes are publisher route representations, not necessarily AIS tracks.','Only exact stop_ids approved in terminalApprovals are marked verified.','A feed import never creates a playable manifest; date-valid operation and service evidence remain required.']}
    Path(output_path).parent.mkdir(parents=True,exist_ok=True); Path(output_path).write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\\n',encoding='utf-8'); return out['counts']

if __name__=='__main__':
    if len(sys.argv)!=4: raise SystemExit('Usage: python3 scripts/import-ferry-gtfs.py feed.zip output.json license-review.json')
    print(json.dumps(import_feed(*sys.argv[1:]),ensure_ascii=False))

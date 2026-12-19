#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { encodePolyline6 } from '../src/nationalRoute/polyline6.js';
import { measurePolyline, haversineMeters } from '../src/nationalRoute/engine.js';
import { validateNationalRouteManifestV2 } from '../src/nationalRoute/manifest-v2.js';

export function validateTerminalRegistry(registry,{strict=false}={}) {
  if(!registry||registry.schemaVersion!==1||!Array.isArray(registry.terminals)) throw new Error('港レジストリ形式が不正です');
  const ids=new Set(); let verified=0;
  for(const t of registry.terminals){
    if(!t||typeof t.id!=='string'||!t.id.trim()||ids.has(t.id)) throw new Error('港IDが空または重複しています');
    ids.add(t.id);
    if(!t.name||!/^[0-9]{5}$/.test(t.municipalityId)||!t.operatorEvidenceUrl?.startsWith('https://')) throw new Error('港の名称・自治体コード・事業者URLが不正です: '+t.id);
    if(t.status==='verified'){
      const c=t.coordinate,e=t.coordinateEvidence;
      if(!c||!Number.isFinite(c.lat)||!Number.isFinite(c.lon)||c.lat<20||c.lat>50||c.lon<120||c.lon>155||
        !e?.sourceUrl?.startsWith('https://')||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(e.accessedOn||'')||!e.license?.trim()||!e.attribution?.trim())
        throw new Error('検証済み港の座標・出典・ライセンス・帰属表示が不足: '+t.id);
      verified++;
    } else if(!['candidate','needs_coordinate_review'].includes(t.status)) throw new Error('不明な港status: '+t.id);
    else if(t.coordinate!=null){
      const c=t.coordinate,e=t.coordinateEvidence;
      if(!Number.isFinite(c.lat)||!Number.isFinite(c.lon)||c.lat<20||c.lat>50||c.lon<120||c.lon>155||
        !e?.sourceUrl?.startsWith('https://')||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(e.accessedOn||'')||!e.license?.trim()||!e.attribution?.trim())
        throw new Error('未承認港の座標候補にも出典・ライセンス・帰属表示が必要です: '+t.id);
    }
  }
  const pending=ids.size-verified;
  if(strict&&pending) throw new Error('座標・ライセンス未確認の港が'+pending+'件あります');
  return {terminalCount:ids.size,verifiedCount:verified,pendingCount:pending};
}
const ORS_DIRECTIONS_URL='https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson';
const ORS_LICENSE='CC-BY-4.0';
const ORS_LICENSE_URL='https://staging.openrouteservice.org/terms-of-service/';
const ORS_ATTRIBUTION='© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors';
const validPoint=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.lat>=20&&p.lat<=50&&p.lon>=120&&p.lon<=155;

export async function buildTerminalConnectors(input,{apiKey=process.env.ORS_API_KEY,fetchImpl=fetch,maxRequests=200,pauseMs=150,checkpoint=null,onCheckpoint=async()=>{}}={}){
  if(!apiKey) throw new Error('ORS_API_KEYがありません');
  if(!Array.isArray(input.nodes)||!Array.isArray(input.connectors)) throw new Error('nodes/connectorsが必要です');
  const nodeById=new Map(input.nodes.map(n=>[n.id,n]));
  const fingerprint=JSON.stringify(input);
  const state=checkpoint?.fingerprint===fingerprint?checkpoint:{fingerprint,completed:[],results:[]};
  const completed=new Set(state.completed||[]),results=[...(state.results||[])]; let requests=0;
  for(const c of input.connectors){
    const from=nodeById.get(c.fromNodeId),to=nodeById.get(c.toNodeId);
    if(!from||!to||!validPoint(from)||!validPoint(to)||c.transport!=='road') throw new Error('道路接続のノード/種別が不正: '+c.id);
    const port=from.nodeType==='port'?from:to.nodeType==='port'?to:null;
    if(!port||port.status!=='verified'||!port.coordinateEvidence?.license||!port.coordinateEvidence?.sourceUrl?.startsWith('https://')) throw new Error('港座標・ライセンス未検証: '+c.id);
    if(completed.has(c.id)) continue;
    if(requests>=maxRequests) throw new Error('ORSリクエスト上限。checkpointから再開してください');
    const res=await fetchImpl(ORS_DIRECTIONS_URL,{method:'POST',headers:{Authorization:apiKey,'Content-Type':'application/json'},body:JSON.stringify({coordinates:[[from.lon,from.lat],[to.lon,to.lat]],instructions:false,options:{avoid_features:['ferries']}})});
    requests++;
    if(!res.ok) throw new Error('ORS HTTP '+res.status+': '+c.id);
    const data=await res.json(),coords=data?.features?.[0]?.geometry?.coordinates;
    const roadDatasetVersion=data?.metadata?.engine?.graph_date;
    const responseAttribution=data?.metadata?.attribution;
    if(!Array.isArray(coords)||coords.length<2) throw new Error('道路形状なし: '+c.id);
    if(typeof roadDatasetVersion!=='string'||!roadDatasetVersion.trim()||roadDatasetVersion.trim().toLowerCase()==='unknown') throw new Error('ORSの道路グラフ版が取得できません: '+c.id);
    if(typeof responseAttribution!=='string'||!responseAttribution.trim()) throw new Error('ORSの帰属表示情報が取得できません: '+c.id);
    const geometry=coords.map(([lon,lat])=>({lat,lon}));
    if(!geometry.every(validPoint)||haversineMeters(from,geometry[0])>1500||haversineMeters(to,geometry.at(-1))>1500) throw new Error('道路端点の座標/吸着距離が不正: '+c.id);
    const distanceMeters=measurePolyline(geometry);
    results.push({id:c.id,fromNodeId:from.id,toNodeId:to.id,transport:'road',distanceMeters:Math.round(distanceMeters*100)/100,geometryPolyline6:encodePolyline6(geometry),source:{provider:'openrouteservice',roadDatasetVersion,license:ORS_LICENSE,licenseUrl:ORS_LICENSE_URL,attribution:responseAttribution||ORS_ATTRIBUTION,sourceUrl:ORS_DIRECTIONS_URL,accessedOn:new Date().toISOString().slice(0,10),avoidFeatures:['ferries']}});
    completed.add(c.id);
    await onCheckpoint({fingerprint,completed:[...completed],results});
    if(pauseMs) await new Promise(r=>setTimeout(r,pauseMs));
  }
  return {schemaVersion:1,status:'research_only',playable:false,requestCount:requests,completedCount:results.length,connectors:results};
}
export const DEFAULT_READY_EXCLUDED_MUNICIPALITY_IDS = Object.freeze(['01698', '01700', '13362']);

export function buildReadyNationalRouteV2(manifest,{expectedMunicipalityCount=1724,expectedExcludedMunicipalityIds=DEFAULT_READY_EXCLUDED_MUNICIPALITY_IDS}={}){
  if(manifest?.status!=='ready') throw new Error('status=readyのマニフェストのみ出力可能です');
  if(manifest.unresolvedTransfers?.length||manifest.unresolvedMunicipalities?.length) throw new Error('未解決区間/自治体が残っています');
  const excluded = manifest.excludedMunicipalityIds;
  if (!Array.isArray(excluded) || excluded.length !== expectedExcludedMunicipalityIds.length ||
      expectedExcludedMunicipalityIds.some(id => !excluded.includes(id))) {
    throw new Error('対象外自治体01698・01700・13362の明示記録が必要です');
  }
  const summary=validateNationalRouteManifestV2(manifest);
  if(summary.municipalityCount!==expectedMunicipalityCount) throw new Error('自治体数不足: '+summary.municipalityCount+'/'+expectedMunicipalityCount);
  return {manifest,summary};
}

async function main(){
  const [command,inputPath,outputPath]=process.argv.slice(2);
  if(command==='validate-registry'){
    const registry=JSON.parse(await readFile(inputPath||'routing/maritime/terminal-evidence-registry.json','utf8'));
    console.log(JSON.stringify(validateTerminalRegistry(registry,{strict:process.argv.includes('--strict')}),null,2)); return;
  }
  if(command==='build-connectors'){
    if(!inputPath||!outputPath) throw new Error('build-connectors input.json output.json');
    const checkpointPath=outputPath+'.checkpoint.json'; let checkpoint=null;
    try{checkpoint=JSON.parse(await readFile(checkpointPath,'utf8'));}catch{}
    const result=await buildTerminalConnectors(JSON.parse(await readFile(inputPath,'utf8')),{checkpoint,maxRequests:Number(process.env.ORS_MAX_REQUESTS||200),pauseMs:Number(process.env.ORS_PAUSE_MS||150),onCheckpoint:async s=>{await mkdir(path.dirname(path.resolve(checkpointPath)),{recursive:true});await writeFile(checkpointPath,JSON.stringify(s));}});
    await mkdir(path.dirname(path.resolve(outputPath)),{recursive:true}); await writeFile(outputPath,JSON.stringify(result,null,2)+'\n'); console.log(JSON.stringify({requests:result.requestCount,connectors:result.completedCount})); return;
  }
  if(command==='build-ready'){
    if(!inputPath||!outputPath) throw new Error('build-ready input.json output.json');
    const result=buildReadyNationalRouteV2(JSON.parse(await readFile(inputPath,'utf8')));
    await mkdir(path.dirname(path.resolve(outputPath)),{recursive:true}); await writeFile(outputPath,JSON.stringify(result.manifest,null,2)+'\n'); console.log(JSON.stringify(result.summary)); return;
  }
  throw new Error('Commands: validate-registry [file] [--strict] | build-connectors input.json output.json | build-ready complete-manifest.json output.json');
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname)) main().catch(e=>{console.error(e.message);process.exitCode=1;});

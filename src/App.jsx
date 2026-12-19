import React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { createNationalRouteManifestLoaderV2 } from './nationalRoute/manifest-loader-v2.js';
import { decodePolyline6 } from './nationalRoute/polyline6.js';
import {
  advanceDriveSessionV2,
  createDriveSessionV2,
  getDriveSessionSnapshotV2,
  pauseDriveSessionV2,
  resumeDriveSessionV2,
  restDriveSessionV2
} from './nationalRoute/session-v2.js';
import { getNationalRouteUiModelV2, isNationalRouteTimingReadyV2 } from './nationalRoute/ui-adapter-v2.js';
import { loadDriveSessionV2, saveDriveSessionV2 } from './nationalRoute/session-persistence-v2.js';


const GourmetPhoto = ({item}) => {
  const hostRef = useRef(null);
  const [photo,setPhoto] = useState(null);
  const [status,setStatus] = useState('waiting');
  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    let cancelled = false;
    const load = async () => {
      setStatus('loading');
      try {
        const params = new URLSearchParams({
          action:'query',
          generator:'search',
          gsrsearch:item.name,
          gsrnamespace:'6',
          gsrlimit:'5',
          prop:'imageinfo',
          iiprop:'url|extmetadata',
          iiurlwidth:'640',
          format:'json',
          origin:'*'
        });
        const response = await fetch('https://commons.wikimedia.org/w/api.php?'+params.toString());
        if (!response.ok) throw new Error('image search failed');
        const data = await response.json();
        const pages = Object.values(data?.query?.pages || {});
        const match = pages.find(page => page.imageinfo?.[0]?.mime?.startsWith('image/'));
        if (!match) {
          if (!cancelled) setStatus('missing');
          return;
        }
        const info = match.imageinfo[0];
        const meta = info.extmetadata || {};
        const clean = value => String(value || '').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&#160;/g,' ').replace(/\s+/g,' ').trim();
        const next = {
          url:info.thumburl || info.url,
          page:info.descriptionurl,
          artist:clean(meta.Artist?.value || ''),
          license:clean(meta.LicenseShortName?.value || meta.UsageTerms?.value || '')
        };
        if (!cancelled) {
          setPhoto(next);
          setStatus('ready');
        }
      } catch {
        if (!cancelled) setStatus('missing');
      }
    };
    if (typeof IntersectionObserver === 'undefined') {
      load();
      return () => {cancelled = true;};
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, {rootMargin:'280px'});
    observer.observe(node);
    return () => {cancelled = true; observer.disconnect();};
  },[item.name]);
  return <div ref={hostRef} style={{width:'100%',margin:'8px 0 10px'}}>
    <div style={{height:118,borderRadius:10,overflow:'hidden',background:'#17283a',display:'flex',alignItems:'center',justifyContent:'center'}}>
      {photo ? <img src={photo.url} alt={item.name} loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/> : <span style={{fontSize:12,color:'#aebdca'}}>{status==='loading'?'写真を読み込み中…':status==='missing'?'写真準備中':'📷'}</span>}
    </div>
    {photo && <a href={photo.page} target="_blank" rel="noopener noreferrer" style={{display:'block',fontSize:10,lineHeight:1.4,color:'#9fb4c9',marginTop:4,overflowWrap:'anywhere'}}>画像出典：Wikimedia Commons{photo.artist?'・'+photo.artist:''}{photo.license?'・'+photo.license:''}</a>}
  </div>;
};

const places = [
  { name: '札幌', region: '北海道', lat: 43.0618, lon: 141.3545 },
  { name: '函館', region: '北海道', lat: 41.7687, lon: 140.7291 },
  { name: '青森', region: '青森県', lat: 40.8222, lon: 140.7474 },
  { name: '仙台', region: '宮城県', lat: 38.2682, lon: 140.8694 },
  { name: '新潟', region: '新潟県', lat: 37.9161, lon: 139.0364 },
  { name: '東京', region: '東京都', lat: 35.6812, lon: 139.7671 },
  { name: '千葉', region: '千葉県', lat: 35.6074, lon: 140.1065 },
  { name: '横浜', region: '神奈川県', lat: 35.4437, lon: 139.638 },
  { name: '静岡', region: '静岡県', lat: 34.9756, lon: 138.3828 },
  { name: '名古屋', region: '愛知県', lat: 35.1815, lon: 136.9066 },
  { name: '金沢', region: '石川県', lat: 36.5613, lon: 136.6562 },
  { name: '京都', region: '京都府', lat: 35.0116, lon: 135.7681 },
  { name: '大阪', region: '大阪府', lat: 34.7025, lon: 135.4959 },
  { name: '神戸', region: '兵庫県', lat: 34.6901, lon: 135.1955 },
  { name: '岡山', region: '岡山県', lat: 34.6618, lon: 133.9344 },
  { name: '広島', region: '広島県', lat: 34.3853, lon: 132.4553 },
  { name: '高松', region: '香川県', lat: 34.3428, lon: 134.0466 },
  { name: '松山', region: '愛媛県', lat: 33.8416, lon: 132.7657 },
  { name: '高知', region: '高知県', lat: 33.5597, lon: 133.5311 },
  { name: '福岡', region: '福岡県', lat: 33.5902, lon: 130.4017 },
  { name: '熊本', region: '熊本県', lat: 32.8031, lon: 130.7079 },
  { name: '鹿児島', region: '鹿児島県', lat: 31.5966, lon: 130.5571 },
  { name: '那覇', region: '沖縄県', lat: 26.2124, lon: 127.6809 }
];

const destinationSpots = [
  { name: '新千歳空港', region: '北海道・空港', lat: 42.7752, lon: 141.6923 },
  { name: '札幌時計台', region: '北海道・観光', lat: 43.0625, lon: 141.3536 },
  { name: '青森駅', region: '青森県・駅', lat: 40.8294, lon: 140.7347 },
  { name: '仙台駅', region: '宮城県・駅', lat: 38.2601, lon: 140.8824 },
  { name: '日光東照宮', region: '栃木県・観光', lat: 36.7580, lon: 139.5987 },
  { name: '成田空港', region: '千葉県・空港', lat: 35.7720, lon: 140.3929 },
  { name: '東京駅', region: '東京都・駅', lat: 35.6812, lon: 139.7671 },
  { name: '東京スカイツリー', region: '東京都・観光', lat: 35.7101, lon: 139.8107 },
  { name: '浅草寺', region: '東京都・観光', lat: 35.7148, lon: 139.7967 },
  { name: '羽田空港', region: '東京都・空港', lat: 35.5494, lon: 139.7798 },
  { name: '横浜赤レンガ倉庫', region: '神奈川県・観光', lat: 35.4527, lon: 139.6425 },
  { name: '富士山五合目', region: '山梨県・観光', lat: 35.3606, lon: 138.7274 },
  { name: '名古屋城', region: '愛知県・観光', lat: 35.1856, lon: 136.8991 },
  { name: '金沢駅', region: '石川県・駅', lat: 36.5781, lon: 136.6481 },
  { name: '金閣寺', region: '京都府・観光', lat: 35.0394, lon: 135.7292 },
  { name: '清水寺', region: '京都府・観光', lat: 34.9949, lon: 135.7850 },
  { name: '大阪城', region: '大阪府・観光', lat: 34.6873, lon: 135.5262 },
  { name: '関西国際空港', region: '大阪府・空港', lat: 34.4347, lon: 135.2440 },
  { name: '姫路城', region: '兵庫県・観光', lat: 34.8394, lon: 134.6939 },
  { name: '岡山駅', region: '岡山県・駅', lat: 34.6660, lon: 133.9185 },
  { name: '広島平和記念公園', region: '広島県・観光', lat: 34.3955, lon: 132.4536 },
  { name: '厳島神社', region: '広島県・観光', lat: 34.2959, lon: 132.3198 },
  { name: '高松駅', region: '香川県・駅', lat: 34.3508, lon: 134.0466 },
  { name: '松山城', region: '愛媛県・観光', lat: 33.8456, lon: 132.7658 },
  { name: '福岡タワー', region: '福岡県・観光', lat: 33.5932, lon: 130.3516 },
  { name: '熊本城', region: '熊本県・観光', lat: 32.8062, lon: 130.7058 },
  { name: '鹿児島中央駅', region: '鹿児島県・駅', lat: 31.5839, lon: 130.5412 },
  { name: '那覇空港', region: '沖縄県・空港', lat: 26.1958, lon: 127.6459 }
];

const makeCarIcon = (color, model, heading, aura = null, carSpec = null, trail = null) => {
 const sizes={compact:[30,38],sedan:[32,40],suv:[36,42],sports:[30,40]},[w,h]=sizes[model]||sizes.sedan;
 const svg=carSpec?carSvgMarkup(carSpec,color,38,56):'<svg viewBox="0 0 32 42" width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg"><path d="M9 2 Q5 3 5 9 L5 32 Q5 38 10 39 L22 39 Q27 38 27 32 L27 9 Q27 3 23 2Z" fill="'+color+'" stroke="#172636" stroke-width="1.8"/><path d="M10 10 Q16 7 22 10 L23 17 L9 17Z" fill="#b9d8e5" stroke="#172636" stroke-width="1"/><path d="M9 26 L23 26 L22 32 Q16 35 10 32Z" fill="#8eafbf" stroke="#172636" stroke-width="1"/></svg>';
 const iconSize=aura?[120,120]:carSpec?[56,72]:[w,h];
 const auraHtml=aura?'<span class="aura-visual car-aura-visual aura-'+aura.id.replace('aura-','')+'" style="--aura-color:'+aura.color+'"><i></i><b>✦</b><em>✧</em></span>':'';
 const trailKey=trail?String(trail.id||'').replace(/[^a-z0-9-]/gi,''):'';
 const trailHtml=trail?'<span class="car-nitro-trail rarity-'+String(trail.rarity||'N').toLowerCase()+' trail-'+trailStyleFor(trail.id)+' trail-item-'+trailKey+'" style="--trail-color:'+trail.color+'"><i></i><b></b><em></em></span>':'';
 return L.divIcon({className:'car-marker'+(aura?' has-aura':'')+(trail?' has-nitro-trail':''),html:auraHtml+'<div class="custom-car-rotor" style="transform:rotate('+((Number(heading)||0)+180)+'deg)">'+trailHtml+svg+'</div>',iconSize,iconAnchor:[iconSize[0]/2,iconSize[1]/2]});
};
const StableCarMarker = ({position,color,heading,aura=null,carSpec=null,trail=null,zIndexOffset=0,children}) => {
 const icon = useMemo(
  () => makeCarIcon(color,'sedan',0,aura,carSpec,trail),
  [color,aura?.id,aura?.color,carSpec?.id,trail?.id,trail?.color,trail?.rarity]
 );
 const markerRef = useRef(null);
 useEffect(() => {
  const element = markerRef.current?.getElement?.();
  const rotor = element?.querySelector('.custom-car-rotor');
  if (rotor) rotor.style.transform = 'rotate('+((Number(heading)||0)+180)+'deg)';
 },[heading,icon]);
 return <Marker ref={markerRef} position={position} icon={icon} zIndexOffset={zIndexOffset}>{children}</Marker>;
};
const pinIcon = L.divIcon({ className: 'pin-marker', html: '<span>📍</span>', iconSize: [28, 32], iconAnchor: [14, 28] });
const entryIcIcon = L.divIcon({ className: 'ic-marker ic-entry-marker', html: '<span>⬆️</span>', iconSize: [34, 38], iconAnchor: [17, 34] });
const exitIcIcon = L.divIcon({ className: 'ic-marker ic-exit-marker', html: '<span>⬇️</span>', iconSize: [34, 38], iconAnchor: [17, 34] });
const GEOCODE_API = 'https://study-drive-presence-api.onrender.com/api/geocode';
const VALHALLA_API = 'https://study-drive-presence-api.onrender.com/api/valhalla';
async function fetchValhalla(kind, request) {
  const response = await fetch(VALHALLA_API + '/' + kind, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request })
  });
  if (!response.ok) throw new Error('道路ルート検索サービスに接続できませんでした。少し待って再試行してね。');
  return response.json();
}
async function fetchGeocode(query, limit = 5, extra = false) {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  if (extra) params.set('extratags', '1');
  const response = await fetch(GEOCODE_API + '?' + params.toString());
  if (!response.ok) throw new Error('地図検索サービスに接続できませんでした');
  return response.json();
}
const safeRead = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
};
const loadDriveState = () => {
  try {
    const saved = JSON.parse(safeRead('sd_drive_state', 'null'));
    if (!saved || typeof saved !== 'object') return null;
    const wasRunning = saved.running === true;
    const baseElapsed = Math.max(0, Number(saved.elapsed) || 0);
    const savedAt = Number(saved.savedAt) || Date.now();
    return {
      ...saved,
      elapsed: baseElapsed + (wasRunning ? Math.max(0, (Date.now() - savedAt) / 1000) : 0),
      running: wasRunning,
      route: Array.isArray(saved.route) ? saved.route : [],
      routeKm: Math.max(0, Number(saved.routeKm) || 0),
      history: Array.isArray(saved.history) ? saved.history : []
    };
  } catch {
    return null;
  }
};
const safeHistory = () => {
  try {
    const value = JSON.parse(safeRead('sd_history', '[]'));
    if (!Array.isArray(value)) return [];
    return value
      .filter(item => item && typeof item === 'object')
      .map(item => ({
        from: String(item.from ?? '不明'),
        to: String(item.to ?? '不明'),
        km: Number.isFinite(Number(item.km)) ? Number(item.km) : 0,
        minutes: Number.isFinite(Number(item.minutes)) ? Number(item.minutes) : 0,
        date: String(item.date ?? '')
      }));
  } catch {
    return [];
  }
};
const SPEEDS = { highway: 80, main: 60, local: 45 };
const PREFECTURE_ORDER = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];

const MUNICIPALITY_BOUNDARY_URL = 'https://geo.maderaojen.me/datasets/jp-municipalities/releases/v1/2026-08-04.1/data.geojson';
const MUNICIPALITY_SPECIALTIES = [
  ['北海道','今金町','今金男しゃく','🥔'],['青森県','大鰐町','大鰐温泉もやし','🌱'],['岩手県','奥州市','前沢牛','🥩'],
  ['宮城県','仙台市','仙台味噌','🍶'],['秋田県','横手市','横手やきそば','🍜'],['山形県','米沢市','米沢牛','🥩'],
  ['福島県','会津美里町','会津本郷焼','🏺'],['茨城県','笠間市','笠間焼','🏺'],['栃木県','宇都宮市','宇都宮餃子','🥟'],
  ['群馬県','高崎市','高崎だるま','🎎'],['埼玉県','草加市','草加せんべい','🍘'],['千葉県','八街市','八街産落花生','🥜'],
  ['東京都','稲城市','稲城の梨','🍐'],['神奈川県','小田原市','小田原かまぼこ','🍥'],['新潟県','小千谷市','小千谷縮','🧵'],
  ['富山県','高岡市','高岡銅器','🪙'],['石川県','金沢市','加賀友禅','👘'],['福井県','越前町','越前焼','🏺'],
  ['山梨県','甲府市','甲州印伝','👝'],['長野県','飯田市','市田柿','🍊'],['岐阜県','多治見市','美濃焼','🏺'],
  ['静岡県','掛川市','掛川茶','🍵'],['愛知県','常滑市','常滑焼','🏺'],['三重県','伊勢市','伊勢うどん','🍜'],
  ['滋賀県','甲賀市','信楽焼','🦝'],['京都府','京都市','京友禅','👘'],['大阪府','泉佐野市','泉州タオル','🧺'],
  ['兵庫県','神戸市','神戸ビーフ','🥩'],['奈良県','吉野町','吉野葛','🍡'],['和歌山県','みなべ町','紀州梅干','🫙'],
  ['鳥取県','鳥取市','二十世紀梨','🍐'],['島根県','江津市','石見焼','🏺'],['岡山県','備前市','備前焼','🏺'],
  ['広島県','熊野町','熊野筆','🖌️'],['山口県','下関市','下関ふく','🐡'],['徳島県','鳴門市','鳴門金時','🍠'],
  ['香川県','高松市','庵治石','🪨'],['愛媛県','今治市','今治タオル','🧺'],['高知県','土佐市','土佐文旦','🍊'],
  ['福岡県','八女市','八女茶','🍵'],['佐賀県','有田町','有田焼','🏺'],['長崎県','五島市','五島手延うどん','🍜'],
  ['熊本県','天草市','天草陶磁器','🏺'],['大分県','別府市','別府竹細工','🎋'],['宮崎県','宮崎市','宮崎完熟マンゴー','🥭'],
  ['鹿児島県','南九州市','知覧茶','🍵'],['沖縄県','石垣市','石垣の塩','🧂'],
  ['北海道','枝幸町','枝幸ほたて','🦪'],['栃木県','足利市','足利銘仙','👘'],['栃木県','鹿沼市','鹿沼組子','🪵'],
  ['茨城県','水戸市','水戸の柔甘ねぎ','🥬'],['秋田県','鹿角市','かづの牛','🐂'],['山形県','東根市','東根さくらんぼ','🍒'],
  ['広島県','廿日市市','大野あさり','🦪'],['広島県','福山市','福山のくわい','🥬'],['静岡県','浜松市','浜名湖うなぎ','🍱'],['鹿児島県','枕崎市','枕崎鰹節','🐟']
].map(([prefecture,municipality,brand,mark])=>({id:prefecture+'-'+municipality,prefecture,municipality,brand,mark})).sort((a,b)=>{const order=['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];return order.indexOf(a.prefecture)-order.indexOf(b.prefecture)||a.municipality.localeCompare(b.municipality,'ja');});
const MUNICIPALITY_GOURMETS = [
  ['北海道','石狩市','石狩鍋','🍲'],
  ['青森県','八戸市','八戸せんべい汁','🍲'],
  ['岩手県','盛岡市','わんこそば','🥢'],
  ['宮城県','石巻市','石巻焼きそば','🍳'],
  ['秋田県','大館市','きりたんぽ鍋','🍲'],
  ['山形県','寒河江市','冷たい肉そば','🍜'],
  ['福島県','郡山市','クリームボックス','🍞'],
  ['茨城県','ひたちなか市','那珂湊焼きそば','🍜'],
  ['栃木県','佐野市','佐野ラーメン','🍜'],
  ['群馬県','桐生市','ひもかわうどん','🍜'],
  ['埼玉県','本庄市','つみっこ','🥣'],
  ['千葉県','富津市','はかりめ丼','🍚'],
  ['東京都','八王子市','八王子ラーメン','🍜'],
  ['神奈川県','横須賀市','横須賀海軍カレー','🍛'],
  ['新潟県','十日町市','へぎそば','🥢'],
  ['富山県','朝日町','たら汁','🍲'],
  ['石川県','小松市','小松塩焼きそば','🍳'],
  ['福井県','敦賀市','敦賀ラーメン','🍜'],
  ['山梨県','富士河口湖町','ほうとう','🍲'],
  ['長野県','駒ヶ根市','駒ヶ根ソースかつ丼','🍚'],
  ['岐阜県','下呂市','鶏ちゃん','🍗'],
  ['静岡県','富士宮市','富士宮やきそば','🍳'],
  ['愛知県','名古屋市','味噌煮込みうどん','🍲'],
  ['三重県','志摩市','手こね寿司','🍣'],
  ['滋賀県','長浜市','焼鯖そうめん','🐟'],
  ['京都府','舞鶴市','舞鶴カレー','🍛'],
  ['大阪府','岸和田市','かしみん焼き','🥞'],
  ['兵庫県','明石市','明石焼','🥚'],
  ['奈良県','天理市','天理ラーメン','🍜'],
  ['和歌山県','新宮市','めはり寿司','🍙'],
  ['鳥取県','倉吉市','牛骨ラーメン','🍜'],
  ['島根県','出雲市','出雲そば','🥢'],
  ['岡山県','津山市','津山ホルモンうどん','🍜'],
  ['広島県','尾道市','尾道ラーメン','🍜'],
  ['山口県','岩国市','岩国寿司','🍣'],
  ['徳島県','徳島市','徳島ラーメン','🍜'],
  ['香川県','丸亀市','骨付鳥','🍗'],
  ['愛媛県','松山市','鯛めし','🍚'],
  ['高知県','高知市','かつおのたたき','🐟'],
  ['福岡県','北九州市','焼うどん','🍳'],
  ['佐賀県','唐津市','呼子イカ','🦑'],
  ['長崎県','佐世保市','佐世保バーガー','🍔'],
  ['熊本県','熊本市','太平燕','🥣'],
  ['大分県','日出町','城下かれい','🐟'],
  ['宮崎県','延岡市','チキン南蛮','🍗'],
  ['鹿児島県','指宿市','温たまらん丼','🍚'],
  ['沖縄県','那覇市','沖縄そば','🍜']
].map(([prefecture,municipality,name,mark])=>({id:prefecture+'-'+municipality,prefecture,municipality,name,mark})).sort((a,b)=>{const order=["北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県","茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県","福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県"];return order.indexOf(a.prefecture)-order.indexOf(b.prefecture)||a.municipality.localeCompare(b.municipality,'ja');});
const loadMunicipalityGourmetState = () => {
  try {
    const saved=JSON.parse(safeRead('sd_municipality_gourmets','null'));
    if(!saved||typeof saved!=='object') return {earned:[],progress:null};
    const progress=saved.progress&&Date.now()-(Number(saved.progress.updatedAt)||0)<10000?saved.progress:null;
    return {earned:Array.isArray(saved.earned)?saved.earned.filter(id=>MUNICIPALITY_GOURMETS.some(item=>item.id===id)):[],progress};
  } catch { return {earned:[],progress:null}; }
};
const loadMunicipalitySpecialtyState = () => {
  try {
    const saved=JSON.parse(safeRead('sd_municipality_specialties','null'));
    if(!saved||typeof saved!=='object') return {earned:[],progress:null};
    const progress=saved.progress&&Date.now()-(Number(saved.progress.updatedAt)||0)<10000?saved.progress:null;
    return {earned:Array.isArray(saved.earned)?saved.earned.filter(id=>MUNICIPALITY_SPECIALTIES.some(item=>item.id===id)):[],progress};
  } catch { return {earned:[],progress:null}; }
};
const pointInRing = (point,ring) => {
  const [lat,lon]=point; let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,yi]=ring[i], [xj,yj]=ring[j];
    const intersects=((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi+Number.EPSILON)+xi);
    if(intersects) inside=!inside;
  }
  return inside;
};
const pointInGeometry = (point,geometry) => {
  if(!geometry) return false;
  const inPolygon=polygon=>polygon.length>0&&pointInRing(point,polygon[0])&&!polygon.slice(1).some(ring=>pointInRing(point,ring));
  if(geometry.type==='Polygon') return inPolygon(geometry.coordinates);
  if(geometry.type==='MultiPolygon') return geometry.coordinates.some(inPolygon);
  return false;
};
const municipalityFeatureNames = feature => {
  const p=feature?.properties||{};
  return {
    prefecture:String(p.N03_001||p.prefecture||p.prefecture_name||p.PREF_NAME||p.prefectureName||p.prefName||'').trim(),
    municipality:String(p.N03_004||p.municipality||p.municipality_name||p.city||p.CITY_NAME||p.municipalityName||p.cityName||p.N03_003||'').trim()
  };
};
const municipalityKey = names => names?.prefecture && names?.municipality ? names.prefecture+'::'+names.municipality : '';
const municipalityGeometryBounds = geometry => {
  if(!geometry?.coordinates)return null;
  let minLat=90,maxLat=-90,minLon=180,maxLon=-180;
  const visit=node=>{
    if(!Array.isArray(node))return;
    if(typeof node[0]==='number'&&typeof node[1]==='number'){
      const [lon,lat]=node;
      minLat=Math.min(minLat,lat);maxLat=Math.max(maxLat,lat);
      minLon=Math.min(minLon,lon);maxLon=Math.max(maxLon,lon);
      return;
    }
    node.forEach(visit);
  };
  visit(geometry.coordinates);
  return minLat<=maxLat?{minLat,maxLat,minLon,maxLon}:null;
};
const municipalityRepresentativePoint = geometry => {
  const bounds=municipalityGeometryBounds(geometry);
  if(!bounds)return null;
  // Prefer a point actually inside the municipality instead of the bounding-box
  // center, which can fall in the sea or outside narrow/irregular municipalities.
  const center={lat:(bounds.minLat+bounds.maxLat)/2,lon:(bounds.minLon+bounds.maxLon)/2};
  if(pointInGeometry([center.lat,center.lon],geometry))return center;
  for(let divisions=4;divisions<=16;divisions*=2){
    for(let row=0;row<=divisions;row++){
      for(let col=0;col<=divisions;col++){
        const candidate={
          lat:bounds.minLat+(bounds.maxLat-bounds.minLat)*row/divisions,
          lon:bounds.minLon+(bounds.maxLon-bounds.minLon)*col/divisions
        };
        if(pointInGeometry([candidate.lat,candidate.lon],geometry))return candidate;
      }
    }
  }
  return center;
};
const buildMunicipalityRoutePlan = (master,features) => {
  const byId=new Map();
  for(const feature of features||[]){
    const names=municipalityFeatureNames(feature);
    const id=municipalityKey(names);
    if(!id||byId.has(id))continue;
    const point=municipalityRepresentativePoint(feature.geometry);
    if(point)byId.set(id,{...names,id,...point});
  }
  const remaining=master.map(item=>byId.get(item.id)).filter(Boolean);
  const ordered=[];
  let current={lat:35.6812,lon:139.7671,name:'東京駅'};
  const distance=(a,b)=>{
    const rad=Math.PI/180,dLat=(b.lat-a.lat)*rad,dLon=(b.lon-a.lon)*rad;
    const x=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLon/2)**2;
    return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
  };
  while(remaining.length){
    let bestIndex=0,bestDistance=Infinity;
    for(let i=0;i<remaining.length;i++){
      const d=distance(current,remaining[i]);
      if(d<bestDistance){bestDistance=d;bestIndex=i;}
    }
    const next=remaining.splice(bestIndex,1)[0];
    ordered.push({...next,fromDistanceKm:bestDistance,transport:bestDistance>=35?'ferry-candidate':'road-candidate'});
    current=next;
  }
  const returnDistance=distance(current,{lat:35.6812,lon:139.7671});
  return {start:{name:'東京駅',lat:35.6812,lon:139.7671},stops:ordered,returnDistanceKm:returnDistance,totalStops:ordered.length};
};
const loadMunicipalityVisitedState = () => {
  try {
    const saved=JSON.parse(safeRead('sd_municipality_visited','null'));
    return {earned:Array.isArray(saved?.earned)?[...new Set(saved.earned.map(String))]:[]};
  } catch { return {earned:[]}; }
};


const RARITY_ORDER = ['UR','SSR','SR','R','N'];
const RARITY_META = {
  N:{label:'ノーマル',duplicate:1,cost:10,color:'#aeb8c2',rate:50},
  R:{label:'レア',duplicate:3,cost:30,color:'#55a9e8',rate:30},
  SR:{label:'スーパーレア',duplicate:10,cost:100,color:'#b66bdb',rate:15},
  SSR:{label:'ダブルスーパーレア',duplicate:30,cost:300,color:'#e7b94d',rate:4},
  UR:{label:'ウルトラレア',duplicate:100,cost:1000,color:'#f08bd8',rate:1}
};
const CAR_CATALOG = [
{id:'car-gr86',type:'car',rarity:'N',name:'トヨタ GR86',desc:'軽快なFRスポーツクーペ',mark:'🚗',color:'#e85d4a',shape:'coupe',accent:'#f7f0e5',spoiler:false},
{id:'car-gt-r-r35',type:'car',rarity:'R',name:'日産 GT-R R35',desc:'力強いワイドボディのGTスポーツ',mark:'🏎️',color:'#d9e0e8',shape:'super',accent:'#e94b45',spoiler:true},
{id:'car-civic-type-r',type:'car',rarity:'R',name:'ホンダ シビック TYPE R',desc:'大型リアウイングを備えたハッチバック',mark:'🚘',color:'#f1f2ed',shape:'hatch',accent:'#e94b45',spoiler:true},
{id:'car-rx7-fd3s',type:'car',rarity:'SR',name:'マツダ RX-7 FD3S',desc:'流麗なロータリー・スポーツクーペ',mark:'🚗',color:'#d9433c',shape:'coupe',accent:'#f2d5b2',spoiler:true},
{id:'car-gr-supra',type:'car',rarity:'SR',name:'トヨタ GRスープラ',desc:'ロングノーズの2シータースポーツ',mark:'🏎️',color:'#e6b53c',shape:'long',accent:'#f6eee0',spoiler:true},
{id:'car-wrx-sti',type:'car',rarity:'SR',name:'スバル WRX STI',desc:'スポーティーな4ドアセダン',mark:'🚙',color:'#347ac2',shape:'sedan',accent:'#f3d35b',spoiler:true},
{id:'car-silvia-s15',type:'car',rarity:'SSR',name:'日産 シルビア S15',desc:'シャープなシルエットのFRクーペ',mark:'🚗',color:'#f0f0e9',shape:'coupe',accent:'#d84c48',spoiler:true},
{id:'car-evo-ix',type:'car',rarity:'SSR',name:'三菱 ランサーエボリューションIX',desc:'ラリー由来の迫力あるスポーツセダン',mark:'🚙',color:'#d94a43',shape:'sedan',accent:'#f0eee8',spoiler:true},
{id:'car-aventador',type:'car',rarity:'UR',name:'ランボルギーニ アヴェンタドール',desc:'低く鋭いウェッジシェイプのスーパーカー',mark:'🏎️',color:'#e8c63f',shape:'super',accent:'#252d39',spoiler:false},
{id:'car-911-gt3-rs',type:'car',rarity:'UR',name:'ポルシェ 911 GT3 RS',desc:'大型ウイングを備えたサーキット仕様',mark:'🏁',color:'#d94c42',shape:'round',accent:'#f5eee2',spoiler:true}
];
const getCarSpec = id => CAR_CATALOG.find(car=>car.id===id) || null;
const rgbHsl = hex => {
  const value=String(hex||'#e85d4a').replace('#','');
  const r=parseInt(value.slice(0,2),16)/255,g=parseInt(value.slice(2,4),16)/255,b=parseInt(value.slice(4,6),16)/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
  let h=0;
  if(delta){if(max===r)h=((g-b)/delta)%6;else if(max===g)h=(b-r)/delta+2;else h=(r-g)/delta+4;h*=60;if(h<0)h+=360;}
  const l=(max+min)/2,sat=delta===0?0:delta/(1-Math.abs(2*l-1));
  return {h,s:sat,l};
};
const carImageFilter = (car,color) => {
  const base=rgbHsl(car?.color||'#e85d4a'),target=rgbHsl(/^#[0-9a-f]{6}$/i.test(color||'')?color:(car?.color||'#e85d4a'));
  const brightness=Math.max(.42,Math.min(1.65,target.l/Math.max(.18,base.l)));
  if(target.s<.12) return 'grayscale(1) brightness('+brightness.toFixed(2)+') drop-shadow(0 1px 2px #0008)';
  const saturation=Math.max(.65,Math.min(2.8,target.s/Math.max(.2,base.s)));
  return 'hue-rotate('+Math.round(target.h-base.h)+'deg) saturate('+(saturation*100).toFixed(0)+'%) brightness('+brightness.toFixed(2)+') drop-shadow(0 1px 2px #0008)';
};
const CAR_DESIGNS = {
'car-gr86':{body:'M56 5 Q34 10 29 34 L24 113 Q24 143 43 153 L69 157 L91 157 L117 153 Q136 143 136 113 L131 34 Q126 10 104 5 Q80 -1 56 5Z',roof:'M49 38 Q80 25 111 38 L117 83 Q80 94 43 83Z',glass:'M48 42 Q80 31 112 42 L113 58 Q80 67 47 58Z',rear:'M44 105 Q80 116 116 105 L109 130 Q80 140 51 130Z',detail:'<path d="M32 29 L47 22 M128 29 L113 22" stroke="#fff" stroke-width="4"/>',width:112},
'car-gt-r-r35':{body:'M47 5 L113 5 Q132 13 137 38 L143 116 Q143 145 120 155 L40 155 Q17 145 17 116 L23 38 Q28 13 47 5Z',roof:'M38 37 L122 37 L129 86 L111 99 L49 99 L31 86Z',glass:'M38 42 L122 42 L125 60 L35 60Z',rear:'M30 111 L130 111 L119 139 L41 139Z',detail:'<rect x="37" y="116" width="13" height="8" rx="2" fill="#d83c42"/><rect x="110" y="116" width="13" height="8" rx="2" fill="#d83c42"/>',width:126},
'car-civic-type-r':{body:'M49 4 Q80 0 111 4 Q134 14 135 42 L137 118 Q136 145 114 155 L46 155 Q24 145 23 118 L25 42 Q26 14 49 4Z',roof:'M39 38 Q80 27 121 38 L125 94 Q80 103 35 94Z',glass:'M40 42 Q80 32 120 42 L121 62 L39 62Z',rear:'M34 113 Q80 121 126 113 L116 138 Q80 147 44 138Z',detail:'<path d="M26 18 L86 18 L84 25 L24 25Z" fill="#e84b43"/><path d="M38 145 L122 145" stroke="#e84b43" stroke-width="5"/>',width:116},
'car-rx7-fd3s':{body:'M80 3 Q48 3 35 25 Q23 44 28 91 Q30 137 51 151 Q80 164 109 151 Q130 137 132 91 Q137 44 125 25 Q112 3 80 3Z',roof:'M49 35 Q80 21 111 35 Q121 48 116 91 Q80 101 44 91 Q39 48 49 35Z',glass:'M50 39 Q80 27 110 39 Q115 50 112 63 L48 63 Q45 50 50 39Z',rear:'M42 108 Q80 117 118 108 Q112 139 80 144 Q48 139 42 108Z',detail:'<path d="M37 21 Q80 8 123 21" fill="none" stroke="#f5c4b4" stroke-width="4"/>',width:108},
'car-gr-supra':{body:'M58 2 Q80 -2 102 2 Q124 10 126 37 L140 118 Q141 146 117 156 L43 156 Q19 146 20 118 L34 37 Q36 10 58 2Z',roof:'M52 36 Q80 25 108 36 L119 87 Q80 98 41 87Z',glass:'M52 40 Q80 30 108 40 L113 59 L47 59Z',rear:'M36 110 Q80 120 124 110 L114 139 Q80 148 46 139Z',detail:'<path d="M34 31 L44 19 M126 31 L116 19" stroke="#f7f0df" stroke-width="4"/>',width:112},
'car-wrx-sti':{body:'M43 5 L117 5 Q135 15 135 42 L132 119 Q131 146 111 155 L49 155 Q29 146 28 119 L25 42 Q25 15 43 5Z',roof:'M39 35 L121 35 L119 100 L41 100Z',glass:'M41 40 L119 40 L117 62 L43 62Z',rear:'M35 111 L125 111 L116 139 L44 139Z',detail:'<path d="M25 17 L135 17 L132 26 L28 26Z" fill="#f0d55d"/>',width:122},
'car-silvia-s15':{body:'M55 4 Q80 0 105 4 Q126 12 128 36 L134 112 Q136 143 113 155 L47 155 Q24 143 26 112 L32 36 Q34 12 55 4Z',roof:'M49 35 Q80 24 111 35 L119 87 Q80 97 41 87Z',glass:'M49 39 Q80 29 111 39 L115 59 L45 59Z',rear:'M39 108 Q80 117 121 108 L112 137 Q80 146 48 137Z',detail:'<path d="M34 25 L51 18 M126 25 L109 18" stroke="#dfe4ea" stroke-width="4"/>',width:108},
'car-evo-ix':{body:'M43 4 L117 4 Q137 13 138 40 L135 119 Q133 146 112 155 L48 155 Q27 146 25 119 L22 40 Q23 13 43 4Z',roof:'M37 35 L123 35 L120 100 L40 100Z',glass:'M39 40 L121 40 L119 62 L41 62Z',rear:'M33 111 L127 111 L117 140 L43 140Z',detail:'<path d="M22 18 L138 18 L134 28 L26 28Z" fill="#eee"/>',width:124},
'car-aventador':{body:'M80 2 L111 17 L137 49 L130 128 L103 155 L57 155 L30 128 L23 49 L49 17Z',roof:'M53 37 L107 37 L119 87 L80 104 L41 87Z',glass:'M55 40 L105 40 L111 60 L49 60Z',rear:'M35 113 L125 113 L108 143 L52 143Z',detail:'<path d="M30 48 L52 62 L42 87 L28 81Z M130 48 L108 62 L118 87 L132 81Z" fill="#f8e16b"/>',width:118},
'car-911-gt3-rs':{body:'M80 3 Q49 0 34 20 Q21 38 25 75 L28 120 Q31 148 53 156 L107 156 Q129 148 132 120 L135 75 Q139 38 126 20 Q111 0 80 3Z',roof:'M48 35 Q80 24 112 35 Q124 49 119 96 Q80 107 41 96 Q36 49 48 35Z',glass:'M49 39 Q80 29 111 39 L116 62 L44 62Z',rear:'M35 112 Q80 122 125 112 L116 141 Q80 151 44 141Z',detail:'<path d="M22 17 L138 17 L144 25 L16 25Z" fill="#f4eee2" stroke="#202a36" stroke-width="3"/>',width:116}
};
const carSvgMarkup = (car,color,width=38,height=56) => {
 const safeId=CAR_CATALOG.some(item=>item.id===car?.id)?car.id:'car-gr86';
 const filter=carImageFilter(car,color);
 return '<img src="/cars/'+safeId+'.png" width="'+width+'" height="'+height+'" alt="" draggable="false" style="display:block;width:'+width+'px;height:'+height+'px;object-fit:contain;max-width:none;filter:'+filter+'"/>';
};
const carArtworkMarkup = (car,color) => carSvgMarkup(car,color,160,160);


const ITEM_CATALOG = [
  ...CAR_CATALOG,
  ...[['silver','シルバーライン','細い銀色のクラシックな枠','▱','#aeb8c2'],['wood','ウッドプレート','落ち着いた木目調','▤','#b98555'],['blue-line','ブルーライン','爽やかな青い縁取り','◇','#69aee8'],['pixel','ピクセル','レトロゲーム風ドット枠','▦','#9aa7b7'],['pop','ポップ','明るく楽しいカラフル枠','✦','#f09c78'],['classic','クラシック','深い紺色の上品な枠','❖','#8196aa']].map(([id,name,desc,mark,color])=>({id:'frame-'+id,type:'frame',rarity:'N',name,desc,mark,color})),
  ...[['aqua','アクアブルー','水色に光る近未来風','◇','#55b9e9'],['forest','フォレスト','葉っぱを思わせる緑の枠','❧','#55ad80'],['neon','ネオン','蛍光カラーのネオン枠','✧','#bd82ed'],['sunset','サンセット','夕焼け色のグラデーション','☼','#ed956d'],['checker','チェッカー','レーシングフラッグ模様','▧','#e5c15f']].map(([id,name,desc,mark,color])=>({id:'frame-'+id,type:'frame',rarity:'R',name,desc,mark,color})),
  ...[['mystic','ミスティック','紫の魔法と星の装飾','✦','#b66bdb'],['racing','レーシング','赤黒のスポーティーな枠','▰','#e66a59'],['flame','フレイム','燃えるような炎の装飾','♨','#ed8751'],['ice','アイス','氷の結晶が輝く枠','❄','#79c9ee']].map(([id,name,desc,mark,color])=>({id:'frame-'+id,type:'frame',rarity:'SR',name,desc,mark,color})),
  ...[['royal','ロイヤルゴールド','金色の二重枠と宝石','♛','#e7b94d'],['crystal','クリスタル','透明感のある宝石の枠','◇','#8ed7e8'],['diamond','ダイヤモンド','ダイヤの輝きを散りばめた枠','◆','#d6dce9']].map(([id,name,desc,mark,color])=>({id:'frame-'+id,type:'frame',rarity:'SSR',name,desc,mark,color})),
  ...[['cosmos','コスモス','銀河と虹色の輝き','✦','#d58be9'],['ultimate','アルティメット','白金と光の最高級フレーム','✧','#f3d68d']].map(([id,name,desc,mark,color])=>({id:'frame-'+id,type:'frame',rarity:'UR',name,desc,mark,color})),
  ...[['soft-glow','ソフトグロウ','淡い光が車を包む','◌','#aeb8c2'],['mint-ring','ミントリング','緑のリングがゆっくり脈動','◉','#a3c99a'],['blue-halo','ブルーヘイロー','青い円形オーラ','◉','#55a9e8'],['sun-ring','サンリング','太陽色の光輪','☼','#e8b85b'],['neon-pulse','ネオンパルス','ネオンの光が波打つ','◎','#c17de5'],['leaf-wind','リーフウィンド','葉っぱの風が周囲を回る','❧','#5eb987'],['arcane','アルケイン','紫の魔法陣が浮かぶ','✧','#b66bdb'],['flame-ring','フレイムリング','炎の輪が揺れる','♨','#ed8751'],['solar-crown','ソーラークラウン','金色の光が幾重にも輝く','✺','#e7b94d'],['cosmic-burst','コズミックバースト','星雲のような光が広がる','✦','#ef9bdc']].map(([id,name,desc,mark,color],i)=>({id:'aura-'+id,type:'aura',rarity:['N','N','R','R','SR','SR','SSR','SSR','UR','UR'][i],name,desc,mark,color,effect:i%2?'trail':'ring'})),
  ...[['dust','ダスト','銀白色のきらめきが残る','✧','#d9e8ff'],['soft-dot','ソフトドット','パールのような光が残る','◈','#c7dcf5'],['blue-star','ブルースター','鮮やかな青い星が輝く','✦','#4fc3ff'],['green-leaf','グリーンリーフ','小さな葉の模様が残る','❧','#62b58a'],['violet-spark','バイオレットスパーク','紫の魔法火花がきらめく','✧','#d18aff'],['red-flare','レッドフレア','赤い光のしずくが残る','◆','#e66a59'],['golden-star','ゴールデンスター','黄金の星が豪華に輝く','★','#ffd45e'],['ice-crystal','アイスクリスタル','氷の結晶が残る','❄','#79c9ee'],['rainbow','レインボー','虹色の光点が残る','✦','#df9bdc'],['celestial','セレスティアル','白金と虹色の星が舞う','✧','#fff0a8']].map(([id,name,desc,mark,color],i)=>({id:'trail-'+id,type:'trail',rarity:['N','N','R','R','SR','SR','SSR','SSR','UR','UR'][i],name,desc,mark,color}))
];
const ITEM_TYPE_LABEL = {frame:'ネームフレーム',aura:'オーラ',trail:'足跡',car:'車'};

const DISTANCE_TITLES = [
  [10,'First Journey','🔰','#62c879'],
  [25,'Rookie Driver','🚙','#65c6a0'],
  [50,'City Explorer','🧭','#58b9c9'],
  [100,'Century Traveler','🛣️','#55a9e8'],
  [200,'Road Regular','🚗','#4f91dc'],
  [350,'Road Runner','💨','#4e83d5'],
  [500,'Long-Haul Driver','🏁','#6479dc'],
  [750,'Travel Ace','⭐','#7d73d8'],
  [1000,'1,000 KM Champion','🏆','#9670d7'],
  [1500,'Trailblazer','🧭','#a16bd2'],
  [2000,'Road Master','👑','#b46bd1'],
  [3000,'Guardian of the Road','🛡️','#c16bc1'],
  [4000,'Japan Explorer','🗾','#ce78ae'],
  [5000,'Grand Tourer','🏎️','#d68b79'],
  [7500,'Road Virtuoso','✨','#dfa65f'],
  [10000,'Thousand-Mile Voyager','🌏','#e6bd58'],
  [15000,'Road Legend','🌟','#e9c45b'],
  [20000,'Endless Voyager','🌌','#e8b85b'],
  [25000,'Legendary Driver','🏅','#edaa62'],
  [30000,'Japan Roadmaster','🗾','#ed9568'],
  [40000,'Road Sovereign','♛','#e98578'],
  [50000,'Ultimate Tourer','💎','#df82b5'],
  [60000,'Eternal Voyager','♾️','#c78be0'],
  [75000,'Myth of the Road','🌠','#b69be8'],
  [100000,'Infinity Driver','∞','#a8a5f0'],
  [125000,'Interstellar Traveler','🪐','#9cabe9'],
  [150000,'Galactic Voyager','🌌','#91bce8'],
  [200000,'Time-Space Pioneer','⏳','#a4c6ed'],
  [250000,'Ultimate Journey','💠','#c1d6ed'],
  [300000,'Eternal Driver','👑','#f0d68a']
];
const getDistanceTitle = distance => {
  let result = null;
  for (const entry of DISTANCE_TITLES) if (distance >= entry[0]) result = { km:entry[0], name:entry[1], mark:entry[2], color:entry[3] };
  else break;
  return result;
};
const loadGachaState = () => {
  try {
    const saved=JSON.parse(safeRead('sd_gacha_state','null'));
    if(!saved||typeof saved!=='object') throw new Error('invalid');
    return {studyPoints:Math.max(0,Number(saved.studyPoints)||0),exchangePoints:Math.max(0,Number(saved.exchangePoints)||0),pointRemainderSeconds:Math.max(0,Math.min(59,Number(saved.pointRemainderSeconds)||0)),ownedItems:Array.isArray(saved.ownedItems)?saved.ownedItems.filter(id=>ITEM_CATALOG.some(item=>item.id===id)):[],equippedItems:saved.equippedItems&&typeof saved.equippedItems==='object'?saved.equippedItems:{}};
  } catch { return {studyPoints:0,exchangePoints:0,pointRemainderSeconds:0,ownedItems:[],equippedItems:{}}; }
};
const escapeHtml = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const trailStyleFor = id => ['trail-dust','trail-blue-star','trail-golden-star','trail-celestial'].includes(id)
  ? 'star'
  : ['trail-soft-dot','trail-violet-spark','trail-red-flare','trail-rainbow'].includes(id)
    ? 'light'
    : 'geometry';
const trailEffectSvg = (color, rarity='N', id='') => {
  const safeColor=/^#[0-9a-f]{6}$/i.test(color||'')?color:'#cbd5e1';
  const safeRarity=['N','R','SR','SSR','UR'].includes(String(rarity).toUpperCase())?String(rarity).toUpperCase():'N';
  const style=trailStyleFor(id);
  const star='M0 -7 L1.9 -2.1 L7 0 L1.9 2.1 L0 7 L-1.9 2.1 L-7 0 L-1.9 -2.1Z';
  let shapes='';
  if(style==='star') {
    shapes='<g fill="'+safeColor+'" stroke="#fff" stroke-opacity=".72" stroke-width=".8">'
      +'<path d="'+star+'" transform="translate(12 12) scale(1.05)"/>'
      +'<path d="'+star+'" transform="translate(31 27) scale(.82)"/>'
      +'<path d="'+star+'" transform="translate(13 35) scale(.48)"/>'
      +'</g><g fill="#fff"><circle cx="29" cy="8" r="1.5"/><circle cx="5" cy="25" r="1.2"/></g>';
  } else if(style==='light') {
    shapes='<g fill="'+safeColor+'">'
      +'<circle cx="11" cy="12" r="5.2" opacity=".88"/><circle cx="31" cy="26" r="4.1" opacity=".8"/><circle cx="13" cy="35" r="2.8" opacity=".72"/>'
      +'</g><g fill="#fff" opacity=".9"><circle cx="9.5" cy="10.5" r="1.5"/><circle cx="29.8" cy="24.8" r="1.2"/><circle cx="12" cy="34" r=".9"/></g>';
  } else {
    shapes='<g fill="'+safeColor+'" stroke="#fff" stroke-opacity=".78" stroke-width="1" stroke-linejoin="round">'
      +'<path d="M12 4 L20 12 L12 20 L4 12Z"/>'
      +'<path d="M31 19 L38 23 L38 31 L31 35 L24 31 L24 23Z"/>'
      +'<path d="M12 29 L17 34 L12 39 L7 34Z" opacity=".8"/>'
      +'</g>';
  }
  return '<svg class="footprint-pair trail-'+style+' rarity-'+safeRarity.toLowerCase()+'" viewBox="0 0 44 44" aria-hidden="true">'+shapes+'</svg>';
};
const footprintPairSvg = (color, rarity='N', id='') => trailEffectSvg(color,rarity,id);
const weightedRandomItem = minRarity => {
  const entries=RARITY_ORDER.slice().reverse().map(r=>({rarity:r,weight:RARITY_META[r].rate}));
  const allowed=minRarity?entries.filter(x=>RARITY_ORDER.indexOf(x.rarity)<=RARITY_ORDER.indexOf(minRarity)):entries;
  const total=allowed.reduce((sum,x)=>sum+x.weight,0);
  let roll=Math.random()*total, rarity=allowed[0].rarity;
  for(const entry of allowed){roll-=entry.weight;if(roll<0){rarity=entry.rarity;break;}}
  const pool=ITEM_CATALOG.filter(item=>item.rarity===rarity);
  return pool[Math.floor(Math.random()*pool.length)];
};

const routeModes = [{value:'recommended',label:'推奨ルート'},{value:'highway',label:'高速優先'},{value:'distance',label:'距離優先'},{value:'general',label:'一般優先'}];
function decodeValhallaShape(encoded, precision = 6) {
  let index=0, lat=0, lon=0;
  const coordinates=[];
  const factor=Math.pow(10,precision);
  while(index<encoded.length) {
    let result=0, shift=0, byte;
    do { byte=encoded.charCodeAt(index++)-63; result|=(byte&0x1f)<<shift; shift+=5; } while(byte>=0x20 && index<encoded.length);
    lat += (result&1) ? ~(result>>1) : (result>>1);
    result=0; shift=0;
    do { byte=encoded.charCodeAt(index++)-63; result|=(byte&0x1f)<<shift; shift+=5; } while(byte>=0x20 && index<encoded.length);
    lon += (result&1) ? ~(result>>1) : (result>>1);
    coordinates.push([lat/factor,lon/factor]);
  }
  return coordinates;
}
function buildValhallaRoadProfile(leg, routeKm) {
  const totals={highway:0,main:0,local:0};
  const segments=[];
  for(const maneuver of leg.maneuvers||[]) {
    const distance=Math.max(0,Number(maneuver.length)||0);
    if(!distance) continue;
    const label=(maneuver.street_names||[]).join(' ').toLowerCase();
    let type='local';
    if(/高速|自動車道|有料道路|京葉道路|東関東道|館山道|首都高|アクアライン|常磐道|東北道|関越道|中央道|東名|新東名|名神|新名神|山陽道|中国道|九州道|道央道|道東道|道北道|伊勢湾岸道|阪神高速|名古屋高速|広島高速|福岡高速|motorway|trunk/.test(label)) type='highway';
    else if(/国道|県道|primary|secondary|tertiary|国道[0-9]+号/.test(label)) type='main';
    totals[type]+=distance;
    segments.push({distanceKm:distance,speed:SPEEDS[type],type});
  }
  const measured=totals.highway+totals.main+totals.local;
  if(measured>0 && routeKm>0) {
    const factor=routeKm/measured;
    for(const key of Object.keys(totals)) totals[key]*=factor;
    for(const part of segments) part.distanceKm*=factor;
  } else {
    totals.local=routeKm;
    segments.push({distanceKm:routeKm,speed:SPEEDS.local,type:'local'});
  }
  return {totals,segments,seconds:segments.reduce((sum,x)=>sum+x.distanceKm/x.speed*3600,0)};
}
function buildRoadProfile(candidate) {
  const totals = { highway:0, main:0, local:0 };
  const segments = [];
  for (const leg of candidate.legs || []) for (const step of leg.steps || []) {
    const distance = (step.distance || 0) / 1000;
    const label = ((step.name || '') + ' ' + (step.ref || '')).toLowerCase();
    let type = 'local';
    if (/高速|自動車道|有料道路|京葉道路|東関東道|館山道|首都高|アクアライン|常磐道|東北道|関越道|中央道|東名|新東名|名神|新名神|山陽道|中国道|九州道|道央道|道東道|道北道|伊勢湾岸道|阪神高速|名古屋高速|広島高速|福岡高速|motorway|(?:^|\\s)(?:e|c|k|a)[0-9]{1,3}[a-z]?(?:\\s|$)/.test(label)) type = 'highway';
    else if (/国道|県道|trunk|primary|secondary|tertiary|\b(r|route)[ -]?[0-9]+/.test(label)) type = 'main';
    totals[type] += distance;
    if (distance > 0) segments.push({distanceKm:distance,speed:SPEEDS[type],type});
  }
  return { totals, segments, seconds:segments.reduce((sum,x)=>sum+x.distanceKm/x.speed*3600,0) };
}
const fmt = (s) => { const wholeSeconds = Math.floor(Math.max(0, Number(s) || 0)); return `${String(Math.floor(wholeSeconds / 3600)).padStart(2,'0')}:${String(Math.floor((wholeSeconds % 3600) / 60)).padStart(2,'0')}:${String(wholeSeconds % 60).padStart(2,'0')}`; };
const kmBetween = (a,b) => {
  const r = Math.PI / 180, dLat=(b.lat-a.lat)*r, dLon=(b.lon-a.lon)*r;
  const x=Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
};
function MapBounds({ route, start, goal, running, mapView, currentPoint }) {
  const map = useMap();
  const previousMode = useRef(null);
  useEffect(() => {
    if (running && mapView === 'follow') {
      previousMode.current = 'follow';
      if (map.getZoom() < 13) map.setZoom(13, { animate: false });
      map.panTo(currentPoint, { animate: false });
      return;
    }
    if (running && mapView === 'overview') {
      if (previousMode.current !== 'overview') {
        const pts = route.length ? route : [[start.lat,start.lon],[goal.lat,goal.lon]];
        if (pts.length) map.fitBounds(pts, { padding: [40,40], maxZoom: 9, animate: true, duration: 0.7 });
      }
      previousMode.current = 'overview';
      return;
    }
    previousMode.current = 'overview';
    const pts = route.length ? route : [[start.lat,start.lon],[goal.lat,goal.lon]];
    if (pts.length) map.fitBounds(pts, { padding: [40,40], maxZoom: 9, animate: true, duration: 0.7 });
  }, [map, route, start, goal, running, mapView, currentPoint]);
  return null;
}
function MapFootprintScale() {
  const map = useMap();
  useEffect(() => {
    const update = () => {
      const scale = Math.max(0.58, Math.min(1, Math.pow(2, map.getZoom() - 9)));
      map.getContainer().style.setProperty('--footprint-zoom-scale', String(scale));
    };
    update();
    map.on('zoomend', update);
    return () => {
      map.off('zoomend', update);
      map.getContainer().style.removeProperty('--footprint-zoom-scale');
    };
  }, [map]);
  return null;
}
function MapResize() {
  const map = useMap();
  useEffect(() => {
    const resize = () => map.invalidateSize();
    const frame = requestAnimationFrame(resize);
    const timer = setTimeout(resize, 300);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener('resize', resize);
    };
  }, [map]);
  return null;
}
function ItemArtwork({item}) {
  const color=item.color||'#b8c8d8';
  const rare=item.rarity;
  const gem=item.id.includes('crystal')||item.id.includes('diamond')||item.id.includes('ice')||item.id.includes('cosmos')||item.id.includes('celestial');
  const stars=item.id.includes('star')||item.id.includes('cosmos')||item.id.includes('royal')||item.id.includes('ultimate')||item.id.includes('mystic');
  return <div className={'item-artwork art-'+item.type+' art-'+rare.toLowerCase()} style={{'--art-color':color}} aria-label={item.name}>
    <svg viewBox="0 0 160 112" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="artbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={color} stopOpacity=".42"/><stop offset="1" stopColor="#172638" stopOpacity=".96"/></linearGradient>
        <linearGradient id="artshine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".9"/><stop offset=".5" stopColor={color}/><stop offset="1" stopColor="#fff" stopOpacity=".5"/></linearGradient>
        <filter id="artglow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect x="2" y="2" width="156" height="108" rx="15" fill="url(#artbg)" stroke={color} strokeOpacity=".55"/>
      {item.type==='frame' ? <>
        <rect x="30" y="13" width="100" height="86" rx={rare==='UR'?19:rare==='SSR'?14:9} fill="#0d1a2a" fillOpacity=".35" stroke="url(#artshine)" strokeWidth={rare==='UR'?5:rare==='SSR'?4:2.5}/>
        <rect x="37" y="20" width="86" height="72" rx="6" fill="none" stroke={color} strokeOpacity=".75" strokeWidth="1.5"/>
        {rare==='UR'&&<><path d="M80 5 L87 19 L103 20 L91 30 L95 45 L80 36 L65 45 L69 30 L57 20 L73 19Z" fill={color} stroke="#fff" strokeWidth="1.5"/><path d="M23 47 L29 58 L41 60 L32 68 L34 80 L23 74 L12 80 L15 68 L6 60 L18 58Z M137 47 L143 58 L155 60 L146 68 L148 80 L137 74 L126 80 L129 68 L120 60 L132 58Z" fill={color}/></>}
        {rare==='SSR'&&<><path d="M80 8 L86 21 L100 23 L90 33 L93 47 L80 40 L67 47 L70 33 L60 23 L74 21Z" fill={color}/><circle cx="30" cy="29" r="4" fill="#fff"/><circle cx="130" cy="29" r="4" fill="#fff"/></>}
        {rare==='SR'&&<><path d="M31 18 Q80 43 129 18 M31 94 Q80 69 129 94" fill="none" stroke={color} strokeWidth="3"/><circle cx="35" cy="56" r="5" fill={color}/><circle cx="125" cy="56" r="5" fill={color}/></>}
        <path d="M80 42 L91 56 L80 70 L69 56Z" fill="url(#artshine)" stroke="#fff" strokeWidth="1.5" filter="url(#artglow)"/>
        {stars&&<><path d="M49 34 l3 7 7 3-7 3-3 7-3-7-7-3 7-3z M111 34 l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff"/></>}
      </> : item.type==='aura' ? <>
        {item.id.includes('arcane')?<g filter="url(#artglow)"><circle cx="80" cy="56" r="43" fill="none" stroke={color} strokeWidth="1.8" strokeDasharray="3 3"/><circle cx="80" cy="56" r="34" fill="none" stroke={color} strokeWidth="2"/><path d="M80 22 L109 73 L51 73Z M80 90 L51 39 L109 39Z" fill="none" stroke={color} strokeWidth="1.6"/><circle cx="80" cy="56" r="17" fill="#142638" stroke={color} strokeWidth="2"/><path d="M80 40 L85 51 L97 56 L85 61 L80 73 L75 61 L63 56 L75 51Z" fill={color}/></g>:<><circle cx="80" cy="56" r="39" fill="none" stroke={color} strokeWidth="3" opacity=".35" filter="url(#artglow)"/><circle cx="80" cy="56" r="29" fill="none" stroke="url(#artshine)" strokeWidth="4" strokeDasharray={item.id.includes('neon')?'5 4':'none'} filter="url(#artglow)"/><circle cx="80" cy="56" r="17" fill="#142638" stroke={color} strokeWidth="2"/><path d="M80 43 L84 53 L95 56 L84 60 L80 70 L76 60 L65 56 L76 53Z" fill={color} opacity=".9"/>{Array.from({length:8},(_,i)=><circle key={i} cx={80+Math.cos(i*Math.PI/4)*47} cy={56+Math.sin(i*Math.PI/4)*37} r={i%2?2.5:3.5} fill={i%2?'#fff':color}/>)}</>}
        {stars&&<path d="M30 24 l4 9 9 4-9 4-4 9-4-9-9-4 9-4z M130 24 l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#fff"/>}
      </> : item.type==='car' ? <image href={'/cars/'+item.id+'.png'} x="42" y="3" width="76" height="106" preserveAspectRatio="xMidYMid meet"/> : item.type==='trail' ? <g filter="url(#artglow)">{trailStyleFor(item.id)==='star' ? <><path d="M49 25 L55 39 L70 45 L55 51 L49 66 L43 51 L28 45 L43 39Z M111 47 L115 57 L126 61 L115 65 L111 75 L107 65 L96 61 L107 57Z M78 75 L81 82 L89 85 L81 88 L78 96 L75 88 L67 85 L75 82Z" fill={color} stroke="#fff" strokeOpacity=".8" strokeWidth="1.5"/><circle cx="123" cy="25" r="3" fill="#fff"/><circle cx="31" cy="78" r="2.5" fill="#fff"/></> : trailStyleFor(item.id)==='light' ? <><circle cx="49" cy="42" r="13" fill={color} opacity=".82"/><circle cx="103" cy="65" r="10" fill={color} opacity=".75"/><circle cx="72" cy="83" r="6" fill={color} opacity=".72"/><circle cx="45" cy="38" r="4" fill="#fff" opacity=".85"/><circle cx="100" cy="62" r="3" fill="#fff" opacity=".8"/><circle cx="70" cy="81" r="2" fill="#fff"/></> : <><path d="M48 23 L66 41 L48 59 L30 41Z M108 42 L124 51 L124 69 L108 78 L92 69 L92 51Z M66 72 L77 83 L66 94 L55 83Z" fill={color} stroke="#fff" strokeOpacity=".82" strokeWidth="2" strokeLinejoin="round"/><path d="M48 31 L58 41 L48 51 L38 41Z M108 50 L117 55 L117 65 L108 70 L99 65 L99 55Z" fill="#fff" opacity=".28"/></>}</g> : <>
        <path d="M20 83 Q48 16 80 56 T140 31" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeDasharray={item.id.includes('checker')?'3 5':'none'} opacity=".7"/>
        {Array.from({length:7},(_,i)=><g key={i} transform={'translate('+(22+i*19)+','+(75-(i%3)*18)+')'} fill={color} filter="url(#artglow)">{gem||i%2===0?<path d="M0 -7 L6 0 L0 7 L-6 0Z"/>:<circle r={3+i%3}/>}</g>)}
        {rare==='SSR'||rare==='UR'?<><path d="M80 13 L84 25 L97 29 L84 33 L80 46 L76 33 L63 29 L76 25Z" fill="#fff"/><path d="M126 66 L130 75 L140 78 L130 81 L126 91 L122 81 L112 78 L122 75Z" fill={color}/></>:null}
      </>}
      <path d="M12 12 L22 12 M12 12 L12 22 M148 12 L138 12 M148 12 L148 22" stroke="#fff" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round"/>
    </svg>
    <span>{item.mark}</span>
  </div>;
}

function FlipCountdown({title,target}) {
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),250);return ()=>clearInterval(id);},[]);
  const remaining=Math.max(0,Math.floor((target-now)/1000));
  const days=Math.floor(remaining/86400);
  const hours=Math.floor(remaining%86400/3600);
  const minutes=Math.floor(remaining%3600/60);
  const seconds=remaining%60;
  const groups=[{label:'日',value:String(days).padStart(3,'0')},{label:'時間',value:String(hours).padStart(2,'0')},{label:'分',value:String(minutes).padStart(2,'0')},{label:'秒',value:String(seconds).padStart(2,'0')}];
  return <section className="countdown-board"><div className="countdown-board-head"><span className="countdown-lamp"/> <strong>{title}</strong><small>{new Date(target).toLocaleDateString('ja-JP',{year:'numeric',month:'long',day:'numeric'})}</small></div><div className="flip-countdown">{groups.map(group=><div className="flip-group" key={group.label}><div className="flip-digits">{group.value.split('').map((digit,index)=><span className="flip-digit" key={group.label+'-'+index+'-'+digit}>{digit}</span>)}</div><small>{group.label}</small></div>)}</div>{remaining===0&&<p className="countdown-finished">当日になりました！</p>}</section>;
}

const RECORD_COLORS = [
  {name:'国語',value:'#e9a15d'},
  {name:'数学',value:'#55a9e8'},
  {name:'英語',value:'#55b987'},
  {name:'理科',value:'#b68adf'},
  {name:'社会',value:'#e879a8'},
  {name:'その他',value:'#d5bd62'},
  {name:'過去問',value:'#f07868'},
  {name:'問題集',value:'#42c6b3'}
];


function SharedRadio({sessionId}) {
  const playerRef=useRef(null), playerHostRef=useRef(null), queueRef=useRef([]), stateRef=useRef(null);
  const leaderRef=useRef(false), localEnabledRef=useRef(false), lastLoadedRef=useRef(''), playlistRefreshDueRef=useRef(false), recentVideoIdsRef=useRef([]), advanceLockRef=useRef(false), playlistRefreshLockRef=useRef(false);
  const volumeRef=useRef(35), mutedRef=useRef(false), fadePendingRef=useRef(false), fadeTimerRef=useRef(null);
  const [radioReady,setRadioReady]=useState(false), [localEnabled,setLocalEnabled]=useState(false);
  const [volume,setVolume]=useState(35), [muted,setMuted]=useState(false);
  const [radioMessage,setRadioMessage]=useState('YouTubeオーディオに接続中…'), [songTitle,setSongTitle]=useState('プレイリストを読み込み中');
  const api='https://study-drive-presence-api.onrender.com', playlistId='PLfbUb1usNvek';
  async function postSync(next){
    try{await fetch(api+'/api/radio/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId,currentVideoId:next.currentVideoId,currentIndex:next.currentIndex,positionSeconds:0,playing:next.playing,queue:queueRef.current})});}catch{}
  }
  async function refreshPlaylistNow(player){
    if(!player||playlistRefreshLockRef.current)return;
    playlistRefreshLockRef.current=true;
    try{
      const previousId=player.getVideoData?.().video_id||stateRef.current?.currentVideoId||'';
      const previousPosition=Math.max(0,Number(player.getCurrentTime?.())||0);
      const previousPlaying=player.getPlayerState?.()===window.YT.PlayerState.PLAYING||stateRef.current?.playing===true;
      player.setShuffle(false);
      player.loadPlaylist({listType:'playlist',list:playlistId,index:0});
      await new Promise(resolve=>setTimeout(resolve,3600));
      const ids=player.getPlaylist?.()||[];
      if(!ids.length)return;
      queueRef.current=ids;
      const keepCurrent=Boolean(previousId&&ids.includes(previousId));
      const videoId=keepCurrent?previousId:ids[0];
      const positionSeconds=keepCurrent?previousPosition:0;
      const response=await fetch(api+'/api/radio/refresh-playlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({queue:ids})});
      const result=response.ok?await response.json():{};
      const next={...(stateRef.current||{}),...(result.state||{}),currentIndex:ids.indexOf(videoId),currentVideoId:videoId,positionSeconds,playing:previousPlaying,updatedAt:new Date().toISOString()};
      stateRef.current=next;
      lastLoadedRef.current=videoId;
      player.setShuffle(false);
      player.loadVideoById({videoId,startSeconds:positionSeconds});
      if(!previousPlaying)setTimeout(()=>player.pauseVideo?.(),700);
      postSync(next);
    }catch{}
    finally{playlistRefreshLockRef.current=false;}
  }
  useEffect(()=>{
    let cancelled=false, wait=null;
    const createPlayer=()=>{
      if(cancelled||!playerHostRef.current||!window.YT?.Player||playerRef.current)return;
      playerRef.current=new window.YT.Player(playerHostRef.current,{width:'100%',height:'100%',playerVars:{listType:'playlist',list:playlistId,playsinline:1,controls:0,disablekb:1,rel:0,iv_load_policy:3},events:{
        onReady:event=>{
          event.target.setVolume(35);event.target.setShuffle(false);setRadioReady(true);setRadioMessage('共有オーディオに接続したよ');
          setTimeout(()=>{if(!cancelled)refreshPlaylistNow(event.target);},2600);
        },
        onStateChange:event=>{
          const player=event.target;
          if(event.data===window.YT.PlayerState.ENDED&&leaderRef.current&&!advanceLockRef.current){
            advanceLockRef.current=true;
            if(playlistRefreshDueRef.current){
              playlistRefreshDueRef.current=false;
              player.loadPlaylist({listType:'playlist',list:playlistId,index:0});
              setTimeout(async()=>{
                const ids=player.getPlaylist?.()||[];
                if(!ids.length)return;
                queueRef.current=ids;player.setShuffle(false);
                const videoId=player.getVideoData?.().video_id||ids[0];
                const next={...(stateRef.current||{}),currentIndex:Math.max(0,ids.indexOf(videoId)),currentVideoId:videoId,positionSeconds:player.getCurrentTime?.()||0,playing:player.getPlayerState?.()===window.YT.PlayerState.PLAYING,updatedAt:Date.now()};
                stateRef.current=next;lastLoadedRef.current=videoId;
                try{await fetch(api+'/api/radio/refresh-playlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({queue:ids})});}catch{}
                postSync(next);
              },3200);
              return;
            }
            const current=stateRef.current||{},queue=Array.isArray(current.queue)&&current.queue.length?current.queue:queueRef.current;
            if(!queue.length)return;
            const currentId=String(current.currentVideoId||'');
            const recent=recentVideoIdsRef.current;
            const candidates=queue.map((id,index)=>({id,index})).filter(item=>item.id!==currentId&&!recent.includes(item.id));
            const fallback=queue.map((id,index)=>({id,index})).filter(item=>item.id!==currentId);
            const choices=candidates.length?candidates:fallback;
            const selected=choices.length?choices[Math.floor(Math.random()*choices.length)]:{id:currentId,index:Math.max(0,Number(current.currentIndex)||0)};
            const nextIndex=selected.index;
            recentVideoIdsRef.current=[...recent,currentId].filter(Boolean).slice(-3);
            const next={...current,currentIndex:nextIndex,currentVideoId:selected.id,positionSeconds:0,playing:true,updatedAt:Date.now()};
            stateRef.current=next;lastLoadedRef.current=next.currentVideoId;
            fadePendingRef.current=true;player.setVolume(0);player.loadVideoById(next.currentVideoId);postSync(next);
          }
          if(event.data===window.YT.PlayerState.PLAYING){
            advanceLockRef.current=false;
            if(fadePendingRef.current){
              fadePendingRef.current=false;
              if(fadeTimerRef.current)clearInterval(fadeTimerRef.current);
              const started=Date.now();
              fadeTimerRef.current=setInterval(()=>{
                const progress=Math.min(1,(Date.now()-started)/1400);
                const target=mutedRef.current?0:volumeRef.current;
                player.setVolume(Math.round(target*progress));
                if(progress>=1){clearInterval(fadeTimerRef.current);fadeTimerRef.current=null;}
              },100);
            }
            try{setSongTitle(player.getVideoData?.().title||'再生中');}catch{}
          }
        }
      }});
    };
    if(window.YT?.Player)createPlayer();
    else{
      if(!document.querySelector('script[data-youtube-iframe-api]')){const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;script.dataset.youtubeIframeApi='true';document.head.appendChild(script);}
      const previous=window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady=()=>{if(typeof previous==='function')previous();createPlayer();};
      wait=setInterval(()=>{if(window.YT?.Player){clearInterval(wait);createPlayer();}},250);
    }
    return ()=>{cancelled=true;if(wait)clearInterval(wait);if(fadeTimerRef.current)clearInterval(fadeTimerRef.current);playerRef.current?.destroy?.();playerRef.current=null;};
  },[]);
  useEffect(()=>{
    if(!radioReady)return;
    const applyState=state=>{
      if(!state)return;stateRef.current=state;
      const player=playerRef.current,id=state.currentVideoId;if(!id||!player)return;
      const age=Math.max(0,(Date.now()-new Date(state.updatedAt||Date.now()).getTime())/1000);
      
      const currentId=player.getVideoData?.().video_id||'';
      // Track changes alone trigger a load. While YouTube is buffering, getVideoData()
      // can briefly return an empty/old ID; using that as a second condition caused
      // repeated loadVideoById calls and audible stuttering.
      if(lastLoadedRef.current!==id){
        lastLoadedRef.current=id;
        fadePendingRef.current=true;player.setVolume(0);
        player.loadVideoById({videoId:id,startSeconds:0});
        return;
      }
      const playerState=player.getPlayerState?.();
      // Do not repeatedly call play/pause while the iframe is buffering.
      if(localEnabledRef.current){
        // Listening is a per-device choice. Do not let a temporary false
        // shared "playing" heartbeat (for example during buffering) pause
        // this device's player; only the user's local stop button pauses it.
        if(playerState===window.YT.PlayerState.PAUSED||playerState===window.YT.PlayerState.UNSTARTED||playerState===window.YT.PlayerState.CUED)player.playVideo();
      }
      try{setSongTitle(player.getVideoData?.().title||'共有プレイリスト');}catch{}
    };
    const poll=async()=>{
      try{
        const response=await fetch(api+'/api/radio/state');if(!response.ok)throw new Error('radio state');
        const data=await response.json();let state=data.state;
        if(!state||!Array.isArray(state.queue)||!state.queue.length||!state.leaderActive){
          const available=playerRef.current?.getPlaylist?.()||queueRef.current;
          if(available.length){
            const claim=await fetch(api+'/api/radio/claim',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId,queue:available})});
            if(claim.ok){const result=await claim.json();leaderRef.current=result.leader===true;if(result.state)state={...result.state,updatedAt:new Date().toISOString(),leaderActive:true};}
          }
        }else leaderRef.current=state.leaderId===sessionId;
        if(!state||!Array.isArray(state.queue)||!state.queue.length){setRadioMessage('プレイリストの曲情報を取得中…');return;}
        queueRef.current=state.queue;
        setRadioMessage(leaderRef.current?'共有オーディオの再生管理':'全員共通のオーディオに接続中');
        applyState(state);
      }catch{setRadioMessage('共有サーバーに接続できません。再接続中…');}
    };
    poll();const timer=setInterval(poll,8000);const playlistRefreshTimer=setInterval(()=>{if(leaderRef.current&&playerRef.current)refreshPlaylistNow(playerRef.current);},3*60*60*1000);
    // Keep the shared track/leader lease alive, but never publish or correct playback position.
    const heartbeat=setInterval(()=>{
      if(!leaderRef.current||!playerRef.current)return;
      const p=playerRef.current,videoId=p.getVideoData?.().video_id||stateRef.current?.currentVideoId;if(!videoId)return;
      const current=stateRef.current||{},next={...current,currentVideoId:videoId,currentIndex:Math.max(0,queueRef.current.indexOf(videoId)),positionSeconds:0,playing:p.getPlayerState?.()===window.YT.PlayerState.PLAYING,updatedAt:Date.now()};
      stateRef.current=next;postSync(next);try{setSongTitle(p.getVideoData?.().title||'再生中');}catch{}
    },8000);
    return ()=>{clearInterval(timer);clearInterval(heartbeat);clearInterval(playlistRefreshTimer);};
  },[radioReady,sessionId]);
  useEffect(()=>{volumeRef.current=volume;mutedRef.current=muted;if(playerRef.current&&!fadePendingRef.current&&!fadeTimerRef.current)playerRef.current.setVolume(muted?0:volume);},[volume,muted]);
  function enableRadio(){
    localEnabledRef.current=true;setLocalEnabled(true);const player=playerRef.current;if(!player)return;
    const state=stateRef.current;
    if(leaderRef.current&&state){const next={...state,playing:true,positionSeconds:player.getCurrentTime?.()||0,updatedAt:Date.now()};stateRef.current=next;postSync(next);}
    player.playVideo();
  }
  function pauseLocal(){localEnabledRef.current=false;setLocalEnabled(false);playerRef.current?.pauseVideo?.();}
  return <section className="shared-radio">
    <div className="shared-radio-heading"><div><span className="radio-eyebrow">MOTION AUDIO</span><h2>🎧 みんなのオーディオ</h2><p>同じプレイリストをシャッフル再生。曲と再生位置をみんなで同期するよ。</p></div><span className="radio-live"><i/> LIVE</span></div>
    <div className="shared-radio-body"><div className="radio-player-frame"><div ref={playerHostRef}/></div><div className="radio-controls">
      <div className="radio-song"><small>NOW PLAYING</small><strong>{songTitle}</strong><span>{radioMessage}</span></div>
      <div className="radio-actions"><button type="button" className="radio-start" disabled={!radioReady} onClick={localEnabled?pauseLocal:enableRadio}>{localEnabled?'⏸ この端末で停止':'▶ オーディオを聴く'}</button>
        <label className="radio-volume">音量 <input type="range" min="0" max="100" value={muted?0:volume} onChange={e=>{setVolume(Number(e.target.value));setMuted(false);}}/><button type="button" onClick={()=>setMuted(v=>!v)}>{muted?'🔇':'🔊'}</button></label></div>
      <div className="radio-note">指定プレイリストをシャッフル再生・音量は端末ごとに別設定</div>
    </div></div>
  </section>;
}

function App() {
  const savedStateRef = useRef(null);
  const [nickname, setNickname] = useState(() => safeRead('sd_nickname', ''));
  const [guestNumber] = useState(() => { let value = safeRead('sd_guest_number', ''); if (!/^\\d{4}$/.test(value)) { value = String(Math.floor(Math.random() * 10000)).padStart(4, '0'); try { localStorage.setItem('sd_guest_number', value); } catch {} } return value; });
  const displayNickname = nickname.trim() || ('guest ' + guestNumber);
  const [sharing, setSharing] = useState(() => safeRead('sd_sharing', 'true') === 'true');
  const [presenceUsers, setPresenceUsers] = useState([]);
  const [presenceStatus, setPresenceStatus] = useState('');
  const presencePayloadRef = useRef(null);
  const lastGatherCommandRef = useRef(safeRead('sd_last_gather_command', ''));
  const [sessionId] = useState(() => { let id = safeRead('sd_presence_id', ''); if (!id) { id = globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==='x'?r:(r&3|8)).toString(16); }); try { localStorage.setItem('sd_presence_id', id); } catch {} } return id; });
  if (savedStateRef.current === null) savedStateRef.current = loadDriveState();
  const saved = savedStateRef.current;
  const [from, setFrom] = useState(saved?.from || '千葉');
  const [currentLocation, setCurrentLocation] = useState(() => {
    if (saved && Object.prototype.hasOwnProperty.call(saved, 'currentLocation')) return saved.currentLocation;
    try { return JSON.parse(safeRead('sd_current_location', 'null')); } catch { return null; }
  });
  const [to, setTo] = useState(saved?.to || '金閣寺');
  const [customGoal, setCustomGoal] = useState(saved?.customGoal || null);
  const [addressQuery, setAddressQuery] = useState(saved?.addressQuery || '');
  const [addressResults, setAddressResults] = useState([]);
  const [addressBusy, setAddressBusy] = useState(false);
  const [addressMessage, setAddressMessage] = useState(saved?.addressMessage || '');
  const [timeSearchMinutes, setTimeSearchMinutes] = useState(30);
  const [timeSearchResults, setTimeSearchResults] = useState([]);
  const [timeSearchBusy, setTimeSearchBusy] = useState(false);
  const [timeSearchMessage, setTimeSearchMessage] = useState('');
  const [route, setRoute] = useState(saved?.route || []);
  const [routeKm, setRouteKm] = useState(saved?.routeKm || 0);
  const [routeMode, setRouteMode] = useState(saved?.routeMode || 'recommended');
  const [icMode, setIcMode] = useState(saved?.icMode || 'auto');
  const [entryQuery, setEntryQuery] = useState(saved?.entryQuery || '');
  const [exitQuery, setExitQuery] = useState(saved?.exitQuery || '');
  const [entryResults, setEntryResults] = useState([]);
  const [exitResults, setExitResults] = useState([]);
  const [entryIC, setEntryIC] = useState(saved?.entryIC || null);
  const [exitIC, setExitIC] = useState(saved?.exitIC || null);
  const [icBusy, setIcBusy] = useState(false);
  const [icMessage, setIcMessage] = useState('');
  const [roadProfile, setRoadProfile] = useState(saved?.roadProfile || null);
  const [routeTransport, setRouteTransport] = useState(saved?.routeTransport || 'road');
  const [nationalJourney, setNationalJourney] = useState(() => saved?.nationalJourney && typeof saved.nationalJourney === 'object' ? saved.nationalJourney : {active:false,index:0,drivingSeconds:0,status:'inactive'});
  const [routeInfoMessage, setRouteInfoMessage] = useState(saved?.routeInfoMessage || '');
  const [elapsed, setElapsed] = useState(() => saved?.elapsed ?? (Number(safeRead('sd_elapsed', '0')) || 0));
  const [routeElapsedOffset, setRouteElapsedOffset] = useState(() => Math.max(0, Number(saved?.routeElapsedOffset) || 0));
  const [distanceBeforeReroute, setDistanceBeforeReroute] = useState(() => Math.max(0, Number(saved?.distanceBeforeReroute) || 0));
  const [motionElapsed, setMotionElapsed] = useState(() => saved?.elapsed ?? (Number(safeRead('sd_elapsed', '0')) || 0));
  const [running, setRunning] = useState(saved?.running || false);
  const [busy, setBusy] = useState(false);
  const routeSearchLockRef = useRef(false);
  const timeSearchLockRef = useRef(false);
  const [error, setError] = useState('');
  const [tileError, setTileError] = useState(false);
  const [mapHintDismissed, setMapHintDismissed] = useState(false);
  const [mapView, setMapView] = useState(saved?.mapView || 'overview');
  const [carColor, setCarColor] = useState(() => safeRead('sd_car_color', '#e85d4a'));
  
  const [tab, setTab] = useState('drive');
  const [history, setHistory] = useState(() => saved?.history || safeHistory());
  const [totalDistanceKm,setTotalDistanceKm] = useState(() => {
    const stored=safeRead('sd_total_distance_km',null);
    return stored!==null && Number.isFinite(Number(stored)) ? Math.max(0,Number(stored)) : (saved?.history || safeHistory()).reduce((sum,item)=>sum+Math.max(0,Number(item.km)||0),0);
  });
  const [studyRecords, setStudyRecords] = useState([]);
  const [pendingTrip, setPendingTrip] = useState(null);
  const [recordSubject, setRecordSubject] = useState('国語');
  const [recordLocation, setRecordLocation] = useState('');
  const [recordNote, setRecordNote] = useState('');
  const [recordColor, setRecordColor] = useState(RECORD_COLORS[0].value);
  const [recordColors, setRecordColors] = useState(() => { try { return JSON.parse(safeRead('sd_record_colors','{}')) || {}; } catch { return {}; } });
  const [recordSaving, setRecordSaving] = useState(false);
  const [recordMessage, setRecordMessage] = useState('');
  const [studyReportOpen, setStudyReportOpen] = useState(false);
  const [studyReportHours, setStudyReportHours] = useState('0');
  const [studyReportMinutes, setStudyReportMinutes] = useState('30');
  const [studyReportDate, setStudyReportDate] = useState(() => new Date().toLocaleDateString('sv-SE', {timeZone:'Asia/Tokyo'}));
  const [studyReportSaving, setStudyReportSaving] = useState(false);
  const [studyReportMessage, setStudyReportMessage] = useState('');
  const [recordsPeriod, setRecordsPeriod] = useState('7');
  const [selectedChartKey, setSelectedChartKey] = useState('');
  const [leaderboardPeriod, setLeaderboardPeriod] = useState('day');
  const [leaderboardRows, setLeaderboardRows] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardMessage, setLeaderboardMessage] = useState('');
  const [leaderboardReload, setLeaderboardReload] = useState(0);
  const [selectedLeaderboardPlayer, setSelectedLeaderboardPlayer] = useState(null);
  const [leaderboardPlayerProfile, setLeaderboardPlayerProfile] = useState(null);
  const [leaderboardProfileLoading, setLeaderboardProfileLoading] = useState(false);
  const [leaderboardProfileMessage, setLeaderboardProfileMessage] = useState('');
  const [page, setPage] = useState('home');
  const [gachaData,setGachaData] = useState(loadGachaState);
  const [gachaTab,setGachaTab] = useState('draw');
  const [gachaResults,setGachaResults] = useState([]);
  const [gachaNotice,setGachaNotice] = useState('');
  const [shopCategory,setShopCategory] = useState('all');
  const [collectionCategory,setCollectionCategory] = useState('all');
  const [specialtyBook,setSpecialtyBook] = useState('brands');
  const [footprintMarks,setFootprintMarks] = useState([]);
  const [footprintNow,setFootprintNow] = useState(Date.now());
  const [municipalityFeatures,setMunicipalityFeatures] = useState([]);
  const [municipalityMaster,setMunicipalityMaster] = useState([]);
  const [municipalityRoutePlan,setMunicipalityRoutePlan] = useState(null);
  const [nationalRouteManifest,setNationalRouteManifest] = useState(null);
  const [nationalRouteManifestStatus,setNationalRouteManifestStatus] = useState('loading');
  const [nationalRouteManifestSummary,setNationalRouteManifestSummary] = useState(null);
  const [nationalRouteManifestMessage,setNationalRouteManifestMessage] = useState('');
  const [nationalRouteManifestReload,setNationalRouteManifestReload] = useState(0);
  const [nationalRouteSessionV2,setNationalRouteSessionV2] = useState(null);
  const [nationalRoadPreview,setNationalRoadPreview] = useState(null);
  const [nationalRoadPreviewStatus,setNationalRoadPreviewStatus] = useState('loading');
  const nationalRouteTickRef = useRef(null);
  const nationalRouteV2TimingReady = useMemo(()=>nationalRouteManifestStatus==='ready'&&isNationalRouteTimingReadyV2(nationalRouteManifest),[nationalRouteManifestStatus,nationalRouteManifest]);
  const nationalRouteUiModelV2 = useMemo(()=>{
    if(nationalRouteManifestStatus!=='ready'||!nationalRouteManifest||!nationalRouteSessionV2)return null;
    try{return getNationalRouteUiModelV2(nationalRouteSessionV2,nationalRouteManifest);}catch{return null;}
  },[nationalRouteManifestStatus,nationalRouteManifest,nationalRouteSessionV2]);
  const nationalRoadPreviewCoordinates = useMemo(()=>{
    if(!nationalRoadPreview?.roadSegments)return [];
    return nationalRoadPreview.roadSegments.flatMap(segment=>{
      try{return [{id:segment.id,positions:decodePolyline6(segment.geometryPolyline6).map(point=>[point.lat,point.lon])}];}
      catch{return [];}
    });
  },[nationalRoadPreview]);
  const [municipalityVisitedData,setMunicipalityVisitedData] = useState(loadMunicipalityVisitedState);
  const municipalityVisitedRef = useRef(municipalityVisitedData);
  municipalityVisitedRef.current=municipalityVisitedData;
  const [municipalityPrefFilter,setMunicipalityPrefFilter] = useState('all');
  const [municipalitySearch,setMunicipalitySearch] = useState('');
  const [municipalityLoadStatus,setMunicipalityLoadStatus] = useState('loading');
  const [municipalityReload,setMunicipalityReload] = useState(0);
  const [municipalitySpecialtyData,setMunicipalitySpecialtyData] = useState(loadMunicipalitySpecialtyState);
  const municipalitySpecialtyDataRef = useRef(municipalitySpecialtyData);
  municipalitySpecialtyDataRef.current=municipalitySpecialtyData;
  const [municipalityGourmetData,setMunicipalityGourmetData] = useState(loadMunicipalityGourmetState);
  const municipalityGourmetDataRef = useRef(municipalityGourmetData);
  municipalityGourmetDataRef.current=municipalityGourmetData;
  useEffect(()=>{if(!footprintMarks.length)return;const timer=setInterval(()=>setFootprintNow(Date.now()),200);return ()=>clearInterval(timer);},[footprintMarks.length>0]);
  useEffect(()=>{
    let active=true;
    setMunicipalityLoadStatus('loading');
    fetch(MUNICIPALITY_BOUNDARY_URL)
      .then(response=>{if(!response.ok)throw new Error('boundary download failed');return response.json();})
      .then(data=>{
        if(!active)return;
        const sourceFeatures=Array.isArray(data.features)?data.features:[];
        const features=sourceFeatures
          .filter(feature=>municipalityKey(municipalityFeatureNames(feature))&&feature.geometry)
          .map(feature=>({...feature,_bounds:municipalityGeometryBounds(feature.geometry)}));
        if(!features.length)throw new Error('municipality boundaries were empty');
        const masterMap=new Map();
        features.forEach(feature=>{
          const names=municipalityFeatureNames(feature);
          const id=municipalityKey(names);
          if(!masterMap.has(id))masterMap.set(id,{id,prefecture:names.prefecture,municipality:names.municipality});
        });
        const master=[...masterMap.values()].sort((a,b)=>
          PREFECTURE_ORDER.indexOf(a.prefecture)-PREFECTURE_ORDER.indexOf(b.prefecture)||
          a.municipality.localeCompare(b.municipality,'ja')
        );
        setMunicipalityFeatures(features);
        setMunicipalityMaster(master);
        // The old nearest-centroid order is not a verified road itinerary.
        // Keep national driving disabled until a validated road/ferry manifest exists.
        setMunicipalityRoutePlan(null);
        setMunicipalityLoadStatus('ready');
      })
      .catch(()=>{
        if(active){setMunicipalityFeatures([]);setMunicipalityLoadStatus('error');}
      });
    return ()=>{active=false;};
  },[municipalityReload]);
  useEffect(()=>{
    let active=true;
    setNationalRouteManifestStatus('loading');
    setNationalRouteManifestMessage('');
    const loader=createNationalRouteManifestLoaderV2({
      manifestUrl:'/data/national-route/manifest-v2.json',
      expectedMunicipalityCount:1724
    });
    loader.load()
      .then(({manifest,summary})=>{
        if(!active)return;
        setNationalRouteManifest(manifest);
        setNationalRouteManifestSummary(summary);
        setNationalRouteManifestStatus('ready');
        setNationalRouteManifestMessage('全国ルートの全区間検証が完了しているよ。');
      })
      .catch(error=>{
        if(!active)return;
        setNationalRouteManifest(null);
        setNationalRouteManifestSummary(null);
        setNationalRouteManifestStatus('blocked');
        setNationalRouteManifestMessage(error?.message||'全国ルートを検証できませんでした。');
      });
    return ()=>{active=false;};
  },[nationalRouteManifestReload]);
  useEffect(()=>{
    let active=true;
    fetch('/data/national-route/road-preview-v1.json',{cache:'no-cache'})
      .then(response=>{
        if(!response.ok)throw new Error('道路プレビューを読み込めません');
        return response.json();
      })
      .then(preview=>{
        if(preview?.schemaVersion!==1||preview.status!=='road_preview_only'||preview.playable!==false||
            preview.municipalityCount!==1724||preview.roadLegCount!==1651||
            preview.unresolvedTransferCount!==74||
            JSON.stringify(preview.excludedMunicipalityIds)!==JSON.stringify(['01698','01700','13362'])||
            !Array.isArray(preview.roadSegments)) {
          throw new Error('道路プレビューの検証に失敗しました');
        }
        if(!active)return;
        setNationalRoadPreview(preview);
        setNationalRoadPreviewStatus('ready');
      })
      .catch(()=>{
        if(!active)return;
        setNationalRoadPreview(null);
        setNationalRoadPreviewStatus('unavailable');
      });
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{
    if(nationalRouteManifestStatus!=='ready'||!nationalRouteManifest){
      setNationalRouteSessionV2(null);
      return;
    }
    setNationalRouteSessionV2(previous=>{
      if(previous?.routeVersion===nationalRouteManifest.routeVersion)return previous;
      const restored=loadDriveSessionV2(window.localStorage,nationalRouteManifest);
      const session=restored||createDriveSessionV2(nationalRouteManifest);
      // A browser reload must never resume driving unattended.
      return session.status==='running'?pauseDriveSessionV2(session):session;
    });
  },[nationalRouteManifestStatus,nationalRouteManifest]);
  useEffect(()=>{
    if(!nationalRouteSessionV2||nationalRouteManifestStatus!=='ready')return;
    saveDriveSessionV2(window.localStorage,nationalRouteSessionV2);
  },[nationalRouteSessionV2,nationalRouteManifestStatus]);
  useEffect(()=>{
    if(!nationalRouteSessionV2||nationalRouteManifestStatus!=='ready'||nationalRouteSessionV2.status!=='running')return;
    nationalRouteTickRef.current=Date.now();
    const timer=setInterval(()=>{
      const now=Date.now();
      const previous=nationalRouteTickRef.current??now;
      nationalRouteTickRef.current=now;
      const elapsedSeconds=Math.max(0,Math.min(2,(now-previous)/1000));
      if(elapsedSeconds<=0)return;
      setNationalRouteSessionV2(current=>{
        if(!current||current.status!=='running')return current;
        try{return advanceDriveSessionV2(current,nationalRouteManifest,{elapsedSeconds});}
        catch(error){return pauseDriveSessionV2(current);}
      });
    },1000);
    return ()=>{clearInterval(timer);nationalRouteTickRef.current=null;};
  },[nationalRouteSessionV2?.status,nationalRouteManifestStatus,nationalRouteManifest]);

  useEffect(()=>{
    try{localStorage.setItem('sd_municipality_specialties',JSON.stringify(municipalitySpecialtyData));}catch{}
  },[municipalitySpecialtyData]);
  useEffect(()=>{
    try{localStorage.setItem('sd_municipality_gourmets',JSON.stringify(municipalityGourmetData));}catch{}
  },[municipalityGourmetData]);
  useEffect(()=>{
    try{localStorage.setItem('sd_municipality_visited',JSON.stringify(municipalityVisitedData));}catch{}
  },[municipalityVisitedData]);
  useEffect(()=>{
    if(running||municipalityLoadStatus!=='ready')return;
    const tick=()=>{
      const [lat,lon]=currentPointRef.current||[];
      if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
      const feature=municipalityFeatures.find(candidate=>{
        const b=candidate._bounds;
        return b&&lat>=b.minLat&&lat<=b.maxLat&&lon>=b.minLon&&lon<=b.maxLon&&pointInGeometry([lat,lon],candidate.geometry);
      });
      const names=feature?municipalityFeatureNames(feature):null;
      const specialty=names&&MUNICIPALITY_SPECIALTIES.find(candidate=>candidate.prefecture===names.prefecture&&candidate.municipality===names.municipality);
      const gourmet=names&&MUNICIPALITY_GOURMETS.find(candidate=>candidate.prefecture===names.prefecture&&candidate.municipality===names.municipality);
      if(specialty){
        const current=municipalitySpecialtyDataRef.current;
        if(current.earned.includes(specialty.id)){
          if(current.progress)setMunicipalitySpecialtyData(previous=>({...previous,progress:null}));
        }else{
          const seconds=current.progress?.municipalityId===specialty.id?Math.max(0,Number(current.progress.seconds)||0)+1:1;
          if(seconds>=180){
            setMunicipalitySpecialtyData({earned:[...current.earned,specialty.id],progress:null});
            setGachaNotice('🎉 '+specialty.brand+' を獲得！ '+specialty.municipality+'の地域ブランド図鑑に追加したよ。');
          }else setMunicipalitySpecialtyData({earned:current.earned,progress:{municipalityId:specialty.id,seconds,updatedAt:Date.now()}});
        }
      }else if(municipalitySpecialtyDataRef.current.progress){
        setMunicipalitySpecialtyData(previous=>({...previous,progress:null}));
      }
      if(gourmet){
        const current=municipalityGourmetDataRef.current;
        if(current.earned.includes(gourmet.id)){
          if(current.progress)setMunicipalityGourmetData(previous=>({...previous,progress:null}));
        }else{
          const seconds=current.progress?.municipalityId===gourmet.id?Math.max(0,Number(current.progress.seconds)||0)+1:1;
          if(seconds>=180){
            setMunicipalityGourmetData({earned:[...current.earned,gourmet.id],progress:null});
            setGachaNotice('🍜 '+gourmet.name+' を獲得！ '+gourmet.municipality+'のグルメ図鑑に追加したよ。');
          }else setMunicipalityGourmetData({earned:current.earned,progress:{municipalityId:gourmet.id,seconds,updatedAt:Date.now()}});
        }
      }else if(municipalityGourmetDataRef.current.progress){
        setMunicipalityGourmetData(previous=>({...previous,progress:null}));
      }
    };
    const timer=setInterval(tick,1000);
    return ()=>clearInterval(timer);
  },[running,municipalityLoadStatus,municipalityFeatures]);
  const processedTripIdsRef = useRef(new Set());
  const tickRef = useRef(null);
  const runStartedAtRef = useRef(saved?.running ? Date.now() - (Number(saved?.elapsed) || 0) * 1000 : null);
  const start = currentLocation || places.find(p => p.name === from) || places[6];
  const goal = customGoal || destinationSpots.find(p => p.name === to) || destinationSpots[14];
  const routeSeconds = roadProfile?.seconds || (routeKm / 45 * 3600);
  const displayElapsed = running ? motionElapsed : elapsed;
  const tokyoToday = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
  const todayRecordedSeconds = studyRecords.reduce((sum, record) => {
    const recordDay = record.endedAt ? new Date(record.endedAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' }) : '';
    return sum + (recordDay === tokyoToday ? Math.max(0, Number(record.durationSeconds) || 0) : 0);
  }, 0);
  const secondsSinceTokyoMidnight = Math.max(0, Math.floor((Date.now() - Date.parse(tokyoToday + 'T00:00:00+09:00')) / 1000));
  const dailyStudyStorageKey = 'sd_daily_study_seconds_' + tokyoToday;
  const storedDailyStudySeconds = Math.max(0, Number(safeRead(dailyStudyStorageKey, '0')) || 0);
  const completedTodaySeconds = Math.max(todayRecordedSeconds, storedDailyStudySeconds);
  const liveTodaySeconds = completedTodaySeconds + (running ? Math.min(Math.max(0, displayElapsed), secondsSinceTokyoMidnight) : 0);
  const onlinePresenceUsers = presenceUsers.filter(user => user.is_online === true);
  const groupStudySeconds = presenceUsers.reduce((sum, user) => {
    const data = user.customization && typeof user.customization === 'object' ? user.customization : {};
    return sum + (data.studyDate === tokyoToday ? Math.max(0, Number(data.studySecondsToday) || 0) : 0);
  }, 0);
  const routeProgressElapsed = Math.max(0, displayElapsed - routeElapsedOffset);
  const progress = routeSeconds ? Math.min(100, routeProgressElapsed / routeSeconds * 100) : 0;
  const earnedKm = roadProfile ? (() => { let time=routeProgressElapsed, distance=0; for (const part of roadProfile.segments) { const needed=part.distanceKm/part.speed*3600; if(time>=needed){distance+=part.distanceKm;time-=needed;} else {distance+=time*part.speed/3600;break;} } return Math.min(routeKm,distance); })() : routeKm*progress/100;
  const earnedKmRef = useRef(earnedKm);
  earnedKmRef.current = earnedKm;
  const currentPoint = useMemo(() => {
    if (!route.length) return [start.lat,start.lon];
    const lengths = [];
    let total = 0;
    for(let i=1;i<route.length;i++){ total += kmBetween({lat:route[i-1][0],lon:route[i-1][1]},{lat:route[i][0],lon:route[i][1]}); lengths.push(total); }
    const target = Math.min(earnedKm,total);
    let prev=0;
    for(let i=0;i<lengths.length;i++){
      if(target <= lengths[i]){
        const t=(target-prev)/Math.max(0.0001,lengths[i]-prev);
        return [route[i][0]+(route[i+1][0]-route[i][0])*t, route[i][1]+(route[i+1][1]-route[i][1])*t];
      }
      prev=lengths[i];
    }
    return route[route.length-1];
  },[route,earnedKm,start]);
  const currentPointRef = useRef(currentPoint);
  currentPointRef.current=currentPoint;
  useEffect(()=>{
    if(!running||municipalityLoadStatus!=='ready'||!municipalityFeatures.length)return;
    const [lat,lon]=currentPoint||[];
    if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
    const feature=municipalityFeatures.find(candidate=>{
      const b=candidate._bounds;
      return b&&lat>=b.minLat&&lat<=b.maxLat&&lon>=b.minLon&&lon<=b.maxLon&&pointInGeometry([lat,lon],candidate.geometry);
    });
    if(!feature)return;
    const names=municipalityFeatureNames(feature);
    const id=municipalityKey(names);
    if(!id||municipalityVisitedRef.current.earned.includes(id))return;
    const earned=[...municipalityVisitedRef.current.earned,id];
    municipalityVisitedRef.current={earned};
    setMunicipalityVisitedData({earned});
    setGachaNotice('🗾 '+names.prefecture+' '+names.municipality+' を初訪問！全国市区町村図鑑に記録したよ。');
  },[running,currentPoint,municipalityLoadStatus,municipalityFeatures]);

  const equippedFrame = ITEM_CATALOG.find(item=>item.id===gachaData.equippedItems.frame);
  const equippedAura = ITEM_CATALOG.find(item=>item.id===gachaData.equippedItems.aura);
  const equippedTrail = ITEM_CATALOG.find(item=>item.id===gachaData.equippedItems.trail);
  const equippedCar = getCarSpec(gachaData.equippedItems.car);
  const distanceTitle = getDistanceTitle(totalDistanceKm);
  const nameplateIcon = useMemo(()=>{
    const color=(equippedFrame&&equippedFrame.color)||'#aeb8c2';
    const rarity=(equippedFrame&&equippedFrame.rarity)||'N';
    const frameId=(equippedFrame&&equippedFrame.id)||'frame-default';
    const mark=(equippedFrame&&equippedFrame.mark)||'◆';
    const name=escapeHtml(displayNickname);
    const title=distanceTitle?'<span class="distance-title-badge" style="--title-color:'+distanceTitle.color+'"><i>'+distanceTitle.mark+'</i><b>'+escapeHtml(distanceTitle.name)+'</b></span>':'';
    return L.divIcon({className:'nameplate-marker',html:title+'<span class="nameplate-frame rarity-'+rarity.toLowerCase()+' '+frameId+'" style="--frame-color:'+color+'"><i>'+mark+'</i><b>'+name+'</b><i>'+mark+'</i></span>',iconSize:[190,52],iconAnchor:[95,100]});
  },[equippedFrame?.id,displayNickname,distanceTitle?.name,distanceTitle?.color]);
  const carHeading = useMemo(() => {
    if (route.length < 2) return 0;
    let traveled = 0;
    for (let i = 1; i < route.length; i++) {
      const a = { lat: route[i - 1][0], lon: route[i - 1][1] };
      const b = { lat: route[i][0], lon: route[i][1] };
      const segment = kmBetween(a, b);
      if (earnedKm < traveled + segment || i === route.length - 1) {
        // Leaflet uses Web Mercator: calculate the angle in map-screen space,
        // rather than a geodesic compass bearing, so the car aligns with the road.
        const rad = Math.PI / 180;
        const mercatorY = lat => Math.log(Math.tan(Math.PI / 4 + Math.max(-85.0511, Math.min(85.0511, lat)) * rad / 2));
        const dx = (b.lon - a.lon) * rad;
        const dy = mercatorY(b.lat) - mercatorY(a.lat);
        if (Math.abs(dx) + Math.abs(dy) < 1e-12) return 0;
        return (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
      }
      traveled += segment;
    }
    return 0;
  }, [route, earnedKm]);

  const friendMarkers = presenceUsers.filter(u=>u.id!==sessionId).map(u=>{
    const custom=u.customization&&typeof u.customization==='object'?u.customization:{};
    const frame=ITEM_CATALOG.find(item=>item.type==='frame'&&item.id===custom.equippedItems?.frame);
    const aura=ITEM_CATALOG.find(item=>item.type==='aura'&&item.id===custom.equippedItems?.aura);
    const friendCar=getCarSpec(custom.equippedItems?.car);
    const safeColor=/^#[0-9a-f]{6}$/i.test(custom.carColor||'')?custom.carColor:'#55a9e8';
    const friendHeading=Number.isFinite(Number(custom.heading))?((Number(custom.heading)%360)+360)%360:0;
    const friendRunning=u.running===true||u.running==='true';
    const friendTrail=ITEM_CATALOG.find(item=>item.type==='trail'&&item.id===custom.equippedItems?.trail);

    const friendName=escapeHtml(u.nickname||'友達');
    const friendTitle=getDistanceTitle(Math.max(0,Number(custom.totalDistanceKm)||0));
    const titleHtml=friendTitle?'<span class="distance-title-badge" style="--title-color:'+friendTitle.color+'"><i>'+friendTitle.mark+'</i><b>'+escapeHtml(friendTitle.name)+'</b></span>':'';
    const frameHtml=frame?'<span class="nameplate-frame rarity-'+frame.rarity.toLowerCase()+' '+frame.id+'" style="--frame-color:'+frame.color+'"><i>'+frame.mark+'</i><b>'+friendName+'</b><i>'+frame.mark+'</i></span>':'<span class="nameplate-frame" style="--frame-color:#aeb8c2"><b>'+friendName+'</b></span>';
    const frameIcon=L.divIcon({className:'nameplate-marker',html:titleHtml+frameHtml,iconSize:[190,52],iconAnchor:[95,100]});
    const auraIcon=null;
    const marks=Array.isArray(custom.footprints)?custom.footprints:[];
    return <React.Fragment key={u.id}>
      
      <Marker position={[u.lat,u.lon]} icon={frameIcon} interactive={false}/>
      <StableCarMarker position={[u.lat,u.lon]} color={safeColor} heading={friendHeading} aura={aura} carSpec={friendCar} trail={friendRunning?friendTrail:null}><Popup><strong>{u.nickname}</strong><br/>{u.is_online?(friendRunning?"🚙 勉強ドライブ中":"参加中"):"📍 最後に確認した位置（オフライン）"}<br/>目的地：{u.destination||"未設定"}</Popup></StableCarMarker>
    </React.Fragment>;
  });

  useEffect(() => { try { localStorage.setItem('sd_car_color', carColor); } catch {} }, [carColor]);
  useEffect(() => { try { localStorage.setItem('sd_gacha_state',JSON.stringify(gachaData)); } catch {} },[gachaData]);
  presencePayloadRef.current = {
    lat: currentPoint[0], lon: currentPoint[1], running, destination: goal.name,
    customization: {
      heading: carHeading,
      studyDate: tokyoToday, studySecondsToday: liveTodaySeconds,
      totalDistanceKm,
      carColor,
      equippedItems: { frame: equippedFrame?.id || '', aura: equippedAura?.id || '', trail: equippedTrail?.id || '', car: equippedCar?.id || '' },
    }
  };
  useEffect(() => { try { localStorage.setItem('sd_nickname', nickname); localStorage.setItem('sd_sharing', String(sharing)); } catch {} }, [nickname, sharing]);
  useEffect(() => {
    let active = true;
    const sendPresence = async () => {
      if (!sharing) return;
      try {
        const response = await fetch('https://study-drive-presence-api.onrender.com/api/presence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId, nickname: displayNickname, ...presencePayloadRef.current }) });
        if (!response.ok) throw new Error('共有に接続できません');
        if (active) setPresenceStatus('共有中');
      } catch { if (active) setPresenceStatus('接続待ち'); }
    };
    if (sharing) {
      sendPresence();
      const timer = setInterval(sendPresence, 5000);
      return () => { active = false; clearInterval(timer); };
    }
    setPresenceStatus('');
    fetch('https://study-drive-presence-api.onrender.com/api/presence/' + sessionId, { method: 'DELETE', keepalive: true }).catch(() => {});
    return () => { active = false; };
  }, [sharing, displayNickname, sessionId]);
  useEffect(() => {
    let active = true;
    const loadPresence = async () => {
      try {
        const response = await fetch('https://study-drive-presence-api.onrender.com/api/presence');
        if (!response.ok) throw new Error('offline');
        const data = await response.json();
        if (active) setPresenceUsers(Array.isArray(data.users) ? data.users : []);
      } catch { /* https://study-drive-presence-api.onrender.com may be waking from its free tier sleep */ }
    };
    loadPresence();
    const timer = setInterval(loadPresence, 5000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  useEffect(() => {
    fetch('https://study-drive-presence-api.onrender.com/api/convoy/gather', { method:'POST' }).catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    let active = true;
    const checkGatherCommand = async () => {
      try {
        const response = await fetch('https://study-drive-presence-api.onrender.com/api/convoy/command/' + encodeURIComponent(sessionId));
        if (!response.ok) return;
        const data = await response.json();
        const commandId = String(data.command?.id || '');
        if (!commandId || commandId === lastGatherCommandRef.current) return;
        lastGatherCommandRef.current = commandId;
        try { localStorage.setItem('sd_last_gather_command', commandId); } catch {}
        runStartedAtRef.current = null;
        setRunning(false);
        setCurrentLocation({ name:'東京駅', region:'東京都', lat:35.6812, lon:139.7671 });
        setFrom('東京駅');
        setTo('東京駅');
        setCustomGoal({ name:'東京駅', region:'東京都', lat:35.6812, lon:139.7671, address:'東京都千代田区丸の内1丁目' });
        setRoute([]);
        setRouteKm(0);
        setRoadProfile(null);
        setMotionElapsed(elapsed);
        setRouteElapsedOffset(0);
        setDistanceBeforeReroute(0);
        setError('');
        setRouteInfoMessage('🚉 全国一斉集合：東京駅に到着したよ。全国ルートの出発準備ができたよ。');
        setMapView('follow');
      } catch {}
    };
    checkGatherCommand();
    const timer = setInterval(() => { if (active) checkGatherCommand(); }, 4000);
    return () => { active = false; clearInterval(timer); };
  }, [sessionId]);

  useEffect(() => {
    if (page !== 'leaderboard') return;
    let active = true;
    setLeaderboardLoading(true); setLeaderboardMessage('');
    (async () => {
      try {
        if (nickname.trim()) {
          await fetch('https://study-drive-presence-api.onrender.com/api/study-records/nickname', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({ownerId:sessionId,nickname:nickname.trim()})
          });
        }
        const response = await fetch('https://study-drive-presence-api.onrender.com/api/leaderboard?period=' + encodeURIComponent(leaderboardPeriod));
        if (!response.ok) throw new Error('ランキングを読み込めません');
        const data = await response.json();
        if (active) setLeaderboardRows(Array.isArray(data.rows) ? data.rows : []);
      } catch {
        if (active) setLeaderboardMessage('ランキングを読み込めませんでした。少し待ってから更新してね。');
      } finally {
        if (active) setLeaderboardLoading(false);
      }
    })();
    return () => { active = false; };
  }, [page, leaderboardPeriod, leaderboardReload, nickname, sessionId]);
  useEffect(() => {
    if (!selectedLeaderboardPlayer) { setLeaderboardPlayerProfile(null); setLeaderboardProfileMessage(''); return; }
    let active = true;
    setLeaderboardProfileLoading(true);
    setLeaderboardPlayerProfile(null);
    setLeaderboardProfileMessage('');
    fetch('https://study-drive-presence-api.onrender.com/api/leaderboard/' + encodeURIComponent(selectedLeaderboardPlayer.ownerId) + '?period=' + encodeURIComponent(leaderboardPeriod))
      .then(response => { if (!response.ok) throw new Error('詳細を読み込めません'); return response.json(); })
      .then(data => { if (active) setLeaderboardPlayerProfile(data.profile || null); })
      .catch(() => { if (active) setLeaderboardProfileMessage('プレイヤーの詳細を読み込めませんでした。'); })
      .finally(() => { if (active) setLeaderboardProfileLoading(false); });
    return () => { active = false; };
  }, [selectedLeaderboardPlayer, leaderboardPeriod]);
  useEffect(() => {
    let active = true;
    fetch('https://study-drive-presence-api.onrender.com/api/study-records?ownerId=' + encodeURIComponent(sessionId))
      .then(response => { if (!response.ok) throw new Error('記録を読み込めません'); return response.json(); })
      .then(data => { if (active) setStudyRecords(Array.isArray(data.records) ? data.records : []); })
      .catch(() => { if (active) setRecordMessage('クラウド記録を読み込めませんでした。通信を確認してね。'); });
    return () => { active = false; };
  }, [sessionId]);
  useEffect(() => { try { localStorage.setItem('sd_elapsed', String(elapsed)); } catch {} }, [elapsed]);
  useEffect(() => { try { localStorage.setItem('sd_history', JSON.stringify(history)); } catch {} }, [history]);
  useEffect(() => {
    try {
      if (currentLocation) localStorage.setItem('sd_current_location', JSON.stringify(currentLocation));
      else localStorage.removeItem('sd_current_location');
    } catch {}
  }, [currentLocation]);
  useEffect(() => {
    const saveState = () => {
      try {
        localStorage.setItem('sd_drive_state', JSON.stringify({
          from, currentLocation, to, customGoal, addressQuery, addressMessage,
          route, routeKm, routeMode, icMode, entryQuery, exitQuery, entryIC, exitIC,
          roadProfile, routeTransport, nationalJourney, routeInfoMessage, elapsed, routeElapsedOffset, distanceBeforeReroute, running, mapView,
          history, carColor, savedAt: Date.now()
        }));
      } catch (storageError) {
        console.warn('ドライブ状態を保存できませんでした', storageError);
      }
    };
    saveState();
    window.addEventListener('pagehide', saveState);
    return () => window.removeEventListener('pagehide', saveState);
  }, [from, currentLocation, to, customGoal, addressQuery, addressMessage, route, routeKm, routeMode, icMode, entryQuery, exitQuery, entryIC, exitIC, roadProfile, routeTransport, nationalJourney, routeInfoMessage, elapsed, routeElapsedOffset, distanceBeforeReroute, running, mapView, history]);
  const drivePointTickRef = useRef(null);
  const drivePointLastEarnedKmRef = useRef(0);
  const drivePointRemainderRef = useRef(Math.max(0, Math.min(999,
    Number(safeRead('sd_drive_point_remainder_meters', '0')) || 0
  )));
  useEffect(() => {
    if (!running) {
      drivePointTickRef.current = null;
      return;
    }
    drivePointTickRef.current = Date.now();
    drivePointLastEarnedKmRef.current = earnedKmRef.current;
    const awardDrivePoints = () => {
      const now = Date.now();
      const previous = drivePointTickRef.current ?? now;
      const elapsedMs = Math.max(0, Math.min(5000, now - previous));
      if (elapsedMs <= 0) return;
      drivePointTickRef.current = now;
      const currentEarnedKm = earnedKmRef.current;
      const travelledMeters = Math.max(0, currentEarnedKm - drivePointLastEarnedKmRef.current) * 1000;
      drivePointLastEarnedKmRef.current = currentEarnedKm;
      const combinedMeters = drivePointRemainderRef.current + travelledMeters;
      const earnedPoints = Math.floor(combinedMeters / 1000);
      drivePointRemainderRef.current = combinedMeters - earnedPoints * 1000;
      try {
        localStorage.setItem('sd_drive_point_remainder_meters', String(drivePointRemainderRef.current));
      } catch {}
      if (earnedPoints > 0) {
        setGachaData(current => ({ ...current, studyPoints: current.studyPoints + earnedPoints }));
        setGachaNotice('走行距離に応じて ' + earnedPoints + ' pt 獲得したよ！（1km＝1pt）');
      }
    };
    const timer = setInterval(awardDrivePoints, 1000);
    const handleVisible = () => {
      if (document.visibilityState === 'visible') awardDrivePoints();
    };
    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('focus', handleVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('focus', handleVisible);
      drivePointTickRef.current = null;
    };
  }, [running, routeKm, routeSeconds, route]);
  useEffect(() => {
    if (!running) {
      drivePointTickRef.current = null;
      return;
    }
    drivePointTickRef.current = Date.now();
    const awardDrivePoints = () => {
      const now = Date.now();
      const previous = drivePointTickRef.current ?? now;
      const wholeSeconds = Math.floor((now - previous) / 1000);
      if (wholeSeconds <= 0) return;
      drivePointTickRef.current = previous + wholeSeconds * 1000;
      setGachaData(current => {
        const totalSeconds = Math.max(0, Number(current.pointRemainderSeconds) || 0) + wholeSeconds;
        const earnedPoints = Math.floor(totalSeconds / 60);
        if (earnedPoints > 0) {
          setGachaNotice('走行時間に応じて ' + earnedPoints + ' pt 獲得したよ！');
        }
        return {
          ...current,
          studyPoints: current.studyPoints + earnedPoints,
          pointRemainderSeconds: totalSeconds % 60
        };
      });
    };
    const timer = setInterval(awardDrivePoints, 1000);
    const handleVisible = () => {
      if (document.visibilityState === 'visible') awardDrivePoints();
    };
    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('focus', handleVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('focus', handleVisible);
      drivePointTickRef.current = null;
    };
  }, [running]);
  useEffect(() => {
    if (!running) {
      runStartedAtRef.current = null;
      return;
    }
    if (runStartedAtRef.current === null) runStartedAtRef.current = Date.now() - elapsed * 1000;
    const syncElapsed = () => {
      if (runStartedAtRef.current !== null) {
        setElapsed(Math.max(0, (Date.now() - runStartedAtRef.current) / 1000));
      }
    };
    syncElapsed();
    tickRef.current = setInterval(syncElapsed, 1000);
    const handleReturn = () => {
      if (document.visibilityState === 'visible') syncElapsed();
    };
    document.addEventListener('visibilitychange', handleReturn);
    window.addEventListener('focus', handleReturn);
    window.addEventListener('pageshow', handleReturn);
    return () => {
      clearInterval(tickRef.current);
      document.removeEventListener('visibilitychange', handleReturn);
      window.removeEventListener('focus', handleReturn);
      window.removeEventListener('pageshow', handleReturn);
    };
  }, [running, routeSeconds]);
  useEffect(() => {
    if (!running) {
      setMotionElapsed(elapsed);
      return;
    }
    const startedAt = performance.now() - elapsed * 1000;
    let frameId;
    const animate = now => {
      setMotionElapsed(Math.max(0, (now - startedAt) / 1000));
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [running, routeSeconds]);
  useEffect(() => {
    if (!running || routeKm <= 0 || elapsed - routeElapsedOffset < routeSeconds) return;
    if (nationalJourney.active) completeNationalJourneyLeg();
    else beginTripEnd('到着');
  }, [running, elapsed, routeElapsedOffset, routeKm, routeSeconds, nationalJourney.active, nationalJourney.index, municipalityRoutePlan]);
  useEffect(() => {
    if (!nationalJourney.active || nationalJourney.status !== 'preparing' || busy || municipalityLoadStatus !== 'ready' || !municipalityRoutePlan?.stops?.length) return;
    makeRoute();
  }, [nationalJourney.active,nationalJourney.status,busy,municipalityLoadStatus,municipalityRoutePlan,currentLocation,customGoal]);
  useEffect(() => {
    if (!nationalJourney.active || nationalJourney.status !== 'ready' || !route.length || running || busy) return;
    runStartedAtRef.current = Date.now() - elapsed*1000;
    setMapView('follow');
    setRunning(true);
    setNationalJourney(previous=>({...previous,status:'running'}));
  }, [nationalJourney.active,nationalJourney.status,route.length,running,busy]);
  useEffect(() => {
    if (!nationalJourney.active || !running) return;
    const timer = setInterval(() => {
      setNationalJourney(previous=>({...previous,drivingSeconds:Math.min(10800,(Number(previous.drivingSeconds)||0)+1)}));
    },1000);
    return () => clearInterval(timer);
  }, [nationalJourney.active,running]);
  useEffect(() => {
    if (!nationalJourney.active || !running || nationalJourney.drivingSeconds < 10800 || (routeKm > 0 && elapsed - routeElapsedOffset >= routeSeconds)) return;
    runStartedAtRef.current = null;
    setRunning(false);
    setNationalJourney(previous=>({...previous,status:'paused'}));
    setRouteInfoMessage('⏸️ 3時間走行したので全国ルートを一時停止したよ。「再開する」を押すと続きから走るよ。');
  }, [nationalJourney.active,running,nationalJourney.drivingSeconds]);
  async function searchAddress() {
    if (running) { setAddressMessage('ドライブ中はルート検索できないよ。ドライブ終了後に検索してね。'); return; }
    const query = addressQuery.trim();
    if (!query) { setAddressMessage('住所やスポット名を入力してね'); return; }
    setAddressBusy(true); setAddressMessage('検索中…'); setAddressResults([]);
    try {
      const cacheKey = 'sd_geocode_' + query.toLowerCase();
      let found = null;
      try { found = JSON.parse(safeRead(cacheKey, 'null')); } catch {}
      if (!Array.isArray(found)) {
        found = await fetchGeocode(query, 5);
        try { localStorage.setItem(cacheKey, JSON.stringify(found)); } catch {}
      }
      setAddressResults(found.map(item => ({
        id: String(item.place_id),
        name: item.name || item.display_name.split(',')[0],
        address: item.display_name,
        lat: Number(item.lat),
        lon: Number(item.lon)
      })).filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lon)));
      setAddressMessage(found.length ? '候補を選んでね' : '見つからなかったよ。住所を詳しくして試してね。');
    } catch (e) {
      setAddressMessage('検索できなかったよ。少し時間をおいてもう一度試してね。');
    } finally { setAddressBusy(false); }
  }
  function chooseAddress(item) {
    if (running) return;
    setCustomGoal({ name: item.name, region: '住所から指定', lat: item.lat, lon: item.lon, address: item.address });
    setTo(item.name);
    setAddressQuery(item.address);
    setAddressResults([]);
    setAddressMessage('目的地に設定したよ');
    setTimeSearchResults([]);
    setError('');
  }
  async function searchByTravelTime() {
    if (running || timeSearchLockRef.current) return;
    if (icMode === 'manual') {
      setTimeSearchMessage('時間検索ではICの手動指定は使えないため、高速道路IC設定を「自動」にしてね。');
      return;
    }
    timeSearchLockRef.current = true;
    setTimeSearchBusy(true);
    setTimeSearchMessage('近くのスポットと道路の所要時間を検索中…');
    setTimeSearchResults([]);
    setError('');
    try {
      const radius = Math.min(180000, Math.round((timeSearchMinutes + 5) * 80 / 60 * 1000));
      const overpassQuery = `[out:json][timeout:25];(node(around:${radius},${start.lat},${start.lon})[\"tourism\"~\"attraction|museum|viewpoint|zoo|theme_park\"];way(around:${radius},${start.lat},${start.lon})[\"tourism\"~\"attraction|museum|viewpoint|zoo|theme_park\"];relation(around:${radius},${start.lat},${start.lon})[\"tourism\"~\"attraction|museum|viewpoint|zoo|theme_park\"];node(around:${radius},${start.lat},${start.lon})[\"railway\"=\"station\"];way(around:${radius},${start.lat},${start.lon})[\"railway\"=\"station\"];node(around:${radius},${start.lat},${start.lon})[\"aeroway\"=\"aerodrome\"];way(around:${radius},${start.lat},${start.lon})[\"aeroway\"=\"aerodrome\"];node(around:${radius},${start.lat},${start.lon})[\"place\"~\"city|town|village\"];);out center tags;`;
      const overpassResponse = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST', headers: {'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},
        body: 'data=' + encodeURIComponent(overpassQuery)
      });
      if (!overpassResponse.ok) throw new Error('スポット検索サービスに接続できませんでした。少し待って再試行してね。');
      const overpassData = await overpassResponse.json();
      const candidates = [...destinationSpots.map(p=>({...p, address:p.region}))];
      for (const element of overpassData.elements || []) {
        const tags = element.tags || {};
        const lat = Number(element.lat ?? element.center?.lat);
        const lon = Number(element.lon ?? element.center?.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const name = tags['name:ja'] || tags.name || tags['official_name'] || '';
        if (!name) continue;
        const kind = tags.tourism ? '観光スポット' : tags.railway === 'station' ? '駅' : tags.aeroway ? '空港' : '都市・地域';
        candidates.push({name,region:tags['addr:state'] || tags['addr:province'] || kind,lat,lon,address:tags['addr:full'] || tags['addr:city'] || kind});
      }
      const unique = new Map();
      for (const item of candidates) {
        if (kmBetween(start,item) > radius/1000*1.05) continue;
        const key = item.name + ':' + item.lat.toFixed(4) + ':' + item.lon.toFixed(4);
        if (!unique.has(key)) unique.set(key,item);
      }
      const nearby = [...unique.values()].sort((a,b)=>kmBetween(start,a)-kmBetween(start,b)).slice(0,30);
      if (!nearby.length) { setTimeSearchMessage('近くに検索できるスポットが見つからなかったよ。時間を長めにして試してね。'); return; }
      const costingOptions = {auto:{}};
      if (routeMode === 'general') { costingOptions.auto.use_highways=0.0; costingOptions.auto.use_tolls=0.0; }
      else if (routeMode === 'highway') { costingOptions.auto.use_highways=1.0; costingOptions.auto.use_tolls=1.0; }
      else if (routeMode === 'distance') { costingOptions.auto.use_distance=1.0; }
      const matrixRequest = {
        sources:[{lat:start.lat,lon:start.lon}],
        targets:nearby.map(item=>({lat:item.lat,lon:item.lon})),
        costing:'auto', costing_options:costingOptions, units:'kilometers'
      };
      const matrix = await fetchValhalla('matrix', matrixRequest);
      const rows = matrix.sources_to_targets?.[0] || [];
      const lower = (timeSearchMinutes-5)*60;
      const upper = (timeSearchMinutes+5)*60;
      const matches = rows.map((entry,index)=>({ ...nearby[index], travelSeconds:Number(entry.time), travelKm:Number(entry.distance) }))
        .filter(item=>Number.isFinite(item.travelSeconds) && item.travelSeconds>=lower && item.travelSeconds<=upper)
        .sort((a,b)=>Math.abs(a.travelSeconds-timeSearchMinutes*60)-Math.abs(b.travelSeconds-timeSearchMinutes*60));
      setTimeSearchResults(matches.slice(0,10));
      setTimeSearchMessage(matches.length ? `${timeSearchMinutes-5}〜${timeSearchMinutes+5}分で到着できるスポットが${matches.length}件見つかったよ。` : `${timeSearchMinutes-5}〜${timeSearchMinutes+5}分の範囲にスポットが見つからなかったよ。別の時間で試してね。`);
    } catch (e) {
      setTimeSearchMessage(e.message || '時間検索に失敗したよ。少し時間をおいて再試行してね。');
    } finally { timeSearchLockRef.current = false; setTimeSearchBusy(false); }
  }
  function chooseTimeSearchResult(item) {
    if (running) return;
    setCustomGoal({name:item.name,region:item.region || '時間検索',lat:item.lat,lon:item.lon,address:item.address || item.region || '時間検索で選択'});
    setTo(item.name);
    setAddressQuery('');
    setAddressResults([]);
    setAddressMessage('所要時間検索から目的地を設定したよ');
    setTimeSearchMessage(item.name + 'を目的地に設定したよ。ルートを作成してね。');
    setError('');
  }
  async function searchIC(which) {
    if (running) { setIcMessage('ドライブ中はIC検索できないよ。ドライブ終了後に検索してね。'); return; }
    const query = (which === 'entry' ? entryQuery : exitQuery).trim();
    if (!query) { setIcMessage('IC名や地名を入力してね（例：幕張）'); return; }
    setIcBusy(true);
    setIcMessage('ICを検索中…');
    if (which === 'entry') setEntryResults([]); else setExitResults([]);
    try {
      // 地名だけでも探せるように、入力語に「IC」「インターチェンジ」を付けた候補も検索する。
      const withoutSuffix = query.replace(/インターチェンジ|インター|ＩＣ|IC/gi, '').trim();
      const searchTerms = [...new Set([
        query,
        withoutSuffix && withoutSuffix !== query ? withoutSuffix : '',
        withoutSuffix ? withoutSuffix + 'IC' : '',
        withoutSuffix ? withoutSuffix + ' インターチェンジ' : ''
      ].filter(Boolean))];
      let results = [];

      // Photonで高速道路ICとして登録された地点だけを検索する。
      for (const searchTerm of searchTerms) {
        const photonParams = new URLSearchParams({
          q: searchTerm,
          lang: 'ja',
          limit: '8',
          lat: '36.2',
          lon: '138.2',
          osm_tag: 'highway:motorway_junction'
        });
        try {
          const photonResponse = await fetch('https://photon.komoot.io/api/?' + photonParams.toString());
          if (photonResponse.ok) {
            const photonData = await photonResponse.json();
            results = (photonData.features || []).filter(feature => {
              const props = feature.properties || {};
              return props.osm_key === 'highway' && props.osm_value === 'motorway_junction';
            }).map((feature, index) => {
              const props = feature.properties || {};
              const coords = feature.geometry?.coordinates || [];
              const address = [props.city, props.state, props.country].filter(Boolean).join('・');
              return {
                id: String(props.osm_id || props.osm_type || index) + '-' + index,
                name: props.name || searchTerm,
                address: address || '高速道路IC',
                lat: Number(coords[1]),
                lon: Number(coords[0])
              };
            }).filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lon));
          }
        } catch (photonError) {
          // Nominatim fallback below.
        }
        if (results.length) break;
      }

      // Photonで見つからない場合も、同じ検索語をNominatimで調べる。ICタグがある地点だけ採用。
      if (!results.length) {
        for (const searchTerm of searchTerms) {
          const cacheKey = 'sd_ic_v3_' + searchTerm.toLowerCase();
          let found = null;
          try { found = JSON.parse(safeRead(cacheKey, 'null')); } catch {}
          if (!Array.isArray(found)) {
            found = await fetchGeocode(searchTerm, 8, true);
            try { localStorage.setItem(cacheKey, JSON.stringify(found)); } catch {}
          }
          results = found.filter(item =>
            (item.category || item.class) === 'highway' &&
            item.type === 'motorway_junction'
          ).map(item => ({
            id: String(item.place_id),
            name: item.name || item.display_name.split(',')[0],
            address: item.display_name,
            lat: Number(item.lat),
            lon: Number(item.lon)
          })).filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lon));
          if (results.length) break;
        }
      }

      const seen = new Set();
      results = results.filter(item => {
        const key = item.lat.toFixed(5) + ',' + item.lon.toFixed(5);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, 8);
      if (which === 'entry') setEntryResults(results); else setExitResults(results);
      setIcMessage(results.length ? '高速道路のICだけ表示しているよ。候補から選んでね' : '高速道路のICが見つからなかったよ。地名だけでも検索できるので、別の地名で試してね。');
    } catch (e) {
      setIcMessage('ICを検索できなかったよ。通信状況を確認して、少し時間をおいて試してね。');
    } finally {
      setIcBusy(false);
    }
  }
  function chooseIC(which, item) {
    if (running) return;
    const selected = {name:item.name, address:item.address, lat:item.lat, lon:item.lon};
    if (which === 'entry') { setEntryIC(selected); setEntryQuery(item.name); setEntryResults([]); }
    else { setExitIC(selected); setExitQuery(item.name); setExitResults([]); }
    setIcMessage('ICを設定したよ');
  }
  function stopNationalJourney() {
    runStartedAtRef.current = null;
    setRunning(false);
    setNationalJourney({active:false,index:0,drivingSeconds:0,status:'inactive'});
    setRouteInfoMessage('全国ルートを停止したよ。通常のドライブに戻れるよ。');
  }
  function startNationalJourney() {
    if (!municipalityRoutePlan?.stops?.length || busy) return;
    const tokyo = {name:'東京駅',region:'東京都',lat:35.6812,lon:139.7671,address:'東京都千代田区丸の内1丁目'};
    const first = municipalityRoutePlan.stops[0];
    runStartedAtRef.current = null;
    setRunning(false);
    setCurrentLocation(tokyo);
    setFrom('東京駅');
    setTo(first.prefecture+' '+first.municipality);
    setCustomGoal({name:first.prefecture+' '+first.municipality,region:first.prefecture,lat:first.lat,lon:first.lon,address:first.prefecture+' '+first.municipality});
    setRoute([]);
    setRouteKm(0);
    setRoadProfile(null);
    setRouteTransport('road');
    setElapsed(0);
    setMotionElapsed(0);
    setRouteElapsedOffset(0);
    setDistanceBeforeReroute(0);
    setNationalJourney({active:true,index:0,drivingSeconds:0,status:'preparing'});
    setMapView('follow');
    setError('');
    setRouteInfoMessage('東京駅から全国ルートを準備中…');
  }
  function completeNationalJourneyLeg() {
    if (!nationalJourney.active || !municipalityRoutePlan?.stops?.length) return false;
    // 市区町村への到着は旅の終了ではなく、次の区間への乗り継ぎ。
    // 走行状態を維持したまま次区間のルートを準備する。
    runStartedAtRef.current = Date.now();
    const stops = municipalityRoutePlan.stops;
    const index = Math.max(0,Number(nationalJourney.index)||0);
    const arrived = index < stops.length ? stops[index] : null;
    const tokyo = {name:'東京駅',region:'東京都',lat:35.6812,lon:139.7671,address:'東京都千代田区丸の内1丁目'};
    const arrivedLocation = arrived
      ? {name:arrived.prefecture+' '+arrived.municipality,region:arrived.prefecture,lat:arrived.lat,lon:arrived.lon,address:arrived.prefecture+' '+arrived.municipality}
      : tokyo;
    let nextIndex;
    if (index < stops.length-1) nextIndex = index+1;
    else if (index === stops.length-1) nextIndex = stops.length;
    else nextIndex = 0;
    const next = nextIndex < stops.length ? stops[nextIndex] : tokyo;
    setCurrentLocation(arrivedLocation);
    setFrom(arrivedLocation.name);
    setTo(next.name || (next.prefecture+' '+next.municipality));
    setCustomGoal(nextIndex < stops.length
      ? {name:next.prefecture+' '+next.municipality,region:next.prefecture,lat:next.lat,lon:next.lon,address:next.prefecture+' '+next.municipality}
      : tokyo);
    setRoute([]);
    setRouteKm(0);
    setRoadProfile(null);
    setRouteTransport('road');
    setElapsed(0);
    setMotionElapsed(0);
    setRouteElapsedOffset(0);
    setDistanceBeforeReroute(0);
    setNationalJourney(previous=>({...previous,index:nextIndex,drivingSeconds:nextIndex===0?0:previous.drivingSeconds,status:'preparing'}));
    setRouteInfoMessage(nextIndex===0
      ? '東京駅に一周して戻ったよ。次の周回を準備中…'
      : nextIndex===stops.length
        ? '全国の市区町村を巡ったよ！東京駅への帰路を準備中…'
        : '次の市区町村へ進むよ。ルートを準備中…');
    return true;
  }

  async function makeRoute() {
    const seamlessNationalContinuation = nationalJourney.active && nationalJourney.status === 'preparing' && running;
    if (running && !seamlessNationalContinuation) { setRouteInfoMessage('ドライブ中はルート検索できないよ。到着または休憩してから新しいルートを設定してね。'); return; }
    if (routeSearchLockRef.current) return;
    const wasRunning = running;
    const elapsedAtSearch = wasRunning && runStartedAtRef.current !== null
      ? Math.max(elapsed, (Date.now() - runStartedAtRef.current) / 1000)
      : elapsed;
    const positionAtSearch = seamlessNationalContinuation && currentLocation
      ? [currentLocation.lat, currentLocation.lon]
      : wasRunning ? currentPointRef.current : [start.lat, start.lon];
    const routeStart = seamlessNationalContinuation && currentLocation
      ? { ...currentLocation, name: '現在地' }
      : wasRunning
        ? { ...start, name: '現在地', lat: positionAtSearch[0], lon: positionAtSearch[1] }
        : start;
    const distanceAtSearch = seamlessNationalContinuation ? 0 : wasRunning ? distanceBeforeReroute + earnedKm : 0;
    if(Math.abs(routeStart.lat-goal.lat)<0.00001 && Math.abs(routeStart.lon-goal.lon)<0.00001){setError('出発地と目的地を別々に選んでね');return;}
    routeSearchLockRef.current = true;
    if (!wasRunning) { setElapsed(0); setMotionElapsed(0); setRouteElapsedOffset(0); setDistanceBeforeReroute(0); }
    setBusy(true);setError('');setRouteInfoMessage(wasRunning ? 'ドライブを続けながら、現在地から新しいルートを検索中…' : 'Valhallaで道路条件に合うルートを検索中…');
    try {
      const costingOptions={auto:{}};
      if(routeMode==='general') {
        costingOptions.auto.use_highways=0.0;
        costingOptions.auto.use_tolls=0.0;
      } else if(routeMode==='highway') {
        costingOptions.auto.use_highways=1.0;
        costingOptions.auto.use_tolls=1.0;
      } else if(routeMode==='distance') {
        costingOptions.auto.use_distance=1.0;
      }
      if (icMode === 'manual' && (!entryIC || !exitIC)) {
        throw new Error('手動指定では乗るICと降りるICの両方を選んでね');
      }

      const requestLeg = async (a, b, options) => {
        const request = {
          locations: [
            {lat:a.lat,lon:a.lon,type:'break',radius:5000},
            {lat:b.lat,lon:b.lon,type:'break',radius:5000}
          ],
          costing:'auto',
          costing_options:{auto:options},
          units:'kilometers',
          directions_options:{units:'kilometers',language:'ja-JP'}
        };
        const result=await fetchValhalla('route', request);
        if(result.error||!result.trip?.legs?.length) throw new Error(result.error||'区間の道路ルートが見つかりませんでした');
        return result;
      };

      let legs=[];
      let coords=[];
      let distanceKm=0;
      if (icMode === 'manual') {
        // 手動IC指定では、ICまで・IC間・ICから先を別々に検索する。
        // 前後は高速道路を避け、IC間だけ高速道路を優先する。
        const [approach, highway, departure] = await Promise.all([
          requestLeg(routeStart, entryIC, {use_highways:0.0,use_tolls:0.0}),
          requestLeg(entryIC, exitIC, {use_highways:1.0,use_tolls:1.0}),
          requestLeg(exitIC, goal, {use_highways:0.0,use_tolls:0.0})
        ]);
        const parts=[approach,highway,departure];
        for (const part of parts) {
          const partLegs=part.trip.legs;
          legs.push(...partLegs);
          const partPoints=partLegs.flatMap((leg,index) => {
            const points=decodeValhallaShape(leg.shape,6);
            return index ? points.slice(1) : points;
          });
          coords.push(...(coords.length ? partPoints.slice(1) : partPoints));
          distanceKm+=Number(part.trip.summary?.length ?? partLegs.reduce((sum,leg)=>sum+Number(leg.summary?.length||0),0));
        }
      } else {
        const locations=[{lat:routeStart.lat,lon:routeStart.lon,type:'break',radius:5000},{lat:goal.lat,lon:goal.lon,type:'break',radius:5000}];
        const request={
          locations,
          costing:'auto',
          costing_options:costingOptions,
          units:'kilometers',
          directions_options:{units:'kilometers',language:'ja-JP'}
        };
        const data=await fetchValhalla('route', request);
        if(data.error||!data.trip?.legs?.length) throw new Error(data.error||'この条件でルートが見つかりませんでした');
        legs=data.trip.legs;
        coords=legs.flatMap((leg,index) => {
          const points=decodeValhallaShape(leg.shape,6);
          return index ? points.slice(1) : points;
        });
        distanceKm=Number(data.trip.summary?.length ?? legs.reduce((sum,leg)=>sum+Number(leg.summary?.length||0),0));
      }
      if(coords.length<2) throw new Error('ルートの地図データを読み込めませんでした');
      if(!distanceKm) throw new Error('ルートの距離を取得できませんでした');
      const profiles=legs.map(leg=>buildValhallaRoadProfile(leg,Number(leg.summary?.length||0)));
      const combined={totals:{highway:0,main:0,local:0},segments:[],seconds:0};
      for(const part of profiles) {
        for(const key of Object.keys(combined.totals)) combined.totals[key]+=part.totals[key];
        combined.segments.push(...part.segments);
        combined.seconds+=part.seconds;
      }
      const profile=combined;
      setRoute(coords);
      setRouteKm(distanceKm);
      setRoadProfile(profile);
      setRouteTransport('road');
      if (nationalJourney.active) setNationalJourney(previous=>({...previous,status:wasRunning ? 'running' : 'ready'}));
      setRouteElapsedOffset(wasRunning ? elapsedAtSearch : 0);
      setDistanceBeforeReroute(distanceAtSearch);
      if (wasRunning) setRouteInfoMessage('ドライブを継続中！現在地から新しいルートに切り替えたよ。');
      if(icMode==='manual') {
        setRouteInfoMessage('出発地から' + entryIC.name + 'までは一般道優先、IC間は高速道路優先、' + exitIC.name + 'から目的地までも一般道優先で検索したよ。');
      } else if(routeMode==='general') {
        const highwayRatio=profile.totals.highway/distanceKm;
        setRouteInfoMessage(highwayRatio<0.03
          ? '高速道路をできるだけ避けた一般道中心のルートだよ。'
          : '高速道路の利用を最小限にする条件で検索したよ。道路網の都合で一部高速道路を含む場合があるよ。');
      } else if(routeMode==='highway') {
        setRouteInfoMessage(icMode === 'manual'
          ? '出発地から' + entryIC.name + 'までは一般道、IC間は高速道路、' + exitIC.name + 'から目的地までも一般道で検索したよ。'
          : '乗るIC・降りるICを自動で選ぶ条件で高速道路を含むルートを検索したよ。');
      } else if(routeMode==='distance') {
        setRouteInfoMessage('距離を重視する条件でルートを検索したよ。');
      } else {
        setRouteInfoMessage('標準の推奨条件でルートを検索したよ。');
      }
      if (wasRunning) setRouteInfoMessage('ドライブを継続中！現在地から新しいルートに切り替えたよ。');
    } catch(e) {
      const message = e.message || '道路ルートを取得できませんでした。通信を確認して、もう一度試してね。';
      const fallbackDistanceKm = kmBetween({lat:routeStart.lat,lon:routeStart.lon},{lat:goal.lat,lon:goal.lon});
      // 道路検索に失敗しただけでは、陸上区間を直線で結ばない。
      // 航路は島しょ部などの対象区間を明示的に判定できるようになるまで、
      // 誤った直線移動を避けて安全に停止する。
      setError(message);
      if (nationalJourney.active) {
        runStartedAtRef.current = null;
        setRunning(false);
        setNationalJourney(previous=>({...previous,status:'paused'}));
        setRouteInfoMessage('⚠️ 道路ルートを取得できなかったため停止したよ。直線で道路の代わりに進むことはしないよ。位置を道路に合わせて再検索する必要があるよ。');
      } else {
        setRouteInfoMessage('道路ルートを取得できなかったよ。出発地・目的地を確認してね。');
      }
    } finally { routeSearchLockRef.current = false; setBusy(false); }
  }
  function cancelRouteDisplay() {
    if (running || busy) return;
    setRoute([]);
    setRouteKm(0);
    setRoadProfile(null);
    setRouteInfoMessage('');
    setError('');
    setElapsed(0);
    setMotionElapsed(0);
    setRouteElapsedOffset(0);
    setDistanceBeforeReroute(0);
    setMapView('follow');
  }
  function beginTripEnd(reason) {
    if (!running || pendingTrip) return;
    runStartedAtRef.current = null;
    setRunning(false);
    setPendingTrip({
      reason, from: start.name, to: goal.name,
      km: Math.min(distanceBeforeReroute + earnedKm, distanceBeforeReroute + routeKm),
      durationSeconds: Math.max(0, Math.floor(elapsed)),
      endedAt: new Date().toISOString()
    });
    setRecordSubject('');
    setRecordLocation('');
    setRecordNote('');
    setRecordMessage('');
  }
  function completePendingTrip() {
    if (!pendingTrip) return;
    const trip = pendingTrip;
    const tripId=String(trip.endedAt||'');
    if(tripId&&!processedTripIdsRef.current.has(tripId)){
      processedTripIdsRef.current.add(tripId);
      let ledger=[];
      try { const stored=JSON.parse(safeRead('sd_gacha_processed_trips','[]')); ledger=Array.isArray(stored)?stored:[]; } catch {}
      if(!ledger.includes(tripId)){
        // 走行ポイントは走行中にリアルタイムで付与するため、終了時の二重付与はしない。
        try { localStorage.setItem('sd_gacha_processed_trips',JSON.stringify([...ledger,tripId].slice(-300))); } catch { /* in-memory guard still prevents a second award this session */ }
      }
    }
    const tripEndedAt = new Date(trip.endedAt || Date.now());
    const tripTokyoDate = tripEndedAt.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
    const tripDailyKey = 'sd_daily_study_seconds_' + tripTokyoDate;
    try {
      const savedDailySeconds = Math.max(0, Number(localStorage.getItem(tripDailyKey)) || 0);
      const recordedDailySeconds = tripTokyoDate === tokyoToday ? todayRecordedSeconds : 0;
      const nextDailySeconds = Math.max(savedDailySeconds, recordedDailySeconds) + Math.max(0, Number(trip.durationSeconds) || 0);
      localStorage.setItem(tripDailyKey, String(nextDailySeconds));
    } catch {}
    setHistory(h=>[{from:trip.from,to:trip.to+(trip.reason==='リタイア'?'（リタイア）':''),km:trip.km,minutes:Math.floor(trip.durationSeconds/60),date:new Date(trip.endedAt).toLocaleDateString('ja-JP')},...h].slice(0,30));
    setTotalDistanceKm(current=>{const next=current+Math.max(0,Number(trip.km)||0);try{localStorage.setItem('sd_total_distance_km',String(next));}catch{}return next;});
    if (trip.reason === '到着') {
      setCurrentLocation({ name: goal.name, region: goal.region || '住所から指定', lat: goal.lat, lon: goal.lon, address: goal.address || '' });
      setAddressMessage('到着地点を次の出発地に設定したよ！次の目的地を選んでね。');
    } else {
      setCurrentLocation({name:start.name,region:start.region || '住所から指定',lat:start.lat,lon:start.lon,address:start.address || ''});
      setAddressMessage('リタイアしたので、出発地点の「' + start.name + '」に戻ったよ。次の目的地を選んでね。');
    }
    setElapsed(0);setMotionElapsed(0);setRouteElapsedOffset(0);setDistanceBeforeReroute(0);setRoute([]);setRouteKm(0);setRoadProfile(null);
    setCustomGoal(null);
    setPendingTrip(null);
  }
  async function saveStudyRecord() {
    if (!pendingTrip || recordSaving) return;
    setRecordSaving(true); setRecordMessage('');
    try {
      const response = await fetch('https://study-drive-presence-api.onrender.com/api/study-records', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          ownerId:sessionId, nickname:(nickname.trim() || ('ゲスト-' + sessionId.slice(0,4))), durationSeconds:pendingTrip.durationSeconds,
          subject:recordSubject, location:recordLocation, note:recordNote,
          fromName:pendingTrip.from, toName:pendingTrip.to,
          distanceKm:pendingTrip.km
        })
      });
      if (!response.ok) throw new Error('保存できませんでした');
      const data = await response.json();
      setRecordColors(previous=>{ const next={...previous,[data.record.id]:recordColor}; try { localStorage.setItem('sd_record_colors',JSON.stringify(next)); } catch {} return next; });
      setStudyRecords(records=>[{...data.record,color:recordColor},...records].slice(0,500));
      completePendingTrip();
    } catch {
      setRecordMessage('保存に失敗したよ。通信を確認して、もう一度試してね。');
    } finally { setRecordSaving(false); }
  }

  async function saveManualStudyReport() {
    if (studyReportSaving) return;
    const durationSeconds = (Math.max(0, Number(studyReportHours) || 0) * 3600) + (Math.max(0, Number(studyReportMinutes) || 0) * 60);
    if (!durationSeconds || durationSeconds > 604800) {
      setStudyReportMessage('勉強時間を1分以上、7日以内で入力してね。');
      return;
    }
    if (!studyReportDate) {
      setStudyReportMessage('勉強した日付を入力してね。');
      return;
    }
    setStudyReportSaving(true);
    setStudyReportMessage('');
    try {
      const endedAt = new Date(studyReportDate + 'T12:00:00+09:00').toISOString();
      const response = await fetch('https://study-drive-presence-api.onrender.com/api/study-records', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          ownerId:sessionId, nickname:(nickname.trim() || ('ゲスト-' + sessionId.slice(0,4))),
          durationSeconds, subject:recordSubject, location:recordLocation, note:recordNote,
          fromName:'手動報告', toName:'勉強分析', distanceKm:0, endedAt
        })
      });
      if (!response.ok) throw new Error('保存できませんでした');
      const data = await response.json();
      setRecordColors(previous=>{ const next={...previous,[data.record.id]:recordColor}; try { localStorage.setItem('sd_record_colors',JSON.stringify(next)); } catch {} return next; });
      setStudyRecords(records=>[{...data.record,color:recordColor},...records].slice(0,500));
      setStudyReportOpen(false);
      setStudyReportHours('0'); setStudyReportMinutes('30');
      setRecordLocation(''); setRecordNote('');
    } catch {
      setStudyReportMessage('保存に失敗したよ。通信を確認して、もう一度試してね。');
    } finally { setStudyReportSaving(false); }
  }

  function runGacha(count) {
    const cost=count*100;
    if(gachaData.studyPoints<cost){setGachaNotice('勉強ポイントが足りないよ');return;}
    const draws=Array.from({length:count},()=>weightedRandomItem());
    if(count===10&&!draws.some(item=>['SR','SSR','UR'].includes(item.rarity))) draws[9]=weightedRandomItem('SR');
    const owned=new Set(gachaData.ownedItems);
    let duplicatePoints=0;
    const results=draws.map(item=>{
      const duplicate=owned.has(item.id);
      if(duplicate) duplicatePoints+=RARITY_META[item.rarity].duplicate;
      else owned.add(item.id);
      return {...item,duplicate};
    });
    setGachaData(previous=>({...previous,studyPoints:previous.studyPoints-cost,exchangePoints:previous.exchangePoints+duplicatePoints,ownedItems:Array.from(owned)}));
    setGachaResults(results);
    setGachaNotice(duplicatePoints>0?'重複アイテムから '+duplicatePoints+' 交換ポイントを獲得！':'新しいアイテムを獲得したよ！');
    setGachaTab('draw');
  }
  function buyShopItem(item) {
    const price=RARITY_META[item.rarity].cost;
    if(gachaData.ownedItems.includes(item.id)||gachaData.exchangePoints<price)return;
    setGachaData(previous=>({...previous,exchangePoints:previous.exchangePoints-price,ownedItems:[...previous.ownedItems,item.id]}));
    setGachaNotice(item.name+'を交換したよ！');
  }
  function equipGachaItem(item) {
    setGachaData(previous=>({...previous,equippedItems:{...previous.equippedItems,[item.type]:item.id}}));
    setGachaNotice(item.name+'を装備したよ！');
  }

  function pauseTrip() {
    if (!running) return;
    runStartedAtRef.current = null;
    setRunning(false);
    if (nationalJourney.active) {
      // 休憩ボタンを押したら、次の走行に向けて3時間タイマーをゼロに戻す。
      setNationalJourney(previous=>({...previous,drivingSeconds:0,status:'paused'}));
    }
    setRouteInfoMessage('☕ 休憩中だよ。3時間タイマーはリセット済み。再開すると0分から数え直すよ。');
  }
  function restartJourney() {
    if (!window.confirm('旅のスタート地点を設定し直す？現在の出発地点はリセットされるよ。')) return;
    runStartedAtRef.current = null;
    setRunning(false); setElapsed(0); setMotionElapsed(0); setRouteElapsedOffset(0); setDistanceBeforeReroute(0); setRoute([]); setRouteKm(0);
    setCurrentLocation(null); setFrom('千葉'); setRoadProfile(null);
  }
  const remaining=Math.max(0,routeKm-earnedKm);
  const eta=Math.max(0,routeSeconds-routeProgressElapsed);
  const weeklyMode = recordsPeriod === 'weekly';
  const monthlyMode = recordsPeriod === 'monthly';
  const periodDays = weeklyMode ? 56 : Number(recordsPeriod);
  const chartDays = Array.from({length:weeklyMode ? 8 : monthlyMode ? 12 : periodDays}, (_,i) => {
    const d = new Date(); d.setHours(0,0,0,0);
    let next, matching, key, label;
    if (monthlyMode) {
      d.setDate(1);
      d.setMonth(d.getMonth()-(11-i));
      next = new Date(d); next.setMonth(next.getMonth()+1);
      key = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
      label = (d.getMonth()+1)+'月';
      matching = studyRecords.filter(r => { const t=new Date(r.endedAt); return t>=d && t<next; });
    } else if (weeklyMode) {
      const mondayOffset = (d.getDay()+6)%7;
      d.setDate(d.getDate()-mondayOffset-(7*(7-i)));
      next = new Date(d); next.setDate(next.getDate()+7);
      key = d.toLocaleDateString('sv-SE');
      label = (d.getMonth()+1)+'/'+d.getDate();
      matching = studyRecords.filter(r => { const t = new Date(r.endedAt); return t >= d && t < next; });
    } else {
      d.setDate(d.getDate()-(periodDays-1-i));
      key = d.toLocaleDateString('sv-SE');
      label = periodDays===7 ? ['日','月','火','水','木','金','土'][d.getDay()] : String(d.getDate());
      matching = studyRecords.filter(r => new Date(r.endedAt).toLocaleDateString('sv-SE') === key);
    }
    const colorSeconds = RECORD_COLORS.map(color=>matching.filter(r=>(r.color||recordColors[r.id]||RECORD_COLORS[0].value)===color.value).reduce((sum,r)=>sum+Number(r.durationSeconds||0),0));
    const seconds = colorSeconds.reduce((sum,value)=>sum+value,0);
    return { key, label, seconds, colorSeconds };
  });
  const selectedChartDay = chartDays.find(day=>day.key===selectedChartKey) || chartDays[chartDays.length-1];
  const chartMax = Math.max(1,...chartDays.map(d=>d.seconds));
  const totalStudySeconds = studyRecords.reduce((sum,r)=>sum+Number(r.durationSeconds||0),0);
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-icon motion-brand-icon"><svg viewBox="0 0 64 64" role="img" aria-label="MOTION logo"><defs><linearGradient id="motionMarkGradient" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#8b5cf6"/><stop offset=".48" stopColor="#168bff"/><stop offset="1" stopColor="#52e5ff"/></linearGradient></defs><ellipse cx="31" cy="32" rx="27" ry="15" fill="none" stroke="url(#motionMarkGradient)" strokeWidth="3.2" transform="rotate(-25 31 32)"/><path d="M13 43 22 18h7l7 15 8-15h7l-9 28h-7l-6-14-5 14z" fill="url(#motionMarkGradient)"/><path d="M47 7c-5 0-9 4-9 9 0 7 9 17 9 17s9-10 9-17c0-5-4-9-9-9zm0 12a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" fill="#67e8f9" stroke="#0c2440" strokeWidth="1"/></svg></div><div><strong>MOTION</strong><small>MOVE. FOCUS. CONNECT.</small></div></div><div className="page-nav"><button type="button" onClick={()=>setPage(page==='analytics'?'home':'analytics')}>{page==='analytics'?'← メイン画面へ':'📊 勉強分析'}</button><button type="button" onClick={()=>setPage(page==='leaderboard'?'home':'leaderboard')}>{page==='leaderboard'?'← メイン画面へ':'🏆 ランキング'}</button><button type="button" onClick={()=>setPage(page==='garage'?'home':'garage')}>{page==='garage'?'← メイン画面へ':'🚘 マイガレージ'}</button><button type="button" onClick={()=>{setPage(page==='gacha'?'home':'gacha');setGachaTab('draw');}}>🎁 ガチャ {gachaData.studyPoints}pt</button><button type="button" onClick={()=>setPage(page==='help'?'home':'help')}>{page==='help'?'← メイン画面へ':'❔ 使い方'}</button><button type="button" onClick={()=>setPage(page==='sources'?'home':'sources')}>{page==='sources'?'← メイン画面へ':'📚 出典・利用サービス'}</button></div><div className="top-pill journey-pill"><span className="live-dot"></span> YOUR STUDY JOURNEY</div><div className="top-status-group"><div className="top-pill">👥 参加中 <b>{onlinePresenceUsers.length}</b>人</div><div className="top-pill">🚙 ドライブ中 <b>{onlinePresenceUsers.filter(u=>u.running).length}</b>人</div><div className="top-pill">⏱️ みんなの本日勉強 <b>{Math.floor(groupStudySeconds/3600)}時間{Math.floor((groupStudySeconds%3600)/60)}分</b></div></div></header>
    <div className="global-radio-overlay"><SharedRadio sessionId={sessionId}/></div>
    {page === 'home' && <main className="layout">
      <section className="main-column">
        <div className="countdown-stack"><FlipCountdown title="私立入試まで" target={new Date(2027,0,17,0,0,0).getTime()}/><FlipCountdown title="公立入試まで" target={new Date(2027,1,17,0,0,0).getTime()}/></div>
        <div className="welcome"><div><p className="eyebrow">YOUR NEXT DESTINATION</p><h1>今日の勉強を、<em>旅</em>にしよう。</h1><p className="subcopy">出発したら、目的地に着くまで日本の道を走ろう。</p></div><div className="road-art">🛣️</div></div>
        <div className="total-distance-banner"><div className="total-distance-banner-label"><span>🏆</span><span>累計走行距離</span></div><strong>{totalDistanceKm.toFixed(1)}<small> km</small></strong><span className="total-distance-banner-note">これまでに走った距離</span></div>
        <section className="panel national-route-status-panel" aria-live="polite" style={{marginBottom:16,padding:16,borderRadius:14,background:'#102235',border:'1px solid #29465f'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
            <div>
              <p className="eyebrow" style={{margin:'0 0 5px'}}>NATIONAL ROUTE V2</p>
              <h2 style={{margin:0,fontSize:18}}>全国1,724市区町村ルート</h2>
            </div>
            <span style={{fontSize:12,fontWeight:700,color:nationalRouteManifestStatus==='ready'?'#86efac':nationalRouteManifestStatus==='blocked'?'#fca5a5':'#fcd34d'}}>
              {nationalRouteManifestStatus==='ready'?'● 検証完了':nationalRouteManifestStatus==='blocked'?'● 走行準備中':'● 読み込み中'}
            </span>
          </div>
          <p style={{margin:'10px 0 0',fontSize:13,lineHeight:1.6,color:'#c5d4e2'}}>
            {nationalRouteManifestStatus==='ready'
              ? '東京駅からの全国ルートを読み込みました。市区町村 '+(nationalRouteManifestSummary?.municipalityCount??0).toLocaleString('ja-JP')+' 件を検証済みです。'
              : nationalRouteManifestStatus==='blocked'
                ? (nationalRouteManifestMessage||'道路・フェリー区間の検証が完了するまで走行できません。')
                : '全国ルートのデータと道路・フェリー区間を確認しています。'}
          </p>
          {nationalRoadPreviewStatus==='ready' && nationalRoadPreview && <div style={{marginTop:12,padding:12,borderRadius:10,background:'#172f43',border:'1px solid #a16207'}}>
            <strong style={{display:'block',fontSize:13,color:'#fbbf24'}}>道路ルート・プレビュー表示</strong>
            <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:7,fontSize:12,color:'#e2edf7'}}>
              <span>訪問対象 {nationalRoadPreview.municipalityCount.toLocaleString('ja-JP')} 自治体</span>
              <span>道路区間 {nationalRoadPreview.roadLegCount.toLocaleString('ja-JP')}</span>
              <span>道路の連続区間 {nationalRoadPreview.roadSegmentCount}</span>
              <span>未解決の接続 {nationalRoadPreview.unresolvedTransferCount}</span>
            </div>
            <p style={{margin:'7px 0 0',fontSize:11,lineHeight:1.55,color:'#c5d4e2'}}>地図の黄色い線は取得済みの実道路形状です。未解決の接続は線で結んでいません。フェリー確認と東京駅への帰着ルートが完了するまで、走行開始はできません。</p>
          </div>}
          {nationalRoadPreviewStatus==='loading' && <p style={{margin:'8px 0 0',fontSize:11,color:'#93a9bd'}}>道路ルートのプレビューを読み込み中…</p>}
          {nationalRouteManifestStatus==='ready' && nationalRouteUiModelV2 && <div style={{display:'flex',gap:16,flexWrap:'wrap',marginTop:12,fontSize:12,color:'#d9e8f5'}}>
            <span>訪問済み {nationalRouteUiModelV2.completedMunicipalityCount.toLocaleString('ja-JP')} / {nationalRouteUiModelV2.municipalityCount.toLocaleString('ja-JP')}</span>
            <span>走行距離 {nationalRouteUiModelV2.totalDistanceKm.toFixed(1)} km</span>
            <span>獲得ポイント {nationalRouteUiModelV2.points.toLocaleString('ja-JP')}</span>
            <span>移動モード {nationalRouteUiModelV2.transportLabel}</span>
          </div>}
          {nationalRouteManifestStatus!=='ready' && <p style={{margin:'8px 0 0',fontSize:11,color:'#93a9bd'}}>安全のため、全国ルートの全区間が検証済みになるまで走行開始は無効です。</p>}
          <small style={{display:'block',marginTop:10,fontSize:10,color:'#93a9bd'}}>道路ルート出典：<a href="https://openrouteservice.org/" target="_blank" rel="noopener noreferrer" style={{color:'inherit'}}>© openrouteservice.org by HeiGIT</a> | Map data <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" style={{color:'inherit'}}>© OpenStreetMap contributors</a> | <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" style={{color:'inherit'}}>CC BY 4.0</a></small>
          {nationalRouteManifestStatus==='ready' && nationalRouteSessionV2 && <div style={{display:'grid',gap:10,marginTop:14}}>
            <div style={{display:'flex',gap:14,flexWrap:'wrap',fontSize:12,color:'#d9e8f5'}}>
              <span>走行状態：{nationalRouteSessionV2.status==='running'?'走行中':nationalRouteSessionV2.status==='paused'?(nationalRouteSessionV2.drivingSeconds===0&&nationalRouteSessionV2.routePlayback.totalDistanceMeters===0?'出発待ち':'一時停止'):nationalRouteSessionV2.status==='rest_required'?'休憩が必要': '完走'}</span>
              <span>連続走行：{Math.floor(nationalRouteSessionV2.drivingSeconds/60)} / {Math.floor(nationalRouteSessionV2.driveLimitSeconds/60)} 分</span>
              <span>休憩回数：{nationalRouteSessionV2.restCount} 回</span>
            </div>
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {nationalRouteSessionV2.status==='paused' && <button type="button" className="start-btn" disabled={!nationalRouteV2TimingReady} onClick={()=>setNationalRouteSessionV2(current=>resumeDriveSessionV2(current))}>▶ {nationalRouteSessionV2.drivingSeconds===0&&nationalRouteSessionV2.routePlayback.totalDistanceMeters===0?'全国ルートを開始':'全国ルートを再開'}</button>}
              {nationalRouteSessionV2.status==='running' && <button type="button" className="pause-btn" onClick={()=>setNationalRouteSessionV2(current=>pauseDriveSessionV2(current))}>⏸ 一時停止</button>}
              {nationalRouteSessionV2.status==='rest_required' && <button type="button" className="start-btn" onClick={()=>setNationalRouteSessionV2(current=>restDriveSessionV2(current))}>☕ 休憩してタイマーをリセット</button>}
              {nationalRouteSessionV2.status==='paused' && (nationalRouteSessionV2.drivingSeconds>0||nationalRouteSessionV2.routePlayback.totalDistanceMeters>0) && <button type="button" className="pause-btn" onClick={()=>setNationalRouteSessionV2(current=>restDriveSessionV2(current))}>☕ 休憩（180分タイマーをリセット）</button>}
              {nationalRouteSessionV2.status==='completed' && <span style={{fontSize:13,color:'#86efac',fontWeight:700}}>全国ルート完走！</span>}
            </div>
            {!nationalRouteV2TimingReady && <small style={{fontSize:11,color:'#fbbf24'}}>一部区間の所要時間データが不足しているため、全国走行はまだ開始できません。</small>}
            <small style={{fontSize:11,color:'#93a9bd'}}>道路は取得したルート所要時間、船舶は公式時刻表の所要時間で進みます。ページ再読み込み後は安全のため一時停止状態になります。</small>
          </div>}
        </section>
        <div className="map-card">
          <div className="map-heading"><div><span className="eyebrow">JAPAN ROAD MAP</span><h2>日本ドライブマップ</h2></div><span className="map-live">● MAP LIVE</span></div>
          <div className="map-wrap">
            <MapContainer center={[36.2,138.2]} zoom={5} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
              <MapResize />
              <MapFootprintScale />
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                detectRetina={true}
                maxNativeZoom={19}
                maxZoom={20}
                eventHandlers={{
                  tileerror: () => setTileError(true)
                }}
              />
              {nationalRoadPreviewCoordinates.map(segment=><Polyline key={segment.id} positions={segment.positions} pathOptions={{color:'#f59e0b',weight:2.5,opacity:.62}}/>)}
              {nationalRouteUiModelV2 && <><Polyline positions={nationalRouteUiModelV2.routeCoordinates} pathOptions={{color:'#6f91ad',weight:4,opacity:.65}}/><Polyline positions={nationalRouteUiModelV2.currentLegCoordinates} pathOptions={{color:nationalRouteUiModelV2.transportMode==='ship'?'#3b82f6':'#42c7e8',weight:6,opacity:.95,dashArray:nationalRouteUiModelV2.transportMode==='ship'?'8 10':undefined}}/><StableCarMarker position={nationalRouteUiModelV2.position} color={carColor} heading={carHeading} aura={equippedAura} carSpec={equippedCar} trail={false} zIndexOffset={1400}><Popup>全国ルートV2・{nationalRouteUiModelV2.transportLabel}モード<br/>訪問済み {nationalRouteUiModelV2.completedMunicipalityCount.toLocaleString('ja-JP')} / {nationalRouteUiModelV2.municipalityCount.toLocaleString('ja-JP')}</Popup></StableCarMarker></>}
              {route.length>0 && <>{footprintMarks.map(mark=><Marker key={mark.markerId} position={[mark.lat,mark.lon]} zIndexOffset={-1000} icon={L.divIcon({className:'footprint-marker rarity-'+String(mark.rarity||'N').toLowerCase(),html:'<span class="footprint-zoom"><span class="footprint-glyph" style="opacity:'+Math.max(0,Math.min(1,(8000-(footprintNow-mark.createdAt))/8000)).toFixed(2)+'">'+footprintPairSvg(mark.color,mark.rarity,mark.id)+'</span></span>',iconSize:[23,23],iconAnchor:[11,11]})} />)}<Marker position={currentPoint} icon={nameplateIcon} interactive={false} /><Polyline positions={route} pathOptions={{color:routeTransport==='ferry'?'#3b82f6':'#9bb0c4',weight:6,opacity:.8,dashArray:routeTransport==='ferry'?'10 10':undefined}}/><Polyline positions={(()=>{const points=[route[0]];let distance=0;for(let i=1;i<route.length;i++){const segment=kmBetween({lat:route[i-1][0],lon:route[i-1][1]},{lat:route[i][0],lon:route[i][1]});if(distance+segment<earnedKm){points.push(route[i]);distance+=segment;}else{points.push(currentPoint);return points;}}return route;})()} pathOptions={{color:routeTransport==='ferry'?'#7dd3fc':'#42c7e8',weight:6,opacity:.95,dashArray:routeTransport==='ferry'?'7 9':undefined}}/><Marker position={running && route.length ? route[0] : [start.lat,start.lon]} icon={pinIcon}><Popup>{running ? "再検索地点" : "出発地：" + start.name}</Popup></Marker><Marker position={[goal.lat,goal.lon]} icon={pinIcon}><Popup>目的地：{goal.name}</Popup></Marker>{icMode==='manual'&&entryIC&&<Marker position={[entryIC.lat,entryIC.lon]} icon={entryIcIcon}><Popup>高速に乗るIC：{entryIC.name}</Popup></Marker>}{icMode==='manual'&&exitIC&&<Marker position={[exitIC.lat,exitIC.lon]} icon={exitIcIcon}><Popup>高速を降りるIC：{exitIC.name}</Popup></Marker>}<StableCarMarker position={currentPoint} color={carColor} heading={carHeading} aura={equippedAura} carSpec={equippedCar} trail={running?equippedTrail:null} zIndexOffset={1000}><Popup>現在地・勉強で進んだ場所</Popup></StableCarMarker>{friendMarkers}<MapBounds route={route} start={start} goal={goal} running={running} mapView={mapView} currentPoint={currentPoint}/></>}{route.length===0&&<><StableCarMarker position={currentPoint} color={carColor} heading={carHeading} aura={equippedAura} carSpec={equippedCar} trail={running?equippedTrail:null} zIndexOffset={1000}><Popup>現在地</Popup></StableCarMarker>{friendMarkers}</>}
            </MapContainer>
            
            {route.length>0 && <div className="map-view-switch" role="group" aria-label="地図表示切り替え">
              <button type="button" className={mapView==='follow'?'active':''} onClick={()=>setMapView('follow')} aria-pressed={mapView==='follow'}>🚙 車を追う</button>
              <button type="button" className={mapView==='overview'?'active':''} onClick={()=>setMapView('overview')} aria-pressed={mapView==='overview'}>🗺️ 全体表示</button>
            </div>}
            {tileError && <div className="map-hint"><span>📡</span><strong>地図を読み込めませんでした</strong><small>通信状態を確認して、ページを再読み込みしてね</small></div>}
            {route.length===0 && !tileError && !mapHintDismissed && <div className="map-hint map-hint-dismissible" role="button" tabIndex={0} aria-label="案内を閉じる" onClick={()=>setMapHintDismissed(true)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setMapHintDismissed(true);}}}><span>🗾</span><strong>日本のどこへ行こう？</strong><small>タップすると閉じる</small></div>}
          </div>
          <div className="map-legend"><span><i className="legend-dot start"></i>出発地</span><span><i className="legend-dot car"></i>あなたの車</span><span><i className="legend-line"></i>走行ルート</span><span><i className="legend-dot goal"></i>目的地</span></div>
        </div>
        <div className="stats-grid"><div className="stat-card"><span>今回走行した距離</span><strong>{earnedKm.toFixed(1)}<small> km</small></strong></div><div className="stat-card"><span>目的地まで</span><strong>{remaining.toFixed(1)}<small> km</small></strong></div><div className="stat-card"><span>勉強した時間</span><strong>{Math.floor(elapsed/3600)}<small>時間</small> {Math.floor(elapsed%3600/60)}<small>分</small></strong></div></div>
      </section>
      <aside className="side-column">
        <div className="panel trip-panel">
          <div className="panel-title"><span className="panel-icon">🧭</span><div><h2>全国ドライブルート</h2><p>東京駅発・全1,724市区町村を巡る固定ルート</p></div></div>
          <div className="address-message" style={{padding:10,borderRadius:9,background:'#24364d',border:'1px solid #526176'}}>
            {nationalRouteManifestStatus==='loading'
              ? '🔄 検証済み全国ルートのデータを確認中…'
              : nationalRouteManifestStatus==='ready'
                ? '✅ '+nationalRouteManifestSummary.municipalityCount.toLocaleString('ja-JP')+'市区町村・'+nationalRouteManifestSummary.legCount.toLocaleString('ja-JP')+'区間のルートデータを検証したよ。'
                : '🔒 全国ルートはまだ走行できません。'}
          </div>
          {nationalRouteManifestStatus==='ready' ? (
            <div style={{display:'grid',gap:7,marginTop:10}}>
              <small>道路：約{(nationalRouteManifestSummary.totalRoadMeters/1000).toLocaleString('ja-JP',{maximumFractionDigits:1})} km</small>
              <small>船舶：約{(nationalRouteManifestSummary.totalShipMeters/1000).toLocaleString('ja-JP',{maximumFractionDigits:1})} km（模式航路を含む場合は概算）</small>
              <small>出発：東京駅 ／ 帰着：東京駅</small>
              {nationalRouteSessionV2&&(()=>{const runtime=getDriveSessionSnapshotV2(nationalRouteSessionV2,nationalRouteManifest);return <div style={{display:'grid',gap:5,padding:9,borderRadius:8,background:'#17283a',border:'1px solid #526176'}}><strong>V2走行エンジン：初期化済み</strong><small>状態：{runtime.status==='running'?'走行準備':runtime.status}</small><small>現在の移動モード：{runtime.route.transportMode==='ship'?'船':'車'}</small><small>訪問済み：{runtime.route.completedMunicipalityCount.toLocaleString('ja-JP')} / {runtime.route.municipalityCount.toLocaleString('ja-JP')} 市区町村</small><small>累計距離：約{(runtime.route.totalDistanceMeters/1000).toFixed(1)} km ／ ポイント：{runtime.route.points.toLocaleString('ja-JP')}</small></div>;})()}
              <small>走行開始は、V2の移動速度・地図上の車両表示・保存と復元の接続確認が終わるまで無効だよ。</small>
            </div>
          ) : (
            <div style={{display:'grid',gap:8,marginTop:10}}>
              <small>{nationalRouteManifestMessage||'全区間の道路形状・港・運航時刻・ライセンスを確認中だよ。'}</small>
              <small>道路は実際の道路形状のみ。船は確認済みの港間だけ。未確認区間を直線道路や架空のフェリーで補完しないよ。</small>
              <button type="button" className="gacha-back" onClick={()=>setNationalRouteManifestReload(value=>value+1)} disabled={nationalRouteManifestStatus==='loading'}>全国ルートを再確認</button>
            </div>
          )}
        </div>
        <div className="panel timer-panel"><div className="panel-title"><span className="panel-icon">🚙</span><div><h2>ドライブ</h2><p>出発したら到着するか、休憩するまで走行！</p></div></div>
          <div className="timer-display">{fmt(elapsed)}</div><div className="timer-caption">{nationalJourney.active?'全国ルート '+(nationalJourney.index+1)+' / '+(municipalityRoutePlan?.totalStops||0)+' 地点・'+(running?'走行中':nationalJourney.status==='paused'?'3時間休憩中':'次区間を準備中'):running?'走行中・目的地に向かっています':route.length?'出発準備完了':'ルートを作成して出発しよう'}</div>{nationalJourney.active&&<p className="address-message">⏱️ 3時間休憩まで：{Math.max(0,Math.ceil((10800-nationalJourney.drivingSeconds)/60))}分</p>}
          <div className="timer-actions"><button className="start-btn" onClick={()=>{if(nationalJourney.active){if(nationalJourney.status==='paused')setNationalJourney(previous=>({...previous,status:'ready'}));return;}runStartedAtRef.current=Date.now()-elapsed*1000;setMapView('follow');setRunning(true);}} disabled={!route.length||running||busy||(nationalJourney.active&&nationalJourney.status!=='paused')}>{nationalJourney.active?(nationalJourney.status==='paused'?'▶ 再開する':'🚙 全国ルート走行中'):(elapsed>0?'▶ 再開する':'🚙 出発する')}</button><button className="pause-btn" onClick={pauseTrip} disabled={!running}>☕ 休憩</button></div>
          <div className="speed-summary"><strong>道路別の設定速度</strong><span>高速 80 km/h ・ 国道/県道 60 km/h ・ その他 45 km/h</span></div>
          {routeKm>0&&<div className="progress-block"><div className="progress-label"><span>目的地までの進捗</span><strong>{progress.toFixed(1)}%</strong></div><div className="progress-track"><div className="progress-fill" style={{width:`${progress}%`}}/></div><div className="progress-foot"><span>残り約 {Math.ceil(eta/60)} 分</span><span>{goal.name} 到着予定</span></div></div>}
          {routeKm>0&&running&&earnedKm>=routeKm&&<p className="address-message">目的地に到着しました！旅の記録を保存しています。</p>}
        </div>
        <div className="panel car-custom-panel"><div className="panel-title"><span className="panel-icon">🎨</span><div><h2>車のカスタマイズ</h2><p>自分だけのマイカーにしよう</p></div></div>{equippedCar&&<div className="car-equipped-label">装備中：{equippedCar.name}</div>}<div className="car-color-label">ボディカラー（自由に選択）</div><div className="car-color-custom"><input type="color" value={/^#[0-9a-f]{6}$/i.test(carColor)?carColor:'#e85d4a'} onChange={e=>setCarColor(e.target.value)} aria-label="車の色を自由に選択" /><span>{carColor.toUpperCase()}</span></div><div className="car-color-options">{[{name:'レッド',value:'#e85d4a'},{name:'ブルー',value:'#3987d6'},{name:'イエロー',value:'#e9b83f'},{name:'グリーン',value:'#42a878'},{name:'ブラック',value:'#303944'},{name:'ホワイト',value:'#f1f2ed'}].map(c=><button type="button" key={c.value} className={carColor===c.value?'selected':''} onClick={()=>setCarColor(c.value)} aria-label={c.name} title={c.name} style={{'--car-swatch':c.value}} />)}</div><p className="car-preview-note">色を自由に選べるよ。車種はガチャで獲得してガレージから装備できるよ。</p><button type="button" className="primary-btn" style={{marginTop:10}} onClick={()=>setPage('gacha')}>🎁 車ガチャ・コレクションへ</button></div>
        <div className="panel" style={{padding:18,marginBottom:16}}>
          <div className="panel-title"><span className="panel-icon">👥</span><div><h2>友達と一緒に勉強</h2><p>仮想の車の位置だけを共有するよ</p></div></div>
          <label style={{display:'block',marginBottom:10}}>ニックネーム<input value={nickname} maxLength={16} onChange={e=>setNickname(e.target.value)} placeholder="例：ドライブ太郎" style={{display:'block',width:'100%',marginTop:6}} /></label>
          <label style={{display:'flex',gap:8,alignItems:'center',marginBottom:8}}><input type="checkbox" checked={sharing} onChange={e=>setSharing(e.target.checked)} disabled={!nickname.trim()} /> 自分の車を友達に公開する</label>
          <small style={{display:'block',lineHeight:1.5,color:'#9aa9bd'}}>公開すると、アプリを開いている人にニックネーム・仮想位置・走行状態・目的地が表示されるよ。GPSや実際の位置情報は使わないよ。公開をOFFにすると共有から外れるよ。</small>
          <p className="address-message" style={{marginTop:8}}>{presenceStatus || (sharing ? '接続中…' : '公開OFF・友達の車は表示されるよ')}</p>
        </div>
        <div className="panel participants-panel"><div className="panel-title"><span className="panel-icon">👥</span><div><h2>参加者一覧</h2><p>共有中のメンバー</p></div><strong style={{marginLeft:'auto',color:'#e4c58e',fontSize:12}}>{onlinePresenceUsers.length}人</strong></div>{[...(sharing?[{id:sessionId,nickname:displayNickname,running,destination:goal.name}]:[]),...presenceUsers.filter(user=>user.id!==sessionId)].length===0?<p className="empty-history">現在参加しているメンバーはいません。共有をONにすると参加できるよ。</p>:[...(sharing&&nickname.trim()?[{id:sessionId,nickname,running,destination:goal.name}]:[]),...presenceUsers.filter(user=>user.id!==sessionId)].map(user=>{const self=user.id===sessionId;return <div className="participant-row" key={user.id}><span className="participant-name" style={{'--frame-color':self&&equippedFrame?equippedFrame.color:'#8394a3'}}>{user.nickname}{self?'（あなた）':''}</span><small>{user.running?'🚙 勉強中':'参加中'}{user.destination?' · '+user.destination:''}</small></div>})}</div>
        <div className="panel history-panel"><div className="panel-title"><span className="panel-icon">📖</span><div><h2>旅の記録</h2><p>これまでの勉強ドライブ</p></div></div>{history.length===0?<p className="empty-history">まだ旅の記録はありません。最初の旅に出発しよう！</p>:history.slice(0,4).map((h,i)=><div className="history-row" key={i}><span>🚙</span><div><strong>{h.from} → {h.to}</strong><small>{h.date}・{h.minutes}分勉強</small></div><b>{h.km.toFixed(1)} km</b></div>)}</div>
        <p className="map-credit">地図データ © OpenStreetMap contributors ／ 道路ルート © OSRM demo server</p>
      </aside>
    </main>}

    {page === 'gacha' && <main className="gacha-page">
      <div className="gacha-content">
        <div className="gacha-heading"><div><div className="gacha-eyebrow">STUDY REWARDS</div><h1>🎁 ガチャ・コレクション</h1><p>勉強してポイントを集め、自分だけの車にしよう。</p></div><button type="button" className="gacha-back" onClick={()=>setPage('home')}>← 勉強タイマーへ</button></div>
        <div className="gacha-balances">
          <div className="gacha-balance"><span>勉強ポイント</span><strong>{gachaData.studyPoints.toLocaleString('ja-JP')} <small>pt</small></strong><small>勉強1分につき1pt</small></div>
          <div className="gacha-balance exchange"><span>交換ポイント</span><strong>{gachaData.exchangePoints.toLocaleString('ja-JP')} <small>pt</small></strong><small>重複アイテムで獲得</small></div>
          <div className="gacha-balance"><span>所持アイテム</span><strong>{gachaData.ownedItems.length} <small>/ {ITEM_CATALOG.length}</small></strong><small>コレクション</small></div>
        </div>
        <div className="gacha-tabs"><button type="button" className={gachaTab==='draw'?'active':''} onClick={()=>setGachaTab('draw')}>✨ ガチャ</button><button type="button" className={gachaTab==='shop'?'active':''} onClick={()=>setGachaTab('shop')}>🛍️ 交換ショップ</button><button type="button" className={gachaTab==='collection'?'active':''} onClick={()=>setGachaTab('collection')}>🏆 コレクション</button></div>
        {gachaNotice&&<div className="gacha-notice">{gachaNotice}</div>}
        {gachaTab==='draw'&&<section className="gacha-panel"><div className="gacha-banner"><div className="gacha-banner-glow">✦</div><div className="gacha-banner-title">MOTION GACHA</div><p>実在車種10台とネームフレーム・オーラ・足跡を手に入れよう！</p><div className="gacha-rate-row">{RARITY_ORDER.slice().reverse().map(r=><span key={r} style={{color:RARITY_META[r].color}}>{r} {RARITY_META[r].rate}%</span>)}</div></div>
          <div className="gacha-actions"><button type="button" onClick={()=>runGacha(1)} disabled={gachaData.studyPoints<100}>1回ガチャ <small>100 pt</small></button><button type="button" onClick={()=>runGacha(10)} disabled={gachaData.studyPoints<1000}>10連ガチャ <small>1,000 pt</small><em>SR以上1個確定</em></button></div><p className="gacha-footnote">10連ガチャは10個のうち最低1個がSR・SSR・URになるよ。</p>
          {gachaResults.length>0&&<div className="gacha-results"><h2>今回の結果</h2>{gachaResults.some(item=>item.rarity==='UR')&&<div className="gacha-ur-banner">✦ ✨ ULTRA RARE ✨ ✦<small>ウルトラレア獲得！</small></div>}<div className="gacha-item-grid">{gachaResults.map((item,index)=><div className={'gacha-item-card rarity-'+item.rarity.toLowerCase()+' '+(item.rarity==='UR'?'ur-card':'')} key={item.id+'-'+index} style={{'--item-color':item.color,'--reveal-delay':(index*75)+'ms'}}><span className="gacha-rarity" style={{color:RARITY_META[item.rarity].color}}>{item.rarity}</span><ItemArtwork item={item}/><strong>{item.name}</strong><small>{ITEM_TYPE_LABEL[item.type]}</small><em>{item.duplicate?'重複 → +'+RARITY_META[item.rarity].duplicate+'交換pt':'NEW！'}</em><button type="button" onClick={()=>equipGachaItem(item)}>装備する</button></div>)}</div></div>}
        </section>}
        {gachaTab==='shop'&&<section className="gacha-panel"><div className="gacha-section-title"><div><h2>交換ショップ</h2><p>交換ポイントで好きなアイテムを入手しよう。</p></div><strong>{gachaData.exchangePoints.toLocaleString('ja-JP')} pt</strong></div><div className="gacha-filter-row">{[['all','すべて'],['car','🚗 車'],['frame','ネームフレーム'],['aura','オーラ'],['trail','足跡']].map(([value,label])=><button key={value} type="button" className={shopCategory===value?'active':''} onClick={()=>setShopCategory(value)}>{label}</button>)}</div><div className="gacha-item-grid">{ITEM_CATALOG.filter(item=>shopCategory==='all'||item.type===shopCategory).sort((a,b)=>RARITY_ORDER.indexOf(a.rarity)-RARITY_ORDER.indexOf(b.rarity)).map(item=>{const owned=gachaData.ownedItems.includes(item.id);const price=RARITY_META[item.rarity].cost;return <div className="gacha-item-card shop-card" key={item.id} style={{'--item-color':item.color}}><span className="gacha-rarity" style={{color:RARITY_META[item.rarity].color}}>{item.rarity}</span><ItemArtwork item={item}/><strong>{item.name}</strong><small>{ITEM_TYPE_LABEL[item.type]}</small><em>{price.toLocaleString('ja-JP')} 交換pt</em><button type="button" disabled={owned||gachaData.exchangePoints<price} onClick={()=>buyShopItem(item)}>{owned?'所持済み':'交換する'}</button></div>})}</div></section>}
        {gachaTab==='collection'&&<section className="gacha-panel">
          <div className="gacha-section-title"><div><h2>コレクション</h2><p>獲得した車・アイテムと、走行距離で解放した称号を確認しよう。</p></div><strong>{gachaData.ownedItems.length} アイテム · {municipalitySpecialtyData.earned.length} 地域ブランド · {municipalityGourmetData.earned.length} グルメ · {DISTANCE_TITLES.filter(([km])=>totalDistanceKm>=km).length} 称号</strong></div>
          <div className="gacha-filter-row">{[['all','すべて'],['car','🚗 車'],['frame','ネームフレーム'],['aura','オーラ'],['trail','足跡'],['specialties','🗾 特産品'],['municipalities','🗾 市区町村'],['titles','🏆 称号']].map(([value,label])=><button key={value} type="button" className={collectionCategory===value?'active':''} onClick={()=>setCollectionCategory(value)}>{label}</button>)}</div>
          {collectionCategory==='specialties' ? (
            <div>
              <div className="gacha-filter-row" style={{margin:'14px 0'}}>{[['brands','🏷️ 地域ブランド図鑑'],['gourmets','🍜 グルメ図鑑']].map(([value,label])=><button key={value} type="button" className={specialtyBook===value?'active':''} onClick={()=>setSpecialtyBook(value)}>{label}</button>)}</div>
              {specialtyBook==='brands' ? <>
                <div className="specialty-progress-panel">
                  <strong>🏷️ 全国地域ブランド図鑑</strong>
                  <span>{municipalitySpecialtyData.earned.length} / {MUNICIPALITY_SPECIALTIES.length} 件獲得</span>
                  <div className="specialty-progress-track"><i style={{width:(municipalitySpecialtyData.earned.length/MUNICIPALITY_SPECIALTIES.length*100)+'%'}}/></div>
                  {municipalityLoadStatus==='loading'&&<small>市区町村の境界データを読み込み中…</small>}
                  {municipalityLoadStatus==='error'&&<small>境界データを読み込めなかったよ。通信を確認して再読み込みしてね。 <button type="button" onClick={()=>setMunicipalityReload(value=>value+1)}>再読み込み</button></small>}
                  {municipalitySpecialtyData.progress&&(()=>{const active=MUNICIPALITY_SPECIALTIES.find(item=>item.id===municipalitySpecialtyData.progress.municipalityId);return active?<small>現在の滞在：{active.prefecture} {active.municipality}・{Math.min(180,municipalitySpecialtyData.progress.seconds)} / 180秒</small>:null;})()}
                  <small>車を停止（タイマー一時停止）して同じ市区町村に3分間滞在すると獲得。走行中や対象地域の外ではカウントされないよ。</small>
                </div>
                <div className="gacha-item-grid">{MUNICIPALITY_SPECIALTIES.map(item=>{
                  const earned=municipalitySpecialtyData.earned.includes(item.id);
                  const active=municipalitySpecialtyData.progress?.municipalityId===item.id;
                  return <div className={'gacha-item-card specialty-card '+(earned?'specialty-earned':'')} key={item.id} style={{'--item-color':earned?'#c5a46d':'#8294a5'}}>
                    <span className="gacha-rarity">{earned?'COLLECTED':active?'IN PROGRESS':'LOCKED'}</span>
                    <div className="specialty-mark">{item.mark}</div>
                    <strong>{item.brand}</strong>
                    <small>{item.prefecture}・{item.municipality}</small>
                    <em>{earned?'✓ 獲得済み':active?'滞在 '+municipalitySpecialtyData.progress.seconds+' / 180秒':'停止して3分滞在'}</em>
                  </div>;
                })}</div>
              </> : <>
                <div className="specialty-progress-panel">
                  <strong>🍜 全国グルメ図鑑</strong>
                  <span>{municipalityGourmetData.earned.length} / {MUNICIPALITY_GOURMETS.length} 件獲得</span>
                  <div className="specialty-progress-track"><i style={{width:(municipalityGourmetData.earned.length/MUNICIPALITY_GOURMETS.length*100)+'%'}}/></div>
                  {municipalityLoadStatus==='loading'&&<small>市区町村の境界データを読み込み中…</small>}
                  {municipalityLoadStatus==='error'&&<small>境界データを読み込めなかったよ。通信を確認して再読み込みしてね。 <button type="button" onClick={()=>setMunicipalityReload(value=>value+1)}>再読み込み</button></small>}
                  {municipalityGourmetData.progress&&(()=>{const active=MUNICIPALITY_GOURMETS.find(item=>item.id===municipalityGourmetData.progress.municipalityId);return active?<small>現在の滞在：{active.prefecture} {active.municipality}・{Math.min(180,municipalityGourmetData.progress.seconds)} / 180秒</small>:null;})()}
                  <small>車を停止（タイマー一時停止）して同じ市区町村に3分間滞在すると獲得。走行中や対象地域の外ではカウントされないよ。</small>
                </div>
                <div className="gacha-item-grid">{MUNICIPALITY_GOURMETS.map(item=>{
                  const earned=municipalityGourmetData.earned.includes(item.id);
                  const active=municipalityGourmetData.progress?.municipalityId===item.id;
                  return <div className={'gacha-item-card specialty-card '+(earned?'specialty-earned':'')} key={item.id} style={{'--item-color':earned?'#c5a46d':'#8294a5'}}>
                    <span className="gacha-rarity">{earned?'COLLECTED':active?'IN PROGRESS':'LOCKED'}</span>
                    <GourmetPhoto item={item}/>
                    <strong>{item.name}</strong>
                    <small>{item.prefecture}・{item.municipality}</small>
                    <em>{earned?'✓ 獲得済み':active?'滞在 '+municipalityGourmetData.progress.seconds+' / 180秒':'停止して3分滞在'}</em>
                  </div>;
                })}</div>
              </>}
              <p className="specialty-attribution">行政区域データ：国土数値情報（国土交通省）を加工したGeoJSON。データ出典・利用条件は <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html" target="_blank" rel="noreferrer">国土交通省の行政区域データ</a> を参照。</p>
            </div>
          ) : collectionCategory==='municipalities' ? (
            <div>
              <div className="specialty-progress-panel">
                <strong>🗾 全国市区町村・訪問図鑑</strong>
                <span>{municipalityVisitedData.earned.length.toLocaleString('ja-JP')} / {municipalityMaster.length.toLocaleString('ja-JP')} 件訪問</span>
                <div className="specialty-progress-track"><i style={{width:(municipalityMaster.length?municipalityVisitedData.earned.length/municipalityMaster.length*100:0)+'%'}}/></div>
                {municipalityLoadStatus==='loading'&&<small>全国の行政区域データを読み込み中…</small>}
                {municipalityLoadStatus==='error'&&<small>行政区域データを読み込めなかったよ。通信を確認して再読み込みしてね。 <button type="button" onClick={()=>setMunicipalityReload(value=>value+1)}>再読み込み</button></small>}
                {municipalityLoadStatus==='ready'&&<small>走行中に車が自治体の区域へ入ると、自動で初訪問として記録するよ。既に訪問した場所は再カウントしないよ。</small>}
              </div>
              {municipalityRoutePlan&&<div className="specialty-progress-panel" style={{marginTop:12}}>
                <strong>🚙 東京駅発・全国一筆書きルート（試作）</strong>
                <span>{municipalityRoutePlan.totalStops.toLocaleString('ja-JP')} 市区町村を重複なしで巡る順番を作成</span>
                <small>市区町村の代表地点を使い、現在地から最も近い未訪問地点を順に選ぶ仮ルートだよ。東京駅へ戻る周回ルート。</small>
                <small>道路が接続しない区間は航路に切り替える設計。直線距離35km以上は航路確認候補として表示するよ。</small>
                <div style={{maxHeight:260,overflowY:'auto',marginTop:8}}>
                  {municipalityRoutePlan.stops.slice(0,12).map((stop,index)=><div key={stop.id} style={{display:'flex',justifyContent:'space-between',gap:10,padding:'7px 0',borderBottom:'1px solid #26384b',fontSize:12}}>
                    <span>{index+1}. {stop.prefecture} {stop.municipality}</span>
                    <small style={{whiteSpace:'nowrap',color:stop.transport==='ferry-candidate'?'#75c8e8':'#aebdca'}}>{stop.transport==='ferry-candidate'?'⛴ 航路確認':'🚗 道路候補'}・約{Math.round(stop.fromDistanceKm)}km</small>
                  </div>)}
                </div>
                <small>道路区間は次の目的地へ進む直前に検索し、道路がつながらない場合はゲーム内の仮航路（青い破線）に切り替えるよ。実際のフェリー便・時刻表を示すものではないよ。</small>
              </div>}
              <div className="gacha-filter-row" style={{margin:'14px 0'}}>
                <select value={municipalityPrefFilter} onChange={event=>setMunicipalityPrefFilter(event.target.value)} aria-label="都道府県で絞り込み">
                  <option value="all">すべての都道府県</option>
                  {PREFECTURE_ORDER.map(prefecture=><option key={prefecture} value={prefecture}>{prefecture}</option>)}
                </select>
                <input value={municipalitySearch} onChange={event=>setMunicipalitySearch(event.target.value)} placeholder="市区町村名で検索" aria-label="市区町村名で検索"/>
              </div>
              <div className="gacha-item-grid">{municipalityMaster.filter(item=>(municipalityPrefFilter==='all'||item.prefecture===municipalityPrefFilter)&&(!municipalitySearch||item.municipality.includes(municipalitySearch))).map(item=>{
                const visited=municipalityVisitedData.earned.includes(item.id);
                return <div className={'gacha-item-card specialty-card '+(visited?'specialty-earned':'')} key={item.id} style={{'--item-color':visited?'#c5a46d':'#8294a5'}}>
                  <span className="gacha-rarity">{visited?'VISITED':'NOT VISITED'}</span>
                  <div className="specialty-mark">{visited?'✓':'📍'}</div>
                  <strong>{item.municipality}</strong>
                  <small>{item.prefecture}</small>
                  <em>{visited?'✓ 訪問済み':'未訪問'}</em>
                </div>;
              })}</div>
              <p className="specialty-attribution">行政区域データ：国土数値情報（国土交通省）2026年版を加工したGeoJSON。<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html" target="_blank" rel="noreferrer">データ出典・利用条件</a>。</p>
            </div>
          ) : collectionCategory==='titles' ? (
            DISTANCE_TITLES.filter(([km])=>totalDistanceKm>=km).length===0
              ? <div className="gacha-empty">まだ称号は解放されていないよ。走行距離を伸ばして最初の称号を手に入れよう！<small style={{display:'block',marginTop:8,color:'#aebdce'}}>次の称号まであと {Math.max(0,DISTANCE_TITLES[0][0]-totalDistanceKm).toFixed(1)} km</small></div>
              : <div className="gacha-item-grid">{DISTANCE_TITLES.filter(([km])=>totalDistanceKm>=km).map(([km,name,mark,color])=><div className="gacha-item-card title-collection-card" key={km} style={{'--item-color':color,borderColor:color}}><span className="gacha-rarity" style={{color}}>UNLOCKED</span><div style={{fontSize:38,lineHeight:1.4,margin:'12px 0 8px',filter:'drop-shadow(0 2px 8px '+color+'66)'}}>{mark}</div><strong>{name}</strong><small>走行距離 {km.toLocaleString('en-US')} km で解放</small><em style={{color}}>✓ 解放済み</em></div>)}</div>
          ) : (
            <>
              {ITEM_CATALOG.filter(item=>gachaData.ownedItems.includes(item.id)&&(collectionCategory==='all'||item.type===collectionCategory)).sort((a,b)=>RARITY_ORDER.indexOf(a.rarity)-RARITY_ORDER.indexOf(b.rarity)).length===0
                ? <div className="gacha-empty">まだアイテムを持っていないよ。勉強ポイントでガチャを回してみよう！</div>
                : <div className="gacha-item-grid">{ITEM_CATALOG.filter(item=>gachaData.ownedItems.includes(item.id)&&(collectionCategory==='all'||item.type===collectionCategory)).sort((a,b)=>RARITY_ORDER.indexOf(a.rarity)-RARITY_ORDER.indexOf(b.rarity)).map(item=>{const equipped=gachaData.equippedItems[item.type]===item.id;return <div className="gacha-item-card" key={item.id} style={{'--item-color':item.color}}><span className="gacha-rarity" style={{color:RARITY_META[item.rarity].color}}>{item.rarity}</span><ItemArtwork item={item}/><strong>{item.name}</strong><small>{ITEM_TYPE_LABEL[item.type]}</small><em>{equipped?'装備中':'所持済み'}</em><button type="button" disabled={equipped} onClick={()=>equipGachaItem(item)}>{equipped?'装備中':'装備する'}</button></div>})}</div>}
              {collectionCategory==='all'&&<div style={{marginTop:24}}>
                <div className="gacha-section-title"><div><h2>🏆 解放した称号</h2><p>走行距離の実績で手に入れた称号</p></div><strong>{DISTANCE_TITLES.filter(([km])=>totalDistanceKm>=km).length} / {DISTANCE_TITLES.length}</strong></div>
                {DISTANCE_TITLES.filter(([km])=>totalDistanceKm>=km).length===0
                  ? <div className="gacha-empty">走行距離10 kmで最初の称号が解放されるよ！</div>
                  : <div className="gacha-item-grid">{DISTANCE_TITLES.filter(([km])=>totalDistanceKm>=km).map(([km,name,mark,color])=><div className="gacha-item-card title-collection-card" key={km} style={{'--item-color':color,borderColor:color}}><span className="gacha-rarity" style={{color}}>UNLOCKED</span><div style={{fontSize:34,lineHeight:1.4,margin:'10px 0 6px',filter:'drop-shadow(0 2px 8px '+color+'66)'}}>{mark}</div><strong>{name}</strong><small>走行距離 {km.toLocaleString('en-US')} km で解放</small><em style={{color}}>✓ 解放済み</em></div>)}</div>}
              </div>}
            </>
          )}
        </section>}
        <div className="gacha-footer-note">ポイント・アイテム・装備はこのブラウザに保存されるよ。別の端末とは共有されないので注意してね。</div>
      </div>
    </main>}

    {page === 'garage' && <main className="gacha-page"><div className="gacha-content">
      <div className="gacha-heading"><div><div className="gacha-eyebrow">MY GARAGE</div><h1>🚘 マイガレージ</h1><p>車種を選んで、装備中のネームフレーム・オーラ・足跡もまとめて確認しよう。</p></div><button type="button" className="gacha-back" onClick={()=>setPage('home')}>← メイン画面へ</button></div>
      <section className="gacha-panel" style={{display:'grid',gap:18}}>
        <div style={{textAlign:'center',padding:'20px 12px',borderRadius:16,background:'radial-gradient(circle at 50% 40%,#38516d 0,#17283d 65%)',border:'1px solid #526176'}}>
          <div style={{fontSize:12,letterSpacing:2,color:'#e8bd83'}}>YOUR CUSTOM CAR</div>
          <div style={{position:'relative',display:'inline-grid',placeItems:'center',width:150,height:100,margin:'12px auto'}}>
            {equippedAura&&<span className={'garage-aura-preview aura-'+equippedAura.id.replace('aura-','')} style={{'--aura-color':equippedAura.color}}><i/><b>✦</b><em>✧</em></span>}
            {equippedCar?<div style={{position:'relative',filter:'drop-shadow(0 5px 7px #0008)'}} dangerouslySetInnerHTML={{__html:carSvgMarkup(equippedCar,carColor,58,84)}}/>:<svg viewBox="0 0 42 72" width="48" height="82" style={{position:'relative',filter:'drop-shadow(0 5px 7px #0008)'}}><path d="M12 3 Q21 -1 30 3 L36 14 L39 57 Q38 67 30 69 L12 69 Q4 67 3 57 L6 14Z" fill={carColor} stroke="#e8eef5" strokeWidth="1.8"/><path d="M10 17 Q21 12 32 17 L34 30 L8 30Z" fill="#b9d8e5" stroke="#172636" strokeWidth="1.4"/><path d="M8 42 L34 42 L31 55 Q21 60 11 55Z" fill="#7894a7" stroke="#172636" strokeWidth="1.2"/><path d="M3 17h5v10H3M34 17h5v10h-5M3 47h5v10H3M34 47h5v10h-5" fill="#101b29"/></svg>}
          </div>
          <div style={{margin:'4px auto 0',maxWidth:340}}>
            <div className="garage-nameplate-preview">{distanceTitle&&<span className="distance-title-badge" style={{'--title-color':distanceTitle.color}}><i>{distanceTitle.mark}</i><b>{distanceTitle.name}</b></span>}<span className={'nameplate-frame '+(equippedFrame?'rarity-'+equippedFrame.rarity.toLowerCase()+' '+equippedFrame.id:'')} style={{'--frame-color':equippedFrame?.color||'#aeb8c2',display:'inline-flex',alignItems:'center',gap:10,padding:'7px 18px',border:'2px solid '+(equippedFrame?.color||'#aeb8c2'),borderRadius:10,background:'#101c2beF',color:'#fff',fontWeight:800,boxShadow:equippedFrame?'0 0 14px '+equippedFrame.color:'none'}}>
              <i>{equippedFrame?.mark||'◆'}</i><b>{nickname.trim()||'あなた'}</b><i>{equippedFrame?.mark||'◆'}</i>
            </span></div>
          </div>
          <p style={{margin:'12px 0 0',fontSize:12,color:'#c2cfdd'}}>累計走行距離：<b style={{color:'#e8c58c'}}>{totalDistanceKm.toFixed(1)} km</b></p>
          <p style={{margin:'12px 0 0',fontSize:12,color:'#c2cfdd'}}>車体カラー：<b style={{color:carColor}}>{carColor.toUpperCase()}</b></p>
        </div>
        <div><h2>🎨 車体カラー</h2><p style={{color:'#aebdce',fontSize:13}}>好きな色を選ぶと、マップと友達の画面にも反映されるよ。</p>
          <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}><input type="color" value={/^#[0-9a-f]{6}$/i.test(carColor)?carColor:'#e85d4a'} onChange={e=>setCarColor(e.target.value)} aria-label="車体カラーを選択" style={{width:58,height:42,border:0,background:'transparent',cursor:'pointer'}}/><strong>{carColor.toUpperCase()}</strong></div>
          <div className="car-color-options" style={{marginTop:10}}>{[{name:'レッド',value:'#e85d4a'},{name:'ブルー',value:'#3987d6'},{name:'イエロー',value:'#e9b83f'},{name:'グリーン',value:'#42a878'},{name:'ブラック',value:'#303944'},{name:'ホワイト',value:'#f1f2ed'}].map(c=><button type="button" key={c.value} className={carColor===c.value?'selected':''} onClick={()=>setCarColor(c.value)} aria-label={c.name} title={c.name} style={{'--car-swatch':c.value}} />)}</div>
        </div>
        <div><h2>🚗 車種</h2>{equippedCar?<div className="gacha-item-card" style={{maxWidth:260,'--item-color':equippedCar.color}}><span className="gacha-rarity" style={{color:RARITY_META[equippedCar.rarity].color}}>{equippedCar.rarity}</span><ItemArtwork item={equippedCar} carColor={carColor}/><strong>{equippedCar.name}</strong><small>{equippedCar.desc}</small><em>現在装備中</em></div>:<div className="gacha-empty">まだガチャ車種を装備していないよ。ガチャで車を獲得してコレクションから装備しよう！</div>}</div>
        <div><h2>🏷️ ネームフレーム</h2>{equippedFrame?<div className="gacha-item-card" style={{maxWidth:260,'--item-color':equippedFrame.color}}><span className="gacha-rarity" style={{color:RARITY_META[equippedFrame.rarity].color}}>{equippedFrame.rarity}</span><ItemArtwork item={equippedFrame}/><strong>{equippedFrame.name}</strong><small>{equippedFrame.desc}</small><em>現在装備中</em></div>:<div className="gacha-empty">ネームフレームは未装備だよ。コレクションから選んで装備できるよ。</div>}</div>
        <div><h2>✨ オーラ</h2>{equippedAura?<div className="gacha-item-card" style={{maxWidth:260,'--item-color':equippedAura.color}}><span className="gacha-rarity" style={{color:RARITY_META[equippedAura.rarity].color}}>{equippedAura.rarity}</span><ItemArtwork item={equippedAura}/><strong>{equippedAura.name}</strong><small>{equippedAura.desc}</small><em>現在装備中</em></div>:<div className="gacha-empty">オーラは未装備だよ。</div>}</div>
        <div><h2>👣 足跡</h2>{equippedTrail?<div className="gacha-item-card" style={{maxWidth:260,'--item-color':equippedTrail.color}}><span className="gacha-rarity" style={{color:RARITY_META[equippedTrail.rarity].color}}>{equippedTrail.rarity}</span><ItemArtwork item={equippedTrail}/><strong>{equippedTrail.name}</strong><small>{equippedTrail.desc}</small><em>現在装備中</em></div>:<div className="gacha-empty">足跡アイテムは未装備だよ。</div>}</div>
        <div style={{display:'flex',gap:10,flexWrap:'wrap'}}><button type="button" className="primary-btn" onClick={()=>{setPage('gacha');setGachaTab('collection');}}>🏆 コレクションで装備を変更</button><button type="button" className="gacha-back" onClick={()=>setPage('gacha')}>🎁 ガチャ・交換ショップへ</button></div>
        <p className="gacha-footer-note">装備や車の色はこのブラウザに保存されるよ。ガチャの所持品・装備は別の端末とは共有されないので注意してね。</p>
      </section>
    </div></main>}

    {page === 'sources' && <main className="gacha-page"><div className="gacha-content">
      <div className="gacha-heading"><div><div className="gacha-eyebrow">SOURCES & CREDITS</div><h1>📚 利用サービス・データ出典</h1><p>MOTIONで利用している外部サービス、地図データ、参考情報をまとめています。</p></div><button type="button" className="gacha-back" onClick={()=>setPage('home')}>← メイン画面へ</button></div>
      <section className="gacha-panel" style={{display:'grid',gap:18}}>
        <div><h2>🗺️ 地図・位置検索</h2>
          <div style={{padding:14,borderRadius:12,background:'#20344b',marginTop:10}}>
            <strong>OpenStreetMap</strong><p style={{margin:'6px 0',color:'#c4d0dd',fontSize:13}}>地図タイルと道路・地物データを利用しています。地図上のクレジット表記：© OpenStreetMap contributors。</p>
            <small style={{display:'block',color:'#e8bd83'}}>ライセンス：データはODbL。地図表現はCC BY-SA。</small>
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">著作権・ライセンス・クレジット表記</a>
          </div>
          <div style={{padding:14,borderRadius:12,background:'#20344b',marginTop:10}}>
            <strong>Nominatim（OpenStreetMap）</strong><p style={{margin:'6px 0',color:'#c4d0dd',fontSize:13}}>住所・施設名などの検索に利用しています。リクエストはMOTIONのAPIを経由します。</p>
            <a href="https://operations.osmfoundation.org/policies/nominatim/" target="_blank" rel="noopener noreferrer">Nominatim 利用ポリシー</a>
          </div>
        </div>
        <div><h2>🛣️ ルート検索</h2>
          <div style={{padding:14,borderRadius:12,background:'#20344b',marginTop:10}}>
            <strong>Valhalla</strong><p style={{margin:'6px 0',color:'#c4d0dd',fontSize:13}}>道路ルートの検索エンジンとして利用しています。検索リクエストはMOTIONのAPIを経由します。</p>
            <a href="https://github.com/valhalla/valhalla" target="_blank" rel="noopener noreferrer">Valhalla 公式プロジェクト</a>
          </div>
        </div>
        <div><h2>🗾 市区町村の境界データ</h2>
          <div style={{padding:14,borderRadius:12,background:'#20344b',marginTop:10}}>
            <strong>Japan Municipality Boundaries（geo.maderaojen）</strong><p style={{margin:'6px 0',color:'#c4d0dd',fontSize:13}}>地域ブランドの滞在判定に、市区町村の境界GeoJSONを利用しています。データは国土交通省「国土数値情報（行政区域データ）」を加工して作成されたものです。</p>
            <small style={{display:'block',color:'#e8bd83'}}>データ提供元の表示：国土数値情報 利用約款（CC BY 4.0 相当）</small>
            <p style={{fontSize:12,color:'#c4d0dd',margin:'8px 0 4px'}}>表示する出典：『国土数値情報（行政区域データ）』（国土交通省）を加工して作成。</p>
            <a href="https://geo.maderaojen.me/en/" target="_blank" rel="noopener noreferrer">境界データの配布ページ</a><br/>
            <a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html" target="_blank" rel="noopener noreferrer">国土交通省・行政区域データ</a>
          </div>
        </div>
        <div><h2>🏷️ 地域ブランド情報</h2>
          <div style={{padding:14,borderRadius:12,background:'#20344b',marginTop:10}}>
            <p style={{margin:'0 0 8px',color:'#c4d0dd',fontSize:13}}>コレクションに登録しているブランド名・特産品名は、地域を紹介するための情報です。地域団体商標として登録された名称と、自治体などが紹介する地域の特産品を区別して確認しています。</p>
            <strong style={{display:'block',marginTop:8}}>今回追加したブランドの出典</strong>
            <ul style={{margin:'6px 0 0',paddingLeft:20,color:'#c4d0dd',fontSize:12,lineHeight:1.9}}>
              <li>枝幸ほたて（北海道枝幸町）：<a href="https://www.jpo.go.jp/system/trademark/gaiyo/chidan/document/tiikibrand/guidebook-catalog_2024.pdf" target="_blank" rel="noopener noreferrer">特許庁・地域団体商標ガイドブック</a></li>
              <li>足利銘仙（栃木県足利市）：<a href="https://www.city.ashikaga.tochigi.jp/industory/000061/000327/p002753.html" target="_blank" rel="noopener noreferrer">足利市公式サイト</a> ／ <a href="https://www.jpo.go.jp/system/trademark/gaiyo/chidan/shoukai/ichiran/index.html" target="_blank" rel="noopener noreferrer">特許庁・登録案件一覧</a></li>
              <li>鹿沼組子（栃木県鹿沼市）：<a href="https://www.city.kanuma.tochigi.jp/0658/info-0000011440-0.html" target="_blank" rel="noopener noreferrer">鹿沼市公式サイト</a> ／ <a href="https://www.jpo.go.jp/system/trademark/gaiyo/chidan/shoukai/ichiran/index.html" target="_blank" rel="noopener noreferrer">特許庁・登録案件一覧</a></li>
            </ul>
            <strong style={{display:'block',marginTop:12}}>追加したGI産品の出典</strong>
            <ul style={{margin:'6px 0 0',paddingLeft:20,color:'#c4d0dd',fontSize:12,lineHeight:1.9}}>
              <li>水戸の柔甘ねぎ（水戸市）：<a href="https://www.city.mito.lg.jp/uploaded/life/2430_142534_misc.pdf" target="_blank" rel="noopener noreferrer">水戸市公式資料</a></li>
              <li>かづの牛（鹿角市）：<a href="https://www.city.kazuno.lg.jp/soshiki/norin/kodawarisakumotsusuisin/oshirase/12939.html" target="_blank" rel="noopener noreferrer">鹿角市公式サイト</a></li>
              <li>東根さくらんぼ（東根市）：<a href="https://www.city.higashine.yamagata.jp/section_list/section013/gi_higashine/" target="_blank" rel="noopener noreferrer">東根市公式サイト</a></li>
              <li>大野あさり（廿日市市）：<a href="https://www.city.hatsukaichi.hiroshima.jp/soshiki/29/58261.html" target="_blank" rel="noopener noreferrer">廿日市市公式サイト</a></li>
              <li>福山のくわい（福山市）：<a href="https://www.city.fukuyama.hiroshima.jp/soshiki/nougyoushinkou/190918.html" target="_blank" rel="noopener noreferrer">福山市公式サイト</a></li>
              <li>浜名湖うなぎ（浜松市）：<a href="https://www.city.hamamatsu.shizuoka.jp/shise/koho/koho/hodohappyo/2026/7/1007.html" target="_blank" rel="noopener noreferrer">浜松市公式サイト</a></li>
              <li>枕崎鰹節（枕崎市）：<a href="https://www.city.makurazaki.lg.jp/soshiki/suisan/26199.html" target="_blank" rel="noopener noreferrer">枕崎市公式サイト</a></li>
            </ul>
            <p style={{margin:'10px 0 0',color:'#c4d0dd',fontSize:12}}>GI登録産品の全体確認には<a href="https://www.maff.go.jp/j/shokusan/gi_act/register/pdf/productslist.pdf" target="_blank" rel="noopener noreferrer">農林水産省・GI登録産品一覧</a>を参照します。地域団体商標は<a href="https://www.jpo.go.jp/system/trademark/gaiyo/chidan/shoukai/ichiran/index.html" target="_blank" rel="noopener noreferrer">特許庁・登録案件一覧</a>を参照し、地域との対応は自治体などの公式情報で確認します。</p>
          </div>
        </div>
        <div><h2>🍜 ご当地グルメ情報</h2>
          <div style={{padding:14,borderRadius:12,background:'#20344b',marginTop:10}}>
            <p style={{margin:'0 0 8px',color:'#c4d0dd',fontSize:13}}>グルメ図鑑は47都道府県を対象に、各都道府県の郷土料理・ご当地グルメと主な伝承地域を参考に登録しています。料理の由来や地域との結びつきは、公的な郷土料理データベースや自治体・観光協会の情報を確認しています。</p>
            <strong style={{display:'block',marginTop:8}}>全国の郷土料理データ</strong>
            <ul style={{margin:'6px 0 0',paddingLeft:20,color:'#c4d0dd',fontSize:12,lineHeight:1.9}}>
              <li><a href="https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/index.html" target="_blank" rel="noopener noreferrer">農林水産省「うちの郷土料理」：47都道府県の郷土料理データベース</a></li>
              <li><a href="https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/about/index.html" target="_blank" rel="noopener noreferrer">農林水産省「うちの郷土料理」取組・選定基準</a></li>
              <li><a href="https://www.city.nobeoka.miyazaki.jp/site/miryoku/1298.html" target="_blank" rel="noopener noreferrer">延岡市公式：チキン南蛮は延岡発祥</a></li>
              <li><a href="https://kumamoto-guide.jp/spots/detail/257" target="_blank" rel="noopener noreferrer">熊本市観光ガイド：太平燕</a></li>
              <li><a href="https://www.oarai-info.jp/spot_cat/cat02_01/" target="_blank" rel="noopener noreferrer">大洗観光協会：あんこう鍋などの郷土料理</a></li>
              <li><a href="https://commons.wikimedia.org/" target="_blank" rel="noopener noreferrer">Wikimedia Commons：グルメ図鑑の写真（各画像の詳細ページに作者・ライセンスを表示）</a></li>
            </ul>
            <p style={{margin:'10px 0 0',color:'#c4d0dd',fontSize:12}}>料理名や伝承地域には地域差・諸説があるものもあります。今後も自治体・観光協会などの一次情報を確認しながら追加・見直しを行います。</p>
          </div>
        </div>
        <div><h2>🎵 オーディオ</h2>
          <div style={{padding:14,borderRadius:12,background:'#20344b',marginTop:10}}>
            <strong>YouTube / YouTube IFrame Player API</strong><p style={{margin:'6px 0',color:'#c4d0dd',fontSize:13}}>MOTION Audioの再生にYouTubeの埋め込みプレーヤーを利用しています。</p>
            <a href="https://developers.google.com/youtube/iframe_api_reference" target="_blank" rel="noopener noreferrer">YouTube IFrame Player API リファレンス</a><br/>
            <a href="https://www.youtube.com/playlist?list=PLfbUb1usNvek" target="_blank" rel="noopener noreferrer">利用中のプレイリスト</a>
          </div>
        </div>
        <div><h2>☁️ アプリの公開・開発</h2>
          <div style={{padding:14,borderRadius:12,background:'#20344b',marginTop:10}}>
            <strong>Render</strong><p style={{margin:'6px 0',color:'#c4d0dd',fontSize:13}}>MOTION本体とAPIのホスティングに利用しています。</p><a href="https://render.com/" target="_blank" rel="noopener noreferrer">Render 公式サイト</a>
            <hr style={{border:0,borderTop:'1px solid #526176',margin:'12px 0'}}/>
            <strong>GitHub</strong><p style={{margin:'6px 0',color:'#c4d0dd',fontSize:13}}>ソースコードの管理に利用しています。</p><a href="https://github.com/roorusu-jpg/study-drive-timer" target="_blank" rel="noopener noreferrer">MOTION ソースコード</a>
          </div>
        </div>
        <p style={{borderTop:'1px solid #526176',paddingTop:14,color:'#b7c5d5',fontSize:12,lineHeight:1.7}}>このページは利用サービスや出典の一覧です。各サービスの仕様・利用条件は変更される場合があるため、利用前にリンク先の最新情報も確認してください。新しい外部サービスやデータを追加したときは、このページも更新します。</p>
      </section>
    </div></main>}

    {page === 'help' && <main className="gacha-page"><div className="gacha-content">
      <div className="gacha-heading"><div><div className="gacha-eyebrow">HOW TO USE</div><h1>❔ MOTION 使い方ガイド</h1><p>勉強タイマーからドライブ、記録、友達との共有、カスタマイズまで詳しく解説。</p></div><button type="button" className="gacha-back" onClick={()=>setPage('home')}>← メイン画面へ</button></div>
      <section className="gacha-panel" style={{display:'grid',gap:18}}>
      <div><h2>1. MOTIONとは</h2><p>勉強した時間を、車で日本を旅する時間に変える勉強タイマーだよ。出発地と目的地を決めてドライブを開始すると、勉強時間に応じて地図上の車が進むよ。目的地への到着や途中リタイアのタイミングで勉強記録を残せるよ。</p></div>
      <div><h2>2. 最初の使い方</h2><ol><li>メイン画面で地図と現在の出発地を確認。</li><li>目的地を検索して選び、ルートを作成。</li><li>必要に応じてルート設定や高速道路IC設定を調整。</li><li>「出発する」を押して勉強スタート。勉強時間に応じて車が進むよ。</li></ol></div>
      <div><h2>3. 出発地・目的地・ルート設定</h2><ul><li><b>ドライブ中：</b>走行中の誤操作を防ぐため、目的地変更・住所検索・所要時間検索・IC検索・ルート作成はロックされるよ。到着または休憩してから次のルートを設定してね。</li><li><b>出発地：</b>最初の旅は千葉から。目的地に到着すると、その場所が次の旅の出発地として引き継がれるよ。「旅のスタート地点を設定し直す」で最初の地点からやり直せるよ。</li><li><b>目的地検索：</b>地名、施設名、駅名、住所などで検索できるほか、10分刻みの所要時間検索も使えるよ。たとえば30分を選ぶと、出発地点から25〜35分で着ける観光地・駅・空港・都市などを探せるよ。</li><li><b>高速優先：</b>高速道路を使うルートを優先。</li><li><b>距離優先：</b>距離が短いルートを優先。</li><li><b>一般優先：</b>高速道路を避けるルートを検索。</li><li><b>推奨ルート：</b>検索サービスの推奨ルートを利用。道路状況や検索サービスの都合で、希望と異なる経路になる場合もあるよ。</li><li><b>高速道路のIC設定：</b>自動選択または手動選択。手動では入口ICと出口ICをそれぞれ検索して指定できるよ。IC名だけでなく地名の一部でも検索できる場合があるよ。</li><li>ルート概要で距離・所要時間の目安、道路別距離の内訳を確認できるよ。</li></ul></div>
      <div><h2>4. ドライブタイマー</h2><ol><li>ルートが表示されたら「出発する」を押す。</li><li>タイマーが動き、勉強時間に応じて車がルート上を進むよ。</li><li>道路別の速度目安は高速80km/h、国道・県道60km/h、その他45km/h。</li><li>地図は車を追いかける表示とルート全体を見る表示を切り替えられるよ。</li><li>目的地に到着すると自動で終了し、記録入力画面が開くよ。</li><li>途中で休むときは「休憩」。走行位置と経過時間をそのまま保存し、再開すると続きから走れるよ。</li></ol><p>別アプリに切り替えたり画面を閉じたりしている間も、戻ったときに経過時間を計算して車の位置を更新するよ。ただしバックグラウンド中ずっと車を滑らかに動かし続ける仕組みではないよ。</p></div>
      <div><h2>5. 勉強記録の保存</h2><p>到着後、記録画面で入力できるよ。</p><ul><li><b>勉強した内容：</b>教科名に限らず自由入力。例：数学の二次関数、英単語、過去問。</li><li><b>グラフの色：</b>記録ごとに色を選択。分析グラフや最近の記録で区別しやすくなるよ。</li><li><b>勉強した場所：</b>自宅、図書館など自由入力。</li><li><b>メモ：</b>進み具合や気づいたことを記入。</li></ul><p>「記録して終了」で保存。「記録せず終了」では記録を保存せずに終了するよ。</p></div>
      <div><h2>6. 勉強分析</h2><p>上部の「勉強分析」から開けるよ。日別7日・30日、週別8週、月別12か月のグラフで勉強時間を振り返れるよ。合計勉強時間や最近の勉強記録も確認でき、記録した内容・時間・日付・場所・ルート・メモが表示されるよ。</p></div>
      <div><h2>7. 友達と一緒に勉強</h2><ol><li>メイン画面の「友達と一緒に勉強」でニックネームを入力。</li><li>「自分の車を友達に公開する」をONにする。</li><li>共有中のメンバーは参加者一覧と地図に表示されるよ。</li><li>ドライブを開始すると「勉強中」と表示され、仮想ルート上を車が進むよ。</li><li>共有をOFFにする、または接続が切れると相手の画面から車が消えるよ。</li></ol><p>共有されるのはニックネーム、仮想位置、走行状態、目的地、車の色、ネームフレーム、オーラ、足跡など。GPSや実際の現在地は使わないよ。共有をONにするとアプリ利用者に情報が見えるため、本名・住所・学校名など個人を特定できる情報をニックネームに使わないでね。</p></div>
      <div><h2>8. 車のカスタマイズ</h2><p>車種はガチャで獲得してコレクションから装備。真上から見た車の形が地図とガレージに反映されるよ。ボディカラーは自由に変更でき、共有中の友達の画面にも反映されるよ。車種による走行性能の違いはないよ。</p></div>
      <div><h2>9. ガチャ・交換ショップ・コレクション</h2><ul><li><b>ポイント：</b>勉強1分につき1pt。1時間で60pt。</li><li><b>ガチャ：</b>1回100pt、10連1,000pt。10連はSR以上が最低1個確定。</li><li><b>排出率：</b>N 50%、R 30%、SR 15%、SSR 4%、UR 1%。</li><li><b>アイテム：</b>実在車種10台、ネームフレーム、オーラ、足跡。車はガチャで獲得してガレージから装備できるよ。全車種で走行性能は共通だよ。フレームは車の上や参加者一覧、オーラは車の周囲、足跡は走行した道に表示されるよ。</li><li><b>重複：</b>N 1、R 3、SR 10、SSR 30、UR 100交換ptに変換。</li><li><b>ショップ価格：</b>N 10、R 30、SR 100、SSR 300、UR 1,000交換pt。</li><li><b>装備：</b>コレクションから所持アイテムを確認して装備。それぞれの種類から1つずつ装備できるよ。</li></ul></div>
      <div><h2>10. 入試カウントダウン</h2><p>メイン画面に「私立入試まで（1月17日）」と「公立入試まで（2月17日）」の2つのカウントダウンを表示。日・時・分・秒単位で残り時間を確認できるよ。</p></div>
      <div><h2>11. 保存されるデータと注意</h2><ul><li>ドライブ状態や車の色、ガチャポイント・所持アイテム・装備など一部の情報は利用中のブラウザに保存されるよ。</li><li>ガチャのポイント・アイテム・装備はブラウザごとに保存され、別端末とは共有されないよ。</li><li>勉強記録はブラウザごとの識別情報に紐づく仕組みで、ログインアカウントによる個人別管理ではないよ。ブラウザデータ削除や端末変更には注意してね。</li><li>友達との共有にはネット接続が必要。サーバーの起動に少し時間がかかる場合があるよ。</li><li>地図・ルート検索は外部サービスを利用しているため、通信状況やサービス側の状態で検索に失敗することがあるよ。</li></ul></div>
      <div><h2>12. 困ったとき</h2><ul><li><b>目的地が見つからない：</b>地名を短くする、施設名や住所で検索する。</li><li><b>ICが見つからない：</b>IC名ではなく地名の一部で検索する。</li><li><b>友達が表示されない：</b>ニックネーム入力と共有ON、通信状態を確認。</li><li><b>変更が反映されない：</b>少し待ってからページを再読み込み。</li><li><b>タイマーや車の位置がおかしい：</b>ページを再読み込みして状態を確認。</li></ul></div>
      <p style={{borderTop:'1px solid #526176',paddingTop:14,color:'#b7c5d5'}}>勉強が主役、ドライブは続けるための楽しみ。無理のないペースで毎日の積み重ねに使ってね！</p>
      </section></div></main>}

    {page === 'leaderboard' && <main className="gacha-page"><div className="gacha-content">
      <div className="gacha-heading"><div><div className="gacha-eyebrow">GLOBAL STUDY RANKING</div><h1>🏆 勉強時間ランキング</h1><p>MOTIONを使うみんなの勉強時間ランキング。期間ごとの合計時間で順位が決まるよ。</p></div><button type="button" className="gacha-back" onClick={()=>setPage('home')}>← メイン画面へ</button></div>
      <section className="gacha-panel" style={{display:'grid',gap:16}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:7}}>
          {[['day','日別'],['week','週別'],['month','月別'],['total','総合']].map(([value,label])=><button key={value} type="button" onClick={()=>setLeaderboardPeriod(value)} style={{padding:'11px 5px',borderRadius:10,border:leaderboardPeriod===value?'1px solid #f2b477':'1px solid #526176',background:leaderboardPeriod===value?'#e9a15d':'#24364d',color:leaderboardPeriod===value?'#182538':'#fff',fontWeight:800,fontSize:13}}>{label}</button>)}
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
          <div><strong style={{fontSize:16}}>{({day:'今日のランキング',week:'今週のランキング',month:'今月のランキング',total:'これまでの総合ランキング'})[leaderboardPeriod]}</strong><small style={{display:'block',color:'#aebdce',marginTop:4}}>日本時間基準・勉強記録の合計</small></div>
          <button type="button" className="gacha-back" disabled={leaderboardLoading} onClick={()=>setLeaderboardReload(value=>value+1)}>↻ 更新</button>
        </div>
        {leaderboardLoading?<div className="gacha-empty">ランキングを読み込み中…</div>:leaderboardMessage?<div className="gacha-empty">{leaderboardMessage}</div>:leaderboardRows.length===0?<div className="gacha-empty">まだランキングデータがないよ。勉強記録を保存すると、ここに表示されるよ！</div>:
          <div style={{display:'grid',gap:8}}>
            {leaderboardRows.map((row,index)=>{
              const hours=Math.floor(Number(row.studySeconds||0)/3600);
              const minutes=Math.floor(Number(row.studySeconds||0)%3600/60);
              const seconds=Number(row.studySeconds||0)%60;
              const mine=row.ownerId===sessionId;
              const medal=index===0?'🥇':index===1?'🥈':index===2?'🥉':String(index+1);
              return <div key={row.ownerId} role="button" tabIndex={0} aria-label={row.nickname||'プレイヤー'} onClick={()=>setSelectedLeaderboardPlayer({ownerId:row.ownerId,nickname:row.nickname||'ゲスト'})} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setSelectedLeaderboardPlayer({ownerId:row.ownerId,nickname:row.nickname||'ゲスト'});}}} style={{display:'grid',gridTemplateColumns:'48px minmax(0,1fr) auto',alignItems:'center',gap:10,padding:'13px 12px',borderRadius:12,border:mine?'1px solid #e9a15d':'1px solid #34465c',background:mine?'#3b3040':'#17283d',cursor:'pointer',transition:'border-color .15s,transform .15s'}}>
                <div style={{fontSize:index<3?25:16,fontWeight:900,textAlign:'center',color:'#f2c58f'}}>{medal}</div>
                <div style={{minWidth:0}}><strong style={{display:'block',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{row.nickname||'ゲスト'}</strong><small style={{color:'#aebdce'}}>{mine?'あなた':'勉強を積み重ね中'}</small></div>
                <div style={{textAlign:'right',whiteSpace:'nowrap'}}><strong style={{color:'#f2b477',fontSize:15}}>{hours}時間{minutes}分</strong><small style={{display:'block',color:'#aebdce',fontSize:10}}>{seconds}秒</small></div>
              </div>;
            })}
          </div>}
        <div style={{borderTop:'1px solid #34465c',paddingTop:12,color:'#aebdce',fontSize:12,lineHeight:1.7}}>
          <p>・ランキングは勉強記録を保存したブラウザ単位で集計するよ。</p>
          <p>・ニックネームはランキングに公開されるよ。個人が特定できる名前や情報は使わないでね。</p>
          <p>・ログイン認証のないランキングなので、記録の正確性を完全に保証するものではないよ。</p>
        </div>
      </section>
      {selectedLeaderboardPlayer&&<div role="presentation" onClick={()=>setSelectedLeaderboardPlayer(null)} style={{position:'fixed',inset:0,zIndex:2600,background:'rgba(3,8,16,.78)',display:'grid',placeItems:'center',padding:14}}>
        <section role="dialog" aria-modal="true" aria-label="プレイヤー詳細" onClick={event=>event.stopPropagation()} style={{width:'min(100%,560px)',maxHeight:'85dvh',overflowY:'auto',background:'#17283d',border:'1px solid #526176',borderRadius:18,padding:20,boxShadow:'0 20px 60px rgba(0,0,0,.45)'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,marginBottom:14}}>
            <div><small style={{color:'#e9a15d',fontWeight:800,letterSpacing:1}}>PLAYER PROFILE</small><h2 style={{margin:'4px 0 0',fontSize:22}}>{selectedLeaderboardPlayer.nickname}</h2></div>
            <button type="button" className="gacha-back" onClick={()=>setSelectedLeaderboardPlayer(null)}>✕ 閉じる</button>
          </div>
          {leaderboardProfileLoading?<div className="gacha-empty">詳細を読み込み中…</div>:leaderboardProfileMessage?<div className="gacha-empty">{leaderboardProfileMessage}</div>:leaderboardPlayerProfile&&<>
            <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:9,marginBottom:18}}>
              <div style={{background:'#22364d',borderRadius:12,padding:13}}><small style={{color:'#aebdce'}}>勉強時間</small><strong style={{display:'block',fontSize:20,color:'#f2b477',marginTop:5}}>{Math.floor(Number(leaderboardPlayerProfile.studySeconds||0)/3600)}時間{Math.floor(Number(leaderboardPlayerProfile.studySeconds||0)%3600/60)}分</strong></div>
              <div style={{background:'#22364d',borderRadius:12,padding:13}}><small style={{color:'#aebdce'}}>勉強回数</small><strong style={{display:'block',fontSize:20,marginTop:5}}>{Number(leaderboardPlayerProfile.sessionCount||0)}回</strong></div>
              <div style={{background:'#22364d',borderRadius:12,padding:13}}><small style={{color:'#aebdce'}}>走行距離</small><strong style={{display:'block',fontSize:20,marginTop:5}}>{Number(leaderboardPlayerProfile.distanceKm||0).toFixed(1)} km</strong></div>
              <div style={{background:'#22364d',borderRadius:12,padding:13}}><small style={{color:'#aebdce'}}>集計期間</small><strong style={{display:'block',fontSize:17,marginTop:5}}>{{day:'今日',week:'今週',month:'今月',total:'総合'}[leaderboardPeriod]}</strong></div>
            </div>
            <h3 style={{fontSize:16,margin:'0 0 10px'}}>📚 項目別の勉強時間</h3>
            {leaderboardPlayerProfile.subjects?.length?leaderboardPlayerProfile.subjects.map(subject=><div key={subject.subject} style={{display:'flex',justifyContent:'space-between',gap:12,padding:'9px 0',borderBottom:'1px solid #34465c'}}><span>{subject.subject}</span><strong style={{color:'#f2b477',whiteSpace:'nowrap'}}>{Math.floor(Number(subject.studySeconds||0)/3600)}時間{Math.floor(Number(subject.studySeconds||0)%3600/60)}分</strong></div>):<p style={{color:'#aebdce'}}>この期間の記録はまだないよ。</p>}
            <h3 style={{fontSize:16,margin:'18px 0 10px'}}>🕒 最近の勉強記録</h3>
            {leaderboardPlayerProfile.recentRecords?.length?leaderboardPlayerProfile.recentRecords.map((record,index)=><div key={record.endedAt+'-'+index} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,padding:'9px 0',borderBottom:'1px solid #34465c'}}><div><strong>{record.subject}</strong><small style={{display:'block',color:'#aebdce',marginTop:3}}>{record.endedAt?new Date(record.endedAt).toLocaleDateString('ja-JP'):''}</small></div><strong style={{color:'#f2b477',whiteSpace:'nowrap'}}>{Math.floor(Number(record.durationSeconds||0)/3600)}時間{Math.floor(Number(record.durationSeconds||0)%3600/60)}分</strong></div>):<p style={{color:'#aebdce'}}>最近の記録はまだないよ。</p>}
          </>}
          <p style={{fontSize:11,color:'#8294a9',lineHeight:1.6,margin:'16px 0 0'}}>公開プロフィールには勉強時間・教科・回数・走行距離のみ表示され、メモや場所などの個人情報は表示されないよ。</p>
        </section>
      </div>}
    </div></main>}

    {page === 'analytics' && <main className="layout" style={{display:'block',maxWidth:1000,margin:'0 auto'}}>
      <section className="main-column">
        <div className="welcome"><div><p className="eyebrow">STUDY ANALYTICS</p><h1>勉強の<em>記録</em>を振り返ろう。</h1><p className="subcopy">日別・週別の勉強時間をチェック。</p></div><div className="road-art">📊</div></div>
                <div className="panel" style={{padding:18,marginBottom:16}}>
          <div className="panel-title"><span className="panel-icon">📊</span><div><h2>勉強記録・分析</h2><p>ドライブごとの勉強時間を振り返ろう</p></div></div>
          <button type="button" onClick={()=>{setStudyReportDate(new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'}));setStudyReportMessage('');setRecordSubject('国語');setRecordColor(RECORD_COLORS[0].value);setRecordLocation('');setRecordNote('');setStudyReportOpen(true);}} style={{width:'100%',marginTop:12,padding:13,border:0,borderRadius:10,background:'#e9a15d',color:'#182538',fontWeight:800,fontSize:14,cursor:'pointer'}}>＋ 勉強時間を報告</button>
          <div style={{display:'flex',gap:6,margin:'12px 0'}}>
            <button type="button" onClick={()=>setRecordsPeriod('7')} style={{flex:1,padding:9,borderRadius:9,border:0,background:recordsPeriod==='7'?'#e9a15d':'#24364d',color:'#fff',fontSize:12}}>日別・7日</button>
            <button type="button" onClick={()=>setRecordsPeriod('30')} style={{flex:1,padding:9,borderRadius:9,border:0,background:recordsPeriod==='30'?'#e9a15d':'#24364d',color:'#fff',fontSize:12}}>日別・30日</button>
            <button type="button" onClick={()=>setRecordsPeriod('weekly')} style={{flex:1,padding:9,borderRadius:9,border:0,background:recordsPeriod==='weekly'?'#e9a15d':'#24364d',color:'#fff',fontSize:12}}>週別・8週</button>
            <button type="button" onClick={()=>setRecordsPeriod('monthly')} style={{flex:1,padding:9,borderRadius:9,border:0,background:recordsPeriod==='monthly'?'#e9a15d':'#24364d',color:'#fff',fontSize:12}}>月別・12か月</button>
          </div>
          <div style={{display:'flex',alignItems:'end',gap:5,height:118,padding:'8px 2px 0',borderBottom:'1px solid #526176'}}>
            {chartDays.map(day=><button key={day.key} type="button" onClick={()=>setSelectedChartKey(day.key)} aria-label={day.key+'の項目別統計を表示'} title={day.key+'：'+Math.floor(day.seconds/3600)+'時間'+Math.floor(day.seconds%3600/60)+'分'} style={{flex:1,height:'100%',display:'flex',flexDirection:'column',justifyContent:'end',alignItems:'center',gap:5,minWidth:0,padding:0,border:0,background:'transparent',color:'inherit',cursor:'pointer',outline:selectedChartDay?.key===day.key?'1px solid #f2b477':'none',borderRadius:5}}>
              <div style={{width:'75%',height:Math.max(day.seconds?5:2,day.seconds/chartMax*88),background:day.seconds?'transparent':'#34465c',borderRadius:'5px 5px 0 0',display:'flex',flexDirection:'column-reverse',overflow:'hidden'}}>{day.seconds>0&&day.colorSeconds.map((seconds,index)=>seconds>0?<div key={RECORD_COLORS[index].value} style={{height:(seconds/day.seconds*100)+'%',background:RECORD_COLORS[index].value,minHeight:1}}/>:null)}</div>
              <small style={{fontSize:10,color:'#aebdce'}}>{day.label}</small>
            </button>)}
          </div>
          <div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:10}}>{RECORD_COLORS.map(color=><span key={color.value} style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:11,color:'#c4d0dd'}}><i style={{width:9,height:9,borderRadius:3,background:color.value}}/>{color.name}</span>)}</div>
          {selectedChartDay&&<div style={{marginTop:14,padding:13,borderRadius:12,background:'#101f32',border:'1px solid #526176'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}><strong>{monthlyMode?selectedChartDay.label+'の項目別統計':weeklyMode?selectedChartDay.label+'週の項目別統計':selectedChartDay.key+'の項目別統計'}</strong><span style={{fontSize:12,color:'#f2b477'}}>合計 {Math.floor(selectedChartDay.seconds/3600)}時間{Math.floor(selectedChartDay.seconds%3600/60)}分</span></div>
            <div style={{display:'grid',gap:9,marginTop:12}}>{RECORD_COLORS.map(color=>{const seconds=selectedChartDay.colorSeconds[RECORD_COLORS.indexOf(color)]||0;const percent=selectedChartDay.seconds?seconds/selectedChartDay.seconds*100:0;return <div key={color.value} style={{display:'grid',gridTemplateColumns:'52px minmax(0,1fr) auto',alignItems:'center',gap:8}}><strong style={{fontSize:12,color:color.value}}>{color.name}</strong><div style={{height:9,borderRadius:10,background:'#34465c',overflow:'hidden'}}><div style={{width:percent+'%',height:'100%',background:color.value,borderRadius:10}}/></div><span style={{fontSize:11,color:'#c4d0dd',whiteSpace:'nowrap'}}>{Math.floor(seconds/3600)}時間{Math.floor(seconds%3600/60)}分</span></div>})}</div>
            <small style={{display:'block',marginTop:9,color:'#9fb0c2'}}>グラフの棒をタップすると、その期間の項目別内訳に切り替わるよ。</small>
          </div>}
          <div style={{marginTop:12,display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
            <span style={{color:'#aebdce',fontSize:12}}>表示期間の合計</span><strong>{Math.floor(chartDays.reduce((s,d)=>s+d.seconds,0)/3600)}時間{Math.floor(chartDays.reduce((s,d)=>s+d.seconds,0)%3600/60)}分</strong>
          </div>
          <div style={{marginTop:8,display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
            <span style={{color:'#aebdce',fontSize:12}}>全記録の合計</span><strong>{Math.floor(totalStudySeconds/3600)}時間{Math.floor(totalStudySeconds%3600/60)}分</strong>
          </div>
          <div style={{marginTop:16,borderTop:'1px solid #34465c',paddingTop:12}}>
            <strong>最近の勉強記録</strong>
            {studyRecords.length===0?<p className="empty-history">ドライブを終了すると、ここに記録が表示されるよ。</p>:studyRecords.slice(0,8).map(record=><div key={record.id} style={{padding:'10px 0 10px 9px',borderBottom:'1px solid #34465c',borderLeft:'3px solid '+(record.color||recordColors[record.id]||RECORD_COLORS[0].value)}}>
              <div style={{display:'flex',justifyContent:'space-between',gap:8,alignItems:'center'}}><strong style={{fontSize:13}}>{record.subject||'内容未入力'}</strong><b style={{fontSize:12,color:'#f2b477'}}>{Math.floor(record.durationSeconds/3600)}時間{Math.floor(record.durationSeconds%3600/60)}分</b></div>
              <small style={{display:'block',color:'#aebdce',marginTop:3}}>{new Date(record.endedAt).toLocaleDateString('ja-JP')}・{record.location||'場所未入力'}・{record.fromName} → {record.toName}</small>
              {record.note&&<small style={{display:'block',color:'#c4d0dd',marginTop:3}}>{record.note}</small>}
            </div>)}
          </div>
          {recordMessage&&<p className="address-message">{recordMessage}</p>}
        </div>

      </section>
    </main>}
    {studyReportOpen&&<div style={{position:'fixed',inset:0,zIndex:2100,background:'rgba(4,10,20,.84)',display:'grid',placeItems:'center',padding:16}}>
      <div role="dialog" aria-modal="true" aria-label="勉強時間を報告" style={{width:'min(100%,480px)',maxHeight:'90vh',overflowY:'auto',background:'#14243a',color:'#f4f7fb',border:'1px solid #526176',borderRadius:18,padding:20,boxShadow:'0 20px 60px rgba(0,0,0,.45)'}}>
        <div style={{fontSize:12,color:'#f2b477',letterSpacing:2}}>STUDY TIME REPORT</div>
        <h2 style={{margin:'6px 0 4px'}}>勉強時間を報告</h2>
        <p style={{margin:'0 0 16px',color:'#b7c5d5',fontSize:13}}>ドライブを使わずに勉強した時間も記録できるよ。</p>
        <label style={{display:'block',fontSize:13,marginBottom:12}}>勉強した日
          <input type="date" value={studyReportDate} max={new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'})} onChange={e=>setStudyReportDate(e.target.value)} style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff'}}/>
        </label>
        <div style={{fontSize:13,marginBottom:6}}>勉強時間</div>
        <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:12}}>
          <label style={{flex:1,fontSize:12,color:'#b7c5d5'}}>時間<input type="number" min="0" max="168" value={studyReportHours} onChange={e=>setStudyReportHours(e.target.value)} style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:5,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff'}}/></label>
          <label style={{flex:1,fontSize:12,color:'#b7c5d5'}}>分<input type="number" min="0" max="59" value={studyReportMinutes} onChange={e=>setStudyReportMinutes(e.target.value)} style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:5,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff'}}/></label>
        </div>
        <label style={{display:'block',fontSize:13,marginBottom:12}}>勉強した項目
          <select value={recordSubject} onChange={e=>{setRecordSubject(e.target.value);const selected=RECORD_COLORS.find(c=>c.name===e.target.value);if(selected)setRecordColor(selected.value);}} style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff'}}>
            {RECORD_COLORS.map(subject=><option key={subject.value} value={subject.name}>{subject.name}</option>)}
          </select>
        </label>
        <div style={{marginBottom:14}}><div style={{fontSize:13,marginBottom:8}}>グラフの色</div><div style={{display:'flex',gap:10,flexWrap:'wrap'}}>{RECORD_COLORS.map(color=><button key={color.value} type="button" aria-label={color.name} title={color.name} onClick={()=>setRecordColor(color.value)} style={{width:34,height:34,borderRadius:50,background:color.value,border:recordColor===color.value?'3px solid #fff':'2px solid #526176',cursor:'pointer'}}/>)}<span style={{alignSelf:'center',fontSize:12,color:'#b7c5d5'}}>{RECORD_COLORS.find(color=>color.value===recordColor)?.name}</span></div></div>
        <label style={{display:'block',fontSize:13,marginBottom:12}}>勉強した場所（任意）
          <input value={recordLocation} onChange={e=>setRecordLocation(e.target.value)} maxLength={200} placeholder="例：自宅、図書館、学校" style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff'}}/>
        </label>
        <label style={{display:'block',fontSize:13,marginBottom:12}}>メモ（任意）
          <textarea value={recordNote} onChange={e=>setRecordNote(e.target.value)} maxLength={500} rows={3} placeholder="勉強した内容や進み具合など" style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff',resize:'vertical'}}/>
        </label>
        {studyReportMessage&&<p style={{color:'#ffbd8a',fontSize:13}}>{studyReportMessage}</p>}
        <div style={{display:'flex',gap:8,marginTop:16}}>
          <button type="button" disabled={studyReportSaving} onClick={saveManualStudyReport} style={{flex:1,padding:12,border:0,borderRadius:9,background:'#e9a15d',color:'#182538',fontWeight:700}}>{studyReportSaving?'保存中…':'報告を保存'}</button>
          <button type="button" disabled={studyReportSaving} onClick={()=>setStudyReportOpen(false)} style={{padding:12,border:'1px solid #718096',borderRadius:9,background:'transparent',color:'#d8e1ec'}}>キャンセル</button>
        </div>
      </div>
    </div>}
    {pendingTrip&&<div style={{position:'fixed',inset:0,zIndex:2000,background:'rgba(4,10,20,.82)',display:'grid',placeItems:'center',padding:16}}>
      <div role="dialog" aria-modal="true" aria-label="勉強記録" style={{width:'min(100%,480px)',maxHeight:'90vh',overflowY:'auto',background:'#14243a',color:'#f4f7fb',border:'1px solid #526176',borderRadius:18,padding:20,boxShadow:'0 20px 60px rgba(0,0,0,.45)'}}>
        <div style={{fontSize:12,color:'#f2b477',letterSpacing:2}}>STUDY SESSION COMPLETE</div>
        <h2 style={{margin:'6px 0 4px'}}>勉強を記録しよう</h2>
        <p style={{margin:'0 0 16px',color:'#b7c5d5',fontSize:13}}>{pendingTrip.reason}・{Math.floor(pendingTrip.durationSeconds/3600)}時間{Math.floor(pendingTrip.durationSeconds%3600/60)}分・{pendingTrip.km.toFixed(1)} km</p>
        <label style={{display:'block',fontSize:13,marginBottom:12}}>勉強した項目
          <select value={recordSubject} onChange={e=>{setRecordSubject(e.target.value);const selected=RECORD_COLORS.find(c=>c.name===e.target.value);if(selected)setRecordColor(selected.value);}} style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff'}}>
            {RECORD_COLORS.map(subject=><option key={subject.value} value={subject.name}>{subject.name}</option>)}
          </select>
        </label>
        <div style={{marginBottom:14}}><div style={{fontSize:13,marginBottom:8}}>グラフの色</div><div style={{display:'flex',gap:10,flexWrap:'wrap'}}>{RECORD_COLORS.map(color=><button key={color.value} type="button" aria-label={color.name} title={color.name} onClick={()=>setRecordColor(color.value)} style={{width:34,height:34,borderRadius:50,background:color.value,border:recordColor===color.value?'3px solid #fff':'2px solid #526176',outline:recordColor===color.value?'2px solid '+color.value:'none',cursor:'pointer'}}/>)}<span style={{alignSelf:'center',fontSize:12,color:'#b7c5d5'}}>{RECORD_COLORS.find(color=>color.value===recordColor)?.name}</span></div></div>
        <label style={{display:'block',fontSize:13,marginBottom:12}}>勉強した場所（自由入力）
          <input value={recordLocation} onChange={e=>setRecordLocation(e.target.value)} maxLength={200} placeholder="例：自宅、図書館、学校" style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff'}}/>
        </label>
        <label style={{display:'block',fontSize:13,marginBottom:12}}>メモ（任意）
          <textarea value={recordNote} onChange={e=>setRecordNote(e.target.value)} maxLength={500} rows={3} placeholder="今日の気づきや進み具合など" style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:11,borderRadius:8,border:'1px solid #526176',background:'#0d1929',color:'#fff',resize:'vertical'}}/>
        </label>
        {recordMessage&&<p style={{color:'#ffbd8a',fontSize:13}}>{recordMessage}</p>}
        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:16}}>
          <button type="button" disabled={recordSaving} onClick={saveStudyRecord} style={{flex:1,padding:12,border:0,borderRadius:9,background:'#e9a15d',color:'#182538',fontWeight:700}}>{recordSaving?'保存中…':'記録して終了'}</button>
          <button type="button" disabled={recordSaving} onClick={completePendingTrip} style={{padding:12,border:'1px solid #718096',borderRadius:9,background:'transparent',color:'#d8e1ec'}}>記録せず終了</button>
        </div>
      </div>
    </div>}
    <footer>MOTION <span>小さな一歩が、遠くの景色につながる。</span><span>VERSION 1.0.0</span></footer>
  </div>;
}
export default App;
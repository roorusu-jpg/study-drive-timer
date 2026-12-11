const PRECISION = 1e6;

export function encodePolyline6(points) {
  if (!Array.isArray(points) || points.length < 2) throw new Error('Polyline6には2点以上必要です');
  let previousLat = 0;
  let previousLon = 0;
  let output = '';
  const encodeValue = value => {
    let encoded = value < 0 ? ~(value << 1) : (value << 1);
    while (encoded >= 0x20) {
      output += String.fromCharCode((0x20 | (encoded & 0x1f)) + 63);
      encoded >>= 5;
    }
    output += String.fromCharCode(encoded + 63);
  };
  for (const point of points) {
    if (!Number.isFinite(point?.lat) || !Number.isFinite(point?.lon)) throw new Error('座標が不正です');
    const lat = Math.round(point.lat * PRECISION);
    const lon = Math.round(point.lon * PRECISION);
    encodeValue(lat - previousLat);
    encodeValue(lon - previousLon);
    previousLat = lat;
    previousLon = lon;
  }
  return output;
}

export function decodePolyline6(encoded) {
  if (typeof encoded !== 'string' || !encoded) throw new Error('Polyline6が空です');
  let index = 0;
  let lat = 0;
  let lon = 0;
  const points = [];
  const readValue = () => {
    let result = 0;
    let shift = 0;
    let byte;
    do {
      if (index >= encoded.length) throw new Error('Polyline6が途中で終了しました');
      byte = encoded.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) throw new Error('Polyline6に不正な文字があります');
      result |= (byte & 0x1f) << shift;
      shift += 5;
      if (shift > 30) throw new Error('Polyline6の値が大きすぎます');
    } while (byte >= 0x20);
    return (result & 1) ? ~(result >> 1) : (result >> 1);
  };
  while (index < encoded.length) {
    lat += readValue();
    lon += readValue();
    points.push({ lat: lat / PRECISION, lon: lon / PRECISION });
  }
  if (points.length < 2) throw new Error('Polyline6の点数が不足しています');
  return points;
}

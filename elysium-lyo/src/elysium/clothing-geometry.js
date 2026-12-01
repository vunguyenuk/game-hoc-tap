// Cắt bề mặt theo bind pose, không theo ranh giới xương đang tác động mạnh nhất.
export function clothingPlanes(kind) {
  if (kind === 'shirt') return [p => p[1] - 110, p => 163 - p[1],
    p => Math.max(29 - Math.abs(p[0]), 0.8 * (p[1] - 136) - 0.6 * (Math.abs(p[0]) - 36))];
  return [p => p[1] - 60, p => 111 - p[1], p => 32 - Math.abs(p[0])];
}

function interpolate(a, b, t) {
  const mix = key => a[key].map((value, i) => value + (b[key][i] - value) * t);
  const influence = new Map();
  for (const [vertex, factor] of [[a, 1 - t], [b, t]]) vertex.bones.forEach((bone, i) => {
    influence.set(bone, (influence.get(bone) || 0) + vertex.weights[i] * factor);
  });
  const top = [...influence].sort((a, b) => b[1] - a[1]).slice(0, 4);
  while (top.length < 4) top.push([0, 0]);
  const total = top.reduce((sum, item) => sum + item[1], 0) || 1;
  const normal = mix('normal'), length = Math.hypot(...normal) || 1;
  return { position: mix('position'), normal: normal.map(n => n / length), uv: mix('uv'),
    bones: top.map(item => item[0]), weights: top.map(item => item[1] / total) };
}

export function clipPolygon(polygon, distance) {
  const result = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const da = distance(a.position), db = distance(b.position);
    if (da >= 0) result.push(a);
    if ((da >= 0) !== (db >= 0)) result.push(interpolate(a, b, da / (da - db)));
  }
  return result;
}

export function buildClothingGeometry(base, kind) {
  const a = base.attributes, index = base.index, planes = clothingPlanes(kind);
  const arrays = { position: [], normal: [], uv: [], skinIndex: [], skinWeight: [], lyoCloth: [] };
  const read = i => ({ position: [a.position.getX(i), a.position.getY(i), a.position.getZ(i)],
    normal: [a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)], uv: [a.uv.getX(i), a.uv.getY(i)],
    bones: [0, 1, 2, 3].map(k => a.skinIndex.array[i * 4 + k]), weights: [0, 1, 2, 3].map(k => a.skinWeight.array[i * 4 + k]) });
  const emit = (vertex, inset = false) => {
    const p = vertex.position, offset = inset ? 0.35 : kind === 'shirt' ? 1.65 : 1.3;
    arrays.position.push(...p.map((n, i) => n + vertex.normal[i] * offset));
    arrays.normal.push(...vertex.normal); arrays.uv.push(...vertex.uv);
    arrays.skinIndex.push(...vertex.bones); arrays.skinWeight.push(...vertex.weights);
    const edge = Math.min(...planes.map(plane => Math.max(0, plane(p))));
    const flutter = 0.06 + 0.94 * Math.max(0, 1 - edge / 13);
    arrays.lyoCloth.push(flutter, Number(edge < 1.3 || inset));
  };
  const total = index ? index.count : a.position.count;
  for (let i = 0; i < total; i += 3) {
    let polygon = [0, 1, 2].map(k => read(index ? index.getX(i + k) : i + k));
    for (const plane of planes) { polygon = clipPolygon(polygon, plane); if (polygon.length < 3) break; }
    if (polygon.length < 3) continue;
    for (let k = 1; k < polygon.length - 1; k++) [polygon[0], polygon[k], polygon[k + 1]].forEach(v => emit(v));
    for (let k = 0; k < polygon.length; k++) {
      const v = polygon[k], w = polygon[(k + 1) % polygon.length];
      if (!planes.some(plane => Math.abs(plane(v.position)) < 1e-4 && Math.abs(plane(w.position)) < 1e-4)) continue;
      // Dải mép có bề dày ở cổ, tay, gấu áo và ống quần.
      emit(v); emit(w); emit(w, true); emit(v); emit(w, true); emit(v, true);
    }
  }
  const geometry = base.clone();
  for (const key of Object.keys(geometry.attributes)) geometry.deleteAttribute(key);
  geometry.setIndex(null); geometry.clearGroups(); geometry.setDrawRange(0, Infinity);
  const Attribute = a.position.constructor;
  for (const [name, values] of Object.entries(arrays)) {
    geometry.setAttribute(name, new Attribute(new Float32Array(values), ['position', 'normal'].includes(name) ? 3 : name === 'uv' || name === 'lyoCloth' ? 2 : 4));
  }
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return geometry;
}

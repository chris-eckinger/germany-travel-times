// The hexagons drawn by the graphics processor (WebGL 2) as a custom layer of the map library. Per tile it holds six bytes: the place within
// a group of neighbouring tiles (2 x 16 bits), the size and the number of its colour. Moving and zooming the map needs no work from the page;
// new colours are one byte per tile. Where it cannot run it calls onFailure: the page then paints its canvas (mapview.js).
//   tiles: { count, longitudeE7, latitudeE7, isFine or undefined, low }; cornersOf(tile), parentCornersOf(tile): longitude and Mercator height in turn.
const LEFT_OUT = 39;                                                // a colour number that stays without a colour
const GROUP = 8192, WIDEST_GROUP = 0.0025;                         // tiles per group; its width as a share of the world (100 km at the equator)
// Between the two shaders goes only one number per tile (and its corner for quads): older Mali processors have a fixed store of 180 MB for what the
// vertices of one picture hand over, which millions of tiles with a dozen numbers each would fill. The rest is looked up per pixel.
const VERTEX = (quads) => `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec2 place; layout(location=1) in uint size; layout(location=2) in uint colourNumber;
uniform vec2 origin, span, halfScreen; uniform vec2 reach[2]; uniform vec4 colours[40];
flat out uint which; ${quads ? "out vec2 corner;" : ""}
void main() {
  which = colourNumber | (size << 8u); vec2 middle = origin + place * span; gl_PointSize = 1.0;
  if (colours[colourNumber].a == 0.0) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); ${quads ? "corner = vec2(0.0);" : ""} return; }
  ${quads ? "corner = vec2(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1) * 2.0 - 1.0) * reach[size]; middle += corner;" : "gl_PointSize = max(1.0, 2.0 * max(reach[size].x, reach[size].y));"}
  gl_Position = vec4(middle / halfScreen * vec2(1.0, -1.0), 0.0, 1.0);
}`;
const FRAGMENT = (quads) => `#version 300 es
precision highp float; precision highp int;
flat in uint which; ${quads ? "in vec2 corner;" : ""}
uniform vec4 colours[40]; uniform vec3 across[2], down[2]; uniform vec2 reach[2]; uniform float widened, lineWidth; uniform vec4 lineColour; out vec4 painted;
void main() {
  painted = colours[which & 255u]; uint kind = which >> 8u;
  ${quads ? "vec2 at = corner;" : "float pointSize = 2.0 * max(reach[kind].x, reach[kind].y); if (pointSize <= 2.0) return; vec2 at = (gl_PointCoord - 0.5) * pointSize;"}
  vec3 normalsAcross = across[kind], normalsDown = down[kind], beside = abs(at.x * normalsAcross + at.y * normalsDown), lengths = sqrt(normalsAcross * normalsAcross + normalsDown * normalsDown);
  vec3 outside = (beside - 1.0) / lengths;                       // pixels beyond each pair of edges
  float farthest = max(outside.x, max(outside.y, outside.z));
  if (farthest > widened) discard;
  if (lineWidth > 0.0) painted.rgb = mix(painted.rgb, lineColour.rgb, lineColour.a * clamp(farthest + 0.5 * lineWidth + 0.5, 0.0, 1.0));
}`;
const SHEET_VERTEX = `#version 300 es
out vec2 at; void main() { at = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0; gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0); }`;
const SHEET_FRAGMENT = `#version 300 es
precision mediump float; in vec2 at; uniform sampler2D picture; uniform float opacity; out vec4 painted; void main() { painted = texture(picture, at) * opacity; }`;

const mercatorAcross = (longitude) => (longitude + 180) / 360, mercatorDown = (height) => 0.5 - height / (2 * Math.PI);
export function createHexagonLayer(map, tiles, heights, cornersOf, parentCornersOf, { opacity, lines, layerId = "hexagons-by-graphics", onFailure = () => {} }) {
  // Groups of tiles that follow each other. In each: first the large outlines under seven small tiles, then the large tiles, then the small ones,
  // so that the first two alone are a complete coarser picture for zoomed-out views.
  const started = performance.now(), isFirstOfSeven = (tile) => ((tiles.low[tile] >>> 18) & 7) === 0, groups = [];
  let entries = tiles.count;
  if (tiles.isFine) for (let tile = 0; tile < tiles.count; tile++) if (tiles.isFine[tile] && isFirstOfSeven(tile)) entries++;
  const places = new Uint16Array(2 * entries), sizes = new Uint8Array(entries), tileOf = new Uint32Array(entries), colourNumbers = new Uint8Array(entries);
  for (let first = 0, at = 0; first < tiles.count;) {
    let west = 1, east = 0, north = 1, south = 0, end = first;
    for (; end < tiles.count && end - first < GROUP; end++) {
      const x = mercatorAcross(tiles.longitudeE7[end] / 1e7), y = mercatorDown(heights[end]), w = Math.min(west, x), e = Math.max(east, x), n = Math.min(north, y), s = Math.max(south, y);
      if (end > first && (e - w > WIDEST_GROUP || s - n > WIDEST_GROUP) && !(tiles.isFine && tiles.isFine[end] && !isFirstOfSeven(end))) break;
      west = w; east = e; north = n; south = s;
    }
    while (tiles.isFine && end < tiles.count && tiles.isFine[end] && !isFirstOfSeven(end)) { const x = mercatorAcross(tiles.longitudeE7[end] / 1e7), y = mercatorDown(heights[end]); west = Math.min(west, x); east = Math.max(east, x); north = Math.min(north, y); south = Math.max(south, y); end++; }
    const group = { west, north, width: Math.max(1e-9, east - west), height: Math.max(1e-9, south - north), first: at, coarseEnd: 0, end: 0, models: [-1, -1], shapes: null };
    for (const wanted of [0, 1, 2]) {
      for (let tile = first; tile < end; tile++) {
        const fine = tiles.isFine ? tiles.isFine[tile] : 0;
        if (wanted === 0 ? !(fine && isFirstOfSeven(tile)) : fine !== wanted - 1) continue;
        places[2 * at] = Math.round((mercatorAcross(tiles.longitudeE7[tile] / 1e7) - west) / group.width * 65535); places[2 * at + 1] = Math.round((mercatorDown(heights[tile]) - north) / group.height * 65535);
        sizes[at] = wanted === 2 ? 1 : 0; tileOf[at++] = tile;
      }
      if (wanted === 1) group.coarseEnd = at;
    }
    group.end = at; const middle = (first + end) >> 1;
    for (const tile of [middle, first, end - 1]) { const fine = tiles.isFine ? tiles.isFine[tile] : 0; if (group.models[fine] < 0) group.models[fine] = tile; }
    if (group.models[0] < 0 || group.models[1] < 0) for (let tile = first; tile < end; tile++) { const fine = tiles.isFine ? tiles.isFine[tile] : 0; if (group.models[fine] < 0) group.models[fine] = tile; }
    groups.push(group); first = end;
  }
  // The shape of a size in a group: for its three pairs of edges the vector whose product with a point is 1 on the edge, in shares of the world.
  function shapesOf(group) {
    const shape = (corners, tile) => {
      const x = mercatorAcross(tiles.longitudeE7[tile] / 1e7), y = mercatorDown(heights[tile]), points = []; let reachX = 0, reachY = 0;
      for (let corner = 0; corner < corners.length; corner += 2) { const point = [mercatorAcross(corners[corner]) - x, mercatorDown(corners[corner + 1]) - y]; points.push(point); reachX = Math.max(reachX, Math.abs(point[0])); reachY = Math.max(reachY, Math.abs(point[1])); }
      const edges = [0, 1, 2].map((edge) => { const halves = [edge, edge + 3].map((at) => { const [ax, ay] = points[at % points.length], [bx, by] = points[(at + 1) % points.length], area = ax * by - ay * bx; return [(by - ay) / area, (ax - bx) / area]; }); return [(halves[0][0] - halves[1][0]) / 2, (halves[0][1] - halves[1][1]) / 2]; });
      return { edges, reachX, reachY };
    };
    const [large, small] = group.models, coarse = large >= 0 ? shape(cornersOf(large), large) : null, fine = small >= 0 ? shape(cornersOf(small), small) : null;
    let under = coarse;
    if (!under) { let first = small; while (!isFirstOfSeven(first)) first--; under = shape(parentCornersOf(first), first); }
    return (group.shapes = [under, fine || under]);
  }
  let gl = null, programs = null, sheet = null, uniforms = null, sheetUniforms = null, placeBuffer, sizeBuffer, colourBuffer, pointList, quadList, picture = null, frame = null, width = 0, height = 0, palette = new Float32Array(160), hasColours = false, coloursWait = false, lastPainted = "", version = 0, failed = "", largestPoint = 1, strength = opacity;
  const statistics = { groups: groups.length, entries, bytesOnGraphics: entries * 6, prepareMilliseconds: performance.now() - started, drawn: 0, calls: 0 };
  const compile = (vertex, fragment) => {
    const made = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const shader = gl.createShader(kind); gl.shaderSource(shader, text); gl.compileShader(shader); if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader)); gl.attachShader(made, shader); }
    gl.linkProgram(made); if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made)); return made;
  };
  const namesOf = (made, names) => Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(made, name)]));
  const pointAt = (first, divisor) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, placeBuffer); gl.vertexAttribPointer(0, 2, gl.UNSIGNED_SHORT, true, 0, 4 * first); gl.bindBuffer(gl.ARRAY_BUFFER, sizeBuffer); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_BYTE, 0, first); gl.bindBuffer(gl.ARRAY_BUFFER, colourBuffer); gl.vertexAttribIPointer(2, 1, gl.UNSIGNED_BYTE, 0, first);
    for (const place of [0, 1, 2]) { gl.enableVertexAttribArray(place); gl.vertexAttribDivisor(place, divisor); }
  };
  const layer = {
    id: layerId, type: "custom", renderingMode: "2d",
    onAdd(ofMap, context) {
      gl = context;
      try {
        if (typeof WebGL2RenderingContext === "undefined" || !(gl instanceof WebGL2RenderingContext)) throw new Error("no WebGL 2");
        programs = [false, true].map((quads) => compile(VERTEX(quads), FRAGMENT(quads))); largestPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]; sheet = compile(SHEET_VERTEX, SHEET_FRAGMENT);
        uniforms = programs.map((made) => namesOf(made, ["origin", "span", "halfScreen", "across", "down", "reach", "colours", "widened", "lineWidth", "lineColour"])); sheetUniforms = namesOf(sheet, ["picture", "opacity"]);
        const filled = (values, use) => { const made = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, made); gl.bufferData(gl.ARRAY_BUFFER, values, use); return made; };
        gl.bindVertexArray(null); placeBuffer = filled(places, gl.STATIC_DRAW); sizeBuffer = filled(sizes, gl.STATIC_DRAW); colourBuffer = filled(colourNumbers, gl.DYNAMIC_DRAW);
        pointList = gl.createVertexArray(); quadList = gl.createVertexArray(); gl.bindVertexArray(pointList); pointAt(0, 0); gl.bindVertexArray(null); picture = gl.createTexture(); frame = gl.createFramebuffer(); width = height = 0; lastPainted = ""; coloursWait = false;
        if (gl.getError()) throw new Error("the graphics processor refused the tiles");
      } catch (error) { failed = String(error.message || error); setTimeout(() => onFailure(failed)); }
    },
    prerender() {
      if (failed || !hasColours) return;
      const centre = map.getCenter(), zoom = map.getZoom(), pixelRatio = gl.drawingBufferWidth / map.getContainer().clientWidth, world = 512 * Math.pow(2, zoom) * pixelRatio;
      const mark = [centre.lng, centre.lat, zoom, gl.drawingBufferWidth, gl.drawingBufferHeight, version].join(); if (mark === lastPainted) return; lastPainted = mark;
      if (width !== gl.drawingBufferWidth || height !== gl.drawingBufferHeight) {
        width = gl.drawingBufferWidth; height = gl.drawingBufferHeight; gl.bindTexture(gl.TEXTURE_2D, picture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST); for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      }
      if (coloursWait) { gl.bindBuffer(gl.ARRAY_BUFFER, colourBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, colourNumbers); coloursWait = false; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, width, height); for (const state of [gl.BLEND, gl.DEPTH_TEST, gl.STENCIL_TEST, gl.SCISSOR_TEST, gl.CULL_FACE]) gl.disable(state); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const centreX = mercatorAcross(centre.lng), centreY = mercatorDown(Math.log(Math.tan(Math.PI / 4 + centre.lat * Math.PI / 360))), left = centreX - width / 2 / world, right = centreX + width / 2 / world, top = centreY - height / 2 / world, bottom = centreY + height / 2 / world;
      const withLines = lines && zoom >= lines.fromZoom; let use = null;
      const change = (quads) => { gl.useProgram(programs[+quads]); use = uniforms[+quads]; gl.uniform2f(use.halfScreen, width / 2, height / 2); gl.uniform4fv(use.colours, palette); gl.uniform1f(use.widened, quads ? 0.5 : 0.75); gl.uniform1f(use.lineWidth, withLines ? lines.cssWidth * pixelRatio : 0); if (withLines) gl.uniform4f(use.lineColour, ...lines.rgba); gl.bindVertexArray(quads ? quadList : pointList); };
      statistics.drawn = statistics.calls = 0; let quads = null;
      for (const group of groups) {
        const [large, small] = group.shapes || shapesOf(group), marginX = large.reachX, marginY = large.reachY;
        if (group.west - marginX > right || group.west + group.width + marginX < left || group.north - marginY > bottom || group.north + group.height + marginY < top) continue;
        const reachOfLarge = large.reachX * world, asQuads = 2 * Math.max(reachOfLarge, large.reachY * world) + 2 > Math.min(26, largestPoint), end = tiles.isFine && small.reachX * world < 0.5 ? group.coarseEnd : group.end, count = end - group.first;      // small tiles under a pixel wide: their large ones stand for them
        if (!count) continue;
        if (asQuads !== quads) { quads = asQuads; change(quads); }
        gl.uniform2f(use.origin, (group.west - centreX) * world, (group.north - centreY) * world); gl.uniform2f(use.span, group.width * world, group.height * world);
        const across = [], down = [], reach = []; for (const shape of [large, small]) { for (const edge of shape.edges) { across.push(edge[0] / world); down.push(edge[1] / world); } reach.push(shape.reachX * world + 1, shape.reachY * world + 1); }
        gl.uniform3fv(use.across, across); gl.uniform3fv(use.down, down); gl.uniform2fv(use.reach, reach);
        if (quads) { pointAt(group.first, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); } else gl.drawArrays(gl.POINTS, group.first, count);
        statistics.drawn += count; statistics.calls++;
      }
      gl.bindVertexArray(null);
    },
    render() {
      if (failed || !hasColours || !width) return;
      gl.useProgram(sheet); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, picture); gl.uniform1i(sheetUniforms.picture, 0); gl.uniform1f(sheetUniforms.opacity, strength);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); for (const place of [0, 1, 2]) gl.disableVertexAttribArray(place); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    setOpacity(value) { strength = value; map.triggerRepaint(); },
    onRemove() { if (!gl) return; for (const one of [placeBuffer, sizeBuffer, colourBuffer]) gl.deleteBuffer(one); gl.deleteTexture(picture); gl.deleteFramebuffer(frame); for (const made of [...(programs || []), sheet]) if (made) gl.deleteProgram(made); },
  };
  return {
    layer, statistics, failure: () => failed,
    // numbers: one per tile, a position in colourList (texts "#rrggbb" or "rgb(r,g,b)"; "" is left out).
    // waitsForValues: per tile 1 while a small tile has no value of its own. It is then left out, and the outline of the large
    // tile it comes from, which lies under the seven, shows in its place.
    setColours(numbers, colourList, waitsForValues) {
      if (waitsForValues) for (let at = 0; at < entries; at++) colourNumbers[at] = sizes[at] && waitsForValues[tileOf[at]] ? LEFT_OUT : numbers[tileOf[at]];
      else for (let at = 0; at < entries; at++) colourNumbers[at] = numbers[tileOf[at]];
      palette.fill(0); colourList.forEach((text, number) => { if (!text) return; const parts = text.startsWith("#") ? [1, 3, 5].map((at) => parseInt(text.slice(at, at + 2), 16)) : text.match(/\d+/g).map(Number); palette.set([parts[0] / 255, parts[1] / 255, parts[2] / 255, 1], 4 * number); });
      hasColours = coloursWait = true; version++; map.triggerRepaint();
    },
    // for the checks: the colour painted at a point of the screen, without the map underneath
    pixels() { map.redraw(); if (!width) return { width: 0, height: 0, all: new Uint8Array(0) }; const all = new Uint8Array(4 * width * height); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, all); gl.bindFramebuffer(gl.FRAMEBUFFER, null); map.triggerRepaint(); return { width, height, all }; },
  };
}

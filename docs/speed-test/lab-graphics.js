// Trial: the step from stations to tiles on the graphics processor (WebGPU), whole numbers only, so that the values are those of the engine.
const CURSORS = 48;
const code = (cursors) => /* wgsl */`
struct Share { first: u32, count: u32, to_place: u32, unused: u32 }
@group(0) @binding(0) var<uniform> share: Share;
@group(0) @binding(1) var<storage, read> offsets: array<u32>;
@group(0) @binding(2) var<storage, read> stations: array<u32>;
@group(0) @binding(3) var<storage, read> walks: array<u32>;       // two walks of 16 bits in each number
@group(0) @binding(4) var<storage, read> starts: array<u32>;
@group(0) @binding(5) var<storage, read> pairs: array<vec2<i32>>;
@group(0) @binding(6) var<storage, read> straight: array<i32>;
@group(0) @binding(7) var<storage, read_write> minutes: array<u32>; // two hours in each number
const NEVER: i32 = 0x3fffffff; const DAY: i32 = 86400;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3<u32>, @builtin(num_workgroups) groups: vec3<u32>) {
  let number = id.x + id.y * groups.x * 64u;
  if (number >= share.count) { return; }
  let tile = share.first + number; let to_place = share.to_place == 1u;
  var at: array<u32, ${cursors}>; var stop: array<u32, ${cursors}>; var through: array<i32, ${cursors}>; var arrival: array<i32, ${cursors}>; var walk: array<i32, ${cursors}>;
  var count = 0u;
  for (var entry = offsets[tile]; entry < offsets[tile + 1u] && count < ${cursors}u; entry++) {
    let station = stations[entry]; let seconds = i32((walks[entry >> 1u] >> (16u * (entry & 1u))) & 0xffffu); let earlier = select(0, seconds, to_place);
    var here = starts[station]; let end = starts[station + 1u];
    while (here < end) { if (pairs[here].x >= earlier) { break; } here++; }
    if (here == end) { continue; }
    let pair = pairs[here];
    at[count] = here; stop[count] = end; through[count] = pair.x - earlier; arrival[count] = pair.y + seconds - earlier; walk[count] = seconds; count++;
  }
  let limit = min(straight[tile], DAY);
  var second = 0; var half = 0u;
  for (var hour = 0; hour < 24; hour++) {
    let hour_end = (hour + 1) * 3600; var sum = 0;
    while (second < hour_end) {
      var best = NEVER; var best_through = -2147483647; var last = hour_end - 1;
      for (var index = 0u; index < count; index++) { if (arrival[index] < best || (arrival[index] == best && through[index] > best_through)) { best = arrival[index]; best_through = through[index]; } }
      if (count > 0u) { last = min(last, best_through); }
      let begin = min(max(best - limit, second), last + 1); let line = last + 1 - begin;
      sum += (begin - second) * limit;
      if (line > 0) { sum += line * (best - begin) - line * (line - 1) / 2; }
      second = last + 1;
      var index = 0u;
      while (index < count) {
        if (through[index] >= second) { index++; continue; }
        let earlier = select(0, walk[index], to_place); let needed = second + earlier; var here = at[index] + 1u; let end = stop[index];
        while (here < end) { if (pairs[here].x >= needed) { break; } here++; }
        if (here == end) { count--; at[index] = at[count]; stop[index] = stop[count]; through[index] = through[count]; arrival[index] = arrival[count]; walk[index] = walk[count]; continue; }
        let pair = pairs[here]; at[index] = here; through[index] = pair.x - earlier; arrival[index] = pair.y + walk[index] - earlier; index++;
      }
    }
    let value = u32((sum / 3600 + 30) / 60);
    if ((hour & 1) == 0) { half = value; } else { minutes[number * 12u + u32(hour >> 1u)] = half | (value << 16u); }
  }
}`;
export async function createGraphics(tiles, stationCount) {
  if (!navigator.gpu) return { missing: "no WebGPU" };
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  if (!adapter) return { missing: "no graphics processor for WebGPU" };
  let most = 0; for (let tile = 0; tile < tiles.count; tile++) most = Math.max(most, tiles.accessOffsets[tile + 1] - tiles.accessOffsets[tile]);
  if (most > CURSORS) return { missing: "a tile has " + most + " stations" };
  const wanted = Math.min(adapter.limits.maxStorageBufferBindingSize, adapter.limits.maxBufferSize, 1 << 30), device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: wanted, maxBufferSize: wanted } });
  let failure = ""; device.lost.then((loss) => { failure = "the graphics processor gave up: " + loss.message; }); device.onuncapturederror = (event) => { failure = failure || event.error.message; };
  const walks = new Uint32Array((tiles.accessSeconds.length + 1) >> 1); new Uint16Array(walks.buffer).set(tiles.accessSeconds);
  const buffer = (size, usage) => { if (size > wanted) throw new Error("a list of " + Math.round(size / 1e6) + " MB is too large for this graphics processor"); return device.createBuffer({ size: Math.max(16, (size + 3) & ~3), usage }); };
  const { STORAGE, COPY_DST, COPY_SRC, UNIFORM, MAP_READ } = GPUBufferUsage, filled = (values) => { const made = buffer(values.byteLength, STORAGE | COPY_DST); device.queue.writeBuffer(made, 0, values); return made; };
  const step = 65536, fixed = [filled(tiles.accessOffsets), filled(tiles.accessStations), filled(walks)], straight = buffer(4 * tiles.count, STORAGE | COPY_DST), starts = buffer(4 * stationCount + 4, STORAGE | COPY_DST), uniform = buffer(16, UNIFORM | COPY_DST), out = buffer(48 * step, STORAGE | COPY_SRC);
  const pipeline = await device.createComputePipelineAsync({ layout: "auto", compute: { module: device.createShaderModule({ code: code(most) }), entryPoint: "main" } });
  let pairs = null;
  return {
    description: [adapter.info.vendor, adapter.info.architecture, adapter.info.description].filter(Boolean).join(" ") || "unnamed", isFallback: Boolean(adapter.info.isFallbackAdapter), limitMegabytes: Math.round(wanted / 1048576),
    async evaluate(found, direction) {
      const started = performance.now(), minutes = new Uint16Array(24 * tiles.count);
      if (!pairs || pairs.size < found.pairs.byteLength) { if (pairs) pairs.destroy(); pairs = buffer(Math.ceil(found.pairs.byteLength * 1.1 / 8) * 8, STORAGE | COPY_DST); }
      device.queue.writeBuffer(pairs, 0, found.pairs); device.queue.writeBuffer(starts, 0, found.starts); device.queue.writeBuffer(straight, 0, found.direct);
      const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [uniform, ...fixed, starts, pairs, straight, out].map((one, binding) => ({ binding, resource: { buffer: one } })) });
      const read = device.createBuffer({ size: 48 * step, usage: MAP_READ | COPY_DST });
      for (let first = 0; first < tiles.count; first += step) {                          // one piece of work at a time: phones stop long ones
        const count = Math.min(step, tiles.count - first);
        device.queue.writeBuffer(uniform, 0, new Uint32Array([first, count, direction === "from" ? 0 : 1, 0]));
        const encoder = device.createCommandEncoder(), pass = encoder.beginComputePass(); pass.setPipeline(pipeline); pass.setBindGroup(0, group); pass.dispatchWorkgroups(Math.ceil(count / 64)); pass.end();
        encoder.copyBufferToBuffer(out, 0, read, 0, 48 * count); device.queue.submit([encoder.finish()]);
        await read.mapAsync(GPUMapMode.READ, 0, 48 * count); minutes.set(new Uint16Array(read.getMappedRange(0, 48 * count)), 24 * first); read.unmap();
        if (failure) throw new Error(failure);
      }
      read.destroy();
      return { minutes, milliseconds: performance.now() - started };
    },
    end() { device.destroy(); },
  };
}

//! Reads an OpenStreetMap extract (.osm.pbf) and writes the walking graph as flat binary files,
//! plus the member ways of chosen boundary relations (for the outline of Germany) and the coastline.
//!
//! Usage: extract_walk_graph <extract.osm.pbf> <output folder> [relation id ...]
//!
//! Walkable-way rules are those of the old Frankfurt pipeline (src/fra_access/grid.py).

use osmpbf::{BlobDecode, BlobReader, PrimitiveBlock, RelMemberType};
use rayon::prelude::*;
use std::collections::{HashMap, HashSet};
use std::io::Write;
use std::path::Path;
use std::sync::{LazyLock, Mutex};
use std::time::Instant;
use walking::{distance_centimetres, write_array, MISSING_COORDINATE};

const WALKABLE_HIGHWAY: [&str; 20] = [
    "footway", "path", "pedestrian", "steps", "living_street", "residential", "service", "track", "unclassified",
    "tertiary", "tertiary_link", "secondary", "secondary_link", "primary", "primary_link", "cycleway", "bridleway", "crossing", "platform", "corridor",
];

/// MAIN_ROADS=1: also roads of the class "trunk", if they are not for motor traffic only. In Norway, Iceland or Romania that is often the only road of a valley.
static MAIN_ROADS: LazyLock<bool> = LazyLock::new(|| std::env::var("MAIN_ROADS").is_ok_and(|value| value == "1"));

/// Ends one way in the flat list of node references.
const WAY_END: i64 = i64::MIN;

fn is_walkable<'a>(tags: impl Iterator<Item = (&'a str, &'a str)>) -> bool {
    let (mut walkable_highway, mut motor_only) = (false, false);
    for (key, value) in tags {
        match key {
            "highway" => walkable_highway |= WALKABLE_HIGHWAY.contains(&value) || *MAIN_ROADS && matches!(value, "trunk" | "trunk_link"),
            "motorroad" if value == "yes" => motor_only = true,
            "railway" | "public_transport" if value == "platform" => walkable_highway = true, // without them a station hangs on whatever path lies nearest, often beyond a fence
            "foot" | "access" if value == "no" || value == "private" => return false,
            _ => {}
        }
    }
    walkable_highway && !(*MAIN_ROADS && motor_only)
}

/// A building in which people may live. Most carry only building=yes.
fn is_house<'a>(tags: impl Iterator<Item = (&'a str, &'a str)>) -> bool {
    const NOBODY_LIVES_HERE: [&str; 30] = [
        "no", "garage", "garages", "carport", "shed", "hut", "roof", "barn", "stable", "sty", "cowshed", "farm_auxiliary", "greenhouse", "industrial", "warehouse", "hangar", "service",
        "transformer_tower", "church", "chapel", "school", "kindergarten", "university", "hospital", "public", "commercial", "retail", "supermarket", "office", "train_station",
    ];
    tags.into_iter().any(|(key, value)| key == "building" && !NOBODY_LIVES_HERE.contains(&value) && value != "ruins" && value != "construction")
}

/// A platform, and one that trains, S-Bahn or nothing named use: station_points.py reads those.
fn platform<'a>(tags: impl Iterator<Item = (&'a str, &'a str)>) -> (bool, bool) {
    let (mut platform, mut boarding, mut train, mut other, mut closed) = (false, false, false, false, false);
    for (key, value) in tags {
        match (key, value) {
            ("railway", "platform") => platform = true,
            ("public_transport", "platform") => boarding = true,
            ("train" | "light_rail", "yes") => train = true,
            ("tram" | "bus" | "subway" | "ferry", "yes") => other = true,
            ("foot" | "access", "no" | "private") => closed = true,
            _ => {}
        }
    }
    ((platform || boarding) && !closed, !closed && (train && (platform || boarding) || platform && !other))
}

/// Joins stairs and footpaths that end at a platform of trains to it. On the map they often stop on its area without sharing a point with
/// its outline: a walk would then go round to the far end of the platform (Berlin Schichauweg: 413 s instead of a few).
/// Returns new edges: from ends that nothing else continues, inside a platform, within 1.5 m of it, or within 6 m where stairs end.
fn links_to_platforms(platform_nodes: &[i32], path_ends: &[(u32, bool)], coordinates: &[i32]) -> Vec<u64> {
    const CELL: i32 = 5_000; // 1e-7 degrees, about 50 m
    const METRES: f64 = 111_195.0 / 1e7;
    let mut cells: HashMap<(i32, i32), Vec<(u32, bool)>> = HashMap::new();
    for &(node, stairs) in path_ends {
        cells.entry((coordinates[node as usize * 2] / CELL, coordinates[node as usize * 2 + 1] / CELL)).or_default().push((node, stairs));
    }
    let mut links = Vec::new();
    for platform in platform_nodes.split(|&node| node == -1) {
        let outline: Vec<usize> = platform.iter().map(|&node| node as usize).filter(|&node| coordinates[node * 2] != MISSING_COORDINATE).collect();
        if outline.len() < 2 {
            continue;
        }
        let range = |axis: usize| {
            let values = outline.iter().map(|&node| coordinates[node * 2 + axis]);
            (values.clone().min().unwrap() / CELL - 1)..=(values.max().unwrap() / CELL + 1)
        };
        for row in range(0) {
            for column in range(1) {
                for &(end, stairs) in cells.get(&(row, column)).into_iter().flatten() {
                    if outline.contains(&(end as usize)) {
                        continue;
                    }
                    let (latitude, longitude) = (coordinates[end as usize * 2], coordinates[end as usize * 2 + 1]);
                    let narrower = (latitude as f64 / 1e7).to_radians().cos();
                    let place = |node: usize| ((coordinates[node * 2] - latitude) as f64 * METRES, (coordinates[node * 2 + 1] - longitude) as f64 * METRES * narrower);
                    let (mut distance, mut inside) = (f64::MAX, false);
                    for pair in outline.windows(2) {
                        let ((up, right), (next_up, next_right)) = (place(pair[0]), place(pair[1]));
                        let (rise, run) = (next_up - up, next_right - right);
                        let part = (-(up * rise + right * run) / (rise * rise + run * run).max(1e-9)).clamp(0.0, 1.0);
                        distance = distance.min((up + part * rise).hypot(right + part * run));
                        if (up > 0.0) != (next_up > 0.0) && right - up * run / rise > 0.0 {
                            inside = !inside;
                        }
                    }
                    if inside && outline[0] == outline[outline.len() - 1] || distance < if stairs { 6.0 } else { 1.5 } {
                        let far = |node: usize| place(node).0.hypot(place(node).1);
                        let nearest = *outline.iter().min_by(|&&one, &&other| far(one).total_cmp(&far(other))).unwrap() as u64;
                        links.push((nearest.min(end as u64) << 32) | nearest.max(end as u64));
                    }
                }
            }
        }
    }
    links
}

/// Decodes every data block of the extract on all cores and hands it to `handle`.
fn for_each_block(extract_path: &Path, handle: impl Fn(&PrimitiveBlock) + Sync) {
    let reader = BlobReader::from_path(extract_path).expect("cannot open the extract");
    reader.par_bridge().for_each(|blob| {
        if let BlobDecode::OsmData(block) = blob.expect("damaged extract").decode().expect("damaged block") {
            handle(&block);
        }
    });
}

fn main() {
    let arguments: Vec<String> = std::env::args().collect();
    let extract_path = Path::new(&arguments[1]);
    let output_folder = Path::new(&arguments[2]);
    let outline_relations: HashSet<i64> = arguments[3..].iter().map(|text| text.parse().expect("relation id")).collect();
    std::fs::create_dir_all(output_folder).unwrap();
    let start = Instant::now();

    // Pass 0: the ways of platforms that are drawn as an area of several ways; the tags stand at the area. true: used by trains.
    let platform_ways: Mutex<HashMap<i64, bool>> = Mutex::new(HashMap::new());
    for_each_block(extract_path, |block| {
        for relation in block.groups().flat_map(|group| group.relations()) {
            let (open, trains) = platform(relation.tags());
            if open {
                let mut ways = platform_ways.lock().unwrap();
                for member in relation.members().filter(|member| member.member_type == RelMemberType::Way) {
                    *ways.entry(member.member_id).or_insert(false) |= trains;
                }
            }
        }
    });
    let platform_ways = platform_ways.into_inner().unwrap();

    // Pass 1: node references of walkable ways; member ways of the outline relations.
    let way_references: Mutex<Vec<i64>> = Mutex::new(Vec::new());
    let house_references: Mutex<Vec<i64>> = Mutex::new(Vec::new()); // one corner of every house, for build_walking_tables
    let raised_references: Mutex<Vec<i64>> = Mutex::new(Vec::new()); // bridges and tunnels, for add_slopes.py: the ground says nothing about their height
    let platform_references: Mutex<Vec<i64>> = Mutex::new(Vec::new()); // per platform of trains: its nodes, WAY_END
    let path_end_references: Mutex<Vec<(i64, bool)>> = Mutex::new(Vec::new()); // first and last node of stairs (true) and footpaths
    let walkable_way_count = Mutex::new(0u64);
    let relation_member_ways: Mutex<HashMap<i64, Vec<(i64, String)>>> = Mutex::new(HashMap::new());
    let coastline_way_nodes: Mutex<HashMap<i64, Vec<i64>>> = Mutex::new(HashMap::new());
    for_each_block(extract_path, |block| {
        let mut references: Vec<i64> = Vec::new();
        let mut houses: Vec<i64> = Vec::new();
        let mut ways = 0u64;
        for group in block.groups() {
            for way in group.ways() {
                let part_of_platform = platform_ways.get(&way.id());
                if is_walkable(way.tags()) || part_of_platform.is_some() {
                    references.extend(way.refs());
                    references.push(WAY_END);
                    if let Some((_, kind)) = way.tags().find(|(key, value)| *key == "highway" && ["steps", "corridor", "footway", "path", "pedestrian"].contains(value)) {
                        path_end_references.lock().unwrap().extend(way.refs().next().into_iter().chain(way.refs().last()).map(|node| (node, kind == "steps")));
                    }
                    if part_of_platform == Some(&true) || platform(way.tags()).1 {
                        let mut platforms = platform_references.lock().unwrap();
                        platforms.extend(way.refs());
                        platforms.push(WAY_END);
                    }
                    if way.tags().any(|(key, value)| (key == "bridge" || key == "tunnel") && value != "no") {
                        let mut raised = raised_references.lock().unwrap();
                        raised.extend(way.refs());
                        raised.push(WAY_END);
                    }
                    ways += 1;
                }
                if is_house(way.tags()) {
                    houses.extend(way.refs().next());
                }
                if way.tags().any(|(key, value)| key == "natural" && value == "coastline") {
                    coastline_way_nodes.lock().unwrap().insert(way.id(), way.refs().collect());
                }
            }
            for relation in group.relations() {
                if relation.tags().any(|(key, value)| (key == "boundary" || key == "type") && value == "land_area") {
                    let name = relation.tags().find(|(key, _)| *key == "name").map(|(_, value)| value).unwrap_or("");
                    eprintln!("land area relation {}: {}", relation.id(), name);
                }
                if outline_relations.contains(&relation.id()) {
                    let members = relation
                        .members()
                        .filter(|member| member.member_type == RelMemberType::Way)
                        .map(|member| (member.member_id, member.role().unwrap_or("").to_string()))
                        .collect();
                    relation_member_ways.lock().unwrap().insert(relation.id(), members);
                }
            }
        }
        if !houses.is_empty() {
            house_references.lock().unwrap().extend_from_slice(&houses);
        }
        if ways > 0 {
            way_references.lock().unwrap().extend_from_slice(&references);
            *walkable_way_count.lock().unwrap() += ways;
        }
    });
    let mut way_references = way_references.into_inner().unwrap();
    let walkable_way_count = walkable_way_count.into_inner().unwrap();
    let mut relation_member_ways = relation_member_ways.into_inner().unwrap();
    // The coastline is written like a relation with the number 0: every way tagged natural=coastline, in its drawing direction.
    let coastline_way_nodes = coastline_way_nodes.into_inner().unwrap();
    relation_member_ways.insert(0, coastline_way_nodes.keys().map(|way| (*way, "coastline".to_string())).collect());
    eprintln!("pass 1 done after {:.0} s: {} walkable ways, {} node references", start.elapsed().as_secs_f64(), walkable_way_count, way_references.len() as u64 - walkable_way_count);

    // Pass 2: node references of the outline ways.
    let outline_way_ids: HashSet<i64> = relation_member_ways.values().flatten().map(|(way, _)| *way).collect();
    let outline_way_nodes: Mutex<HashMap<i64, Vec<i64>>> = Mutex::new(HashMap::new());
    if !outline_way_ids.is_empty() {
        for_each_block(extract_path, |block| {
            for group in block.groups() {
                for way in group.ways() {
                    if outline_way_ids.contains(&way.id()) {
                        outline_way_nodes.lock().unwrap().insert(way.id(), way.refs().collect());
                    }
                }
            }
        });
    }
    let mut outline_way_nodes = outline_way_nodes.into_inner().unwrap();
    outline_way_nodes.extend(coastline_way_nodes);
    eprintln!("pass 2 done after {:.0} s: {} of {} outline ways found", start.elapsed().as_secs_f64(), outline_way_nodes.len(), outline_way_ids.len());

    // The sorted list of all nodes whose coordinates are needed.
    let mut node_ids: Vec<i64> = way_references.iter().copied().filter(|&reference| reference != WAY_END).collect();
    node_ids.par_sort_unstable();
    node_ids.dedup();
    node_ids.shrink_to_fit();
    let node_count = node_ids.len();
    let mut outline_node_ids: Vec<i64> = outline_way_nodes.values().flatten().copied().collect();
    outline_node_ids.sort_unstable();
    outline_node_ids.dedup();

    let mut house_node_ids = house_references.into_inner().unwrap();
    house_node_ids.par_sort_unstable();
    house_node_ids.dedup();

    // Pass 3: coordinates.
    let house_coordinates: Mutex<Vec<i32>> = Mutex::new(Vec::with_capacity(house_node_ids.len() * 2));
    let node_coordinates: Mutex<Vec<i32>> = Mutex::new(vec![MISSING_COORDINATE; node_count * 2]);
    let outline_coordinates: Mutex<HashMap<i64, (i32, i32)>> = Mutex::new(HashMap::new());
    for_each_block(extract_path, |block| {
        let mut found: Vec<(usize, i32, i32)> = Vec::new();
        let mut found_outline: Vec<(i64, (i32, i32))> = Vec::new();
        let mut found_houses: Vec<i32> = Vec::new();
        let mut take = |id: i64, latitude: i32, longitude: i32| {
            if let Ok(index) = node_ids.binary_search(&id) {
                found.push((index, latitude, longitude));
            }
            if house_node_ids.binary_search(&id).is_ok() {
                found_houses.extend([latitude, longitude]);
            }
            if outline_node_ids.binary_search(&id).is_ok() {
                found_outline.push((id, (latitude, longitude)));
            }
        };
        for group in block.groups() {
            for node in group.dense_nodes() {
                take(node.id(), node.decimicro_lat(), node.decimicro_lon());
            }
            for node in group.nodes() {
                take(node.id(), node.decimicro_lat(), node.decimicro_lon());
            }
        }
        if !found.is_empty() {
            let mut coordinates = node_coordinates.lock().unwrap();
            for (index, latitude, longitude) in found {
                coordinates[index * 2] = latitude;
                coordinates[index * 2 + 1] = longitude;
            }
        }
        if !found_houses.is_empty() {
            house_coordinates.lock().unwrap().extend(found_houses);
        }
        if !found_outline.is_empty() {
            outline_coordinates.lock().unwrap().extend(found_outline);
        }
    });
    let node_coordinates = node_coordinates.into_inner().unwrap();
    let outline_coordinates = outline_coordinates.into_inner().unwrap();
    // houses.bin: i32 latitude, i32 longitude per house, in 1e-7 degrees, in no particular order
    let house_coordinates = house_coordinates.into_inner().unwrap();
    std::fs::write(output_folder.join("houses.bin"), house_coordinates.iter().flat_map(|number| number.to_le_bytes()).collect::<Vec<u8>>()).unwrap();
    eprintln!("{} houses", house_coordinates.len() / 2);
    let missing_node_count = node_coordinates.iter().step_by(2).filter(|&&latitude| latitude == MISSING_COORDINATE).count();
    eprintln!("pass 3 done after {:.0} s: {} nodes, {} without coordinates in the extract", start.elapsed().as_secs_f64(), node_count, missing_node_count);

    // Outline ways as JSON: {"relation id": [{"way": id, "role": "outer", "points": [[longitude, latitude], ...]}, ...]}.
    for (relation, members) in &relation_member_ways {
        let mut text = String::from("[\n");
        let mut written = 0;
        for (way, role) in members {
            let Some(nodes) = outline_way_nodes.get(way) else { continue };
            let points: Vec<String> = nodes
                .iter()
                .filter_map(|node| outline_coordinates.get(node))
                .map(|(latitude, longitude)| format!("[{:.7},{:.7}]", *longitude as f64 * 1e-7, *latitude as f64 * 1e-7))
                .collect();
            if written > 0 {
                text.push_str(",\n");
            }
            text.push_str(&format!("{{\"way\":{},\"role\":\"{}\",\"points\":[{}]}}", way, role, points.join(",")));
            written += 1;
        }
        text.push_str("\n]\n");
        let name = if *relation == 0 { "coastline.json".to_string() } else { format!("outline_relation_{}.json", relation) };
        std::fs::write(output_folder.join(&name), text).unwrap();
        eprintln!("{}: {} of {} ways written", name, written, members.len());
    }

    // Turn node ids into node numbers, in place.
    way_references.par_iter_mut().for_each(|reference| {
        if *reference != WAY_END {
            let index = node_ids.binary_search(reference).unwrap();
            *reference = if node_coordinates[index * 2] == MISSING_COORDINATE { -1 } else { index as i64 };
        }
    });
    let raised_nodes: Vec<i32> = raised_references.into_inner().unwrap().iter().map(|&reference| if reference == WAY_END { -1 } else { node_ids.binary_search(&reference).unwrap() as i32 }).collect();
    let raised_bytes: Vec<u8> = raised_nodes.iter().flat_map(|node| node.to_le_bytes()).collect();
    std::fs::write(output_folder.join("bridges_and_tunnels.bin"), raised_bytes).unwrap();
    // platforms.bin: i32 per platform of trains its nodes, -1
    let platform_nodes: Vec<i32> = platform_references.into_inner().unwrap().iter().map(|&reference| if reference == WAY_END { -1 } else { node_ids.binary_search(&reference).unwrap() as i32 }).collect();
    std::fs::write(output_folder.join("platforms.bin"), platform_nodes.iter().flat_map(|node| node.to_le_bytes()).collect::<Vec<u8>>()).unwrap();
    let mut path_ends: Vec<(u32, bool)> = path_end_references.into_inner().unwrap().iter().map(|&(reference, stairs)| (node_ids.binary_search(&reference).unwrap() as u32, stairs)).filter(|&(node, _)| node_coordinates[node as usize * 2] != MISSING_COORDINATE).collect();
    drop(node_ids);

    // Undirected edges between consecutive nodes of a way, each once: (smaller node, larger node) packed into one number.
    let mut edges: Vec<u64> = Vec::with_capacity(way_references.len());
    let mut previous: i64 = -1;
    for &reference in &way_references {
        if reference == WAY_END {
            previous = -1;
            continue;
        }
        if previous >= 0 && reference >= 0 && previous != reference {
            let (smaller, larger) = if previous < reference { (previous, reference) } else { (reference, previous) };
            edges.push(((smaller as u64) << 32) | larger as u64);
        }
        previous = reference;
    }
    drop(way_references);
    edges.par_sort_unstable();
    edges.dedup();
    let mut ways_at = vec![0u8; node_count];
    for node in edges.iter().flat_map(|&edge| [(edge >> 32) as usize, (edge & 0xFFFF_FFFF) as usize]) {
        ways_at[node] = ways_at[node].saturating_add(1);
    }
    path_ends.retain(|&(node, _)| ways_at[node as usize] == 1);
    let links = links_to_platforms(&platform_nodes, &path_ends, &node_coordinates);
    eprintln!("{} ends of stairs and footpaths joined to platforms", links.len());
    edges.extend(links);
    edges.par_sort_unstable();
    edges.dedup();
    let edge_count = edges.len();

    let mut edge_offsets = vec![0u32; node_count + 1];
    for &edge in &edges {
        edge_offsets[(edge >> 32) as usize + 1] += 1;
        edge_offsets[(edge & 0xFFFF_FFFF) as usize + 1] += 1;
    }
    for node in 0..node_count {
        edge_offsets[node + 1] += edge_offsets[node];
    }
    let mut next_slot = edge_offsets.clone();
    let mut edge_targets = vec![0u32; edge_count * 2];
    let mut edge_centimetres = vec![0u32; edge_count * 2];
    let mut total_centimetres = 0f64;
    for &edge in &edges {
        let (first, second) = ((edge >> 32) as usize, (edge & 0xFFFF_FFFF) as usize);
        let centimetres = distance_centimetres(node_coordinates[first * 2], node_coordinates[first * 2 + 1], node_coordinates[second * 2], node_coordinates[second * 2 + 1]);
        total_centimetres += centimetres;
        let centimetres = centimetres.round() as u32;
        for (from, to) in [(first, second), (second, first)] {
            edge_targets[next_slot[from] as usize] = to as u32;
            edge_centimetres[next_slot[from] as usize] = centimetres;
            next_slot[from] += 1;
        }
    }

    write_array(&output_folder.join("node_latitude_longitude.bin"), &node_coordinates);
    write_array(&output_folder.join("edge_offsets.bin"), &edge_offsets);
    write_array(&output_folder.join("edge_targets.bin"), &edge_targets);
    write_array(&output_folder.join("edge_centimetres.bin"), &edge_centimetres);
    let summary = format!(
        "{{\n  \"extract\": \"{}\",\n  \"extract_bytes\": {},\n  \"walkable_ways\": {},\n  \"nodes\": {},\n  \"nodes_without_coordinates\": {},\n  \"undirected_edges\": {},\n  \"total_kilometres\": {:.0},\n  \"seconds\": {:.0}\n}}\n",
        extract_path.display(), std::fs::metadata(extract_path).unwrap().len(), walkable_way_count, node_count, missing_node_count, edge_count, total_centimetres / 1e5, start.elapsed().as_secs_f64()
    );
    std::fs::File::create(output_folder.join("graph.json")).unwrap().write_all(summary.as_bytes()).unwrap();
    eprint!("{}", summary);
}

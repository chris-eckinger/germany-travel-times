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
use std::sync::Mutex;
use std::time::Instant;
use walking::{distance_centimetres, write_array, MISSING_COORDINATE};

const WALKABLE_HIGHWAY: [&str; 18] = [
    "footway", "path", "pedestrian", "steps", "living_street", "residential", "service", "track", "unclassified",
    "tertiary", "tertiary_link", "secondary", "secondary_link", "primary", "primary_link", "cycleway", "bridleway", "crossing",
];

/// Ends one way in the flat list of node references.
const WAY_END: i64 = i64::MIN;

fn is_walkable<'a>(tags: impl Iterator<Item = (&'a str, &'a str)>) -> bool {
    let mut walkable_highway = false;
    for (key, value) in tags {
        match key {
            "highway" => walkable_highway = WALKABLE_HIGHWAY.contains(&value),
            "foot" | "access" if value == "no" || value == "private" => return false,
            _ => {}
        }
    }
    walkable_highway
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

    // Pass 1: node references of walkable ways; member ways of the outline relations.
    let way_references: Mutex<Vec<i64>> = Mutex::new(Vec::new());
    let raised_references: Mutex<Vec<i64>> = Mutex::new(Vec::new()); // bridges and tunnels, for add_slopes.py: the ground says nothing about their height
    let walkable_way_count = Mutex::new(0u64);
    let relation_member_ways: Mutex<HashMap<i64, Vec<(i64, String)>>> = Mutex::new(HashMap::new());
    let coastline_way_nodes: Mutex<HashMap<i64, Vec<i64>>> = Mutex::new(HashMap::new());
    for_each_block(extract_path, |block| {
        let mut references: Vec<i64> = Vec::new();
        let mut ways = 0u64;
        for group in block.groups() {
            for way in group.ways() {
                if is_walkable(way.tags()) {
                    references.extend(way.refs());
                    references.push(WAY_END);
                    if way.tags().any(|(key, value)| (key == "bridge" || key == "tunnel") && value != "no") {
                        let mut raised = raised_references.lock().unwrap();
                        raised.extend(way.refs());
                        raised.push(WAY_END);
                    }
                    ways += 1;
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

    // Pass 3: coordinates.
    let node_coordinates: Mutex<Vec<i32>> = Mutex::new(vec![MISSING_COORDINATE; node_count * 2]);
    let outline_coordinates: Mutex<HashMap<i64, (i32, i32)>> = Mutex::new(HashMap::new());
    for_each_block(extract_path, |block| {
        let mut found: Vec<(usize, i32, i32)> = Vec::new();
        let mut found_outline: Vec<(i64, (i32, i32))> = Vec::new();
        let mut take = |id: i64, latitude: i32, longitude: i32| {
            if let Ok(index) = node_ids.binary_search(&id) {
                found.push((index, latitude, longitude));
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
        if !found_outline.is_empty() {
            outline_coordinates.lock().unwrap().extend(found_outline);
        }
    });
    let node_coordinates = node_coordinates.into_inner().unwrap();
    let outline_coordinates = outline_coordinates.into_inner().unwrap();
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

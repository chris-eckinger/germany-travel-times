//! Builds the walking tables on real paths (TECHNICAL-NOTES.md, section 4.6):
//!   1. for every tile its access list: all stations within 800 m and, for each kind of day among the stations served on it,
//!      the 3 nearest beyond and the nearest train station (walking/README.md);
//!   2. for every station its footpath neighbours within 500 m;
//!   3. with <stations.bin>.lines beside the stations (station_lines): farther stops and footpaths where a line calls that calls at no nearer one.
//!
//! The walks of a tile start where its houses are (houses.bin of the graph folder), not at its middle; the tables keep the middles.
//!
//! Usage: build_walking_tables <graph folder> <tiles.bin> <stations.bin> <output folder> [--option value ...]
//!
//! tiles.bin:    one record per tile:    u64 H3 id, f64 latitude, f64 longitude.
//! stations.bin: one record per station: f64 latitude, f64 longitude, u64 flags (bit 0 = train station; bits 1 to 4 = served on Monday–Thursday, Friday, Saturday, Sunday).
//! The output layout is documented in walking/README.md.

use h3o::{CellIndex, LatLng, Resolution};
use rayon::prelude::*;
use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap};
use std::io::Write;
use std::path::Path;
use std::time::Instant;
use walking::{distance_centimetres, read_array, write_array, PointGrid, SeenLines, StationLines, WalkGraph, MISSING_COORDINATE};

const KIND_WITHIN: u8 = 1; // within the access distance (800 m)
const KIND_NEAREST_BEYOND: u8 = 2; // one of the nearest few beyond it
const KIND_NEAREST_TRAIN: u8 = 4; // the nearest train station
const KIND_STRAIGHT_LINE: u8 = 8; // straight line times detour factor, not a real path
const KIND_BY_LINE: u8 = 16; // farther, but a line calls there that calls at no nearer station of the list
const KIND_AROUND_POINT: u8 = 32; // a stop near a point where nobody may get on or off, which the old list had as a way there
const POINT_LIMIT_CENTIMETRES: u32 = 1_000_000; // how far around a point where nobody may get on or off its tiles are looked for
const NOT_SNAPPED: u16 = u16::MAX;
const UNREACHED: u32 = u32::MAX;
const KINDS_OF_DAY: usize = 4; // Monday–Thursday, Friday, Saturday, Sunday: the bits of `served_days` (prep/README.md)

struct Settings {
    access_centimetres: u32,
    nearest_beyond_count: usize,
    train_limit_centimetres: u32,
    footpath_centimetres: u32,
    walking_centimetres_per_second: f64,
    detour_factor: f64,
    minimum_component_nodes: u32,
    tile_snap_limit_centimetres: f64,
    station_snap_limit_centimetres: f64,
    old_limit_rule: bool,
    one_list_for_all_days: bool,
    tiles_per_part: usize,
    tile_pair_limit_centimetres: f64,
    ticket_lists: bool,
    search_nodes: usize,
    island_component_nodes: u32,
    without_lines: bool,
    line_centimetres: u32,
    line_train_centimetres: u32,
    line_footpath_centimetres: u32,
    line_far_centimetres: u32,
    few_lines: usize,
    tile_ways: bool,
    wanted_walks: bool,
}

fn read_settings(arguments: &[String]) -> Settings {
    let mut options: HashMap<String, String> = HashMap::new();
    let mut position = 0;
    while position < arguments.len() {
        let name = arguments[position].strip_prefix("--").expect("options start with --").to_string();
        if name == "old-limit-rule" || name == "one-list-for-all-days" || name == "ticket-lists" || name == "without-lines" || name == "tile-ways" || name == "wanted-walks" {
            options.insert(name, "1".to_string());
            position += 1;
        } else {
            options.insert(name, arguments[position + 1].clone());
            position += 2;
        }
    }
    let mut number = |name: &str, default: f64| -> f64 { options.remove(name).map(|text| text.parse().expect("a number")).unwrap_or(default) };
    let settings = Settings {
        access_centimetres: (number("access-metres", 800.0) * 100.0) as u32,
        nearest_beyond_count: number("nearest-beyond-count", 3.0) as usize,
        train_limit_centimetres: (number("train-station-limit-metres", 10_000_000.0) * 100.0) as u32,
        footpath_centimetres: (number("footpath-metres", 500.0) * 100.0) as u32,
        walking_centimetres_per_second: number("walking-kilometres-per-hour", 4.8) * 100_000.0 / 3600.0,
        detour_factor: number("detour-factor", 1.25),
        minimum_component_nodes: number("minimum-component-nodes", 1000.0) as u32,
        tile_snap_limit_centimetres: number("tile-snap-limit-metres", 20_000.0) * 100.0,
        station_snap_limit_centimetres: number("station-snap-limit-metres", 500.0) * 100.0,
        old_limit_rule: number("old-limit-rule", 0.0) != 0.0,
        one_list_for_all_days: number("one-list-for-all-days", 0.0) != 0.0,
        tiles_per_part: number("tiles-per-part", 60_000.0) as usize,
        tile_pair_limit_centimetres: number("tile-pair-metres", 0.0) * 100.0,
        ticket_lists: number("ticket-lists", 0.0) != 0.0,
        search_nodes: number("search-nodes", 100_000.0) as usize,
        island_component_nodes: number("island-component-nodes", 0.0) as u32,
        without_lines: number("without-lines", 0.0) != 0.0,
        line_centimetres: (number("line-metres", 2_000.0) * 100.0) as u32,
        line_train_centimetres: (number("line-train-metres", 4_000.0) * 100.0) as u32,
        line_footpath_centimetres: (number("line-footpath-metres", 1_000.0) * 100.0) as u32,
        line_far_centimetres: (number("line-far-metres", 4_000.0) * 100.0) as u32,
        few_lines: number("few-lines", 20.0) as usize,
        tile_ways: number("tile-ways", 0.0) != 0.0,
        wanted_walks: number("wanted-walks", 0.0) != 0.0,
    };
    assert!(options.is_empty(), "unknown options: {:?}", options.keys());
    settings
}

fn seconds_of_long(centimetres: u32, settings: &Settings) -> u32 {
    (centimetres as f64 / settings.walking_centimetres_per_second).ceil() as u32
}

fn to_fixed_degrees(degrees: f64) -> i32 {
    (degrees * 1e7).round() as i32
}

/// The connected component of every node (the number of one of its nodes), and how many nodes that component has.
fn components(graph: &WalkGraph) -> (Vec<u32>, Vec<u32>) {
    let node_count = graph.node_count();
    let mut parent: Vec<u32> = (0..node_count as u32).collect();
    fn root(parent: &mut [u32], mut node: u32) -> u32 {
        while parent[node as usize] != node {
            parent[node as usize] = parent[parent[node as usize] as usize];
            node = parent[node as usize];
        }
        node
    }
    for node in 0..node_count {
        for slot in graph.edge_offsets[node]..graph.edge_offsets[node + 1] {
            let target = graph.edge_targets[slot as usize];
            if (target as usize) > node {
                let (first, second) = (root(&mut parent, node as u32), root(&mut parent, target));
                if first != second {
                    parent[first.max(second) as usize] = first.min(second);
                }
            }
        }
    }
    let mut root_size = vec![0u32; node_count];
    for node in 0..node_count as u32 {
        let node_root = root(&mut parent, node);
        root_size[node_root as usize] += 1;
    }
    for node in 0..node_count as u32 {
        parent[node as usize] = root(&mut parent, node);
    }
    let sizes = (0..node_count).map(|node| root_size[parent[node] as usize]).collect();
    (parent, sizes)
}

/// The same network with fewer nodes: dead ends without a station or tile are cut off, and the bends of a path become one edge.
/// All distances between the `keep` nodes (bits) stay exactly the same. Returns the graph and the new number of every node (UNREACHED: gone).
fn without_bends(graph: &WalkGraph, keep: &[u64]) -> (WalkGraph, Vec<u32>) {
    let node_count = graph.node_count();
    let slots = |node: usize| graph.edge_offsets[node] as usize..graph.edge_offsets[node + 1] as usize;
    let is_kept = |node: usize| keep[node / 64] >> (node % 64) & 1 == 1;
    let mut degree: Vec<u32> = (0..node_count).into_par_iter().map(|node| slots(node).filter(|&slot| graph.edge_targets[slot] as usize != node).count() as u32).collect();
    let mut dead_ends: Vec<u32> = (0..node_count as u32).filter(|&node| degree[node as usize] == 1 && !is_kept(node as usize)).collect();
    while let Some(node) = dead_ends.pop() {
        if degree[node as usize] != 1 {
            continue;
        }
        degree[node as usize] = 0;
        for slot in slots(node as usize) {
            let other = graph.edge_targets[slot] as usize;
            if other != node as usize && degree[other] > 0 {
                degree[other] -= 1;
                if degree[other] == 1 && !is_kept(other) {
                    dead_ends.push(other as u32);
                }
            }
        }
    }
    let stays = |node: usize| is_kept(node) || degree[node] > 2;
    let mut number = vec![UNREACHED; node_count];
    let old: Vec<u32> = (0..node_count as u32).filter(|&node| stays(node as usize)).collect();
    for (new, &node) in old.iter().enumerate() {
        number[node as usize] = new as u32;
    }
    let edges: Vec<Vec<(u32, u32)>> = old
        .par_iter()
        .map(|&start| {
            let mut found = Vec::new();
            for first in slots(start as usize) {
                let (mut before, mut node, mut centimetres) = (start as usize, graph.edge_targets[first] as usize, graph.edge_centimetres[first]);
                while node != start as usize && !stays(node) && degree[node] == 2 {
                    let open = |slot: &usize| { let other = graph.edge_targets[*slot] as usize; other != node && (degree[other] > 0 || is_kept(other)) };
                    let Some(next) = slots(node).filter(open).find(|&slot| graph.edge_targets[slot] as usize != before) else { node = start as usize; break };
                    centimetres += graph.edge_centimetres[next];
                    before = node;
                    node = graph.edge_targets[next] as usize;
                }
                if node != start as usize && stays(node) {
                    found.push((number[node], centimetres));
                }
            }
            found.sort_unstable();
            found.dedup_by_key(|edge| edge.0);                    // of two ways between the same two nodes the shorter one
            found
        })
        .collect();
    let mut edge_offsets = Vec::with_capacity(old.len() + 1);
    edge_offsets.push(0u32);
    let (mut edge_targets, mut edge_centimetres) = (Vec::new(), Vec::new());
    for list in &edges {
        edge_targets.extend(list.iter().map(|edge| edge.0));
        edge_centimetres.extend(list.iter().map(|edge| edge.1));
        edge_offsets.push(edge_targets.len() as u32);
    }
    let smaller = WalkGraph {
        node_latitude: old.iter().map(|&node| graph.node_latitude[node as usize]).collect(),
        node_longitude: old.iter().map(|&node| graph.node_longitude[node as usize]).collect(),
        edge_offsets,
        edge_targets,
        edge_centimetres,
    };
    (smaller, number)
}

/// --tile-ways: so many neighbours per tile, and no farther than this.
const TILE_WAYS: usize = 10;
const TILE_WAY_LIMIT_CENTIMETRES: u32 = 400_000;

/// Where the walks of a tile start: the average position of its houses (houses.bin of the graph folder: i32 latitude, i32 longitude per house).
/// The middle of a tile may lie in a field or behind a railway. A tile without houses starts at its middle.
/// A tile is a cell of H3, and its houses are those inside the cell. So the start depends on the tile's own number, its middle and the houses only,
/// not on which other tiles are in the list.
struct TileHouses {
    offsets: Vec<u32>,
    houses: Vec<[i32; 2]>,
}

impl TileHouses {
    fn build(h3: &[u64], houses: &[[i32; 2]]) -> TileHouses {
        let tile_of: HashMap<u64, u32> = h3.iter().enumerate().map(|(tile, &cell)| (cell, tile as u32)).collect();
        let mut sizes: Vec<Resolution> = h3.iter().filter_map(|&cell| CellIndex::try_from(cell).ok()).map(|cell| cell.resolution()).collect();
        sizes.sort_unstable();
        sizes.dedup();
        let tiles_of = |&house: &[i32; 2]| {
            let place = LatLng::new(house[0] as f64 / 1e7, house[1] as f64 / 1e7).unwrap();
            sizes.iter().filter_map(|&size| tile_of.get(&u64::from(place.to_cell(size))).map(|&tile| (tile, house))).collect::<Vec<_>>()
        };
        let mut of_tile: Vec<(u32, [i32; 2])> = houses.par_iter().flat_map_iter(tiles_of).collect();
        of_tile.par_sort_unstable();
        of_tile.dedup();
        let mut offsets = vec![0u32; h3.len() + 1];
        for &(tile, _) in &of_tile {
            offsets[tile as usize + 1] += 1;
        }
        for tile in 0..h3.len() {
            offsets[tile + 1] += offsets[tile];
        }
        TileHouses { offsets, houses: of_tile.into_iter().map(|(_, house)| house).collect() }
    }

    fn of(&self, tile: usize) -> &[[i32; 2]] {
        &self.houses[self.offsets[tile] as usize..self.offsets[tile + 1] as usize]
    }

    fn start(&self, tile: usize) -> Option<[i32; 2]> {
        let houses = self.of(tile);
        let average = |axis: usize| (houses.iter().map(|house| house[axis] as i64).sum::<i64>() / houses.len() as i64) as i32;
        (!houses.is_empty()).then(|| [average(0), average(1)])
    }
}

/// Starts are kept in steps of 1e-5 degrees, about a metre, as walking/tile_starts.py delivers them: then a link starts exactly where its countries do.
fn whole_steps(place: [i32; 2]) -> [i32; 2] {
    place.map(|degrees| (degrees as f64 / 100.0).round() as i32 * 100)
}

/// How far a start has to be able to walk to count as connected with its surroundings.
const NEARBY_CENTIMETRES: u32 = 150_000;
/// So many houses of a tile, evenly picked, say on which paths it lies.
const VOTING_HOUSES: usize = 40;
/// With fewer houses than this the paths around count as well.
const FEW_HOUSES: usize = 5;

/// The nodes within NEARBY_CENTIMETRES of a node; `stop` may end the search early. A map, not an array: these searches are short and many.
fn nodes_nearby(graph: &WalkGraph, start: u32, mut stop: impl FnMut(u32) -> bool) -> HashMap<u32, u32> {
    let mut distance = HashMap::from([(start, 0)]);
    let mut queue = BinaryHeap::from([Reverse((0u32, start))]);
    while let Some(Reverse((centimetres, node))) = queue.pop() {
        if centimetres > distance[&node] {
            continue;
        }
        if stop(node) {
            break;
        }
        for slot in graph.edge_offsets[node as usize] as usize..graph.edge_offsets[node as usize + 1] as usize {
            let (target, reached) = (graph.edge_targets[slot], centimetres + graph.edge_centimetres[slot]);
            if reached <= NEARBY_CENTIMETRES && distance.get(&target).map_or(true, |&known| reached < known) {
                distance.insert(target, reached);
                queue.push(Reverse((reached, target)));
            }
        }
    }
    distance
}

/// A path that ends blind nearby can belong to a large piece of the network all the same, by a way of many kilometres. So a start moves
/// - to the paths where most houses of the tile are, when they are the larger part and less than half of the houses are near the start on foot;
/// - in a tile with few houses: when no station is near on foot, to the nearest path (150 m farther at most) with five times the paths around it.
/// `nearest_path`: up to so many usable nodes within so many centimetres of a place, the nearest first. Returns the new place if it moves.
fn better_connected(
    graph: &WalkGraph, mut place: [i32; 2], node: u32, snap: u32, houses: &[[i32; 2]], is_station: impl Fn(u32) -> bool,
    nearest_path: impl Fn([i32; 2], usize, f64) -> Vec<(f64, u32)>,
) -> Option<[i32; 2]> {
    let (mut node, mut snap, mut has_moved) = (node, snap, false);
    let step = houses.len().div_ceil(VOTING_HOUSES).max(1);
    let mut voters: Vec<([i32; 2], f64, u32)> = houses.iter().step_by(step).filter_map(|&house| nearest_path(house, 1, 1e9).first().map(|&(metres, node)| (house, metres, node))).collect();
    let voter_count = voters.len();
    if voter_count > 0 {
        let mut wanted: HashMap<u32, usize> = HashMap::new();
        voters.iter().for_each(|voter| *wanted.entry(voter.2).or_default() += 1);
        let mut near = 0;
        nodes_nearby(graph, node, |at| {
            near += wanted.get(&at).copied().unwrap_or(0);
            2 * near >= voter_count
        });
        if 2 * near < voter_count {
            let away = |house: [i32; 2]| distance_centimetres(house[0], house[1], place[0], place[1]);
            voters.sort_by(|one, other| away(one.0).total_cmp(&away(other.0)));
            let mut most = near;
            let mut best = None;
            while voters.len() > most {
                let (house, centimetres, first) = voters[0];
                let around = nodes_nearby(graph, first, |_| false);
                let before = voters.len();
                voters.retain(|voter| !around.contains_key(&voter.2));
                if before - voters.len() > most {
                    (most, best) = (before - voters.len(), Some((house, first, centimetres.round() as u32)));
                }
            }
            if let Some(found) = best {
                ((place, node, snap), has_moved) = (found, true);
            }
        }
    }
    if houses.len() < FEW_HOUSES {
        let paths = nearest_path(place, usize::MAX, (snap as f64 + 15_000.0).min(50_000.0));
        let mut waiting: std::collections::HashSet<u32> = paths.iter().map(|path| path.1).collect();
        let mut has_station = false;
        let around = nodes_nearby(graph, node, |at| {
            has_station |= is_station(at);
            waiting.remove(&at);
            has_station || waiting.is_empty()
        });
        if !has_station && !waiting.is_empty() {
            for (_, other) in paths {
                if waiting.contains(&other) {
                    let there = nodes_nearby(graph, other, |_| false);
                    if there.len() >= 5 * around.len() {
                        return Some([graph.node_latitude[other as usize], graph.node_longitude[other as usize]]);
                    }
                    waiting.retain(|path| !there.contains_key(path));
                }
            }
        }
    }
    has_moved.then_some(place)
}

/// Which stations (or tiles) sit on which graph node.
struct NodeOccupants {
    occupied: Vec<u64>,
    node_and_occupant: Vec<(u32, u32)>,
}

impl NodeOccupants {
    fn build(node_count: usize, snap_node: &[u32]) -> NodeOccupants {
        let mut occupied = vec![0u64; node_count / 64 + 1];
        let mut node_and_occupant = Vec::new();
        for (occupant, &node) in snap_node.iter().enumerate() {
            if node != UNREACHED {
                occupied[node as usize / 64] |= 1 << (node % 64);
                node_and_occupant.push((node, occupant as u32));
            }
        }
        node_and_occupant.sort_unstable();
        NodeOccupants { occupied, node_and_occupant }
    }

    fn at(&self, node: u32) -> &[(u32, u32)] {
        if self.occupied[node as usize / 64] & (1 << (node % 64)) == 0 {
            return &[];
        }
        let first = self.node_and_occupant.partition_point(|&(other, _)| other < node);
        let end = first + self.node_and_occupant[first..].iter().take_while(|&&(other, _)| other == node).count();
        &self.node_and_occupant[first..end]
    }
}

/// Working memory of one shortest-path search (Dijkstra), reused between searches.
struct Search {
    distance: Vec<u32>,
    touched: Vec<u32>,
    queue: BinaryHeap<Reverse<(u32, u32)>>,
}

impl Search {
    fn new(node_count: usize) -> Search {
        Search { distance: vec![UNREACHED; node_count], touched: Vec::new(), queue: BinaryHeap::new() }
    }

    /// Visits nodes in order of distance from the start. `visit` returns false to stop the search.
    fn run(&mut self, graph: &WalkGraph, start_node: u32, start_centimetres: u32, limit_centimetres: u32, mut visit: impl FnMut(u32, u32) -> bool) {
        for &node in &self.touched {
            self.distance[node as usize] = UNREACHED;
        }
        self.touched.clear();
        self.queue.clear();
        self.distance[start_node as usize] = start_centimetres;
        self.touched.push(start_node);
        self.queue.push(Reverse((start_centimetres, start_node)));
        while let Some(Reverse((centimetres, node))) = self.queue.pop() {
            if centimetres > self.distance[node as usize] {
                continue;
            }
            if centimetres > limit_centimetres || !visit(node, centimetres) {
                break;
            }
            for slot in graph.edge_offsets[node as usize]..graph.edge_offsets[node as usize + 1] {
                let target = graph.edge_targets[slot as usize];
                let reached = centimetres + graph.edge_centimetres[slot as usize];
                if reached < self.distance[target as usize] {
                    if self.distance[target as usize] == UNREACHED {
                        self.touched.push(target);
                    }
                    self.distance[target as usize] = reached;
                    self.queue.push(Reverse((reached, target)));
                }
            }
        }
    }
}

/// One search from all train stations at once: for every node the nearest train station and the distance to it.
fn nearest_train_station(graph: &WalkGraph, station_node: &[u32], station_snap: &[u32], station_is_train: &[bool], limit_centimetres: u32) -> (Vec<u32>, Vec<u32>) {
    let mut distance = vec![UNREACHED; graph.node_count()];
    let mut nearest = vec![UNREACHED; graph.node_count()];
    let mut queue = BinaryHeap::new();
    for station in 0..station_node.len() {
        let node = station_node[station];
        if station_is_train[station] && node != UNREACHED && station_snap[station] < distance[node as usize] {
            distance[node as usize] = station_snap[station];
            nearest[node as usize] = station as u32;
            queue.push(Reverse((station_snap[station], node)));
        }
    }
    while let Some(Reverse((centimetres, node))) = queue.pop() {
        if centimetres > distance[node as usize] {
            continue;
        }
        for slot in graph.edge_offsets[node as usize]..graph.edge_offsets[node as usize + 1] {
            let target = graph.edge_targets[slot as usize];
            let reached = centimetres + graph.edge_centimetres[slot as usize];
            if reached < distance[target as usize] && reached <= limit_centimetres {
                distance[target as usize] = reached;
                nearest[target as usize] = nearest[node as usize];
                queue.push(Reverse((reached, target)));
            }
        }
    }
    (distance, nearest)
}

/// One search from many stations at once: for every node the stations around it, nearest first, until for each kind of day
/// of `station_days` (bits) `wanted` of them are found. A station that a node does not need is not needed by any node behind it either.
/// Returns per node the first label (UNREACHED: none) and the labels (station, centimetres, next label of the same node).
fn nearest_stations_per_node(graph: &WalkGraph, station_node: &[u32], station_snap: &[u32], station_days: &[u8], wanted: u8, limit_centimetres: u32) -> (Vec<u32>, Vec<(u32, u32, u32)>) {
    let mut first_label = vec![UNREACHED; graph.node_count()];
    let mut found = vec![[0u8; KINDS_OF_DAY]; graph.node_count()];
    let mut labels: Vec<(u32, u32, u32)> = Vec::new();
    let mut queue = BinaryHeap::new();
    let missing_days = |found: &[u8; KINDS_OF_DAY]| (0..KINDS_OF_DAY).fold(0u8, |days, day| days | ((found[day] < wanted) as u8) << day);
    for station in 0..station_node.len() {
        if station_days[station] != 0 && station_node[station] != UNREACHED {
            queue.push(Reverse((station_snap[station], station_node[station], station as u32)));
        }
    }
    while let Some(Reverse((centimetres, node, station))) = queue.pop() {
        let days = station_days[station as usize];
        if missing_days(&found[node as usize]) & days == 0 {
            continue;
        }
        let mut label = first_label[node as usize];
        while label != UNREACHED && labels[label as usize].0 != station {
            label = labels[label as usize].2;
        }
        if label != UNREACHED {
            continue;
        }
        labels.push((station, centimetres, first_label[node as usize]));
        first_label[node as usize] = labels.len() as u32 - 1;
        for day in (0..KINDS_OF_DAY).filter(|day| days >> day & 1 == 1) {
            found[node as usize][day] = found[node as usize][day].saturating_add(1);
        }
        for slot in graph.edge_offsets[node as usize]..graph.edge_offsets[node as usize + 1] {
            let (target, reached) = (graph.edge_targets[slot as usize], centimetres + graph.edge_centimetres[slot as usize]);
            if reached <= limit_centimetres && missing_days(&found[target as usize]) & days != 0 {
                queue.push(Reverse((reached, target, station)));
            }
        }
    }
    (first_label, labels)
}

/// Keeps what the access rule asks for from (centimetres, station) candidates: all within, and for each kind of day
/// in `days` (bits) the nearest few beyond among the stations served on that kind of day.
fn apply_access_rule(mut candidates: Vec<(u32, u32)>, station_served: &[u8], days: u8, settings: &Settings) -> Vec<(u32, u32, u8)> {
    candidates.sort_unstable();
    candidates.dedup();
    let mut entries = Vec::new();
    let mut beyond = [0usize; KINDS_OF_DAY];
    for (centimetres, station) in candidates {
        if centimetres <= settings.access_centimetres {
            entries.push((centimetres, station, KIND_WITHIN));
            continue;
        }
        let mut wanted = false;
        for day in 0..KINDS_OF_DAY {
            if (station_served[station as usize] & days) >> day & 1 == 1 {
                wanted |= beyond[day] < settings.nearest_beyond_count;
                beyond[day] += 1;
            }
        }
        if wanted {
            entries.push((centimetres, station, KIND_NEAREST_BEYOND));
        }
    }
    entries
}

fn add_train_station(entries: &mut Vec<(u32, u32, u8)>, train: Option<(u32, u32)>) {
    if let Some((centimetres, station)) = train {
        match entries.iter_mut().find(|entry| entry.1 == station) {
            Some(entry) => entry.2 |= KIND_NEAREST_TRAIN,
            None => entries.push((centimetres, station, KIND_NEAREST_TRAIN)),
        }
        entries.sort_unstable();
    }
}

fn write_part(path: &Path, magic: &[u8; 4], counts: [u32; 2], arrays: &[&[u8]]) {
    let mut file = std::fs::File::create(path).unwrap();
    file.write_all(magic).unwrap();
    file.write_all(&1u32.to_le_bytes()).unwrap();
    file.write_all(&counts[0].to_le_bytes()).unwrap();
    file.write_all(&counts[1].to_le_bytes()).unwrap();
    for array in arrays {
        file.write_all(array).unwrap();
    }
}

fn as_bytes<T: Copy>(values: &[T]) -> &[u8] {
    unsafe { std::slice::from_raw_parts(values.as_ptr() as *const u8, std::mem::size_of_val(values)) }
}

fn main() {
    let arguments: Vec<String> = std::env::args().collect();
    let graph_folder = Path::new(&arguments[1]);
    let output_folder = Path::new(&arguments[4]);
    let settings = read_settings(&arguments[5..]);
    std::fs::create_dir_all(output_folder).unwrap();
    let start = Instant::now();
    let seconds_of = |centimetres: u32| -> u16 { (centimetres as f64 / settings.walking_centimetres_per_second).ceil().min(65_535.0) as u16 };
    let metres_of = |centimetres: u32| -> u16 { ((centimetres as f64 / 100.0).round() as u32).min(65_534) as u16 };

    let tile_records: Vec<[u64; 3]> = read_array(Path::new(&arguments[2]));
    let station_records: Vec<[u64; 3]> = read_array(Path::new(&arguments[3]));
    let tile_count = tile_records.len();
    let station_count = station_records.len();
    let tile_latitude: Vec<i32> = tile_records.iter().map(|record| to_fixed_degrees(f64::from_bits(record[1]))).collect();
    let tile_longitude: Vec<i32> = tile_records.iter().map(|record| to_fixed_degrees(f64::from_bits(record[2]))).collect();
    let station_latitude: Vec<i32> = station_records.iter().map(|record| to_fixed_degrees(f64::from_bits(record[0]))).collect();
    let station_longitude: Vec<i32> = station_records.iter().map(|record| to_fixed_degrees(f64::from_bits(record[1]))).collect();
    let station_is_train: Vec<bool> = station_records.iter().map(|record| record[2] & 1 == 1).collect();
    // Bit d: the station has a hop on kind of day d. With --one-list-for-all-days every station counts as served on every day.
    let station_served: Vec<u8> = station_records.iter().map(|record| if settings.one_list_for_all_days { 15 } else { (record[2] >> 1 & 15) as u8 }).collect();

    // Chosen by line: needs the file that station_lines writes beside the stations. Without it nothing is silently built the old way.
    let lines_path = StationLines::path_beside(Path::new(&arguments[3]));
    let lines = if settings.without_lines || settings.ticket_lists || settings.tile_ways || settings.wanted_walks {
        None
    } else {
        assert!(lines_path.exists(), "{} is missing: walking/make_station_input.py writes it (or --without-lines for the old lists)", lines_path.display());
        let lines = StationLines::read(&lines_path);
        assert!(lines.offsets.len() == station_count + 1, "{} belongs to other stations", lines_path.display());
        Some(lines)
    };
    let line_count = lines.as_ref().map_or(0, |lines| lines.line_count());

    let graph = WalkGraph::read(graph_folder);
    let node_count = graph.node_count();
    eprintln!("{:.0} s: graph read, {} nodes, {} directed edges", start.elapsed().as_secs_f64(), node_count, graph.edge_targets.len());

    // Snap rule: the nearest node, in a straight line, that belongs to a connected piece of the network with enough nodes.
    let (component, component_size) = components(&graph);
    let in_large_piece = |node: usize| graph.node_latitude[node] != MISSING_COORDINATE && component_size[node] >= settings.minimum_component_nodes;
    // --island-component-nodes N: small islands with a ferry quay. Where a served station has no node of a large piece within its limit,
    // the piece of at least N nodes nearest to it counts as well, so the island is not tied to the shore across the water.
    let mut island_pieces: std::collections::HashSet<u32> = Default::default();
    if settings.island_component_nodes > 0 {
        let large_grid = PointGrid::build(&graph.node_latitude, &graph.node_longitude, in_large_piece);
        let small_grid = PointGrid::build(&graph.node_latitude, &graph.node_longitude, |node| graph.node_latitude[node] != MISSING_COORDINATE && !in_large_piece(node) && component_size[node] >= settings.island_component_nodes);
        let nearest = |grid: &PointGrid, station: usize| grid.nearest(station_latitude[station], station_longitude[station], &graph.node_latitude, &graph.node_longitude, 1, settings.station_snap_limit_centimetres).first().map(|found| found.1);
        let mut rescued = 0;
        for station in (0..station_count).filter(|&station| station_served[station] != 0 && nearest(&large_grid, station).is_none()) {
            if let Some(node) = nearest(&small_grid, station) {
                island_pieces.insert(component[node as usize]);
                rescued += 1;
            }
        }
        eprintln!("{} small pieces of the network count because of {} stations that no large piece reaches", island_pieces.len(), rescued);
    }
    let usable_node = |node: usize| in_large_piece(node) || (graph.node_latitude[node] != MISSING_COORDINATE && island_pieces.contains(&component[node]));
    let unusable_node_count = (0..node_count).filter(|&node| !usable_node(node)).count();
    let start_nodes: Vec<bool> = if graph_folder.join("no_tile_starts.bin").exists() { (0..node_count).map(|node| usable_node(node)).collect() } else { Vec::new() };
    let node_grid = PointGrid::build(&graph.node_latitude, &graph.node_longitude, usable_node);
    drop(component_size);
    drop(component);
    // no_tile_starts.bin (walking/own_starts.py): nodes no tile is joined to, the neighbours' paths in a country's own graph
    let not_a_start: Vec<u8> = std::fs::read(graph_folder.join("no_tile_starts.bin")).unwrap_or_default();
    let tile_grid = if not_a_start.is_empty() { None } else {
        Some(PointGrid::build(&graph.node_latitude, &graph.node_longitude, |node| start_nodes[node] && not_a_start.get(node).map_or(true, |&value| value == 0)))
    };
    let snap = |grid: &PointGrid, latitude: &[i32], longitude: &[i32], limit: f64| -> (Vec<u32>, Vec<u32>) {
        let found: Vec<(u32, u32)> = (0..latitude.len())
            .into_par_iter()
            .map(|point| match grid.nearest(latitude[point], longitude[point], &graph.node_latitude, &graph.node_longitude, 1, limit).first() {
                Some(&(centimetres, node)) => (node, centimetres.round() as u32),
                None => (UNREACHED, UNREACHED),
            })
            .collect();
        (found.iter().map(|pair| pair.0).collect(), found.iter().map(|pair| pair.1).collect())
    };
    let (station_node, station_snap) = snap(&node_grid, &station_latitude, &station_longitude, settings.station_snap_limit_centimetres);
    let houses_path = graph_folder.join("houses.bin");
    let houses: Vec<[i32; 2]> = if houses_path.exists() { read_array(&houses_path) } else { Vec::new() };
    let h3: Vec<u64> = tile_records.iter().map(|record| record[0]).collect();
    let tile_houses = TileHouses::build(&h3, &houses);
    // tile_starts.bin of the graph folder, where there is one: starts that the build of a country has chosen, for the tiles in it (links, single walks).
    // u64 tile; i32 latitude, i32 longitude of the start; the same of its path node where that is not simply the nearest (no_tile_starts.bin), else MISSING_COORDINATE
    let given: HashMap<u64, [[i32; 2]; 2]> = match graph_folder.join("tile_starts.bin") {
        path if path.exists() => read_array::<[u64; 3]>(&path).into_iter().map(|[cell, start, node]| (cell, [start, node].map(|place| [place as u32 as i32, (place >> 32) as u32 as i32]))).collect(),
        _ => HashMap::new(),
    };
    let start_grid = tile_grid.as_ref().unwrap_or(&node_grid);
    let mut starts: Vec<[i32; 2]> = (0..tile_count)
        .into_par_iter()
        .map(|tile| given.get(&h3[tile]).map(|place| place[0]).or_else(|| tile_houses.start(tile).map(whole_steps)).unwrap_or([tile_latitude[tile], tile_longitude[tile]]))
        .collect();
    let snap_starts = |starts: &[[i32; 2]]| {
        let (latitude, longitude): (Vec<i32>, Vec<i32>) = starts.iter().map(|&[latitude, longitude]| (latitude, longitude)).unzip();
        snap(start_grid, &latitude, &longitude, settings.tile_snap_limit_centimetres)
    };
    let (mut tile_node, mut tile_snap) = snap_starts(&starts);
    let mut moved_count = 0;
    if !houses.is_empty() {
        let served_node: std::collections::HashSet<u32> = (0..station_count).filter(|&station| station_served[station] != 0).map(|station| station_node[station]).collect();
        let nearest_path = |place: [i32; 2], wanted: usize, limit: f64| start_grid.nearest(place[0], place[1], &graph.node_latitude, &graph.node_longitude, wanted, limit.min(settings.tile_snap_limit_centimetres));
        let moved: Vec<(usize, [i32; 2])> = (0..tile_count)
            .into_par_iter()
            .filter(|&tile| tile_node[tile] != UNREACHED && !given.contains_key(&h3[tile]) && CellIndex::try_from(h3[tile]).is_ok())          // time_walks.py asks for places that are no tiles, too
            .filter_map(|tile| better_connected(&graph, starts[tile], tile_node[tile], tile_snap[tile], tile_houses.of(tile), |node| served_node.contains(&node), nearest_path).map(|place| (tile, place)))
            .collect();
        moved_count = moved.len();
        for (tile, place) in moved {
            starts[tile] = whole_steps(place);
        }
        (tile_node, tile_snap) = snap_starts(&starts);
    }
    for tile in 0..tile_count {
        let Some(&[start, node]) = given.get(&h3[tile]).filter(|place| place[1][0] != MISSING_COORDINATE) else { continue };
        if let Some(&(_, same)) = node_grid.nearest(node[0], node[1], &graph.node_latitude, &graph.node_longitude, 1, 100.0).first() {
            (tile_node[tile], tile_snap[tile]) = (same, distance_centimetres(start[0], start[1], node[0], node[1]).round() as u32);
        }
    }
    let chosen_node = |tile: usize| match tile_node[tile] {
        UNREACHED => [MISSING_COORDINATE; 2],
        node if node_grid.nearest(starts[tile][0], starts[tile][1], &graph.node_latitude, &graph.node_longitude, 1, 1e9).first().is_some_and(|nearest| nearest.1 == node) => [MISSING_COORDINATE; 2],
        node => [graph.node_latitude[node as usize], graph.node_longitude[node as usize]],
    };
    // tile_starts.bin as above, for walking/tile_starts.py
    let packed = |place: [i32; 2]| place[0] as u32 as u64 | (place[1] as u32 as u64) << 32;
    let chosen: Vec<[u64; 3]> = (0..tile_count).into_par_iter().map(|tile| [h3[tile], packed(starts[tile]), packed(if tile_grid.is_some() { chosen_node(tile) } else { [MISSING_COORDINATE; 2] })]).collect();
    write_array(&output_folder.join("tile_starts.bin"), &chosen);
    eprintln!(
        "{:.0} s: {} of {} tiles start where their houses are ({} houses in {}); {} starts moved to better connected paths; {} starts given",
        start.elapsed().as_secs_f64(), (0..tile_count).filter(|&tile| !tile_houses.of(tile).is_empty()).count(), tile_count, houses.len(), houses_path.display(), moved_count, given.len()
    );
    drop((houses, tile_houses, given));
    drop(node_grid);
    let snapped_station_count = station_node.iter().filter(|&&node| node != UNREACHED).count();
    let snapped_tile_count = tile_node.iter().filter(|&&node| node != UNREACHED).count();
    eprintln!(
        "{:.0} s: snapped {} of {} stations and {} of {} tiles; {} nodes not used for snapping",
        start.elapsed().as_secs_f64(), snapped_station_count, station_count, snapped_tile_count, tile_count, unusable_node_count
    );

    write_array(&output_folder.join("tile_nodes.bin"), &tile_node); // u32 per tile: its node in the graph as read, 4294967295 = none (for sea_walks.py)
    let mut keep = vec![0u64; node_count / 64 + 1];
    for &node in station_node.iter().chain(&tile_node).filter(|&&node| node != UNREACHED) {
        keep[node as usize / 64] |= 1 << (node % 64);
    }
    let all_node_count = node_count;
    let full_graph = graph;
    let (graph, number) = without_bends(&full_graph, &keep);
    drop(full_graph);
    let node_count = graph.node_count();
    let renumbered = |nodes: Vec<u32>| -> Vec<u32> { nodes.into_iter().map(|node| if node == UNREACHED { UNREACHED } else { number[node as usize] }).collect() };
    let (station_node, tile_node) = (renumbered(station_node), renumbered(tile_node));
    drop(number);
    drop(keep);
    eprintln!("{:.0} s: {} nodes and {} directed edges without the bends and the empty dead ends", start.elapsed().as_secs_f64(), node_count, graph.edge_targets.len());

    // --ticket-lists: only the walks to stations served with the Deutschlandticket (bits 5 to 8 of the flags, by kind of day), however far
    // up to 24 hours: the nearest few beyond the access distance and the nearest train station. Written: ticket.bin, records of
    // u32 tile, u32 station, u32 seconds, u32 kind (4: only as the nearest train station). No straight-line stand-in: from an island without a covered station there is no walk.
    if settings.ticket_lists {
        let limit = (settings.walking_centimetres_per_second * 86_400.0) as u32;
        let days_of = |train_only: bool| -> Vec<u8> { station_records.iter().map(|record| if train_only && record[2] & 1 == 0 { 0 } else { (record[2] >> 5 & 15) as u8 }).collect() };
        // Three more than wanted: stations within the access distance are found first and do not count. Where there are even more of them, that is counted.
        let searched = settings.nearest_beyond_count + 3;
        let mut records: Vec<(u32, u32, u32, u32)> = Vec::new();
        let mut cut_short = 0;
        for train_only in [false, true] {
            let station_days = days_of(train_only);
            let (first_label, labels) = nearest_stations_per_node(&graph, &station_node, &station_snap, &station_days, if train_only { 1 } else { searched as u8 }, limit);
            eprintln!("{:.0} s: {} walks to {} covered {}", start.elapsed().as_secs_f64(), labels.len(), station_days.iter().filter(|&&days| days != 0).count(), if train_only { "train stations" } else { "stations" });
            for tile in (0..tile_count).filter(|&tile| tile_node[tile] != UNREACHED) {
                let mut candidates = Vec::new();
                let mut label = first_label[tile_node[tile] as usize];
                while label != UNREACHED {
                    let (station, centimetres, next) = labels[label as usize];
                    if centimetres + tile_snap[tile] <= limit {
                        candidates.push((centimetres + tile_snap[tile], station));
                    }
                    label = next;
                }
                if train_only {
                    records.extend(candidates.iter().map(|&(centimetres, station)| (tile as u32, station, seconds_of_long(centimetres, &settings), KIND_NEAREST_TRAIN as u32)));
                    continue;
                }
                let within = candidates.iter().filter(|entry| entry.0 <= settings.access_centimetres).count();
                cut_short += (within > searched - settings.nearest_beyond_count) as usize;
                records.extend(apply_access_rule(candidates, &station_days, 15, &settings).iter().map(|&(centimetres, station, _)| (tile as u32, station, seconds_of_long(centimetres, &settings), 0)));
            }
        }
        records.sort_unstable();
        records.dedup_by_key(|record| (record.0, record.1)); // a train station that is also one of the nearest few is kept as the latter
        let flat: Vec<u32> = records.iter().flat_map(|&(tile, station, seconds, kind)| [tile, station, seconds, kind]).collect();
        write_array(&output_folder.join("ticket.bin"), &flat);
        eprintln!("{:.0} s: {} entries for {} tiles; {} tiles with more covered stations nearby than searched for", start.elapsed().as_secs_f64(), records.len(), tile_count, cut_short);
        return;
    }
    // --tile-ways and --wanted-walks: for missing_stops.c, which finds tiles that lack a good stop. Nothing else is written then.
    // tile_ways.bin: per tile its own way to the network in centimetres, then up to TILE_WAYS records (tile, centimetres) of the nearest tiles
    // on the network, from node to node (4294967295: none). wanted.bin: records (tile, station); walks_wanted.bin: their centimetres, however far.
    if settings.tile_ways {
        let tiles_at_node = NodeOccupants::build(node_count, &tile_node);
        let ways: Vec<[u32; 2 * TILE_WAYS]> = (0..tile_count)
            .into_par_iter()
            .map_init(
                || Search::new(node_count),
                |search, tile| {
                    let (mut found, mut count) = ([UNREACHED; 2 * TILE_WAYS], 0);
                    if tile_node[tile] == UNREACHED {
                        return found;
                    }
                    search.run(&graph, tile_node[tile], 0, TILE_WAY_LIMIT_CENTIMETRES, |node, centimetres| {
                        for &(_, other) in tiles_at_node.at(node) {
                            if other as usize != tile && count < TILE_WAYS {
                                (found[2 * count], found[2 * count + 1]) = (other, centimetres);
                                count += 1;
                            }
                        }
                        count < TILE_WAYS
                    });
                    found
                },
            )
            .collect();
        let mut file = std::io::BufWriter::new(std::fs::File::create(output_folder.join("tile_ways.bin")).unwrap());
        file.write_all(as_bytes(&tile_snap)).unwrap();
        file.write_all(as_bytes(&ways)).unwrap();
        file.flush().unwrap();
        eprintln!("{:.0} s: ways between neighbouring tiles done", start.elapsed().as_secs_f64());
    }
    if settings.wanted_walks {
        let mut wanted: Vec<([u32; 2], usize)> = read_array::<[u32; 2]>(&output_folder.join("wanted.bin")).into_iter().enumerate().map(|(place, pair)| (pair, place)).collect();
        wanted.par_sort_unstable_by_key(|&([tile, station], _)| (station, tile_node[tile as usize]));
        let walks: Vec<(usize, u32)> = wanted
            .par_chunk_by(|one, other| one.0[1] == other.0[1])
            .map_init(
                || Search::new(node_count),
                |search, group| {
                    let station = group[0].0[1] as usize;
                    let mut found = vec![UNREACHED; group.len()];
                    let mut open = group.iter().filter(|entry| tile_node[entry.0[0] as usize] != UNREACHED).count();
                    if station_node[station] != UNREACHED && open > 0 {
                        // Not bounded: missing_stops.c only asks for walks that exist, so all are found.
                        search.run(&graph, station_node[station], station_snap[station], UNREACHED - 1, |node, centimetres| {
                            let mut at = group.partition_point(|entry| tile_node[entry.0[0] as usize] < node);
                            while at < group.len() && tile_node[group[at].0[0] as usize] == node {
                                found[at] = centimetres.saturating_add(tile_snap[group[at].0[0] as usize]);
                                open -= 1;
                                at += 1;
                            }
                            open > 0
                        });
                    }
                    group.iter().zip(found).map(|(entry, centimetres)| (entry.1, centimetres)).collect::<Vec<_>>()
                },
            )
            .flatten()
            .collect();
        let mut in_order = vec![UNREACHED; wanted.len()];
        for (place, centimetres) in walks {
            in_order[place] = centimetres;
        }
        write_array(&output_folder.join("walks_wanted.bin"), &in_order);
        eprintln!("{:.0} s: {} wanted walks, {} of them not on the network", start.elapsed().as_secs_f64(), in_order.len(), in_order.iter().filter(|&&centimetres| centimetres == UNREACHED).count());
    }
    if settings.tile_ways || settings.wanted_walks {
        return;
    }
    let stations_at_node = NodeOccupants::build(node_count, &station_node);
    let day_grids: Vec<PointGrid> = (0..KINDS_OF_DAY).map(|day| PointGrid::build(&station_latitude, &station_longitude, |station| station_served[station] >> day & 1 == 1)).collect();
    let day_has_trains: Vec<bool> = (0..KINDS_OF_DAY).map(|day| (0..station_count).any(|station| station_is_train[station] && station_served[station] >> day & 1 == 1)).collect();
    let day_train_grids: Vec<PointGrid> = (0..KINDS_OF_DAY).map(|day| PointGrid::build(&station_latitude, &station_longitude, |station| station_is_train[station] && station_served[station] >> day & 1 == 1)).collect();

    // Old Frankfurt pipeline: the limits apply to the distance inside the network only; the snap distances are added afterwards.
    let counted_snap = |centimetres: u32| if settings.old_limit_rule { 0 } else { centimetres };
    let added_snap = |centimetres: u32| if settings.old_limit_rule { centimetres } else { 0 };

    // Footpaths between stations.
    let footpath_limit = if lines.is_some() { settings.footpath_centimetres.max(settings.line_footpath_centimetres) } else { settings.footpath_centimetres };
    let mut footpaths: Vec<Vec<(u32, u32)>> = (0..station_count)
        .into_par_iter()
        .map_init(
            || (Search::new(node_count), SeenLines::new(line_count)),
            |(search, seen), station| {
                let mut neighbours = Vec::new();
                if station_node[station] == UNREACHED {
                    return neighbours;
                }
                search.run(&graph, station_node[station], counted_snap(station_snap[station]), footpath_limit, |node, centimetres| {
                    for &(_, other) in stations_at_node.at(node) {
                        let total = centimetres + counted_snap(station_snap[other as usize]);
                        if other as usize != station && total <= footpath_limit {
                            neighbours.push((total + added_snap(station_snap[station]) + added_snap(station_snap[other as usize]), other));
                        }
                    }
                    true
                });
                neighbours.sort_unstable();
                if let Some(lines) = &lines {
                    // Beyond the ordinary limit only where a line calls that calls neither here nor at a nearer stop of the list.
                    seen.clear();
                    seen.add(lines, station);
                    neighbours.retain(|&(centimetres, other)| seen.add(lines, other as usize) || centimetres <= settings.footpath_centimetres);
                }
                neighbours
            },
        )
        .collect();
    if lines.is_some() {
        // A footpath that one end needs leads both ways.
        let back: Vec<(u32, u32, u32)> = footpaths.iter().enumerate().flat_map(|(station, neighbours)| neighbours.iter().filter(|entry| entry.0 > settings.footpath_centimetres).map(move |&(centimetres, other)| (other, centimetres, station as u32))).collect();
        for (station, centimetres, other) in back {
            footpaths[station as usize].push((centimetres, other));
        }
        footpaths.par_iter_mut().for_each(|neighbours| {
            neighbours.sort_unstable();
            neighbours.dedup();
        });
    }
    let mut footpath_offsets = vec![0u32];
    let mut footpath_station = Vec::new();
    let mut footpath_seconds = Vec::new();
    for neighbours in &footpaths {
        for &(centimetres, other) in neighbours {
            footpath_station.push(other);
            footpath_seconds.push(seconds_of(centimetres));
        }
        footpath_offsets.push(footpath_station.len() as u32);
    }
    let station_snap_metres: Vec<u16> = (0..station_count).map(|station| if station_node[station] == UNREACHED { NOT_SNAPPED } else { metres_of(station_snap[station]) }).collect();
    write_part(
        &output_folder.join("station_footpaths.bin"),
        b"WFOT",
        [station_count as u32, footpath_station.len() as u32],
        &[as_bytes(&footpath_offsets), as_bytes(&footpath_station), as_bytes(&footpath_seconds), as_bytes(&station_snap_metres)],
    );
    let stations_with_footpath = footpaths.iter().filter(|neighbours| !neighbours.is_empty()).count();
    eprintln!("{:.0} s: footpaths done, {} directed pairs, {} stations have at least one", start.elapsed().as_secs_f64(), footpath_station.len(), stations_with_footpath);

    // Nearest train station for every node, for each kind of day among the train stations served on it.
    let station_counted_snap: Vec<u32> = station_snap.iter().map(|&centimetres| counted_snap(centimetres)).collect();
    let mut train_tables: Vec<(Vec<u32>, Vec<u32>)> = Vec::new();
    let mut train_table_of_day = [0usize; KINDS_OF_DAY];
    for day in 0..KINDS_OF_DAY {
        let chosen: Vec<bool> = (0..station_count).map(|station| station_is_train[station] && station_served[station] >> day & 1 == 1).collect();
        if settings.one_list_for_all_days && day > 0 {
            continue; // the same stations as on day 0
        }
        train_table_of_day[day] = train_tables.len();
        train_tables.push(nearest_train_station(&graph, &station_node, &station_counted_snap, &chosen, settings.train_limit_centimetres));
    }
    eprintln!("{:.0} s: nearest train station per node done", start.elapsed().as_secs_f64());

    // Access lists. Each entry: (centimetres, station, kind).
    // The stand-in for the kinds of day in `days` (bits): straight line times the detour factor, among the stations served on that day.
    let straight_line_entries = |tile: usize, days: u8, entries: &mut Vec<(u32, u32, u8)>| {
        let detoured = |found: &(f64, u32)| ((found.0 * settings.detour_factor).round() as u32, found.1);
        let wanted_limit = settings.access_centimetres as f64 / settings.detour_factor;
        let train_limit = settings.train_limit_centimetres as f64 / settings.detour_factor;
        let mut candidates: Vec<(u32, u32)> = Vec::new();
        let mut trains: Vec<(u32, u32)> = Vec::new();
        for day in (0..KINDS_OF_DAY).filter(|day| days >> day & 1 == 1) {
            let within = day_grids[day].nearest(tile_latitude[tile], tile_longitude[tile], &station_latitude, &station_longitude, usize::MAX, wanted_limit);
            let nearest = day_grids[day].nearest(tile_latitude[tile], tile_longitude[tile], &station_latitude, &station_longitude, within.len() + settings.nearest_beyond_count, 1e9);
            candidates.extend(within.iter().map(detoured));
            candidates.extend(nearest.iter().map(detoured));
            // A country may have no train station at all: the search for the nearest one would go round the whole earth for each tile.
            if !day_has_trains[day] {
                continue;
            }
            trains.extend(day_train_grids[day].nearest(tile_latitude[tile], tile_longitude[tile], &station_latitude, &station_longitude, 1, train_limit).first().map(detoured));
        }
        let mut added = apply_access_rule(candidates, &station_served, days, &settings);
        for train in trains {
            add_train_station(&mut added, Some(train));
        }
        for (centimetres, station, kind) in added {
            match entries.iter_mut().find(|entry| entry.1 == station) {
                Some(entry) => entry.2 |= kind & KIND_NEAREST_TRAIN,
                None => entries.push((centimetres, station, kind | KIND_STRAIGHT_LINE)),
            }
        }
        entries.sort_unstable();
    };
    // One search per tile. With `most_nodes` it gives up (None) once it has seen that many nodes, and `known` may hold stations found another way:
    // the nearest FOUND_PER_DAY of the tile's node for every kind of day, complete unless marked.
    let search_from_tile = |search: &mut Search, tile: usize, most_nodes: usize, known: Option<&Vec<(u32, u32)>>| -> Option<Vec<(u32, u32, u8)>> {
                let mut entries: Vec<(u32, u32, u8)> = Vec::new();
                if tile_node[tile] == UNREACHED {
                    straight_line_entries(tile, 15, &mut entries);
                    return Some(entries);
                }
                let own_snap = tile_snap[tile];
                let mut candidates: Vec<(u32, u32)> = known.cloned().unwrap_or_default();
                let (mut seen, mut given_up) = (0usize, false);
                let mut nearest_beyond: [Vec<u32>; KINDS_OF_DAY] = Default::default();
                // No distance limit: the search ends when, for every kind of day, the nearest few beyond the access distance are found, or the network ends.
                search.run(&graph, tile_node[tile], counted_snap(own_snap), UNREACHED - 1, |node, centimetres| {
                    // Every station still to come is at least `centimetres` away, so the nearest few beyond are final once they are closer than that.
                    if centimetres > settings.access_centimetres && nearest_beyond.iter().all(|found| found.len() >= settings.nearest_beyond_count && found[settings.nearest_beyond_count - 1] <= centimetres) {
                        return false;
                    }
                    seen += 1;
                    if centimetres > settings.access_centimetres && (known.is_some() || seen > most_nodes) {
                        given_up = known.is_none();
                        return false;
                    }
                    for &(_, station) in stations_at_node.at(node) {
                        if lines.is_some() && station_served[station as usize] == 0 {
                            continue; // nobody can get on or off there
                        }
                        let total = centimetres + counted_snap(station_snap[station as usize]);
                        candidates.push((total, station));
                        if total > settings.access_centimetres {
                            for day in (0..KINDS_OF_DAY).filter(|day| station_served[station as usize] >> day & 1 == 1) {
                                nearest_beyond[day].push(total);
                                nearest_beyond[day].sort_unstable();
                                nearest_beyond[day].truncate(settings.nearest_beyond_count);
                            }
                        }
                    }
                    true
                });
                if given_up {
                    return None;
                }
                entries = apply_access_rule(candidates, &station_served, 15, &settings);
                for entry in entries.iter_mut() {
                    entry.0 += added_snap(own_snap) + added_snap(station_snap[entry.1 as usize]);
                }
                for day in 0..KINDS_OF_DAY {
                    let (train_distance, train_station) = &train_tables[train_table_of_day[day]];
                    let train_node_distance = train_distance[tile_node[tile] as usize];
                    if train_node_distance != UNREACHED && train_node_distance + counted_snap(own_snap) <= settings.train_limit_centimetres {
                        let station = train_station[tile_node[tile] as usize];
                        add_train_station(&mut entries, Some((train_node_distance + own_snap + added_snap(station_snap[station as usize]), station)));
                    }
                }
                // A kind of day on which no station of the list is served (no served station on this piece of the network) gets the stand-in.
                let served_days = entries.iter().fold(0u8, |days, entry| days | station_served[entry.1 as usize]);
                if served_days != 15 {
                    straight_line_entries(tile, 15 & !served_days, &mut entries);
                }
                Some(entries)
    };
    let first_try: Vec<Option<Vec<(u32, u32, u8)>>> = (0..tile_count)
        .into_par_iter()
        .map_init(|| Search::new(node_count), |search, tile| search_from_tile(search, tile, settings.search_nodes, None))
        .collect();
    let open_tiles: Vec<usize> = (0..tile_count).filter(|&tile| first_try[tile].is_none()).collect();
    eprintln!("{:.0} s: {} tiles need a longer search", start.elapsed().as_secs_f64(), open_tiles.len());
    // Far from the next stations (no service on Sundays, an area without timetables) every search would cross half the country. For these tiles one
    // search from all stations at once, per kind of day, gives the same stations.
    let mut access_lists: Vec<Vec<(u32, u32, u8)>> = first_try.into_iter().map(Option::unwrap_or_default).collect();
    if !open_tiles.is_empty() {
        let wanted = settings.nearest_beyond_count + 1;                  // one more than wanted: a station within the access distance does not count
        let mut known: Vec<Vec<(u32, u32)>> = vec![Vec::new(); open_tiles.len()];
        let mut incomplete = vec![false; open_tiles.len()];
        for day in 0..KINDS_OF_DAY {
            let served: Vec<u8> = station_served.iter().map(|days| days >> day & 1).collect();
            let (first_label, labels) = nearest_stations_per_node(&graph, &station_node, &station_counted_snap, &served, wanted as u8, UNREACHED - 1);
            for (place, &tile) in open_tiles.iter().enumerate() {
                let (mut label, mut found, mut beyond) = (first_label[tile_node[tile] as usize], 0, 0);
                while label != UNREACHED {
                    let (station, centimetres, next) = labels[label as usize];
                    let total = centimetres + counted_snap(tile_snap[tile]);
                    known[place].push((total, station));
                    found += 1;
                    beyond += (total > settings.access_centimetres) as usize;
                    label = next;
                }
                incomplete[place] |= found >= wanted && beyond < settings.nearest_beyond_count;
            }
            eprintln!("{:.0} s: kind of day {} done, {} walks", start.elapsed().as_secs_f64(), day, labels.len());
        }
        let lists: Vec<Vec<(u32, u32, u8)>> = open_tiles
            .par_iter()
            .enumerate()
            .map_init(|| Search::new(node_count), |search, (place, &tile)| search_from_tile(search, tile, usize::MAX, if incomplete[place] { None } else { Some(&known[place]) }).unwrap())
            .collect();
        eprintln!("{:.0} s: {} of them had to be searched one by one after all", start.elapsed().as_secs_f64(), incomplete.iter().filter(|&&open| open).count());
        for (tile, list) in open_tiles.into_iter().zip(lists) {
            access_lists[tile] = list;
        }
    }
    eprintln!("{:.0} s: access lists done", start.elapsed().as_secs_f64());

    // Farther stops by line: up to line-metres every stop, up to line-train-metres train stations, if a line calls there that calls at no nearer
    // stop of the list. While a list has fewer than few-lines lines, every stop up to line-far-metres. One search from every stop, as there are
    // fewer of them than tiles.
    if let Some(lines) = &lines {
        let tiles_at_node = NodeOccupants::build(node_count, &tile_node);
        // Per tile the walks (centimetres, station) longer than `from` and at most `limit_of(station)`, for the tiles that take part.
        let collect = |takes_part: &(dyn Fn(usize) -> bool + Sync), from: u32, limit_of: &(dyn Fn(usize) -> u32 + Sync)| -> (Vec<usize>, Vec<(u32, u32)>) {
            let reached: Vec<Vec<(u32, u32)>> = (0..station_count)
                .into_par_iter()
                .map_init(
                    || Search::new(node_count),
                    |search, station| {
                        let (mut tiles, limit) = (Vec::new(), limit_of(station));
                        if station_node[station] == UNREACHED || station_served[station] == 0 || limit <= from {
                            return tiles;
                        }
                        search.run(&graph, station_node[station], station_snap[station], limit, |node, centimetres| {
                            for &(_, tile) in tiles_at_node.at(node) {
                                let total = centimetres.saturating_add(tile_snap[tile as usize]);
                                if total > from && total <= limit && takes_part(tile as usize) {
                                    tiles.push((tile, total));
                                }
                            }
                            true
                        });
                        tiles.shrink_to_fit();
                        tiles
                    },
                )
                .collect();
            let mut offsets = vec![0usize; tile_count + 1];
            for &(tile, _) in reached.iter().flatten() {
                offsets[tile as usize + 1] += 1;
            }
            for tile in 0..tile_count {
                offsets[tile + 1] += offsets[tile];
            }
            let (mut next, mut candidates) = (offsets.clone(), vec![(0u32, 0u32); offsets[tile_count]]);
            for (station, tiles) in reached.into_iter().enumerate() {
                for (tile, centimetres) in tiles {
                    candidates[next[tile as usize]] = (centimetres, station as u32);
                    next[tile as usize] += 1;
                }
            }
            (offsets, candidates)
        };
        let near_limit = |station: usize| if station_is_train[station] { settings.line_train_centimetres } else { settings.line_centimetres };
        let (offsets, candidates) = collect(&|_| true, settings.access_centimetres, &near_limit);
        let has_few: Vec<bool> = (0..tile_count)
            .into_par_iter()
            .map_init(
                || SeenLines::new(line_count),
                |seen, tile| {
                    if settings.few_lines == 0 {
                        return false;
                    }
                    seen.clear();
                    // Only what is nearer than the far stops counts: a train station far away may have many lines.
                    for &(centimetres, station) in access_lists[tile].iter().map(|entry| (entry.0, entry.1)).collect::<Vec<_>>().iter().chain(&candidates[offsets[tile]..offsets[tile + 1]]) {
                        if centimetres <= settings.line_centimetres {
                            seen.add(lines, station as usize);
                        }
                    }
                    seen.count() < settings.few_lines
                },
            )
            .collect();
        let (far_offsets, far_candidates) = if settings.few_lines > 0 {
            collect(&|tile| has_few[tile], settings.line_centimetres, &|station| if station_is_train[station] { 0 } else { settings.line_far_centimetres })
        } else {
            (vec![0; tile_count + 1], Vec::new())
        };
        // A point where nobody may get on or off was still a way: a walk from the list may go on along one footpath. Where the old rule would have
        // listed such a point, the stops around it come into the list themselves, or a time could get longer without it.
        let mut around_points: Vec<(u32, u32, u32)> = (0..station_count)
            .into_par_iter()
            .filter(|&point| station_served[point] == 0 && station_node[point] != UNREACHED)
            .map_init(
                || Search::new(node_count),
                |search, point| {
                    let mut found = Vec::new();
                    let stops: Vec<(u32, u32)> = footpaths[point].iter().copied().filter(|&(centimetres, stop)| centimetres <= settings.footpath_centimetres && station_served[stop as usize] != 0).collect();
                    search.run(&graph, station_node[point], station_snap[point], if stops.is_empty() { 0 } else { POINT_LIMIT_CENTIMETRES }, |node, centimetres| {
                        for &(_, tile) in tiles_at_node.at(node) {
                            let total = centimetres.saturating_add(tile_snap[tile as usize]);
                            let nearer_than = |kind: u8| access_lists[tile as usize].iter().any(|entry| entry.2 & kind != 0 && entry.0 >= total);
                            if total <= settings.access_centimetres || nearer_than(KIND_NEAREST_BEYOND) || station_is_train[point] && nearer_than(KIND_NEAREST_TRAIN) {
                                found.extend(stops.iter().map(|&(centimetres, stop)| (tile, stop, total + centimetres)));
                            }
                        }
                        true
                    });
                    found
                },
            )
            .flatten()
            .collect();
        around_points.par_sort_unstable();
        around_points.dedup_by_key(|entry| (entry.0, entry.1));
        let before: usize = access_lists.iter().map(|entries| entries.len()).sum();
        access_lists.par_iter_mut().enumerate().for_each_init(
            || SeenLines::new(line_count),
            |seen, (tile, entries)| {
                let mut found = candidates[offsets[tile]..offsets[tile + 1]].to_vec();
                let far = &far_candidates[far_offsets[tile]..far_offsets[tile + 1]];
                let around = &around_points[around_points.partition_point(|entry| (entry.0 as usize) < tile)..];
                let around = &around[..around.partition_point(|entry| entry.0 as usize == tile)];
                for &(_, stop, centimetres) in around {
                    if !found.iter().any(|entry| entry.1 == stop) {
                        // Farther than the limits by line. The way itself where it was looked for, else the way past the point.
                        found.push((far.iter().find(|entry| entry.1 == stop).map_or(centimetres, |entry| entry.0), stop));
                    }
                }
                // From near to far through the list and the stops found: `choose` says as what a stop comes in, if at all.
                let mut merge = |mut found: Vec<(u32, u32)>, choose: &dyn Fn(&mut SeenLines, u32, u32) -> Option<u8>| {
                    if found.is_empty() {
                        return;
                    }
                    found.sort_unstable();
                    seen.clear();
                    let (own, mut at) = (std::mem::take(entries), 0);
                    for (centimetres, station) in found {
                        while at < own.len() && (own[at].0, own[at].1) <= (centimetres, station) {
                            seen.add(lines, own[at].1 as usize);
                            entries.push(own[at]);
                            at += 1;
                        }
                        if !own.iter().any(|entry| entry.1 == station) {
                            if let Some(kind) = choose(seen, centimetres, station) {
                                entries.push((centimetres, station, kind));
                            }
                        }
                    }
                    entries.extend_from_slice(&own[at..]);
                };
                merge(found, &|seen, centimetres, station| {
                    if centimetres <= near_limit(station as usize) && seen.add(lines, station as usize) {
                        Some(KIND_BY_LINE)
                    } else if around.iter().any(|entry| entry.1 == station) {
                        Some(KIND_AROUND_POINT)
                    } else {
                        None
                    }
                });
                // Only then the farther stops of a list with few lines: they come on top and take no other stop's place.
                merge(far.to_vec(), &|seen, _, station| {
                    (seen.count() < settings.few_lines && seen.add(lines, station as usize)).then_some(KIND_BY_LINE)
                });
            },
        );
        eprintln!(
            "{:.0} s: {} walks to farther stops looked at, {} chosen by line, {} before; longest list {}",
            start.elapsed().as_secs_f64(), candidates.len() + far_candidates.len(), access_lists.iter().map(|entries| entries.len()).sum::<usize>() - before, before, access_lists.iter().map(|entries| entries.len()).max().unwrap_or(0)
        );
    }

    // Tile files, in parts.
    let mut part_summaries = Vec::new();
    for (part, part_start) in (0..tile_count).step_by(settings.tiles_per_part).enumerate() {
        let tiles = part_start..(part_start + settings.tiles_per_part).min(tile_count);
        let h3: Vec<u64> = tiles.clone().map(|tile| tile_records[tile][0]).collect();
        let latitude = &tile_latitude[tiles.clone()];
        let longitude = &tile_longitude[tiles.clone()];
        let mut offsets = vec![0u32];
        let (mut entry_station, mut entry_seconds, mut entry_kind) = (Vec::new(), Vec::new(), Vec::new());
        let mut snap_metres = Vec::new();
        let mut flags: Vec<u8> = Vec::new();
        for tile in tiles.clone() {
            for &(centimetres, station, kind) in &access_lists[tile] {
                entry_station.push(station);
                entry_seconds.push(seconds_of(centimetres));
                entry_kind.push(kind);
            }
            offsets.push(entry_station.len() as u32);
            snap_metres.push(if tile_node[tile] == UNREACHED { NOT_SNAPPED } else { metres_of(tile_snap[tile]) });
            flags.push(access_lists[tile].iter().any(|entry| entry.2 & KIND_STRAIGHT_LINE != 0) as u8);
        }
        let name = format!("tiles-{:03}.bin", part);
        write_part(
            &output_folder.join(&name),
            b"WTIL",
            [tiles.len() as u32, entry_station.len() as u32],
            &[as_bytes(&h3), as_bytes(latitude), as_bytes(longitude), as_bytes(&offsets), as_bytes(&entry_station), as_bytes(&entry_seconds), as_bytes(&snap_metres), as_bytes(&entry_kind), as_bytes(&flags)],
        );
        part_summaries.push(format!(
            "{{\"file\": \"{}\", \"first_tile\": {}, \"tiles\": {}, \"entries\": {}, \"straight_line_tiles\": {}}}",
            name, part_start, tiles.len(), entry_station.len(), flags.iter().filter(|&&flag| flag != 0).count()
        ));
    }

    // Measurements: real path distance against straight-line distance, tile to station.
    let mut detour_rows: Vec<f32> = Vec::new();
    for tile in 0..tile_count {
        for &(centimetres, station, kind) in &access_lists[tile] {
            if kind & KIND_STRAIGHT_LINE == 0 {
                let straight = distance_centimetres(tile_latitude[tile], tile_longitude[tile], station_latitude[station as usize], station_longitude[station as usize]);
                detour_rows.extend_from_slice(&[straight as f32 / 100.0, centimetres as f32 / 100.0, kind as f32]);
            }
        }
    }
    write_array(&output_folder.join("measure_tile_station.bin"), &detour_rows);

    // Optional measurement: real path distance against straight-line distance, tile to tile.
    if settings.tile_pair_limit_centimetres > 0.0 {
        let tiles_at_node = NodeOccupants::build(node_count, &tile_node);
        let search_limit = (settings.tile_pair_limit_centimetres * 4.0) as u32;
        let pair_rows: Vec<f32> = (0..tile_count)
            .into_par_iter()
            .map_init(
                || Search::new(node_count),
                |search, tile| {
                    let mut rows = Vec::new();
                    if tile_node[tile] == UNREACHED {
                        return rows;
                    }
                    let mut reached: HashMap<u32, u32> = HashMap::new();
                    search.run(&graph, tile_node[tile], tile_snap[tile], search_limit, |node, centimetres| {
                        for &(_, other) in tiles_at_node.at(node) {
                            reached.insert(other, centimetres + tile_snap[other as usize]);
                        }
                        true
                    });
                    for other in tile + 1..tile_count {
                        let straight = distance_centimetres(tile_latitude[tile], tile_longitude[tile], tile_latitude[other], tile_longitude[other]);
                        if straight <= settings.tile_pair_limit_centimetres {
                            let path = reached.get(&(other as u32)).map(|&centimetres| centimetres as f32 / 100.0).unwrap_or(-1.0);
                            rows.extend_from_slice(&[straight as f32 / 100.0, path]);
                        }
                    }
                    rows
                },
            )
            .flatten()
            .collect();
        write_array(&output_folder.join("measure_tile_tile.bin"), &pair_rows);
        eprintln!("{:.0} s: tile-to-tile measurement done, {} pairs", start.elapsed().as_secs_f64(), pair_rows.len() / 2);
    }

    let entry_count: usize = access_lists.iter().map(|entries| entries.len()).sum();
    let count_tiles = |test: &dyn Fn(&Vec<(u32, u32, u8)>) -> bool| access_lists.iter().filter(|entries| test(entries)).count();
    let summary = format!(
        "{{\n  \"settings\": {{\"access_metres\": {}, \"nearest_beyond_count\": {}, \"train_station_limit_metres\": {}, \"footpath_metres\": {}, \"walking_kilometres_per_hour\": {}, \"detour_factor_for_straight_line\": {}, \"minimum_component_nodes\": {}, \"tile_snap_limit_metres\": {}, \"station_snap_limit_metres\": {}, \"old_limit_rule\": {}, \"one_list_for_all_days\": {}, \"island_component_nodes\": {}, \"by_line\": {}, \"line_metres\": {}, \"line_train_metres\": {}, \"line_footpath_metres\": {}, \"line_far_metres\": {}, \"few_lines\": {}}},\n  \"graph_nodes\": {},\n  \"graph_nodes_not_used_for_snapping\": {},\n  \"stations\": {},\n  \"stations_snapped\": {},\n  \"train_stations\": {},\n  \"footpath_directed_pairs\": {},\n  \"stations_with_footpath\": {},\n  \"tiles\": {},\n  \"tiles_snapped\": {},\n  \"access_entries\": {},\n  \"tiles_with_station_within_access_distance\": {},\n  \"tiles_with_train_station\": {},\n  \"tiles_straight_line\": {},\n  \"tiles_without_entries\": {},\n  \"seconds\": {:.0},\n  \"tile_parts\": [\n    {}\n  ]\n}}\n",
        settings.access_centimetres / 100, settings.nearest_beyond_count, settings.train_limit_centimetres / 100, settings.footpath_centimetres / 100,
        settings.walking_centimetres_per_second * 3600.0 / 100_000.0, settings.detour_factor, settings.minimum_component_nodes,
        settings.tile_snap_limit_centimetres / 100.0, settings.station_snap_limit_centimetres / 100.0, settings.old_limit_rule, settings.one_list_for_all_days, settings.island_component_nodes,
        lines.is_some(), settings.line_centimetres / 100, settings.line_train_centimetres / 100, settings.line_footpath_centimetres / 100, settings.line_far_centimetres / 100, settings.few_lines,
        all_node_count, unusable_node_count, station_count, snapped_station_count, station_is_train.iter().filter(|&&train| train).count(),
        footpath_station.len(), stations_with_footpath, tile_count, snapped_tile_count, entry_count,
        count_tiles(&|entries| entries.iter().any(|entry| entry.2 & KIND_WITHIN != 0)),
        count_tiles(&|entries| entries.iter().any(|entry| entry.2 & KIND_NEAREST_TRAIN != 0)),
        count_tiles(&|entries| entries.iter().any(|entry| entry.2 & KIND_STRAIGHT_LINE != 0)),
        count_tiles(&|entries| entries.is_empty()),
        start.elapsed().as_secs_f64(), part_summaries.join(",\n    ")
    );
    std::fs::write(output_folder.join("summary.json"), &summary).unwrap();
    print!("{}", summary);
}

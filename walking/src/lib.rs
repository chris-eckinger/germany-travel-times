//! Shared pieces of the walking tools: flat binary arrays, the walking graph, distances, a point grid.

use std::fs::File;
use std::io::{Read, Write};
use std::path::Path;

/// Writes a slice of plain numbers as raw little-endian bytes.
pub fn write_array<T: Copy>(path: &Path, values: &[T]) {
    let bytes = unsafe { std::slice::from_raw_parts(values.as_ptr() as *const u8, std::mem::size_of_val(values)) };
    let mut file = File::create(path).unwrap_or_else(|error| panic!("cannot create {}: {}", path.display(), error));
    file.write_all(bytes).unwrap();
}

/// Reads a file of raw little-endian numbers.
pub fn read_array<T: Copy + Default>(path: &Path) -> Vec<T> {
    let mut file = File::open(path).unwrap_or_else(|error| panic!("cannot open {}: {}", path.display(), error));
    let byte_count = file.metadata().unwrap().len() as usize;
    let item_size = std::mem::size_of::<T>();
    assert!(byte_count % item_size == 0, "{} has a size that is not a multiple of {}", path.display(), item_size);
    let mut values = vec![T::default(); byte_count / item_size];
    let bytes = unsafe { std::slice::from_raw_parts_mut(values.as_mut_ptr() as *mut u8, byte_count) };
    file.read_exact(bytes).unwrap();
    values
}

/// Marks a node whose coordinates are not in the extract.
pub const MISSING_COORDINATE: i32 = i32::MIN;

/// Great-circle distance in centimetres between two points given in 1e-7 degrees.
pub fn distance_centimetres(latitude_a: i32, longitude_a: i32, latitude_b: i32, longitude_b: i32) -> f64 {
    const EARTH_RADIUS_CENTIMETRES: f64 = 637_100_880.0;
    let to_radians = 1e-7_f64.to_radians();
    let latitude_a = latitude_a as f64 * to_radians;
    let latitude_b = latitude_b as f64 * to_radians;
    let half_latitude_difference = (latitude_b - latitude_a) / 2.0;
    let half_longitude_difference = (longitude_b as f64 - longitude_a as f64) * to_radians / 2.0;
    let haversine = half_latitude_difference.sin().powi(2) + latitude_a.cos() * latitude_b.cos() * half_longitude_difference.sin().powi(2);
    2.0 * EARTH_RADIUS_CENTIMETRES * haversine.sqrt().asin()
}

/// The walking graph: every node of every walkable way, undirected edges stored in both directions.
pub struct WalkGraph {
    pub node_latitude: Vec<i32>,
    pub node_longitude: Vec<i32>,
    pub edge_offsets: Vec<u32>,
    pub edge_targets: Vec<u32>,
    pub edge_centimetres: Vec<u32>,
}

impl WalkGraph {
    pub fn read(folder: &Path) -> WalkGraph {
        let coordinates: Vec<i32> = read_array(&folder.join("node_latitude_longitude.bin"));
        WalkGraph {
            node_latitude: coordinates.iter().step_by(2).copied().collect(),
            node_longitude: coordinates.iter().skip(1).step_by(2).copied().collect(),
            edge_offsets: read_array(&folder.join("edge_offsets.bin")),
            edge_targets: read_array(&folder.join("edge_targets.bin")),
            edge_centimetres: read_array(&folder.join("edge_centimetres.bin")),
        }
    }

    pub fn node_count(&self) -> usize {
        self.node_latitude.len()
    }
}

/// Points sorted into a grid of small latitude/longitude cells, for nearest-point searches.
pub struct PointGrid {
    minimum_latitude: i32,
    minimum_longitude: i32,
    row_count: usize,
    column_count: usize,
    cell_offsets: Vec<u32>,
    cell_points: Vec<u32>,
}

/// Cell height in 1e-7 degrees of latitude: about 222 m.
const GRID_LATITUDE_STEP: i32 = 20_000;
/// Cell width in 1e-7 degrees of longitude: about 210 m at 51 degrees north.
const GRID_LONGITUDE_STEP: i32 = 30_000;
/// The shorter side of a cell is never below this many centimetres inside Germany (47 to 55 degrees north).
const GRID_CELL_MINIMUM_CENTIMETRES: f64 = 19_000.0;

impl PointGrid {
    /// Builds the grid over the points for which `use_point` is true.
    pub fn build(latitude: &[i32], longitude: &[i32], use_point: impl Fn(usize) -> bool) -> PointGrid {
        let used: Vec<usize> = (0..latitude.len()).filter(|&point| use_point(point)).collect();
        let minimum_latitude = used.iter().map(|&point| latitude[point]).min().unwrap_or(0);
        let maximum_latitude = used.iter().map(|&point| latitude[point]).max().unwrap_or(0);
        let minimum_longitude = used.iter().map(|&point| longitude[point]).min().unwrap_or(0);
        let maximum_longitude = used.iter().map(|&point| longitude[point]).max().unwrap_or(0);
        let row_count = ((maximum_latitude - minimum_latitude) / GRID_LATITUDE_STEP + 1) as usize;
        let column_count = ((maximum_longitude - minimum_longitude) / GRID_LONGITUDE_STEP + 1) as usize;
        let cell_of = |point: usize| {
            let row = ((latitude[point] - minimum_latitude) / GRID_LATITUDE_STEP) as usize;
            let column = ((longitude[point] - minimum_longitude) / GRID_LONGITUDE_STEP) as usize;
            row * column_count + column
        };
        let mut cell_offsets = vec![0u32; row_count * column_count + 1];
        for &point in &used {
            cell_offsets[cell_of(point) + 1] += 1;
        }
        for cell in 0..row_count * column_count {
            cell_offsets[cell + 1] += cell_offsets[cell];
        }
        let mut next_slot = cell_offsets.clone();
        let mut cell_points = vec![0u32; used.len()];
        for &point in &used {
            let cell = cell_of(point);
            cell_points[next_slot[cell] as usize] = point as u32;
            next_slot[cell] += 1;
        }
        PointGrid { minimum_latitude, minimum_longitude, row_count, column_count, cell_offsets, cell_points }
    }

    /// Calls `visit` for every point in the square ring of cells at `ring` cells from the cell of the position.
    fn visit_ring(&self, latitude: i32, longitude: i32, ring: i64, mut visit: impl FnMut(u32)) {
        let centre_row = ((latitude as i64 - self.minimum_latitude as i64).div_euclid(GRID_LATITUDE_STEP as i64)) as i64;
        let centre_column = ((longitude as i64 - self.minimum_longitude as i64).div_euclid(GRID_LONGITUDE_STEP as i64)) as i64;
        for row in centre_row - ring..=centre_row + ring {
            if row < 0 || row >= self.row_count as i64 {
                continue;
            }
            let on_edge_row = row == centre_row - ring || row == centre_row + ring;
            let mut column = centre_column - ring;
            while column <= centre_column + ring {
                if column >= 0 && column < self.column_count as i64 {
                    let cell = row as usize * self.column_count + column as usize;
                    for slot in self.cell_offsets[cell]..self.cell_offsets[cell + 1] {
                        visit(self.cell_points[slot as usize]);
                    }
                }
                column += if on_edge_row || column == centre_column + ring { 1 } else { 2 * ring };
            }
        }
    }

    /// The `wanted` nearest points within `limit_centimetres` in a straight line, nearest first, as (centimetres, point).
    pub fn nearest(&self, latitude: i32, longitude: i32, point_latitude: &[i32], point_longitude: &[i32], wanted: usize, limit_centimetres: f64) -> Vec<(f64, u32)> {
        let mut found: Vec<(f64, u32)> = Vec::new();
        let last_ring = (limit_centimetres / GRID_CELL_MINIMUM_CENTIMETRES).ceil() as i64 + 1;
        for ring in 0..=last_ring {
            if found.len() == self.cell_points.len() {
                break; // no point is left: a country without trains, or with fewer stations than wanted
            }
            self.visit_ring(latitude, longitude, ring, |point| {
                let centimetres = distance_centimetres(latitude, longitude, point_latitude[point as usize], point_longitude[point as usize]);
                if centimetres <= limit_centimetres {
                    found.push((centimetres, point));
                }
            });
            // Everything outside the rings visited so far is at least `ring` whole cells away.
            let certain_within = ring as f64 * GRID_CELL_MINIMUM_CENTIMETRES;
            if found.len() >= wanted {
                found.sort_by(|a, b| a.partial_cmp(b).unwrap());
                found.truncate(wanted);
                if found[wanted - 1].0 <= certain_within {
                    break;
                }
            }
        }
        found.sort_by(|a, b| a.partial_cmp(b).unwrap());
        found.truncate(wanted);
        found
    }
}

/// Which lines call at each station and on which kinds of day (written by station_lines, read by build_walking_tables).
pub struct StationLines {
    pub offsets: Vec<u32>,
    pub lines: Vec<u32>,
    pub days: Vec<u8>, // bits 0 to 3: one can get on on that kind of day; bits 4 to 7: get off
}

impl StationLines {
    pub fn path_beside(stations: &Path) -> std::path::PathBuf {
        let mut name = stations.as_os_str().to_owned();
        name.push(".lines");
        name.into()
    }

    /// `entries`: (station, line, days), sorted.
    pub fn from_entries(station_count: usize, entries: &[(u32, u32, u8)]) -> StationLines {
        let mut offsets = vec![0u32; station_count + 1];
        for entry in entries {
            offsets[entry.0 as usize + 1] += 1;
        }
        for station in 0..station_count {
            offsets[station + 1] += offsets[station];
        }
        StationLines { offsets, lines: entries.iter().map(|entry| entry.1).collect(), days: entries.iter().map(|entry| entry.2).collect() }
    }

    pub fn write(&self, path: &Path) {
        let mut bytes = b"WLIN".to_vec();
        for number in [1, self.offsets.len() as u32 - 1, self.lines.len() as u32].iter().chain(&self.offsets).chain(&self.lines) {
            bytes.extend_from_slice(&number.to_le_bytes());
        }
        bytes.extend_from_slice(&self.days);
        write_array(path, &bytes);
    }

    pub fn read(path: &Path) -> StationLines {
        let bytes: Vec<u8> = read_array(path);
        let number = |at: usize| u32::from_le_bytes(bytes[4 * at..4 * at + 4].try_into().unwrap());
        assert!(&bytes[..4] == b"WLIN" && number(1) == 1, "{} is not a file of station_lines", path.display());
        let (stations, entries) = (number(2) as usize, number(3) as usize);
        let days_at = 4 * (4 + stations + 1 + entries);
        StationLines { offsets: (4..5 + stations).map(number).collect(), lines: (5 + stations..5 + stations + entries).map(number).collect(), days: bytes[days_at..].to_vec() }
    }

    pub fn line_count(&self) -> usize {
        self.lines.iter().max().map_or(0, |&line| line as usize + 1)
    }

    pub fn of(&self, station: usize) -> impl Iterator<Item = (u32, u8)> + '_ {
        (self.offsets[station] as usize..self.offsets[station + 1] as usize).map(|at| (self.lines[at], self.days[at]))
    }
}

/// The lines met so far on the way outwards from one point.
pub struct SeenLines {
    days: Vec<u8>,
    touched: Vec<u32>,
}

impl SeenLines {
    pub fn new(line_count: usize) -> SeenLines {
        SeenLines { days: vec![0; line_count], touched: Vec::new() }
    }

    pub fn clear(&mut self) {
        for &line in &self.touched {
            self.days[line as usize] = 0;
        }
        self.touched.clear();
    }

    /// How many different lines were met.
    pub fn count(&self) -> usize {
        self.touched.len()
    }

    /// Adds the lines of a station; true if one of them was not there yet, for getting on or off, on some kind of day.
    pub fn add(&mut self, lines: &StationLines, station: usize) -> bool {
        let mut fresh = false;
        for (line, days) in lines.of(station) {
            let seen = &mut self.days[line as usize];
            if days & !*seen != 0 {
                if *seen == 0 {
                    self.touched.push(line);
                }
                *seen |= days;
                fresh = true;
            }
        }
        fresh
    }
}

"""Two small steps of build.sh.

  python3 -I countries/british-isles/water_and_stations.py stations   <stations.raw.bin> <stations input of build_walking_tables>
  python3 -I countries/british-isles/water_and_stations.py coastlines <joint graph folder> <graph folder> <graph folder>
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep"))
from container import read_container

if sys.argv[1] == "stations":
    header, streams = read_container(sys.argv[2])
    records = np.zeros(header["station_count"], dtype=[("latitude", "<f8"), ("longitude", "<f8"), ("flag", "<u8")])
    records["latitude"], records["longitude"] = streams["latitude_e7"] / 1e7, streams["longitude_e7"] / 1e7
    records["flag"] = streams["train_station"].astype(np.uint64) | (streams["served_days"].astype(np.uint64) << np.uint64(1))
    records.tofile(sys.argv[3])
else:
    json.dump([way for folder in sys.argv[3:] for way in json.load(open(f"{folder}/coastline.json"))], open(f"{sys.argv[2]}/coastline.json", "w"))

"""Writes the kind of vehicle of every trip for ways.c: modes.py <country> <folder>. WORK = folder with docs/data."""
import sys,os,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','planned-changes'))
import gaps
gaps.load(sys.argv[1])[1]['trip_mode'].astype(np.uint8).tofile(sys.argv[2]+'/mode.bin')

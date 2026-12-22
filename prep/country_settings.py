"""Reads countries.json, the list of the countries next to Germany."""
import json
import os


def country_settings(country):
    settings = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "countries.json"), encoding="utf-8"))
    return settings["germany"] if country == "germany" else settings["neighbours"][country]

# -*- coding: utf-8 -*-
"""Canonical MasrMap geometry frame shared by every location builder."""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AFFINE = [
    62.78651208657666,
    -0.00007971257482708438,
    -1533.024612755032,
    0.00001538698676029071,
    -69.85668309031502,
    2273.8998077109068,
]
VIEWPORT = 800


def project(lon, lat):
    a, b, c, d, e, f = AFFINE
    return (a * lon + b * lat + c, d * lon + e * lat + f)


def affine_from_data(data):
    """Return the canonical fit, never a second rounded map transform."""
    return AFFINE

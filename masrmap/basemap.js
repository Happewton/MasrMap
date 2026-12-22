/* MasrMap — unified basemap adapter (window.MASRBASEMAP)
 *
 * Single canonical coordinate frame for the whole app:
 *   - The shipped 800x800 SVG artwork space (data.js outlines, governorate
 *     polygons, locality/district paths, Nile routes, point features).
 *   - WGS84 lon/lat <-> artwork (x, y) via the canonical affine fitted by
 *     least squares against the shipped outline (work/affine.json).
 *
 * Source layers are kept distinct and labelled — nothing here re-projects,
 * re-simplifies or re-vertices the boundary artwork.  The adapter only
 * normalises access to coordinates that already live in the one frame and
 * verifies that they do.
 *
 * Load order (index.html): data.js, places.js, cities.js, metro.js,
 * metro_geo.js, roads.js, …, basemap.js.  Each data global is optional;
 * whatever is present is normalised and reported.
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Canonical affine — WGS84 (lon, lat) -> 800x800 artwork (x, y)
   *
   *   x = A[0]*lon + A[1]*lat + A[2]
   *   y = A[3]*lon + A[4]*lat + A[5]
   *
   * Values are the full-precision fit from work/affine.json (the same
   * transform embedded, rounded, in data.js meta.affine and
   * metro_geo.js affine).  Residual vs. the shipped outline: ~0.008 units.
   * ------------------------------------------------------------------ */
  var AFFINE = [
    62.78651208657666,
    -7.971257482708438e-05,
    -1533.024612755032,
    1.538698676029071e-05,
    -69.85668309031502,
    2273.8998077109068
  ];

  var VIEWPORT = 800;
  var GEOMETRY = {
    id: 'egy-artwork-800-v1',
    viewport: VIEWPORT,
    affine: AFFINE.slice(),
    activeBoundaryFields: ['d', 'c', 'bbox'],
    legacyFields: ['shippedD', 'shippedC', 'shippedBbox'],
    legacyPolicy: 'quarantined — never use for playable geometry or labels',
    note: 'All active subdivisions, neighbourhoods, cities and overlays use this one frame. Curated WGS84 points and OSM metro routes are overlays projected into it, not independent basemaps.'
  };

  /* Determinant of the 2x2 linear part; reused by inverse(). */
  var DET = AFFINE[0] * AFFINE[4] - AFFINE[1] * AFFINE[3];

  /* ------------------------------------------------------------------ *
   * project(lon, lat) -> [x, y]   (WGS84 degrees -> artwork units)
   * inverse(x, y)  -> [lon, lat]  (artwork units -> WGS84 degrees)
   * ------------------------------------------------------------------ */
  function project(lon, lat) {
    return [
      AFFINE[0] * lon + AFFINE[1] * lat + AFFINE[2],
      AFFINE[3] * lon + AFFINE[4] * lat + AFFINE[5]
    ];
  }

  function inverse(x, y) {
    var dx = x - AFFINE[2];
    var dy = y - AFFINE[5];
    return [
      (AFFINE[4] * dx - AFFINE[1] * dy) / DET,
      (AFFINE[0] * dy - AFFINE[3] * dx) / DET
    ];
  }

  /* ------------------------------------------------------------------ *
   * Source metadata — every layer is labelled with its provenance so the
   * UI and the validator never confuse boundary artwork with point
   * overlays or OSM extracts.
   * ------------------------------------------------------------------ */
  var SOURCES = {
    boundaries: {
      id: 'boundaries',
      label: 'Boundary artwork (canonical)',
      data: 'window.MASRMAP',
      files: ['data.js'],
      origin: 'geoBoundaries ADM1/ADM2 (EGY) + Natural Earth 1:50m/1:10m outline & artwork',
      frame: 'artwork-800x800',
      geometry: 'preserved-as-shipped',
      note: 'Governorate, locality/district, outline, Nile and feature paths are the shipped artwork; they are not re-projected here.'
    },
    places: {
      id: 'places',
      label: 'Curated WGS84 point overlays — landmarks & history',
      data: 'window.MASRPLACES',
      files: ['places.js'],
      origin: 'Curated place list; WGS84 coordinates projected by the build pipeline',
      frame: 'artwork-800x800',
      geometry: 'points',
      note: 'Landmark/event points; positions derive from WGS84 via the same affine.'
    },
    cities: {
      id: 'cities',
      label: 'Curated WGS84 point overlays — cities & towns',
      data: 'window.MASRCITIES',
      files: ['cities.js'],
      origin: 'Curated city list; WGS84 coordinates projected by the build pipeline',
      frame: 'artwork-800x800',
      geometry: 'points',
      note: 'City/town points; positions derive from WGS84 via the same affine.'
    },
    metro: {
      id: 'metro',
      label: 'OSM metro overlay — Cairo Metro (geographic)',
      data: 'window.MASRMETROGEO',
      files: ['metro_geo.js'],
      origin: 'OpenStreetMap route relations 421705, 421706, 2063304, 17625746',
      frame: 'artwork-800x800',
      geometry: 'polylines+stations',
      note: 'Track chains and station positions projected from OSM WGS84 with the same affine.'
    },
    roads: {
      id: 'roads',
      label: 'Curated roads & railways overlay',
      data: 'window.MASRROADS',
      files: ['roads.js'],
      origin: 'Curated route list; waypoints in artwork space',
      frame: 'artwork-800x800',
      geometry: 'polylines',
      note: 'Route polylines through city waypoints; schematic, not survey-grade.'
    }
  };

  /* ------------------------------------------------------------------ *
   * Small helpers
   * ------------------------------------------------------------------ */
  function isFiniteNumber(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function inBounds(x, y) {
    return isFiniteNumber(x) && isFiniteNumber(y) &&
      x >= 0 && x <= VIEWPORT && y >= 0 && y <= VIEWPORT;
  }

  /* Parse an SVG-path-ish "x,y x,y …" string into [x, y] pairs.
   * Used for metro line pts and similar compact encodings. */
  function parsePtString(s) {
    if (typeof s !== 'string') return [];
    var out = [];
    var parts = s.split(/[\s|]+/);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p) continue;
      var comma = p.indexOf(',');
      if (comma < 0) continue;
      var x = parseFloat(p.slice(0, comma));
      var y = parseFloat(p.slice(comma + 1));
      if (isFiniteNumber(x) && isFiniteNumber(y)) out.push([x, y]);
    }
    return out;
  }

  /* Normalise any {x, y} / [x, y] / "x,y" point-like value into [x, y]. */
  function asPoint(p) {
    if (Array.isArray(p) && p.length >= 2) return [p[0], p[1]];
    if (p && isFiniteNumber(p.x) && isFiniteNumber(p.y)) return [p.x, p.y];
    if (typeof p === 'string') {
      var pts = parsePtString(p);
      if (pts.length) return pts[0];
    }
    return null;
  }

  /* ------------------------------------------------------------------ *
   * Normalisation — collect every coordinate-bearing item from each
   * loaded source into one list, tagged with its source id, in the one
   * 800x800 frame.  Nothing is re-projected; we only verify the frame.
   * ------------------------------------------------------------------ */
  function normalise() {
    var items = [];
    var M = global.MASRMAP;
    var P = global.MASRPLACES;
    var C = global.MASRCITIES;
    var G = global.MASRMETROGEO;
    var R = global.MASRROADS;

    /* -- boundaries: governorate centroids/bboxes (artwork space) -- */
    if (M && Array.isArray(M.governorates)) {
      M.governorates.forEach(function (g) {
        if (Array.isArray(g.c)) {
          items.push({ source: 'boundaries', kind: 'governorate-centre', id: g.id, pt: [g.c[0], g.c[1]] });
        }
        if (Array.isArray(g.bbox) && g.bbox.length === 4) {
          items.push({ source: 'boundaries', kind: 'governorate-bbox', id: g.id, pt: [g.bbox[0], g.bbox[1]] });
          items.push({ source: 'boundaries', kind: 'governorate-bbox', id: g.id, pt: [g.bbox[2], g.bbox[3]] });
        }
      });
    }

    /* -- boundaries: locality centroids -- */
    if (M && M.localities && typeof M.localities === 'object') {
      Object.keys(M.localities).forEach(function (govId) {
        var list = M.localities[govId];
        if (!Array.isArray(list)) return;
        list.forEach(function (loc, idx) {
          if (Array.isArray(loc.c)) {
            items.push({ source: 'boundaries', kind: 'locality-centre', id: govId + '/' + (loc.n || idx), pt: [loc.c[0], loc.c[1]] });
          }
        });
      });
    }

    /* -- boundaries: point features -- */
    if (M && Array.isArray(M.features)) {
      M.features.forEach(function (f) {
        if (isFiniteNumber(f.cx) && isFiniteNumber(f.cy)) {
          items.push({ source: 'boundaries', kind: 'feature-' + f.kind, id: f.id, pt: [f.cx, f.cy] });
        }
      });
    }

    /* -- places: landmark/event points -- */
    if (P && Array.isArray(P.items)) {
      P.items.forEach(function (it) {
        var pt = asPoint(it);
        if (pt) items.push({ source: 'places', kind: it.kind || 'place', id: it.id, pt: pt });
      });
    }

    /* -- cities: city/town points -- */
    if (C && Array.isArray(C.items)) {
      C.items.forEach(function (it) {
        var pt = asPoint(it);
        if (pt) items.push({ source: 'cities', kind: it.kind || 'city', id: it.id, pt: pt });
      });
    }

    /* -- metro: station points + polyline vertices -- */
    if (G && Array.isArray(G.lines)) {
      G.lines.forEach(function (line) {
        (line.stations || []).forEach(function (st) {
          var pt = asPoint(st);
          if (pt) items.push({ source: 'metro', kind: 'station', id: line.id + '/' + st.id, pt: pt });
        });
        parsePtString(line.pts).forEach(function (pt, idx) {
          items.push({ source: 'metro', kind: 'track-vertex', id: line.id + '/' + idx, pt: pt });
        });
      });
    }

    /* -- roads: route polyline vertices + mid points -- */
    if (R && Array.isArray(R.routes)) {
      R.routes.forEach(function (route) {
        (route.pts || []).forEach(function (pt, idx) {
          var p = asPoint(pt);
          if (p) items.push({ source: 'roads', kind: 'route-vertex', id: route.id + '/' + idx, pt: p });
        });
        var mid = asPoint(route.mid);
        if (mid) items.push({ source: 'roads', kind: 'route-mid', id: route.id, pt: mid });
      });
    }

    return items;
  }

  /* ------------------------------------------------------------------ *
   * Namespaced source registry. IDs prevent a place, city, feature and
   * metro stop with the same name from being silently conflated.
   * ------------------------------------------------------------------ */
  function registry() {
    var out = [];
    var M = global.MASRMAP;
    var P = global.MASRPLACES;
    var C = global.MASRCITIES;
    var G = global.MASRMETROGEO;
    var R = global.MASRROADS;
    function add(id, layer, role, extra) {
      var rec = { id: id, layer: layer, role: role, frame: GEOMETRY.id, active: true };
      if (extra) Object.keys(extra).forEach(function (k) { rec[k] = extra[k]; });
      out.push(rec);
    }
    if (M && M.governorates) M.governorates.forEach(function (g) {
      add('gov:' + g.id, 'boundaries', 'playable-governorate-polygon', { geometryField: 'd', anchorField: 'c' });
      GEOMETRY.legacyFields.forEach(function (field) {
        out.push({ id: 'legacy:gov:' + g.id + ':' + field, layer: 'legacy', role: 'quarantined-field', frame: GEOMETRY.id, active: false, quarantine: true });
      });
    });
    if (M && M.localities) Object.keys(M.localities).forEach(function (gov) {
      (M.localities[gov] || []).forEach(function (loc, i) {
        add('locality:' + gov + ':' + i, 'boundaries', 'playable-subdivision-polygon', { governorate: gov, name: loc.n, geometryField: 'd', anchorField: 'c' });
      });
    });
    if (P && P.items) P.items.forEach(function (it) { add('place:' + it.id, 'places', it.kind || 'place-overlay', { governorate: it.gov || null, region: it.region }); });
    if (C && C.items) C.items.forEach(function (it) { add('city:' + it.id, 'cities', 'city-point-overlay', { region: it.region }); });
    if (G && G.lines) G.lines.forEach(function (line) {
      (line.stations || []).forEach(function (st) { add('metro:' + line.id + ':' + st.id, 'metro', 'geographic-station-overlay', { line: line.id }); });
    });
    if (R && R.routes) R.routes.forEach(function (route) { add('road:' + route.id, 'roads', 'curated-teaching-corridor', { kind: route.kind }); });
    return out;
  }

  /* ------------------------------------------------------------------ *
   * validate() — finite / bounds / affine / source reports.
   * ------------------------------------------------------------------ */
  function validate() {
    var report = {
      viewport: VIEWPORT,
      affine: {
        values: AFFINE.slice(),
        determinant: DET,
        residualNote: 'Fitted vs shipped outline; ~0.008 artwork units (see data.js meta.affineResidual).'
      },
      sources: SOURCES,
      geometry: GEOMETRY,
      finite: { total: 0, bad: [], ok: 0 },
      bounds: { total: 0, outside: [], ok: 0 },
      affineRoundTrip: { samples: 0, maxError: 0, bad: [] },
      counts: {},
      issues: []
    };

    var items = normalise();
    var registered = registry();
    report.registry = {
      total: registered.length,
      active: registered.filter(function (r) { return r.active; }).length,
      quarantined: registered.filter(function (r) { return r.quarantine; }).length,
      byLayer: {}
    };
    registered.forEach(function (r) { report.registry.byLayer[r.layer] = (report.registry.byLayer[r.layer] || 0) + 1; });
    report.finite.total = items.length;
    report.bounds.total = items.length;

    items.forEach(function (it) {
      var key = it.source + '/' + it.kind;
      report.counts[key] = (report.counts[key] || 0) + 1;

      var x = it.pt[0], y = it.pt[1];
      if (!isFiniteNumber(x) || !isFiniteNumber(y)) {
        report.finite.bad.push({ source: it.source, kind: it.kind, id: it.id, pt: it.pt });
      } else {
        report.finite.ok++;
      }

      if (!inBounds(x, y)) {
        report.bounds.outside.push({ source: it.source, kind: it.kind, id: it.id, pt: it.pt });
      } else {
        report.bounds.ok++;
      }
    });

    /* Affine round-trip: project -> inverse -> project on a grid of
     * lon/lat samples spanning Egypt plus a margin. */
    var lonMin = 24, lonMax = 37, latMin = 21, latMax = 33;
    var steps = 6;
    for (var i = 0; i <= steps; i++) {
      for (var j = 0; j <= steps; j++) {
        var lon = lonMin + (lonMax - lonMin) * i / steps;
        var lat = latMin + (latMax - latMin) * j / steps;
        var xy = project(lon, lat);
        var ll = inverse(xy[0], xy[1]);
        var xy2 = project(ll[0], ll[1]);
        var err = Math.max(Math.abs(xy2[0] - xy[0]), Math.abs(xy2[1] - xy[1]));
        report.affineRoundTrip.samples++;
        if (err > report.affineRoundTrip.maxError) report.affineRoundTrip.maxError = err;
        if (err > 1e-6) {
          report.affineRoundTrip.bad.push({ lon: lon, lat: lat, error: err });
        }
      }
    }

    /* Source presence report. */
    report.sourcePresence = {
      boundaries: !!(global.MASRMAP && global.MASRMAP.governorates),
      places: !!(global.MASRPLACES && global.MASRPLACES.items),
      cities: !!(global.MASRCITIES && global.MASRCITIES.items),
      metro: !!(global.MASRMETROGEO && global.MASRMETROGEO.lines),
      roads: !!(global.MASRROADS && global.MASRROADS.routes)
    };

    /* The shipped metadata and geographic metro layer must not silently
     * carry a second transform. Compare them with the canonical fit. */
    report.affineConsistency = { canonical: AFFINE.slice(), layers: {}, matches: true };
    [
      { name: 'data', value: global.MASRMAP && global.MASRMAP.meta && global.MASRMAP.meta.affine },
      { name: 'metro', value: global.MASRMETROGEO && global.MASRMETROGEO.affine }
    ].forEach(function (layer) {
      var value = layer.value;
      var matches = Array.isArray(value) && value.length === 6 && value.every(function (v, i) { return isFiniteNumber(v) && Math.abs(v - AFFINE[i]) < 1e-8; });
      report.affineConsistency.layers[layer.name] = { values: value || null, matches: matches };
      if (!matches) report.affineConsistency.matches = false;
    });
    report.legacyQuarantine = { fields: GEOMETRY.legacyFields.slice(), policy: GEOMETRY.legacyPolicy };
    report.warnings = [
      { type: 'legacy-derived-anchors', note: 'Some legacy c anchors are vertex averages rather than true interior centroids; see build/basemap-source-report.json.' },
      { type: 'legacy-topology', note: 'Small source-polygon slivers and cross-governorate overlaps require a versioned shared-topology rebuild; active playable geometry was not silently rewritten.' },
      { type: 'region-membership', note: 'Faiyum has different governorate/region-list membership in the legacy data; campaign province.region follows the governorate record.' },
      { type: 'overlay-provenance', note: 'Curated WGS84 places/cities, OSM metro routes and curated roads are labelled overlays, not independent surveyed basemaps.' }
    ];

    /* Aggregate issues. */
    if (!report.affineConsistency.matches) {
      report.issues.push({ type: 'affine-consistency', layers: report.affineConsistency.layers });
    }
    if (report.finite.bad.length) {
      report.issues.push({ type: 'non-finite', count: report.finite.bad.length, items: report.finite.bad.slice(0, 20) });
    }
    if (report.bounds.outside.length) {
      report.issues.push({ type: 'out-of-bounds', count: report.bounds.outside.length, items: report.bounds.outside.slice(0, 20) });
    }
    if (report.affineRoundTrip.bad.length) {
      report.issues.push({ type: 'affine-round-trip', count: report.affineRoundTrip.bad.length, maxError: report.affineRoundTrip.maxError });
    }
    Object.keys(report.sourcePresence).forEach(function (k) {
      if (!report.sourcePresence[k]) {
        report.issues.push({ type: 'missing-source', source: k });
      }
    });

    report.ok = report.issues.length === 0;
    return report;
  }

  /* ------------------------------------------------------------------ *
   * Public API
   * ------------------------------------------------------------------ */
  var api = {
    version: '1.0.0',
    viewport: VIEWPORT,
    affine: AFFINE.slice(),
    geometry: GEOMETRY,
    registry: registry,
    project: project,
    inverse: inverse,
    sources: SOURCES,
    normalise: normalise,
    validate: validate,
    /* Convenience: project a WGS84 point and clamp/report bounds. */
    projectChecked: function (lon, lat) {
      var xy = project(lon, lat);
      return { x: xy[0], y: xy[1], inBounds: inBounds(xy[0], xy[1]) };
    }
  };

  global.MASRBASEMAP = api;

  /* CommonJS export for the Node validator (mocked window). */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : this);

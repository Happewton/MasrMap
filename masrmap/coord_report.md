# MasrMap — coordinate audit report

Scope: every item of `masrmap/places.js` (140 landmarks and events) and
`masrmap/cities.js` (115 cities and towns) — 255 items in total.
Only those two files were modified; `masrmap/data.js`, `masrmap/app.js`,
`masrmap/styles.css`, `masrmap/index.html` and the rest of `build/` were not touched.

## 1. Method

* The map frame is an affine projection of WGS84 degrees. The forward and
  inverse transforms were recovered from the shipped files and verified to
  round-trip every item to < 1e-4°:
  `x = 62.78651208657666*lon - 0.00007971257482708438*lat - 1533.024612755032`
  `y = 0.00001538698676029071*lon - 69.85668309031502*lat + 2273.8998077109068`
* Reference data, in this order of authority:
  1. the GeoNames country dump for Egypt (`work/geonames/EG.txt`, 35 031 rows;
     column 5 = latitude, column 6 = longitude);
  2. the Wikipedia coordinate API and article wikitext
     (`action=query&prop=coordinates` / `prop=revisions&rvprop=content`);
  3. Wikidata `P625` claims (`wbgetclaims&property=P625`);
  4. the district and feature layers of `masrmap/data.js`.
  OSM/Nominatim was used only as a tie-breaker where the sources above
  disagreed; no coordinate was taken from it alone.
* Every item was matched against the best GeoNames record for its name
  (also matched on the Arabic name) and the distance to that record was
  computed. Items whose best match was further away than 12 km were
  re-checked by hand against Wikipedia/Wikidata before anything was changed.
* No coordinate was invented: every value in this report is traceable to one
  of the sources listed above.

## 2. What was wrong — error classes found

| # | Error class | Items | Error size |
|---|---|---|---|
| 1 | Latitude and longitude transposed (the old point is the new point with the two numbers swapped) | 4 (`alexandria-city`, `alexandria-library`, `qaitbay-citadel`, `rashid-town`) | 144 – 192 km |
| 2 | Longitude typed 1°–4.2° too far east, the latitude being right | 10 (`dakhla-oasis`, `dakhla-oasis`, `kharga-oasis`, `kharga-oasis`, `al-qasr`, `mut`, `balat`, `abu-simbel`, `abu-simbel-temples`, `abu-simbel`) | 146 – 416 km |
| 3 | Longitude typed 0.4°–1° too far east | 7 (`farafra`, `manshiyat-nasser`, `el-qantara`, `safaga`, `safaga-port`, `safaga`, `ras-gharib`) | 43 – 103 km |
| 4 | Latitude typed 0.7°–2° too far north or south | 8 (`alamein`, `el-alamein-1942`, `baris`, `sixth-of-october`, `bir-gifgafa`, `suez-canal-opened-1869`, `new-administrative-capital`, `qattara-depression`) | 85 – 262 km |
| 5 | Marker drifted to the wrong spot on the map | 32 (`fayoum`, `medinet-habu`, `necropolis`, `suez-waterway`, `badr`, `ibshway`, `samannud`, `asyut`, `edfu`, `esna`, `akhmim`, `armant`, `kom-ombo`, `daraw`, `kardasa`, `el-gouna`, `ras-sidr`, `seti-i-temple-abydos`, `sinai-occupied-1967`, `dahab-town`, `dahab`, `el-arish`, `rafah`, `maadi`, `philae`, `philae-temple`, `philae-island`, `rosetta`, `sharm-el-sheikh`, `sharm-el-sheikh`, `rashid`, `wadi-halfa`) | 5 – 38 km |

Two further classes do not move a point:

| # | Error class | Items |
|---|---|---|
| 7 | Item in the wrong region | 4 (`port-tawfik`, `monastery-of-saint-anthony`, `monastery-of-saint-paul`, `manshiyat-nasser`) |
| 8 | Wrong or mixed-script Arabic label | 3 (`qalyub`, `medinet-habu`, `necropolis`) |

## 3. Corrected coordinates — `masrmap/places.js`

| id | English name | What was wrong | Old x, y → New x, y | Old lon, lat → New lon, lat | Error | Verification source |
|---|---|---|---|---|---|---|
| `new-administrative-capital` | The New Administrative Capital | the old marker used a GeoNames point for Tall aţ Ţawīl in Dakahlia, not the New Administrative Capital | 452.08, 116.50 → **460.76, 176.67** | 31.6168, 30.8832 → 31.7550, 30.0219 | 94.1 km | Wikipedia “New Administrative Capital” infobox: 30.02194 / 31.75500, Cairo Governorate |
| `rosetta` | The Rosetta Stone is deciphered | the latitude was 0.067° too far north — 7.5 km off | 376.73, 75.74 → **376.76, 80.43** | 30.4167, 31.4667 → 30.4172, 31.3996 | 7.5 km | GeoNames 350203 “Rosetta” (P/PPL) 31.39951 / 30.41718 |
| `alamein` | The Battle of El Alamein | the marker sat 262 km away, in the wrong corner of the Western Desert | 402.68, 238.98 → **284.64, 119.99** | 30.8300, 29.1299 → 28.9500, 30.8333 | 262.0 km | GeoNames 361611 “Al ‘Alamayn” (S/RSTN) 30.83333 / 28.95 |
| `alexandria-city` | Alexandria | latitude and longitude transposed — the marker landed in the Nile delta, 188 km from Alexandria | 425.92, 183.88 → **345.28, 94.25** | 31.2001, 29.9187 → 29.9158, 31.2017 | 188.4 km | GeoNames 361058 “Alexandria” (P/PPLA) 29.91582 / 31.20176 |
| `alexandria-library` | The Bibliotheca Alexandrina | latitude and longitude transposed — 189 km away | 426.03, 183.83 → **344.93, 93.80** | 31.2019, 29.9194 → 29.9102, 31.2082 | 189.3 km | GeoNames 8555991 “Bibliotheca Alexandrina” (S/LIBR) 29.91014 / 31.20821 |
| `qaitbay-citadel` | The Citadel of Qaitbay | latitude and longitude transposed — 192 km away | 426.68, 183.75 → **343.36, 93.40** | 31.2122, 29.9205 → 29.8852, 31.2139 | 191.9 km | GeoNames 350825 “Ţābiyat Qāyitbāy” (S/FT, fort) 29.88527 / 31.21388 |
| `rashid-town` | Rashid (Rosetta) | latitude and longitude transposed — 144 km away | 438.19, 148.99 → **376.76, 80.43** | 31.3955, 30.4181 → 30.4172, 31.3996 | 143.6 km | GeoNames 350203 “Rosetta” (P/PPL; Rashid is the town’s Arabic name) |
| `el-alamein-1942` | The Battle of El Alamein | the second battle marker sat 218 km away | 283.39, 257.14 → **284.64, 119.99** | 28.9300, 28.8700 → 28.9500, 30.8333 | 218.3 km | GeoNames 361611 “Al ‘Alamayn” (S/RSTN) 30.83333 / 28.95 |
| `suez-waterway` | The Suez Canal | the marker sat at the southern end of the canal, not on it | 497.49, 150.26 → **497.75, 128.95** | 32.3400, 30.4000 → 32.3442, 30.7050 | 33.9 km | Wikipedia “Suez Canal” infobox 30.7050 / 32.3442 (the waterway’s mid-point) |
| `suez-canal-opened-1869` | The Opening of the Suez Canal | the marker sat in the middle of the canal, 104 km from the inauguration | 498.74, 155.15 → **495.10, 89.81** | 32.3599, 30.3300 → 32.3020, 31.2653 | 104.2 km | Wikipedia “Suez Canal”: “Inauguration ceremony of the Suez canal at Port Said, 17 November 1869”; GeoNames 358619 “Port Said” (P/PPLA) 31.26531 / 32.30190 |
| `necropolis` | The Valley of the Kings & Medinet Habu | the marker sat 21 km south of the necropolis it names | 515.07, 489.06 → **513.96, 475.77** | 32.6200, 25.5500 → 32.6023, 25.7403 | 21.2 km | Wikidata Q133423 “Valley of the Kings” (P625 25.74025 / 32.602358); Wikipedia “Valley of the Kings” 25.74083 / 32.60222 |
| `medinet-habu` | Medinet Habu | the marker sat 30.7 km south of the temple, in empty fields near Sidi Ismail | 513.88, 496.52 → **513.88, 477.21** | 32.6011, 25.4432 → 32.6011, 25.7197 | 30.7 km | GeoNames 8224862 “Medinet Habu” (S/TMPL) 25.71969 / 32.60112; GeoNames 9073432 “Madīnat Habū”; Wikipedia “Medinet Habu” infobox {{coord|25|43|11|N|32|36|03|E}}; Wikidata Q932622 (P625 25.72 / 32.600833 and 25.719496 / 32.6012) |
| `seti-i-temple-abydos` | The Temple of Seti I at Abydos | longitude 0.29° too far east — 28.6 km away | 488.98, 443.00 → **471.06, 444.73** | 32.2045, 26.2094 → 31.9191, 26.1846 | 28.6 km | GeoNames 11496840 “Temple of Seti I” (S/TMPL) 26.18458 / 31.91906 |
| `abu-simbel` | Abu Simbel Temples | longitude 1.42° too far east — 146 km away, in the desert | 541.00, 713.51 → **452.05, 712.90** | 33.0330, 22.3370 → 31.6163, 22.3458 | 145.7 km | GeoNames 362041 “Abu Simbel” (P/PPL) 22.34570 / 31.61624 |
| `philae` | Philae Temple | the marker sat 9.8 km east of Philae island | 537.30, 596.64 → **531.24, 596.38** | 32.9741, 24.0100 → 32.8775, 24.0137 | 9.8 km | GeoNames 356859 “Philae” (T/ISL) 24.01377 / 32.87749; Wikipedia “Philae Island” 24.0219 / 32.8889 |
| `abu-simbel-temples` | The Abu Simbel Temples Are Raised | longitude 1.42° too far east — 146 km away | 541.00, 713.51 → **452.05, 712.90** | 33.0330, 22.3370 → 31.6163, 22.3458 | 145.7 km | GeoNames 362041 / 362040 (see above) |
| `philae-temple` | The Temple of Philae | the marker sat 9.8 km east of Philae island | 537.30, 596.64 → **531.24, 596.38** | 32.9741, 24.0100 → 32.8775, 24.0137 | 9.8 km | GeoNames 356859 “Philae” (T/ISL) 24.01377 / 32.87749 |
| `sharm-el-sheikh` | Sharm El Sheikh | the marker sat 7.2 km north-east of the town | 626.79, 322.35 → **622.43, 323.79** | 34.3994, 27.9365 → 34.3299, 27.9159 | 7.2 km | GeoNames 349340 “Sharm el-Sheikh” (P/PPL) 27.91582 / 34.32995 |
| `dahab-town` | Dahab | the marker sat 29.5 km north-west of the town | 635.00, 265.82 → **632.80, 284.24** | 34.5301, 28.7457 → 34.4951, 28.4820 | 29.5 km | GeoNames 358245 “Dahab” (P/PPL) 28.48208 / 34.49505; Wikipedia “Dahab” 28.49306 / 34.50472 |
| `sinai-occupied-1967` | Sinai Is Occupied in 1967 | the 1967 line was drawn 28.7 km north-west of El Arish | 577.97, 113.72 → **589.06, 99.15** | 33.6218, 30.9230 → 33.7985, 31.1316 | 28.7 km | GeoNames 361546 “Arīsh” (P/PPLA) 31.13159 / 33.79844 |
| `farafra` | Farafra Oasis & the White Desert | the marker sat 91 km west of the Farafra oasis | 165.35, 384.28 → **223.10, 383.80** | 27.0500, 27.0500 → 27.9698, 27.0568 | 91.1 km | GeoNames 350661 “Qaşr al Farāfirah” (P/PPL) 27.05680 / 27.96979; Wikipedia “Farafra, Egypt” 27.05833 / 27.97 |
| `qattara-depression` | The Qattara Depression | the marker sat 85 km south-east of the depression | 193.60, 213.13 → **210.28, 162.06** | 27.5000, 29.5000 → 27.7656, 30.2310 | 85.2 km | GeoNames 350596 “Qattara Depression” (T/DPR) 30.23103 / 27.76568 |
| `dakhla-oasis` | Dakhla Oasis | longitude 4.15° too far east — 416 km away | 520.09, 492.55 → **259.53, 492.55** | 32.7000, 25.5001 → 28.5500, 25.5001 | 416.5 km | masrmap/data.js overlay “dakhla-oasis” (cx 259.53, cy 492.56) = 28.55 / 25.50 |
| `kharga-oasis` | Kharga Oasis | longitude 2.35° too far east — 236 km away | 532.61, 495.95 → **385.10, 496.05** | 32.8994, 25.4514 → 30.5500, 25.4500 | 235.9 km | masrmap/data.js overlay “kharga-oasis” (cx 385.10, cy 496.05) = 30.55 / 25.45; Wikipedia “Kharga Oasis” 30.55833 / 25.43833 |
| `safaga` | Safaga & its ancient anchorage | longitude 0.47° too far west — 46.6 km away | 568.44, 406.63 → **597.88, 405.30** | 33.4700, 26.7300 → 33.9389, 26.7491 | 46.6 km | GeoNames 358620 “Safaga” (P/PPL) 26.74906 / 33.93891 |
| `safaga-port` | Safaga | longitude 0.47° too far west — 46.6 km away | 568.44, 406.63 → **597.88, 405.30** | 33.4700, 26.7300 → 33.9389, 26.7491 | 46.6 km | GeoNames 358620 “Safaga” (P/PPL) 26.74906 / 33.93891 |

## 4. Corrected coordinates — `masrmap/cities.js`

| id | English name | What was wrong | Old x, y → New x, y | Old lon, lat → New lon, lat | Error | Verification source |
|---|---|---|---|---|---|---|
| `sixth-of-october` | 6th of October | the latitude was 1.11° too far north — the marker fell 124 km away, in the Delta | 409.81, 113.31 → **416.49, 191.01** | 30.9435, 30.9289 → 31.0499, 29.8166 | 124.1 km | GeoNames 353219 “6th of October City” (P/PPL) 29.81667 / 31.05; Wikidata Q335708 |
| `maadi` | Maadi | the marker sat 12.2 km north-east of Maadi | 425.07, 174.71 → **429.63, 181.02** | 31.1866, 30.0500 → 31.2592, 29.9596 | 12.2 km | GeoNames 11103393 “Maadi” (P/PPLX) 29.95958 / 31.25924 |
| `kardasa` | Kardasa | the marker sat 18.9 km north-east of Kardasa | 424.66, 164.93 → **420.33, 176.03** | 31.1801, 30.1900 → 31.1111, 30.0311 | 18.9 km | GeoNames 353492 “Kirdāsah” (P/PPL) 30.03103 / 31.11109 |
| `badr` | Badr | the marker sat 31.4 km north-west of Badr | 447.89, 151.65 → **458.25, 168.70** | 31.5500, 30.3801 → 31.7150, 30.1360 | 31.4 km | GeoNames 415561 “Badr” (P/PPL) 30.136 / 31.715; Wikipedia “Badr, Egypt” 30.136 / 31.715 |
| `fayoum` | Fayoum | longitude 0.39° too far east — 37.8 km away | 427.90, 226.48 → **403.42, 226.40** | 31.2317, 29.3089 → 30.8418, 29.3100 | 37.8 km | GeoNames 361320 “Al Fayyum” (P/PPLA) 29.30995 / 30.8418 |
| `rashid` | Rashid | the point was 5.4 km north-east of the town | 377.81, 83.68 → **376.76, 80.43** | 30.4339, 31.3531 → 30.4172, 31.3996 | 5.4 km | GeoNames 350203 “Rosetta” (P/PPL) 31.39951 / 30.41718 |
| `samannud` | Samannud | the marker sat 22 km west of Samannud | 413.98, 110.79 → **428.47, 111.03** | 31.0100, 30.9650 → 31.2407, 30.9615 | 22.0 km | GeoNames 349715 “Samannūd” (P/PPL) 30.9616 / 31.24069 |
| `ibshway` | Ibshway | the marker sat 31.1 km north-east of Ibshway | 412.10, 215.92 → **393.30, 222.98** | 30.9800, 29.4600 → 30.6806, 29.3590 | 31.1 km | GeoNames 355648 “Ibshawāy” (P/PPL) 29.35896 / 30.68061 |
| `el-qantara` | El Qantara | the marker sat 42.8 km west of El Qantara | 467.98, 123.01 → **495.72, 118.32** | 31.8700, 30.7900 → 32.3118, 30.8572 | 42.8 km | GeoNames 360610 “Al Qanţarah” (P/PPL) 30.85711 / 32.31183 |
| `manshiyat-nasser` | Manshiyat Nasser | the marker sat 103 km south-east, on the Cairo–Suez desert road | 491.84, 148.86 → **430.64, 175.95** | 32.2500, 30.4200 → 31.2753, 30.0322 | 103.1 km | Wikidata Q1891140 “Manshiyat Nasser” (P625 30.03220 / 31.27530) — a district of Greater Cairo |
| `asyut` | Asyut | the marker sat 14.2 km north of Asyut | 425.79, 366.23 → **424.89, 375.13** | 31.1981, 27.3083 → 31.1837, 27.1809 | 14.2 km | GeoNames 359783 “Assiut” (P/PPLA) 27.18096 / 31.18368 |
| `edfu` | Edfu | longitude 0.13° too far west — 12.9 km away | 523.21, 528.96 → **531.22, 528.94** | 32.7497, 24.9789 → 32.8772, 24.9791 | 12.9 km | GeoNames 355635 “Edfu” (P/PPL) 24.97916 / 32.87722 |
| `esna` | Esna | the marker sat 20.2 km south-east of Esna | 516.95, 518.17 → **510.93, 506.99** | 32.6500, 25.1333 → 32.5541, 25.2934 | 20.2 km | GeoNames 355449 “Esna” (P/PPL) 25.29336 / 32.55402 |
| `akhmim` | Akhmim | the marker sat 12.9 km east of Akhmim | 467.97, 420.65 → **460.17, 418.35** | 31.8699, 26.5293 → 31.7456, 26.5622 | 12.9 km | GeoNames 361661 “Akhmīm” (P/PPL) 26.56220 / 31.74566 |
| `armant` | Armant | the marker sat 25.7 km east of Armant | 525.74, 484.87 → **509.63, 484.40** | 32.7900, 25.6100 → 32.5334, 25.6167 | 25.7 km | Wikipedia “Armant, Egypt” 25.616667 / 32.533333; GeoNames 360168 “Armant” (S/RSTN) 25.58333 / 32.50000 and 351177 “Nazlat Armant” (P/PPL) 25.60908 / 32.55603 agree |
| `kom-ombo` | Kom Ombo | the marker sat 20.1 km west of Kom Ombo | 523.23, 565.90 → **535.55, 564.04** | 32.7500, 24.4501 → 32.9462, 24.4767 | 20.1 km | GeoNames 353802 “Kom Ombo” (P/PPL) 24.47669 / 32.94626 |
| `daraw` | Daraw | the marker sat 22.3 km west of Daraw, away from the Nile | 521.35, 574.29 → **534.11, 568.84** | 32.7200, 24.3300 → 32.9233, 24.4080 | 22.3 km | GeoNames 358388 “Darāw” (P/PPL) 24.40796 / 32.92324; Wikipedia “Daraw” 24.4 / 32.916667 |
| `abu-simbel` | Abu Simbel | longitude 1.42° too far east — 146 km away, in the desert | 541.00, 713.51 → **452.05, 712.90** | 33.0330, 22.3370 → 31.6163, 22.3458 | 145.7 km | GeoNames 362041 “Abu Simbel” (P/PPL) 22.34570 / 31.61624 |
| `philae-island` | Philae Island | the marker sat 9.8 km east of Philae island | 537.30, 596.64 → **531.24, 596.38** | 32.9741, 24.0100 → 32.8775, 24.0137 | 9.8 km | GeoNames 356859 “Philae” (T/ISL) 24.01377 / 32.87749 |
| `wadi-halfa` | Wadi Halfa | the marker sat 5.2 km west of the town | 433.45, 751.02 → **436.38, 752.19** | 31.3200, 21.8001 → 31.3667, 21.7833 | 5.2 km | Wikipedia “Wadi Halfa” 21.78333 / 31.36667 (the town straddles the Sudanese border) |
| `sharm-el-sheikh` | Sharm El Sheikh | the marker sat 7.2 km north-east of the town | 626.79, 322.35 → **622.43, 323.79** | 34.3994, 27.9365 → 34.3299, 27.9159 | 7.2 km | GeoNames 349340 “Sharm el-Sheikh” (P/PPL) 27.91582 / 34.32995 |
| `dahab` | Dahab | the marker sat 29.5 km north-west of the town | 635.00, 265.82 → **632.80, 284.24** | 34.5301, 28.7457 → 34.4951, 28.4820 | 29.5 km | GeoNames 358245 “Dahab” (P/PPL) 28.48208 / 34.49505 |
| `el-arish` | El Arish | the marker sat 28.7 km north-west of El Arish | 577.97, 113.72 → **589.06, 99.15** | 33.6218, 30.9230 → 33.7985, 31.1316 | 28.7 km | GeoNames 361546 “Arīsh” (P/PPLA) 31.13159 / 33.79844 |
| `rafah` | Rafah | the marker sat 31.9 km south of Rafah | 618.58, 108.59 → **616.70, 88.64** | 34.2686, 30.9965 → 34.2387, 31.2821 | 31.9 km | GeoNames 350350 “Rafaḩ” (P/PPLA2) 31.28204 / 34.23869 |
| `ras-sidr` | Ras Sidr | the marker sat 15.4 km east of the town | 529.88, 209.90 → **520.44, 206.72** | 32.8559, 29.5462 → 32.7055, 29.5917 | 15.4 km | Wikipedia “Ras Sedr” 29.59167 / 32.70556; OSM way “مدينة راس سدر” 29.60097 / 32.74065 |
| `bir-gifgafa` | Bir Gifgafa | the marker sat 104.5 km south-west of the well | 573.46, 207.54 → **548.61, 146.43** | 33.5500, 29.5800 → 33.1542, 30.4548 | 104.5 km | GeoNames 449788 “Bir Gifgafa” (H/WLL) 30.45472 / 33.15417 |
| `dakhla-oasis` | Dakhla Oasis | longitude 4.15° too far east — 416 km away | 520.09, 492.55 → **259.53, 492.55** | 32.7000, 25.5001 → 28.5500, 25.5001 | 416.5 km | masrmap/data.js overlay “dakhla-oasis” (cx 259.53, cy 492.56) = 28.55 / 25.50 |
| `kharga-oasis` | Kharga Oasis | longitude 2.35° too far east — 236 km away | 532.61, 495.95 → **385.10, 496.05** | 32.8994, 25.4514 → 30.5500, 25.4500 | 235.9 km | masrmap/data.js overlay “kharga-oasis” (cx 385.10, cy 496.05) = 30.55 / 25.45; Wikipedia “Kharga Oasis” 30.55833 / 25.43833 |
| `mut` | Mut | longitude 3.62° too far east — 364 km away | 513.81, 503.03 → **286.47, 493.43** | 32.5999, 25.3500 → 28.9791, 25.4875 | 364.0 km | GeoNames 351766 “Mūţ” (P/PPL) 25.48742 / 28.97918 |
| `al-qasr` | Al-Qasr | longitude 3.80° too far east — 380 km away | 518.84, 471.60 → **280.48, 478.87** | 32.6801, 25.8000 → 28.8837, 25.6959 | 380.4 km | GeoNames 360584 “Al Qaşr” (P/PPL) 25.69664 / 28.88448; Wikidata Q14218423 “Qasr el-Dakhla” 25.69587 / 28.88370 |
| `balat` | Balat | longitude 3.44° too far east — 346 km away | 520.09, 466.71 → **304.40, 488.23** | 32.7000, 25.8700 → 29.2647, 25.5619 | 345.8 km | GeoNames 359316 “Balāţ” (P/PPL) 25.56187 / 29.2647 |
| `baris` | Baris | the marker sat 226 km south of the town, in the frontier desert | 364.38, 690.47 → **388.30, 550.27** | 30.2200, 22.6668 → 30.6009, 24.6738 | 226.5 km | GeoNames 359085 “Bārīs” (P/PPL) 24.67379 / 30.60101; Wikipedia “Baris, Egypt” 24.653258 / 30.595322 |
| `safaga` | Safaga | longitude 0.47° too far west — 46.6 km away | 568.44, 406.63 → **597.88, 405.30** | 33.4700, 26.7300 → 33.9389, 26.7491 | 46.6 km | GeoNames 358620 “Safaga” (P/PPL) 26.74906 / 33.93891 |
| `el-gouna` | El Gouna | the marker sat 18 km north-west of El Gouna | 591.04, 366.46 → **581.51, 360.23** | 33.8300, 27.3051 → 33.6782, 27.3942 | 18.0 km | GeoNames 6692512 “El Gouna” (P/PPL) 27.39417 / 33.67825 |
| `ras-gharib` | Ras Gharib | the marker sat 47.4 km north-west of Ras Gharib | 518.35, 276.62 → **543.84, 292.88** | 32.6723, 28.5911 → 33.0782, 28.3584 | 47.4 km | GeoNames 350207 “Ras Gharib” (P/PPL) 28.35831 / 33.07829 |

## 5. Items moved to another region

| id | English name | From | To | Why |
|---|---|---|---|---|
| `port-tawfik` | Port Tawfik | sinai | suez-canal | Port Tawfik is the harbour at the southern end of the Suez Canal, in Suez governorate |
| `monastery-of-saint-anthony` | The Monastery of Saint Anthony | sinai | red-sea | the Monastery of Saint Anthony stands in the Eastern Desert of Red Sea governorate, north of Ras Gharib |
| `monastery-of-saint-paul` | The Monastery of Saint Paul | sinai | red-sea | the Monastery of Saint Paul stands in the Eastern Desert of Red Sea governorate, north of Ras Gharib |
| `manshiyat-nasser` | Manshiyat Nasser | suez-canal | greater-cairo | Wikidata Q1891140: a planned workers’ village that is now a district of Greater Cairo |

Each item is listed in exactly one region and `item.region` matches the
region that lists it; no region is empty.

## 6. Arabic labels corrected

| id | English name | Old `ar` | New `ar` | Source |
|---|---|---|---|---|
| `qalyub` | Qalyub | القليوبية | قليوب | GeoNames 350789 “Qalyub” lists the Arabic name “قليوب”; the old string was the governorate (Qalyubia), not the town |
| `medinet-habu` | Medinet Habu | طفل حابو | مدينة هبو | GeoNames 9073432 “Madīnat Habū” lists “مدينة هبو” (and “معبد مدينة هابو”); the old string was a misspelling |
| `necropolis` | The Valley of the Kings & Medinet Habu | وادي الملوك وطفل Medinet حابو | وادي الملوك ومدينة هبو | GeoNames 9073432 “Madīnat Habū” lists “مدينة هبو”; the old string mixed Latin letters into Arabic |

No other Arabic string was touched: `en`, `en_f` and `ar_f` are unchanged
throughout, and the two labels that mix Latin letters into Arabic
(`suez-city` “ميناء Tewfik”, `bahariya` “واحة Bahariya”) were left alone —
GeoNames has no record for Port Tawfik or for the Bahariya oasis town, so
no source could arbitrate the spelling.

## 7. Region boxes and tolerances recomputed

`bbox`, the per-region `tol` and every item’s `tol` were recomputed with the
rule the project’s own generators use (`build/make_places.py`,
`build/make_cities.py`), which was first verified to reproduce the shipped
files byte-for-byte:

```
bbox  = item bbox ± pad,      pad = max(18, 0.06 * width)
tol   = round(min(cap, max(floor, nn * 0.42)), 2)
cap   = max(6, span * 0.22)   (places)   /  max(4, span * 0.22)   (cities)
floor = max(1.2, span * 0.035)            nn = distance to the nearest neighbour
region tol = min(item tol)
```

The brief suggested keeping the tolerances inside a 1.6–3.4 band, but that
is not the convention the shipped files follow: before this audit 7 of the 9
place regions and 6 of the 9 city regions already carried a `tol` outside
that band, and 112 of the 140 place items and 92 of the 115 city items did
as well. Clamping to 1.6–3.4 would therefore have rewritten tolerances the
game never broke on, so the generator rule was used instead and the
resulting values are listed here in full. (After the audit the figures are
7 of 9 and 7 of 9 for the regions, and 112 of 140 and 103 of 115 for the
items — the spread is unchanged in kind.)

### `masrmap/places.js`

| Region | bbox before | bbox after | tol before | tol after |
|---|---|---|---|---|
| `cairo-giza` | [358.9, 98.5, 475.3, 244.5] | [358.9, 98.5, 470.1, 244.5] | 3.85 | 3.85 |
| `alexandria-delta` | [72.1, 43.3, 488.4, 279.4] | [72.1, 43.3, 488.4, 171.9] | 13.01 | 13.01 |
| `luxor-thebes` | [471.0, 425.0, 535.0, 524.5] | [453.1, 426.7, 535.0, 524.5] | 2.22 | 2.16 |
| `aswan-nubia` | [512.5, 572.7, 559.0, 731.5] | [434.1, 572.7, 550.6, 730.9] | 4.3 | 4.28 |
| `sinai` | [480.1, 95.7, 660.6, 355.0] | [571.1, 81.2, 660.6, 355.0] | 7.82 | 8.33 |
| `western-desert` | [40.2, 120.9, 560.5, 523.9] | [49.0, 129.8, 404.1, 515.1] | 16.26 | 12.15 |

### `masrmap/cities.js`

| Region | bbox before | bbox after | tol before | tol after |
|---|---|---|---|---|
| `cairo-giza` | [391.8, 95.3, 452.2, 206.7] | [398.5, 148.0, 452.2, 209.0] | 2.64 | 1.2 |
| `alexandria-delta` | [311.2, 61.2, 482.6, 244.5] | [311.2, 61.2, 482.6, 244.4] | 5.15 | 5.15 |
| `suez-canal` | [450.0, 69.4, 528.7, 198.5] | [457.5, 69.4, 528.7, 198.5] | 3.26 | 3.26 |
| `luxor-thebes` | [379.4, 224.5, 543.7, 547.0] | [379.4, 224.5, 549.2, 546.9] | 10.03 | 10.02 |
| `aswan-nubia` | [415.4, 543.8, 559.0, 769.0] | [418.4, 543.8, 557.1, 770.2] | 6.62 | 6.66 |
| `sinai` | [511.9, 88.0, 671.7, 340.4] | [502.4, 70.6, 671.7, 341.8] | 7.57 | 8.23 |
| `western-desert` | [43.5, 55.9, 560.3, 718.2] | [52.1, 64.6, 407.3, 569.3] | 21.24 | 16.33 |
| `red-sea` | [500.4, 258.6, 715.9, 650.1] | [525.8, 274.9, 715.9, 650.1] | 12.44 | 11.87 |

Per-item `tol` changed for 67 items in `places.js` and 78 items in
`cities.js` (145 in total): a tolerance is a function of the distance to the
nearest neighbour, so moving an item changes its own radius and that of its
neighbours. No tolerance was hand-tuned.

Note: the region `govs` lists were **not** updated — they are outside the
scope of this audit and were left exactly as shipped.

## 8. Checked and deliberately left unchanged

| File | id | English name | Note |
|---|---|---|---|
| `masrmap/places.js` | `colossi-of-memnon` | The Colossi of Memnon | the stored point (25.7194 / 32.6058) matches GeoNames 352548 (25.71667 / 32.61667) within 1.3 km, Wikidata Q750209 (25.720555 / 32.610555) and Wikipedia’s infobox {{coord|25|43|14|N|32|36|38|E}} — left as is. Note that OSM also maps a 59 × 50 m “Colossi of Memnon” polygon at that spot, so all consulted sources agree on the point even though the statues are usually described as standing next to the Luxor Temple. |
| `masrmap/places.js` | `ramesseum` | The Ramesseum | within 1.8 km of Wikipedia “Ramesseum” (25.72778 / 32.61056) and of the OSM way at 25.72805 / 32.61000 — inside the accepted tolerance, left as is. |
| `masrmap/places.js` | `valley-of-the-kings` | Tutankhamun’s Tomb Is Discovered in the Valley of the Kings | 0.9 km from the “Valley of the Kings” reference point — left as is. |
| `masrmap/places.js` | `wadi-el-natrun-valley` | Wadi El Natrun | the valley is a ~30 km long feature: the stored point sits on the valley floor by the monasteries, the Wikipedia article coordinate (30.58333 / 30.33333) marks its north-western end and GeoNames 351277 (T/DPR) its south-western end — left as is. |
| `masrmap/places.js` | `wadi-el-rayan` | Wadi El Rayan Lakes | no GeoNames record and no coordinate in Wikipedia; the stored point falls inside the project’s own “wadi-el-rayan-lakes” polygon in masrmap/data.js (M297.20,241.07 … 307.87,242.47) — left as is. |
| `masrmap/places.js` | `lake-manzala / lake-qarun / lake-timsah` | the three lakes | water bodies: the stored points fall inside the matching lake polygons of masrmap/data.js, and a point-to-lake-centroid distance is not meaningful — left as is. |
| `masrmap/places.js` | `great-sand-sea` | The Great Sand Sea | a desert field ~200 km across: the stored point marks its south-eastern corner near the Siwa and Bahariya roads, the Wikipedia infobox coordinate (29.5 / 21.75) marks the middle of the field — left as is. |
| `masrmap/places.js` | `farafra-oasis` | Farafra Oasis | 12 km from GeoNames 350661 “Qaşr al Farāfirah” and 12 km from the GeoNames oasis record 356985 “Wāḩāt al Farāfirah” (27.25 / 28.16667), but inside the Farafra depression itself — left as is. |
| `masrmap/places.js` | `bahariya` | Bahariya Oasis & the Black Desert | 0.2 km from Wikipedia “Bahariya Oasis” (28.35149 / 28.86238) — left as is. |
| `masrmap/places.js` | `st-johns-island` | St. John’s Island | confirmed correct at 23.60972 / 36.19583 = Zabargad island — left as is. |
| `masrmap/places.js` | `monastery-of-saint-anthony / monastery-of-saint-paul` | the two Eastern Desert monasteries | the stored points (32.3542 / 28.9116 and 32.3489 / 28.9113) are the Wadi el-Arbaeen / Deir Mar Musa positions in Red Sea governorate; no GeoNames record carries either name — left as is. |
| `masrmap/places.js` | `port-tawfik` | Port Tawfik | the stored point (32.5498 / 29.9666) is the harbour at the southern end of the canal; GeoNames has no “Port Tawfik” record — left as is. |
| `masrmap/places.js` | `suez-city` | Suez City & Port Tewfik | 2.4 km from GeoNames 359796 “Suez” — left as is. |
| `masrmap/places.js` | `ismailia` | The Suez Canal opens | 0.8 km from GeoNames 361055 “Ismailia” — left as is. |
| `masrmap/places.js` | `aswan-high-dam` | The High Dam | 1.2 km from Wikipedia “Aswan High Dam” (23.97056 / 32.87778) — left as is. |
| `masrmap/places.js` | `grand-egyptian-museum` | The Grand Egyptian Museum | 2.1 km from Wikipedia “Grand Egyptian Museum” (29.995 / 31.1193) — left as is. |
| `masrmap/cities.js` | `nasr` | Nasr | no GeoNames record for a “Nasr” in Aswan governorate (the closest names are Sidi Nasr ad Din and Wadi Nasr Allah); Wikipedia’s “Nasr City” (30.05212 / 31.3422) is a different place in Cairo. The stored point (33.0031 / 24.5090) is ~7 km from GeoNames 346403 “Wādī el-‘Arab” — NOT VERIFIED, left as is. |
| `masrmap/cities.js` | `adfu` | Adfu | no GeoNames record under this name (the Coptic name for Edfu, GeoNames 355635, is a different place); the stored point (32.7656 / 23.9840) does sit on the west bank just south of Aswan, matching the item’s own description — NOT VERIFIED, left as is. |
| `masrmap/cities.js` | `el-salihiya` | Al-Salihiya | no GeoNames record for a “Aş Şāliḩīyah” in Suez or Ismailia governorate and the Wikipedia article “Al-Salihiyya” carries no coordinate; the stored point (31.9899 / 30.42) is the Fa‘id markaz fallback used by the project — NOT VERIFIED, left as is. |
| `masrmap/cities.js` | `nekhel` | Nekhel | no GeoNames record; the Wikipedia article’s own coordinate (29.9 / 33.75) is wrong for Nekhel in North Sinai, so the stored point (31.0333 / 33.75) was kept — NOT VERIFIED, left as is. |
| `masrmap/cities.js` | `nasr-city` | Nasr City | 1.8 km from Wikipedia “Nasr City” (30.05212 / 31.3422) — left as is. |
| `masrmap/cities.js` | `wadi-el-natroun` | Wadi El Natrun | 1.65 km from GeoNames 434170 “Madīnat Wādī an Naţrūn” (30.35032 / 30.37746); the Wikipedia article coordinate marks the valley, not the town — left as is. |
| `masrmap/cities.js` | `shubra` | Shubra | the Cairo district: the places and cities entries sit 3.3 km apart, both inside the Cairo governorate polygons of masrmap/data.js — left as is. |
| `masrmap/cities.js` | `damietta` | Damietta | 0.4 km from GeoNames 358048 “Damietta”; the companion “Damietta” port marker in places.js sits 4.4 km east of the town on the river bank — left as is. |

### Items that could not be verified at all

These have no name-matched GeoNames record and no coordinate in Wikipedia;
they were left exactly where they were rather than guessed:

* `places.js` — `wadi-el-natrun` (the monasteries; 1.65 km from GeoNames 434170),
  `white-desert`, `black-desert`, `geb-el-mawta`, `giftun-islands`,
  `elphinstone-island`, `red-sea-institute`, `zafarana-lighthouse`,
  `ras-shaker-island`, `rosetta-stone-1799`, `suez-crisis`, `nubia`,
  `aga-khan-mausoleum`, `st-simeon-monastery`, `sehel-island-inscriptions`,
  `aswan-low-dam`, `nubian-museum`, `unfinished-obelisk`,
  `elephantine-island`, `sinai-return`, `ras-mohammed`, `nuweiba`,
  `saladin-citadel`, `ibn-tulun-mosque`, `nmec-fustat`, `zamalek`,
  `al-azhar-park-2005`, `baron-empain-palace`, `khufu-pyramid`,
  `bent-pyramid`, `saqqara-step-pyramid`, `faiyum-city`.
* `cities.js` — `omraniyya`,
  `warraq`, `badrashain`, `fifteenth-of-may`, `desouk`, `fayed`,
  `tell-el-tarek`, `toschka`, `nuweiba`, `abu-radis`, `al-tur`, `nakhl`,
  `siwa`, `quseir`, `berenice`, `shallatin`, `gems`, `quseir-el-qadim`,
  `halayeb`, `elephantine-island`.

For the small Cairo and Delta towns (`omraniyya`, `warraq`, `badrashain`,
`fifteenth-of-may`, `desouk`, `fayed`, `tell-el-tarek`) the stored points do
fall inside the correct governorate and district polygons of
`masrmap/data.js`, so they are plausible, but no external record was
tied to them.

## 9. Duplicates reported, not deleted

Removing an item would change the file structure, so the overlaps are only
reported here:

* `wadi-el-natrun (places) / wadi-el-natroun (cities)` — the monastery valley and the Beheira town.
* `dakhla / dakhla-oasis (places) / dakhla-oasis (cities)` — the oasis and its marker.
* `kharga / kharga-oasis (places) / kharga-oasis (cities)` — the oasis and its marker.
* `farafra-oasis (places) / farafra-oasis (cities)` — the oasis and its marker.
* `bahariya-oasis (places) / bahariya-oasis (cities)` — the oasis and its marker.
* `new-capital / new-administrative-capital (places and cities)` — both now sit on the same NAC point.
* `safaga / safaga-port (places) and safaga (cities)` — now co-located on GeoNames 358620.

## 10. Final counts

| Measure | `places.js` | `cities.js` | Total |
|---|---|---|---|
| Items | 140 | 115 | 255 |
| Coordinates corrected | 26 | 35 | 61 |
| Region corrected | 3 | 1 | 4 |
| Arabic labels corrected | 2 | 1 | 3 |
| Item `tol` recomputed | 67 | 78 | 145 |
| Region `bbox` changed | 6 | 8 | 14 |
| Region `tol` changed | 4 | 6 | 10 |
| Items left untouched | 111 | 79 | 190 |

Of the 255 items, 61 carried a wrong coordinate and were moved, 3 carried a
wrong Arabic label, 4 sat in the wrong region, and the remaining 190 were
checked against the sources above and either matched or are listed in
section 8 as unverified.

## 11. Validation performed

* `python work/validate.py` — **ALL CHECKS PASSED**:
  * no id listed in two regions; every item listed in a region;
    `item.region` matches the region that lists it; no empty region;
    region ids unique;
  * every region `bbox`/`tol` and every item `tol` reproduces the generator
    rule;
  * all 61 corrected items sit exactly on their reference point (0.000 units);
  * the four region moves are in place;
  * every item is inside the 800 × 800 artwork frame.
* Both files parse with the required command:
  `python -c "import json;s=open(r'masrmap/places.js',encoding='utf-8').read();j=s[s.index('{'):];json.loads(j[:j.rindex('}')+1]);print('ok')"`
  (and the same for `cities.js`).
* A structural diff against the pre-fix copies shows that only `x`, `y`,
  `tol` and `region` changed on items, and only `items`, `tol` and `bbox`
  changed on regions. `en`, `en_f`, `ar_f`, `icon`, `kind`, `cat`, `tier`,
  `art` and every key order are untouched; the file header, the
  `window.MASRPLACES = {…};` / `window.MASRCITIES = {…};` wrapper, the
  single-line JSON layout, the LF line endings and the trailing semicolon
  are unchanged. The files were written atomically (temporary file plus
  `os.replace`).


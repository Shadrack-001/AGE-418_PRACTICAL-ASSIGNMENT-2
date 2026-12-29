// AGE 418 PA2 - SENTINEL-2 ONLY: 8 indices, one CSV export (quick version)

// ===== 1. ASSETS =====
var project = 'projects/ultra-reflector-516009-c6/assets/';

// CHANZURU FARMS
var farm1 = ee.FeatureCollection(project + 'CHANZURU_FARM1');
var farm2 = ee.FeatureCollection(project + 'CHANZURU_FARM2');
var farm3 = ee.FeatureCollection(project + 'CHANZURU_FARM3');
// RUDEWA FARMS
var farm4 = ee.FeatureCollection(project + 'RUDEWA_FARM1');
var farm5 = ee.FeatureCollection(project + 'RUDEWA_FARM2');
var farm6 = ee.FeatureCollection(project + 'RUDEWA_FARM3');
// MAGOLE FARMS
var farm7 = ee.FeatureCollection(project + 'MAGOLE_FARM1');
var farm8 = ee.FeatureCollection(project + 'MAGOLE_FARM2');
var farm9 = ee.FeatureCollection(project + 'MAGOLE_FARM3');

var FARM_LIST = [
  [farm1, 'CHANZURU_FARM1', 'Chanzuru'], [farm2, 'CHANZURU_FARM2', 'Chanzuru'],
  [farm3, 'CHANZURU_FARM3', 'Chanzuru'], [farm4, 'RUDEWA_FARM1', 'Rudewa'],
  [farm5, 'RUDEWA_FARM2', 'Rudewa'],     [farm6, 'RUDEWA_FARM3', 'Rudewa'],
  [farm7, 'MAGOLE_FARM1', 'Magole'],     [farm8, 'MAGOLE_FARM2', 'Magole'],
  [farm9, 'MAGOLE_FARM3', 'Magole']
];
var farms = ee.FeatureCollection(FARM_LIST.map(function(x) {
  return ee.Feature(x[0].geometry(), {Farm_ID: x[1], Ward: x[2]});
}));
// 10 m inward buffer reduces mixed boundary pixels
var plots = farms.map(function(f) { return f.setGeometry(f.geometry().buffer(-10, 1)); });
var area = farms.geometry().bounds().buffer(300).bounds();

// ===== 2. SETTINGS =====
var NAMES = ['NDVI', 'EVI', 'SAVI', 'MSAVI', 'GNDVI', 'NDRE', 'CIre', 'NDMI'];
var CS_MIN = 0.60;     // Cloud Score+ threshold (cloud and shadow mask)
var MIN_VALID = 0.5;   // use a value only if >= 50% of farm pixels are clear
var STEP = 10;         // composite length, days
var YEARS = [2021, 2022, 2023, 2024, 2025];
// Vegetation windows (end exclusive): they run past the rains to capture crop growth
var SEASONS = [{name: 'Masika', m0: 3,  m1: 7},    // March - June
               {name: 'Vuli',   m0: 10, m1: 14}];  // October - January

// ===== 3. SENTINEL-2, CLOUD MASK AND INDICES =====
function addIndices(img) {
  var r = img.select(['B2','B3','B4','B5','B8','B8A','B11']).divide(10000);
  var B2 = r.select('B2'), B3 = r.select('B3'), B4 = r.select('B4'), B5 = r.select('B5'),
      B8 = r.select('B8'), B8A = r.select('B8A'), B11 = r.select('B11');
  var ndvi = B8.subtract(B4).divide(B8.add(B4));
  var evi = B8.subtract(B4).multiply(2.5)
    .divide(B8.add(B4.multiply(6)).subtract(B2.multiply(7.5)).add(1));
  var savi = B8.subtract(B4).multiply(1.5).divide(B8.add(B4).add(0.5));
  var t = B8.multiply(2).add(1);
  var msavi = t.subtract(t.pow(2).subtract(B8.subtract(B4).multiply(8)).sqrt()).divide(2);
  var gndvi = B8.subtract(B3).divide(B8.add(B3));
  var ndre = B8A.subtract(B5).divide(B8A.add(B5));
  var cire = B8A.divide(B5).subtract(1);
  var ndmi = B8.subtract(B11).divide(B8.add(B11));
  return ee.Image.cat([ndvi, evi, savi, msavi, gndvi, ndre, cire, ndmi])
    .rename(NAMES).toFloat()
    .updateMask(img.select('cs_cdf').gte(CS_MIN))
    .set('system:time_start', img.get('system:time_start'));
}
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(area).filterDate('2021-01-01', '2026-02-01')
  .linkCollection(ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED'), ['cs_cdf'])
  .map(addIndices);   // indices are calculated BEFORE compositing
print('Sentinel-2 scenes used:', s2.size());

// ===== 4. 10-DAY COMPOSITES =====
var DAY = 86400000;
var empty = ee.Image.constant([0, 0, 0, 0, 0, 0, 0, 0]).rename(NAMES).toFloat()
  .updateMask(ee.Image(0));
function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }
function periods(from, to) {
  var list = [];
  for (var t = from; t < to; t += STEP * DAY) {
    list.push([t, Math.min(t + STEP * DAY, to)]);
  }
  return list;
}
function composite(p) {
  return s2.filterDate(iso(p[0]), iso(p[1]))
    .merge(ee.ImageCollection([empty])).median()
    .set({'system:time_start': p[0], date: iso(p[0])});
}
// adds 'valid' = fraction of clear pixels after farm averaging
function withValid(img) {
  return img.addBands(img.select('NDVI').mask().gt(0).unmask(0).rename('valid'));
}
var ALL = periods(Date.UTC(2021, 0, 1), Date.UTC(2026, 1, 1));
// ===== 5. FARM TIME SERIES TABLE =====
var series = ee.FeatureCollection(ALL.map(function(p) {
  return withValid(composite(p)).reduceRegions({
    collection: plots, reducer: ee.Reducer.mean(), scale: 10, crs: 'EPSG:32737'
  }).map(function(f) {
    var scenes = s2.filterDate(iso(p[0]), iso(p[1])).aggregate_count('system:time_start');
    return f.set({date: iso(p[0]), end_date: iso(p[1] - DAY), n_scenes: scenes,
      flag: ee.Algorithms.If(ee.Number(scenes).eq(0), 'NO_IMAGE',
        ee.Algorithms.If(ee.Number(f.get('valid')).gte(MIN_VALID), 'OK', 'CLOUD_CONTAMINATED'))});
  });
})).flatten();

Export.table.toDrive({
  collection: series, description: 'S2_TimeSeries_10day',
  fileNamePrefix: 'S2_TimeSeries_10day', folder: 'AGE418_Indices', fileFormat: 'CSV',
  selectors: ['Farm_ID', 'Ward', 'date', 'end_date', 'n_scenes', 'valid', 'flag'].concat(NAMES)
});
print('Now open the Tasks tab and click RUN on S2_TimeSeries_10day');
/***************************************************************
 AGE 418 PRACTICAL ASSIGNMENT 2
 STUDY AREA MAP
 Study area: Kilosa District, Morogoro Region, Tanzania

 Farm assets:
 FARM_1_CHANZURU
 FARM_2_CHANZURU
 FARM_3_CHANZURU
 FARM_1_RUDEWA
 FARM_2_RUDEWA
 FARM_3_RUDEWA
 FARM_1_MAGOLE
 FARM_2_MAGOLE
 FARM_3_MAGOLE

 Ward asset:
 en-1714652282-TANZANIA_2022PHC_WARD_SHAPEFILES
***************************************************************/


// =============================================================
// STEP 1: ASSET PATHS
// =============================================================

// IMPORTANT:
// Replace YOUR_PROJECT_ID with your actual GEE Cloud Project ID.

var project = 'projects/ultra-reflector-516009-c6/assets/';

var farm1 = ee.FeatureCollection(project + 'CHANZURU_FARM1');
var farm2 = ee.FeatureCollection(project + 'CHANZURU_FARM2');
var farm3 = ee.FeatureCollection(project + 'CHANZURU_FARM3');
var farm4 = ee.FeatureCollection(project + 'RUDEWA_FARM1');
var farm5 = ee.FeatureCollection(project + 'RUDEWA_FARM2');
var farm6 = ee.FeatureCollection(project + 'RUDEWA_FARM3');
var farm7 = ee.FeatureCollection(project + 'MAGOLE_FARM1');
var farm8 = ee.FeatureCollection(project + 'MAGOLE_FARM2');
var farm9 = ee.FeatureCollection(project + 'MAGOLE_FARM3');

var wards = ee.FeatureCollection(
  project + 'en-1714652282-TANZANIA_2022PHC_WARD_SHAPEFILES'
);


// =============================================================
// STEP 2: ADD FARM IDENTIFICATION
// =============================================================

farm1 = farm1.map(function(f) {
  return f.set('Farm_ID', 'F01')
          .set('Farm_Name', 'CHANZURU_FARM1');
});

farm2 = farm2.map(function(f) {
  return f.set('Farm_ID', 'F02')
          .set('Farm_Name', 'CHANZURU_FARM2');
});

farm3 = farm3.map(function(f) {
  return f.set('Farm_ID', 'F03')
          .set('Farm_Name', 'CHANZURU_FARM3');
});

farm4 = farm4.map(function(f) {
  return f.set('Farm_ID', 'F04')
          .set('Farm_Name', 'RUDEWA_FARM1');
});

farm5 = farm5.map(function(f) {
  return f.set('Farm_ID', 'F05')
          .set('Farm_Name', 'RUDEWA_FARM2');
});

farm6 = farm6.map(function(f) {
  return f.set('Farm_ID', 'F06')
          .set('Farm_Name', 'RUDEWA_FARM3');
});

farm7 = farm7.map(function(f) {
  return f.set('Farm_ID', 'F07')
          .set('Farm_Name', 'MAGOLE_FARM1');
});

farm8 = farm8.map(function(f) {
  return f.set('Farm_ID', 'F08')
          .set('Farm_Name', 'MAGOLE_FARM2');
});

farm9 = farm9.map(function(f) {
  return f.set('Farm_ID', 'F09')
          .set('Farm_Name', 'MAGOLE_FARM3');
});


// =============================================================
// STEP 3: MERGE ALL NINE FARM ASSETS
// =============================================================

var farms = farm1
  .merge(farm2)
  .merge(farm3)
  .merge(farm4)
  .merge(farm5)
  .merge(farm6)
  .merge(farm7)
  .merge(farm8)
  .merge(farm9);

print('All farm boundaries:', farms);
print('Total number of farm features:', farms.size());

print('Farm inventory:', farms);


// =============================================================
// STEP 4: INSPECT WARD ASSET ATTRIBUTES
// =============================================================

// This helps identify the actual names of the administrative
// fields in your ward dataset.

print('First ward feature:', wards.first());
print('Ward property names:',
      wards.first().propertyNames());


/********************************************************
 CORRECTED ADMINISTRATIVE BOUNDARY SELECTION
 FAO GAUL 2025
********************************************************/

// STEP 5: MOROGORO REGION

var admin1 = ee.FeatureCollection(
  'FAO/GAUL/2025/level1'
);

// GAUL 2025 uses GAUL0_NAME and GAUL1_NAME.

var morogoro = admin1.filter(
  ee.Filter.eq('GAUL1_NAME', 'Morogoro')
);

print('Morogoro region count:', morogoro.size());
print('Morogoro region:', morogoro);


// STEP 6: KILOSA DISTRICT

var admin2 = ee.FeatureCollection(
  'FAO/GAUL/2025/level2'
);

// First inspect all district names within Morogoro.

var morogoroDistricts = admin2.filter(
  ee.Filter.eq('GAUL1_NAME', 'Morogoro')
);

print(
  'District names in Morogoro:',
  morogoroDistricts.aggregate_array('GAUL2_NAME').distinct().sort()
);

// Select Kilosa district.

var mvomero = morogoroDistricts.filter(
  ee.Filter.eq('GAUL2_NAME', 'Kilosa')
);

print('Kilosa district count:', mvomero.size());
print('Kilosa district:', mvomero);

// Check whether the district was successfully found.

print(
  'District geometry:',
  mvomero.geometry()
);


// =============================================================
// STEP 7: SELECT WARDS WITHIN KILOSA DISTRICT
// =============================================================

// Select ward polygons that fall within the district boundary.

var mvomeroWards = wards.filterBounds(
  mvomero.geometry()
);

print('Wards in Kilosa:', mvomeroWards);
print('Number of wards in district:',
      mvomeroWards.size());


// =============================================================
// STEP 8: IDENTIFY WARDS CONTAINING THE FARMS
// =============================================================

// Select wards intersecting the nine farm boundaries.

var farmWards = mvomeroWards.filterBounds(
  farms.geometry()
);

print('Wards containing selected farms:', farmWards);
print('Number of selected farm wards:',
      farmWards.size());


// =============================================================
// STEP 9: DEFINE MAP STYLES
// =============================================================

// Morogoro Region
var regionStyle = {
  color: '202020',
  fillColor: 'DCE8F5',
  width: 2
};

// Kilosa District
var districtStyle = {
  color: 'E67E22',
  fillColor: 'FCE8C3',
  width: 2
};

// Wards
var wardStyle = {
  color: '2874A6',
  fillColor: 'D6EAF8',
  width: 1
};

// Selected wards containing farms
var selectedWardStyle = {
  color: '003399',
  fillColor: 'AED6F1',
  width: 2
};

// Farm boundaries
var farmStyle = {
  color: 'FF0000',
  fillColor: 'FF000033',
  width: 3
};


// =============================================================
// STEP 10: DISPLAY MAP LAYERS
// =============================================================

Map.clear();

Map.setOptions('HYBRID');

Map.centerObject(mvomero, 10);

// Region boundary
Map.addLayer(
  morogoro.style(regionStyle),
  {},
  'Morogoro Region',
  true
);

// District boundary
Map.addLayer(
  mvomero.style(districtStyle),
  {},
  'Kilosa District',
  true
);

// All wards in district
Map.addLayer(
  mvomeroWards.style(wardStyle),
  {},
  'Ward Boundaries',
  true
);

// Wards containing farms
Map.addLayer(
  farmWards.style(selectedWardStyle),
  {},
  'Selected Farm Wards',
  true
);

// Nine farm boundaries
Map.addLayer(
  farms.style(farmStyle),
  {},
  'Nine Selected Farm Boundaries',
  true
);


// =============================================================
// STEP 11: DISPLAY INDIVIDUAL FARM LAYERS
// =============================================================

Map.addLayer(
  farm1.style({color: 'FF0000', fillColor: 'FF000033', width: 3}),
  {},
  'F01 - CHANZURU_FARM1',
  false
);

Map.addLayer(
  farm2.style({color: '00FFFF', fillColor: '00FFFF33', width: 3}),
  {},
  'F02 - CHANZURU_FARM2',
  false
);

Map.addLayer(
  farm3.style({color: 'FFFF00', fillColor: 'FFFF0033', width: 3}),
  {},
  'F03 - CHANZURU_FARM3',
  false
);

Map.addLayer(
  farm4.style({color: 'FF00FF', fillColor: 'FF00FF33', width: 3}),
  {},
  'F04 - RUDEWA_FARM1',
  false
);

Map.addLayer(
  farm5.style({color: '00FF00', fillColor: '00FF0033', width: 3}),
  {},
  'F05 - RUDEWA_FARM2',
  false
);

Map.addLayer(
  farm6.style({color: 'FFA500', fillColor: 'FFA50033', width: 3}),
  {},
  'F06 - RUDEWA_FARM3',
  false
);

Map.addLayer(
  farm7.style({color: '0000FF', fillColor: '0000FF33', width: 3}),
  {},
  'F07 - MAGOLE_FARM1',
  false
);

Map.addLayer(
  farm8.style({color: 'FFFFFF', fillColor: 'FFFFFF33', width: 3}),
  {},
  'F08 - MAGOLE_FARM2',
  false
);

Map.addLayer(
  farm9.style({color: '800080', fillColor: '80008033', width: 3}),
  {},
  'F09 - MAGOLE_FARM3',
  false
);


// =============================================================
// STEP 12: CREATE MAP TITLE
// =============================================================

var title = ui.Label({
  value: 'STUDY AREA AND SELECTED FARM BOUNDARIES',
  style: {
    fontWeight: 'bold',
    fontSize: '16px',
    color: '000000',
    backgroundColor: 'FFFFFF',
    padding: '8px',
    textAlign: 'center',
    stretch: 'horizontal'
  }
});

var subtitle = ui.Label({
  value: 'Kilosa District, Morogoro Region, Tanzania',
  style: {
    fontSize: '13px',
    color: '333333',
    backgroundColor: 'FFFFFF',
    padding: '5px',
    textAlign: 'center',
    stretch: 'horizontal'
  }
});

var titlePanel = ui.Panel({
  widgets: [title, subtitle],
  style: {
    position: 'top-center',
    width: '430px',
    padding: '4px'
  }
});

Map.add(titlePanel);


// =============================================================
// STEP 13: CREATE MAP LEGEND
// =============================================================

var legend = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '10px',
    width: '230px',
    backgroundColor: 'FFFFFF'
  }
});

legend.add(ui.Label({
  value: 'MAP LEGEND',
  style: {
    fontWeight: 'bold',
    fontSize: '14px',
    margin: '0 0 8px 0'
  }
}));

function addLegendItem(color, name) {

  var colorBox = ui.Label({
    style: {
      backgroundColor: color,
      padding: '8px',
      margin: '0 8px 5px 0',
      border: '1px solid black'
    }
  });

  var description = ui.Label({
    value: name,
    style: {
      margin: '0 0 5px 0',
      fontSize: '12px'
    }
  });

  legend.add(ui.Panel({
    widgets: [colorBox, description],
    layout: ui.Panel.Layout.Flow('horizontal')
  }));
}

addLegendItem('#DCE8F5', 'Morogoro Region');
addLegendItem('#FCE8C3', 'Kilosa District');
addLegendItem('#D6EAF8', 'Ward Boundaries');
addLegendItem('#AED6F1', 'Selected Farm Wards');
addLegendItem('#FF0000', 'Farm Boundaries');

legend.add(ui.Label({
  value: 'FARM IDENTIFICATION',
  style: {
    fontWeight: 'bold',
    margin: '10px 0 5px 0',
    fontSize: '12px'
  }
}));

legend.add(ui.Label('F01 - CHANZURU_FARM1'));
legend.add(ui.Label('F02 - CHANZURU_FARM2'));
legend.add(ui.Label('F03 - CHANZURU_FARM3'));
legend.add(ui.Label('F04 - RUDEWA_FARM1'));
legend.add(ui.Label('F05 - RUDEWA_FARM2'));
legend.add(ui.Label('F06 - RUDEWA_FARM3'));
legend.add(ui.Label('F07 - MAGOLE_FARM1'));
legend.add(ui.Label('F08 - MAGOLE_FARM2'));
legend.add(ui.Label('F09 - MAGOLE_FARM3'));

Map.add(legend);


// =============================================================
// STEP 14: NORTH ARROW
// =============================================================

var northArrow = ui.Panel({
  widgets: [
    ui.Label({
      value: 'N',
      style: {
        fontWeight: 'bold',
        fontSize: '18px',
        textAlign: 'center',
        margin: '0'
      }
    }),
    ui.Label({
      value: '▲',
      style: {
        fontSize: '25px',
        color: '000000',
        textAlign: 'center',
        margin: '0'
      }
    })
  ],
  style: {
    position: 'top-right',
    padding: '5px',
    backgroundColor: 'FFFFFF'
  }
});

Map.add(northArrow);



// =============================================================
// STEP 15: SCALE BAR - 5 KM
// =============================================================

// Create a 5 km scale bar using a projected geometry.

var districtCentroid = mvomero.geometry().centroid(1);

var centerCoords = districtCentroid.coordinates();

centerCoords.evaluate(function(coords) {

  if (!coords || coords.length < 2) {
    print('ERROR: District geometry is empty or invalid.');
    return;
  }

  var lon = coords[0];
  var lat = coords[1];

  // Convert the centre longitude to an approximate UTM zone.
  var zone = Math.floor((lon + 180) / 6) + 1;

  var epsg = 'EPSG:327' + zone;

  // Create a 5 km line in UTM metres.
  var centerPoint = ee.Geometry.Point([lon, lat]);

  var projectedPoint = centerPoint.transform(epsg, 1);

  var xy = projectedPoint.coordinates();

  xy.evaluate(function(pointCoords) {

    if (!pointCoords || pointCoords.length < 2) {
      print('ERROR: Could not calculate scale bar coordinates.');
      return;
    }

    var x = pointCoords[0];
    var y = pointCoords[1];

    var scaleLine = ee.Geometry.LineString([
      [x, y],
      [x + 5000, y]
    ], ee.Projection(epsg), false);

    var scaleBar = ee.FeatureCollection([
      ee.Feature(scaleLine)
    ]);

    Map.addLayer(
      scaleBar.style({
        color: '000000',
        width: 4
      }),
      {},
      '5 km Scale Bar'
    );

    print('Scale bar successfully created: 5 km');
  });
});


// =============================================================
// STEP 16: MAP INFORMATION AND DATA SOURCES
// =============================================================

var information = ui.Panel({
  style: {
    position: 'bottom-right',
    padding: '8px',
    width: '265px',
    backgroundColor: 'FFFFFF'
  }
});

information.add(ui.Label({
  value: 'MAP INFORMATION',
  style: {
    fontWeight: 'bold',
    fontSize: '13px',
    margin: '0 0 6px 0'
  }
}));

information.add(ui.Label(
  'Coordinate Reference System: WGS 84 (EPSG:4326)',
  {fontSize: '11px'}
));

information.add(ui.Label(
  'Region and district: FAO GAUL 2025',
  {fontSize: '11px'}
));

information.add(ui.Label(
  'Ward boundaries: tz_wards_2022_gee',
  {fontSize: '11px'}
));

information.add(ui.Label(
  'Farm boundaries: Manually delineated farm polygons',
  {fontSize: '11px'}
));

information.add(ui.Label(
  'Platform: Google Earth Engine',
  {fontSize: '11px'}
));

information.add(ui.Label(
  'Map date: 2026',
  {fontSize: '11px'}
));

Map.add(information);


// =============================================================
// STEP 17: PRINT FINAL INFORMATION
// =============================================================

print('====================================');
print('AGE 418 STUDY AREA MAP');
print('====================================');

print('Study region: Morogoro');
print('Study district: Kilosa');
print('Farm count:', farms.size());
print('Ward count:', mvomeroWards.size());
print('Selected farm wards:', farmWards.size());

print('Farm area information:', farms.map(function(f) {
  return f.set({
    Area_ha: f.geometry().area(1).divide(10000),
    Area_acres: f.geometry().area(1).divide(4046.856)
  });
}));
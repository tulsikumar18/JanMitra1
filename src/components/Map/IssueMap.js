import React, { useState, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import { MAP_CONFIG, ISSUE_STATUS } from '../../config/constants';

export default function IssueMap({ 
  issues = [], 
  onMarkerPress, 
  onMapPress, 
  selectedLocation,
  showUserLocation = true,
  editable = false,
}) {
  const mapRef = useRef(null);
  const [region, setRegion] = useState({
    latitude: MAP_CONFIG.DEFAULT_LATITUDE,
    longitude: MAP_CONFIG.DEFAULT_LONGITUDE,
    latitudeDelta: MAP_CONFIG.DEFAULT_DELTA,
    longitudeDelta: MAP_CONFIG.DEFAULT_DELTA,
  });

  const handleMapPress = (event) => {
    if (editable && onMapPress) {
      onMapPress(event.nativeEvent.coordinate);
    }
  };

  const getMarkerColor = (status) => {
    return MAP_CONFIG.MARKER_COLORS[status] || MAP_CONFIG.MARKER_COLORS[ISSUE_STATUS.OPEN];
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={region}
        onRegionChangeComplete={setRegion}
        onPress={handleMapPress}
        showsUserLocation={showUserLocation}
        showsMyLocationButton={true}
        mapType="none"
      >
        {/* OpenStreetMap Tiles - Using Carto CDN (no User-Agent required) */}
        <UrlTile
          urlTemplate="https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png"
          maximumZ={19}
          flipY={false}
        />

        {issues.map((issue) => (
          <Marker
            key={issue.id}
            coordinate={{
              latitude: parseFloat(issue.latitude),
              longitude: parseFloat(issue.longitude),
            }}
            pinColor={getMarkerColor(issue.status)}
            onPress={() => onMarkerPress && onMarkerPress(issue)}
          />
        ))}

        {selectedLocation && (
          <Marker
            coordinate={selectedLocation}
            pinColor="#3B82F6"
            draggable={editable}
            onDragEnd={(e) => onMapPress && onMapPress(e.nativeEvent.coordinate)}
          />
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
});

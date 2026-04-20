// ========== شريط معلومات الخريطة (Map Info Panel) ==========

let currentLayerName = 'Google Earth';

function initMapInfo() {
    if (!map) return;
    
    // تحديث المعلومات عند تحريك الخريطة
    map.on('mousemove', updateMouseCoordinates);
    map.on('zoomend', updateZoomInfo);
    map.on('moveend', updateZoomInfo);
    
    // تحديث المعلومات الأولية
    updateZoomInfo();
}

function updateMouseCoordinates(e) {
    const latElem = document.getElementById('infoLat');
    const lngElem = document.getElementById('infoLng');
    
    if (latElem && lngElem && e.latlng) {
        latElem.textContent = e.latlng.lat.toFixed(6);
        lngElem.textContent = e.latlng.lng.toFixed(6);
    }
}

function updateZoomInfo() {
    const zoomElem = document.getElementById('infoZoom');
    const layerElem = document.getElementById('infoLayer');
    const scaleElem = document.getElementById('infoScale');
    
    if (zoomElem && map) {
        zoomElem.textContent = map.getZoom();
    }
    
    if (layerElem) {
        layerElem.textContent = currentLayerName;
    }
    
    if (scaleElem && map) {
        const zoom = map.getZoom();
        let scale;
        
        if (zoom >= 18) scale = '1:500';
        else if (zoom >= 16) scale = '1:1,000';
        else if (zoom >= 14) scale = '1:5,000';
        else if (zoom >= 12) scale = '1:25,000';
        else if (zoom >= 10) scale = '1:100,000';
        else if (zoom >= 8) scale = '1:500,000';
        else if (zoom >= 6) scale = '1:2,000,000';
        else scale = '1:10,000,000';
        
        scaleElem.textContent = scale;
    }
}

function updateLayerName(name) {
    currentLayerName = name;
    const layerElem = document.getElementById('infoLayer');
    if (layerElem) {
        layerElem.textContent = name;
    }
}

// استدعاء التهيئة
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initMapInfo, 500);
});
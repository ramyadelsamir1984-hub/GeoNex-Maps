// إدارة التخزين
const STORAGE_KEYS = {
    DRAWINGS: 'drawings',
    IMAGES: 'images',
    LOCATIONS: 'smart_map_locations',
    DRAWING_LAYERS: 'drawingData'
};

function saveLocation(location) {
    let locations = getSavedLocations();
    locations.push(location);
    localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(locations));
}

function getSavedLocations() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCATIONS)) || [];
}

function deleteLocation(index) {
    let locations = getSavedLocations();
    locations.splice(index, 1);
    localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(locations));
}

function clearAllData() {
    if (confirm('هل أنت متأكد من حذف جميع البيانات؟')) {
        Object.values(STORAGE_KEYS).forEach(key => {
            localStorage.removeItem(key);
        });
        alert('تم حذف جميع البيانات');
        window.location.reload();
    }
}

function getStorageStats() {
    return {
        drawings: JSON.parse(localStorage.getItem(STORAGE_KEYS.DRAWINGS))?.length || 0,
        images: JSON.parse(localStorage.getItem(STORAGE_KEYS.IMAGES))?.length || 0,
        locations: getSavedLocations().length,
        drawingLayers: localStorage.getItem(STORAGE_KEYS.DRAWING_LAYERS) ? 1 : 0
    };
}
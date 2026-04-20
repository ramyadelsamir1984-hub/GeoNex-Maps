// ========== جدول الطبقات (Layer Table) ==========

function refreshLayerTable() {
    const tbody = document.getElementById('layerTableBody');
    if (!tbody) return;
    
    if (!addedLayers || addedLayers.length === 0) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="6">لا توجد طبقات مضافة</td></tr>';
        return;
    }
    
    tbody.innerHTML = addedLayers.map((layer, index) => `
        <tr data-layer-id="${layer.id}">
            <td>${index + 1}</td>
            <td>${layer.name}</td>
            <td>${getLayerTypeText(layer.type)}</td>
            <td>
                <input type="range" min="0" max="100" value="100" class="opacity-slider" data-id="${layer.id}">
            </td>
            <td>
                <div class="layer-table-actions">
                    <i class="fas ${layer.visible ? 'fa-eye' : 'fa-eye-slash'} layer-visibility-icon ${!layer.visible ? 'hidden' : ''}" 
                       data-id="${layer.id}" title="إظهار/إخفاء"></i>
                </div>
            </td>
            <td>
                <div class="layer-table-actions">
                    <i class="fas fa-trash-alt layer-delete-icon" data-id="${layer.id}" title="حذف"></i>
                </div>
            </td>
        </tr>
    `).join('');
    
    // إضافة أحداث التحكم في الشفافية
    document.querySelectorAll('.opacity-slider').forEach(slider => {
        slider.addEventListener('input', (e) => {
            const id = parseInt(slider.dataset.id);
            const opacity = slider.value / 100;
            const layerData = addedLayers.find(l => l.id === id);
            if (layerData && layerData.layer) {
                layerData.layer.setStyle({ opacity: opacity, fillOpacity: opacity * 0.7 });
            }
        });
    });
    
    // إضافة أحداث إظهار/إخفاء
    document.querySelectorAll('.layer-visibility-icon').forEach(icon => {
        icon.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(icon.dataset.id);
            const layerData = addedLayers.find(l => l.id === id);
            if (layerData) {
                if (layerData.visible) {
                    map.removeLayer(layerData.layer);
                    layerData.visible = false;
                    icon.classList.add('hidden');
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                } else {
                    layerData.layer.addTo(map);
                    layerData.visible = true;
                    icon.classList.remove('hidden');
                    icon.classList.remove('fa-eye-slash');
                    icon.classList.add('fa-eye');
                }
                refreshLayerTable();
                updateLayersListUI();
            }
        });
    });
    
    // إضافة أحداث الحذف
    document.querySelectorAll('.layer-delete-icon').forEach(icon => {
        icon.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(icon.dataset.id);
            const index = addedLayers.findIndex(l => l.id === id);
            if (index !== -1) {
                map.removeLayer(addedLayers[index].layer);
                addedLayers.splice(index, 1);
                refreshLayerTable();
                updateLayersListUI();
                showLayerMessage('تم حذف الطبقة');
            }
        });
    });
}

function getLayerTypeText(type) {
    switch(type) {
        case 'geojson': return 'GeoJSON';
        case 'kml': return 'KML/KMZ';
        case 'shp': return 'Shapefile';
        default: return 'طبقة';
    }
}

// إغلاق جدول الطبقات
document.getElementById('closeLayerTable')?.addEventListener('click', () => {
    document.getElementById('layerTableContainer').style.display = 'none';
});

// تحديث الجدول عند إضافة طبقة جديدة
function updateLayerTableOnAdd() {
    refreshLayerTable();
}

// ربط التحديث بدالة إضافة الطبقة الموجودة
if (typeof addGeoJsonToMap === 'function') {
    const originalAddGeoJson = addGeoJsonToMap;
    window.addGeoJsonToMap = function(geojson, fileName) {
        originalAddGeoJson(geojson, fileName);
        setTimeout(refreshLayerTable, 100);
    };
}
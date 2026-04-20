let map;
let currentLayer = null;
let currentLocationMarker = null;
let currentLocationCircle = null;
let currentLocationTimeout = null;
let miniMap = null;
let currentMiniMapLayer = null;
let currentActiveLayer = 'satellite';
let addedLayers = [];
let nextLayerId = 1;

// متغيرات الكاميرا
let imageMarkers = [];

const layers = {
    satellite: L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '&copy; Google Earth',
        maxZoom: 20
    }),
    street: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap',
        subdomains: 'abcd',
        maxZoom: 19
    }),
    terrain: L.tileLayer('https://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}', {
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '&copy; Google Terrain',
        maxZoom: 20
    }),
    dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap',
        subdomains: 'abcd',
        maxZoom: 19
    })
};

const miniMapLayers = {
    satellite: L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        maxZoom: 20
    }),
    street: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd',
        maxZoom: 19
    }),
    terrain: L.tileLayer('https://{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}', {
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        maxZoom: 20
    }),
    dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd',
        maxZoom: 19
    })
};

function initMap(lat = 24.7136, lng = 46.6753, zoom = 13) {
    currentLayer = layers.satellite;
    map = L.map('map', {
        zoomControl: false  // إخفاء أزرار الزوم الافتراضية
    }).setView([lat, lng], zoom);
    currentLayer.addTo(map);
    addMiniMap('satellite');
}

function addMiniMap(layerType = 'satellite') {
    const miniMapLayer = miniMapLayers[layerType];
    currentMiniMapLayer = layerType;
    const miniMapOptions = {
        position: 'bottomright',
        width: 120,
        height: 120,
        collapsedWidth: 40,
        collapsedHeight: 40,
        zoomLevelOffset: -4,
        zoomLevelFixed: false,
        centerFixed: false,
        zoomAnimation: true,
        toggleDisplay: true,
        autoToggleDisplay: false,
        minimized: false,
        aimingRectOptions: {
            color: '#3498db',
            weight: 2,
            fillOpacity: 0.15,
            fillColor: '#3498db'
        },
        mapOptions: {
            zoomControl: false,
            attributionControl: false,
            dragging: false,
            touchZoom: false,
            scrollWheelZoom: false
        }
    };
    miniMap = new L.Control.MiniMap(miniMapLayer, miniMapOptions).addTo(map);
    map.on('moveend zoomend', function () {
        if (miniMap && miniMap._update) miniMap._update();
    });
}

function updateMiniMapLayer(layerType) {
    if (miniMap && currentMiniMapLayer !== layerType) {
        map.removeControl(miniMap);
        const newLayer = miniMapLayers[layerType];
        if (newLayer) {
            currentMiniMapLayer = layerType;
            const miniMapOptions = {
                position: 'bottomright',
                width: 120,
                height: 120,
                collapsedWidth: 40,
                collapsedHeight: 40,
                zoomLevelOffset: -4,
                zoomLevelFixed: false,
                centerFixed: false,
                zoomAnimation: true,
                toggleDisplay: true,
                autoToggleDisplay: false,
                minimized: false,
                aimingRectOptions: {
                    color: '#3498db',
                    weight: 2,
                    fillOpacity: 0.15,
                    fillColor: '#3498db'
                },
                mapOptions: {
                    zoomControl: false,
                    attributionControl: false,
                    dragging: false,
                    touchZoom: false,
                    scrollWheelZoom: false
                }
            };
            miniMap = new L.Control.MiniMap(newLayer, miniMapOptions).addTo(map);
            map.on('moveend zoomend', function () {
                if (miniMap && miniMap._update) miniMap._update();
            });
        }
    }
}

function updateActiveMenuItem(layerName) {
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
    const activeItem = document.querySelector(`.menu-item[data-layer="${layerName}"]`);
    if (activeItem) activeItem.classList.add('active');
    currentActiveLayer = layerName;
}

function changeLayer(layerName) {
    if (currentLayer) map.removeLayer(currentLayer);
    currentLayer = layers[layerName];
    currentLayer.addTo(map);
    updateMiniMapLayer(layerName);
    updateActiveMenuItem(layerName);
}

function toggleMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('layersMenu');
    const button = document.getElementById('layersItem');
    if (menu) {
        menu.classList.toggle('show');
        if (button) button.classList.toggle('active');
        if (button && menu.classList.contains('show')) {
            const buttonRect = button.getBoundingClientRect();
            menu.style.position = 'absolute';
            menu.style.top = (buttonRect.bottom + window.scrollY + 5) + 'px';
            menu.style.left = (buttonRect.left + window.scrollX) + 'px';
            menu.style.width = buttonRect.width + 'px';
        }
    }
}

document.addEventListener('click', function (event) {
    const menu = document.getElementById('layersMenu');
    const btn = document.getElementById('layersItem');
    if (menu && btn && !btn.contains(event.target) && !menu.contains(event.target)) {
        menu.classList.remove('show');
        btn.classList.remove('active');
    }
});

function getMyLocation() {
    if (!navigator.geolocation) {
        alert("المتصفح لا يدعم تحديد الموقع");
        return;
    }
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'location-loading';
    loadingMsg.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري تحديد موقعك...';
    document.body.appendChild(loadingMsg);
    setTimeout(() => loadingMsg.remove(), 2000);
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            const accuracy = position.coords.accuracy;
            if (currentLocationMarker) map.removeLayer(currentLocationMarker);
            if (currentLocationCircle) map.removeLayer(currentLocationCircle);
            if (currentLocationTimeout) clearTimeout(currentLocationTimeout);
            currentLocationMarker = L.marker([lat, lng]).addTo(map);
            currentLocationCircle = L.circle([lat, lng], {
                radius: accuracy,
                color: '#e74c3c',
                fillColor: '#e74c3c',
                fillOpacity: 0.15,
                weight: 2
            }).addTo(map);
            currentLocationMarker.bindPopup(`<strong>📍 موقعك الحالي</strong><br>خط العرض: ${lat.toFixed(6)}<br>خط الطول: ${lng.toFixed(6)}`).openPopup();
            map.setView([lat, lng], 15);
            currentLocationTimeout = setTimeout(() => {
                if (currentLocationMarker) map.removeLayer(currentLocationMarker);
                if (currentLocationCircle) map.removeLayer(currentLocationCircle);
                currentLocationMarker = null;
                currentLocationCircle = null;
            }, 10000);
        },
        (error) => alert("❌ حدث خطأ في تحديد موقعك"),
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

function saveProfileImage(imageData) {
    const currentUserEmail = localStorage.getItem('currentUser');
    if (currentUserEmail) localStorage.setItem(`profileImage_${currentUserEmail}`, imageData);
}

function loadProfileImage() {
    const currentUserEmail = localStorage.getItem('currentUser');
    if (currentUserEmail) {
        const imageData = localStorage.getItem(`profileImage_${currentUserEmail}`);
        const avatarImage = document.getElementById('avatarImage');
        const avatarInitials = document.getElementById('avatarInitials');
        if (imageData) {
            avatarImage.src = imageData;
            avatarImage.style.display = 'block';
            avatarInitials.style.display = 'none';
        }
    }
}

function uploadProfileImage() {
    const input = document.getElementById('profileImageInput');
    input.click();
    input.onchange = function (e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function (event) {
                const imageData = event.target.result;
                const avatarImage = document.getElementById('avatarImage');
                const avatarInitials = document.getElementById('avatarInitials');
                avatarImage.src = imageData;
                avatarImage.style.display = 'block';
                avatarInitials.style.display = 'none';
                saveProfileImage(imageData);
            };
            reader.readAsDataURL(file);
        }
    };
}

function loadUserData() {
    const users = JSON.parse(localStorage.getItem('geonex_users')) || [];
    const currentUserEmail = localStorage.getItem('currentUser');
    if (currentUserEmail) {
        const user = users.find(u => u.email === currentUserEmail);
        if (user) {
            const geonexText = document.querySelector('.geonex-text');
            const mapsText = document.querySelector('.maps-text');
            if (geonexText && mapsText) {
                if (user.name) {
                    const nameParts = user.name.split(' ');
                    if (nameParts.length >= 2) {
                        mapsText.textContent = nameParts[0];
                        geonexText.textContent = nameParts.slice(1).join(' ');
                    } else {
                        mapsText.textContent = user.name;
                        geonexText.textContent = '';
                    }
                } else {
                    mapsText.textContent = 'Maps';
                    geonexText.textContent = 'GeoNex';
                }
            }
            const avatarInitials = document.getElementById('avatarInitials');
            if (avatarInitials) {
                const name = user.name || user.username || 'GeoNex';
                avatarInitials.textContent = name.substring(0, 2).toUpperCase();
            }
        }
    }
    loadProfileImage();
}

// ========== دوال إضافة الطبقات ==========

function openLayerFileDialog() {
    document.getElementById('layerFileInput').click();
}

function showLayerMessage(msg, isError = false) {
    const div = document.createElement('div');
    div.className = 'location-loading';
    div.style.background = isError ? 'rgba(220, 53, 69, 0.9)' : 'rgba(0, 0, 0, 0.8)';
    div.innerHTML = `<i class="fas ${isError ? 'fa-exclamation-triangle' : 'fa-check-circle'}"></i> ${msg}`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

function addGeoJsonToMap(geojson, fileName) {
    if (!geojson || !geojson.features || geojson.features.length === 0) {
        showLayerMessage('الملف لا يحتوي على بيانات صالحة', true);
        return;
    }

    const randomColor = '#' + Math.floor(Math.random() * 16777215).toString(16);

    const layer = L.geoJSON(geojson, {
        style: {
            color: randomColor,
            weight: 3,
            fillOpacity: 0.4,
            opacity: 0.8
        },
        onEachFeature: function (feature, layer) {
            if (feature && feature.properties) {
                let popupContent = '<div style="direction: rtl; text-align: right;">';
                Object.entries(feature.properties).forEach(([key, value]) => {
                    popupContent += `<strong>${key}:</strong> ${value}<br>`;
                });
                popupContent += '</div>';
                layer.bindPopup(popupContent);
            }
        }
    }).addTo(map);

    const layerId = nextLayerId++;
    addedLayers.push({
        id: layerId,
        layer: layer,
        name: fileName,
        type: 'geojson',
        visible: true
    });

    updateLayersListUI();
    map.fitBounds(layer.getBounds());
    showLayerMessage(`تم إضافة ${fileName} بنجاح`);
}

function loadGeoJSON(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const geojson = JSON.parse(e.target.result);
            addGeoJsonToMap(geojson, file.name);
        } catch (error) {
            showLayerMessage('خطأ في قراءة ملف GeoJSON', true);
        }
    };
    reader.readAsText(file);
}

function loadKML(file) {
    const url = URL.createObjectURL(file);

    if (typeof omnivore !== 'undefined') {
        const layer = omnivore.kml(url).addTo(map);
        layer.on('ready', function () {
            URL.revokeObjectURL(url);
            const layerId = nextLayerId++;
            addedLayers.push({
                id: layerId,
                layer: layer,
                name: file.name,
                type: 'kml',
                visible: true
            });
            updateLayersListUI();
            try {
                map.fitBounds(layer.getBounds());
            } catch (e) { }
            showLayerMessage(`تم إضافة ${file.name} بنجاح`);
        });
        layer.on('error', function () {
            URL.revokeObjectURL(url);
            showLayerMessage('خطأ في قراءة ملف KML', true);
        });
    } else {
        showLayerMessage('مكتبة قراءة KML غير متوفرة', true);
    }
}

async function loadSHP(file) {
    if (typeof shp === 'undefined') {
        showLayerMessage('مكتبة قراءة Shapefile غير متوفرة', true);
        return;
    }

    try {
        const arrayBuffer = await file.arrayBuffer();
        const geojson = await shp(arrayBuffer);

        if (!geojson) {
            showLayerMessage('الملف لا يحتوي على بيانات صالحة', true);
            return;
        }

        if (Array.isArray(geojson)) {
            geojson.forEach((layer, index) => {
                if (layer && layer.features && layer.features.length > 0) {
                    addGeoJsonToMap(layer, `${file.name.replace('.zip', '')}_${index + 1}`);
                }
            });
        } else {
            if (geojson.features && geojson.features.length > 0) {
                addGeoJsonToMap(geojson, file.name.replace('.zip', ''));
            } else {
                showLayerMessage('الملف لا يحتوي على بيانات جغرافية صالحة', true);
            }
        }
    } catch (error) {
        console.error(error);
        showLayerMessage('خطأ في قراءة ملف Shapefile. تأكد من وجود .shp, .shx, .dbf داخل ZIP', true);
    }
}

function handleLayerFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const fileName = file.name;
    const extension = fileName.split('.').pop().toLowerCase();

    showLayerMessage(`جاري تحميل ${fileName}...`);

    if (extension === 'geojson' || extension === 'json') {
        loadGeoJSON(file);
    } else if (extension === 'kml' || extension === 'kmz') {
        loadKML(file);
    } else if (extension === 'zip') {
        loadSHP(file);
    } else {
        showLayerMessage('نوع الملف غير مدعوم. الأنواع المدعومة: GeoJSON, KML, KMZ, ZIP', true);
    }

    event.target.value = '';
}

function updateLayersListUI() {
    const container = document.getElementById('layersListContent');
    if (!container) return;

    if (addedLayers.length === 0) {
        container.innerHTML = '<div class="empty-layers">لا توجد طبقات مضافة</div>';
        return;
    }

    container.innerHTML = addedLayers.map(layer => `
        <div class="layer-item ${layer.visible ? 'visible' : ''}" data-id="${layer.id}">
            <div class="layer-info">
                <i class="fas ${layer.type === 'geojson' ? 'fa-map' : 'fa-location-dot'}"></i>
                <span class="layer-name">${layer.name}</span>
            </div>
            <div class="layer-actions">
                <i class="fas ${layer.visible ? 'fa-eye' : 'fa-eye-slash'} toggle-visibility" data-id="${layer.id}" title="إظهار/إخفاء"></i>
                <i class="fas fa-trash-alt remove-layer" data-id="${layer.id}" title="حذف"></i>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.toggle-visibility').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            const layerData = addedLayers.find(l => l.id === id);
            if (layerData) {
                if (layerData.visible) {
                    map.removeLayer(layerData.layer);
                    layerData.visible = false;
                } else {
                    layerData.layer.addTo(map);
                    layerData.visible = true;
                }
                updateLayersListUI();
            }
        });
    });

    document.querySelectorAll('.remove-layer').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            const index = addedLayers.findIndex(l => l.id === id);
            if (index !== -1) {
                map.removeLayer(addedLayers[index].layer);
                addedLayers.splice(index, 1);
                updateLayersListUI();
                showLayerMessage('تم حذف الطبقة');
            }
        });
    });
}

document.getElementById('closeLayersList')?.addEventListener('click', () => {
    document.getElementById('addedLayersList')?.classList.remove('show');
});

window.showMessage = function (msg, isError = false) {
    const div = document.createElement('div');
    div.className = 'drawing-info';
    div.style.background = isError ? 'rgba(220, 53, 69, 0.9)' : 'rgba(0, 0, 0, 0.8)';
    div.innerHTML = '<i class="fas fa-info-circle"></i> ' + msg;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 2000);
};

// ========== دوال الكاميرا ==========

async function openCamera() {
    try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            showMessage('المتصفح لا يدعم الكاميرا', true);
            return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: true,
            audio: false 
        });

        const video = document.createElement('video');
        video.srcObject = stream;
        video.setAttribute('playsinline', true);
        video.style.position = 'fixed';
        video.style.top = '0';
        video.style.left = '0';
        video.style.width = '100%';
        video.style.height = '100%';
        video.style.objectFit = 'cover';
        video.style.zIndex = '2000';
        video.style.backgroundColor = '#000';
        
        const controls = document.createElement('div');
        controls.style.position = 'fixed';
        controls.style.bottom = '30px';
        controls.style.left = '0';
        controls.style.right = '0';
        controls.style.display = 'flex';
        controls.style.gap = '20px';
        controls.style.justifyContent = 'center';
        controls.style.zIndex = '2001';
        controls.style.padding = '15px';
        
        const captureBtn = document.createElement('button');
        captureBtn.innerHTML = '<i class="fas fa-camera"></i> تصوير';
        captureBtn.style.background = '#4ade80';
        captureBtn.style.border = 'none';
        captureBtn.style.padding = '12px 30px';
        captureBtn.style.borderRadius = '50px';
        captureBtn.style.fontSize = '16px';
        captureBtn.style.fontWeight = 'bold';
        captureBtn.style.color = '#0a2b4e';
        captureBtn.style.cursor = 'pointer';
        
        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '<i class="fas fa-times"></i> إغلاق';
        closeBtn.style.background = '#ef4444';
        closeBtn.style.border = 'none';
        closeBtn.style.padding = '12px 30px';
        closeBtn.style.borderRadius = '50px';
        closeBtn.style.fontSize = '16px';
        closeBtn.style.fontWeight = 'bold';
        closeBtn.style.color = 'white';
        closeBtn.style.cursor = 'pointer';
        
        controls.appendChild(captureBtn);
        controls.appendChild(closeBtn);
        
        document.body.appendChild(video);
        document.body.appendChild(controls);
        
        await video.play();
        
        const capturePhoto = () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            const imageData = canvas.toDataURL('image/jpeg', 0.9);
            
            stream.getTracks().forEach(track => track.stop());
            video.remove();
            controls.remove();
            
            showImagePreview(imageData);
        };
        
        const closeCamera = () => {
            stream.getTracks().forEach(track => track.stop());
            video.remove();
            controls.remove();
        };
        
        captureBtn.onclick = capturePhoto;
        closeBtn.onclick = closeCamera;
        
    } catch (error) {
        console.error('Camera error:', error);
        if (error.name === 'NotAllowedError') {
            showMessage('الرجاء السماح بتصريح استخدام الكاميرا', true);
        } else if (error.name === 'NotFoundError') {
            showMessage('لا توجد كاميرا متصلة بالجهاز', true);
        } else {
            showMessage('حدث خطأ في فتح الكاميرا', true);
        }
    }
}

function showImagePreview(imageData) {
    const modal = document.createElement('div');
    modal.className = 'image-preview-modal';
    
    modal.innerHTML = `
        <div class="image-preview-content">
            <img src="${imageData}" alt="الصورة الملتقطة">
            <div class="image-preview-buttons">
                <button class="btn-save-image">✅ حفظ على الخريطة</button>
                <button class="btn-cancel-image">❌ إلغاء</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('.btn-save-image').onclick = () => {
        showMessage('الرجاء النقر على الخريطة لوضع الصورة');
        modal.remove();
        
        map.once('click', (e) => {
            const { lat, lng } = e.latlng;
            addImageToMap(imageData, lat, lng);
        });
    };
    
    modal.querySelector('.btn-cancel-image').onclick = () => {
        modal.remove();
    };
}

function addImageToMap(imageData, lat, lng) {
    const now = new Date();
    const dateStr = now.toLocaleString('ar-SA');
    
    const popupContent = `
        <div class="image-marker-popup">
            <div class="popup-title">📸 صورة مضافة</div>
            <img src="${imageData}" alt="صورة" style="max-width: 200px; max-height: 150px;">
            <div class="popup-date">${dateStr}</div>
            <button class="delete-image-btn">🗑️ حذف الصورة</button>
        </div>
    `;
    
    const imageIcon = L.divIcon({
        className: 'custom-image-icon',
        html: '<div style="background: #0a2b4e; border-radius: 50%; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border: 2px solid #4ade80; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"><i class="fas fa-camera" style="color: white; font-size: 16px;"></i></div>',
        iconSize: [36, 36],
        popupAnchor: [0, -18]
    });
    
    const marker = L.marker([lat, lng], { icon: imageIcon }).addTo(map);
    
    marker.bindPopup(popupContent, { maxWidth: 250 });
    
    const imageDataObj = {
        id: Date.now(),
        marker: marker,
        imageData: imageData,
        lat: lat,
        lng: lng,
        date: dateStr
    };
    
    imageMarkers.push(imageDataObj);
    
    marker.on('popupopen', () => {
        setTimeout(() => {
            const deleteBtn = document.querySelector('.delete-image-btn');
            if (deleteBtn) {
                deleteBtn.onclick = () => {
                    deleteImageFromMap(imageDataObj.id);
                };
            }
        }, 100);
    });
    
    marker.openPopup();
    showMessage('تم إضافة الصورة إلى الخريطة');
    saveImagesToLocalStorage();
}

function deleteImageFromMap(imageId) {
    const index = imageMarkers.findIndex(img => img.id === imageId);
    if (index !== -1) {
        map.removeLayer(imageMarkers[index].marker);
        imageMarkers.splice(index, 1);
        showMessage('تم حذف الصورة من الخريطة');
        saveImagesToLocalStorage();
    }
}

function saveImagesToLocalStorage() {
    const currentUserEmail = localStorage.getItem('currentUser');
    if (currentUserEmail) {
        const imagesToSave = imageMarkers.map(img => ({
            id: img.id,
            imageData: img.imageData,
            lat: img.lat,
            lng: img.lng,
            date: img.date
        }));
        localStorage.setItem(`mapImages_${currentUserEmail}`, JSON.stringify(imagesToSave));
    }
}

function loadImagesFromLocalStorage() {
    const currentUserEmail = localStorage.getItem('currentUser');
    if (currentUserEmail) {
        const savedImages = localStorage.getItem(`mapImages_${currentUserEmail}`);
        if (savedImages) {
            const images = JSON.parse(savedImages);
            images.forEach(img => {
                addImageToMap(img.imageData, img.lat, img.lng);
            });
        }
    }
}



// زر Dashboard - الانتقال إلى لوحة التحكم
document.getElementById('dashboardBtn')?.addEventListener('click', () => {
    window.location.href = 'dashboard.html';
});
// ========== مقياس الرسم - ديناميكي بشكل كلاسيكي ==========

function initScaleControl() {
    updateScale();
    map.on('zoomend moveend', updateScale);
    map.whenReady(updateScale);
}

function updateScale() {
    if (!map) return;
    
    const center = map.getCenter();
    const lat = center.lat;
    const mapWidth = map.getSize().x;
    const bounds = map.getBounds();
    const lngDiff = bounds.getEast() - bounds.getWest();
    
    const kmPerDegree = 111.32;
    const kmPerPixel = (lngDiff * kmPerDegree * Math.cos(lat * Math.PI / 180)) / mapWidth;
    const barWidthPx = 100;
    let distanceKm = kmPerPixel * barWidthPx;
    
    let displayValue, unit;
    
    if (distanceKm >= 1) {
        if (distanceKm >= 10) {
            displayValue = Math.round(distanceKm);
        } else {
            displayValue = Math.round(distanceKm * 10) / 10;
        }
        unit = 'km';
    } else {
        displayValue = Math.round(distanceKm * 1000);
        unit = 'm';
    }
    
    const scaleText = document.getElementById('scaleText');
    const scaleLine = document.getElementById('scaleLine');
    
    if (scaleText) {
        scaleText.textContent = `${displayValue} ${unit}`;
    }
    
    if (scaleLine) {
        scaleLine.style.width = barWidthPx + 'px';
    }
}

// ========== أزرار التكبير والتصغير المخصصة ==========
function initCustomZoomButtons() {
    const zoomInBtn = document.getElementById('zoomInBtn');
    const zoomOutBtn = document.getElementById('zoomOutBtn');
    
    if (zoomInBtn && map) {
        zoomInBtn.addEventListener('click', () => {
            map.zoomIn();
        });
    }
    
    if (zoomOutBtn && map) {
        zoomOutBtn.addEventListener('click', () => {
            map.zoomOut();
        });
    }
}

// ========== بدء التشغيل ==========
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    loadUserData();
    updateActiveMenuItem('satellite');
    
    // تهيئة مقياس الرسم
    initScaleControl();
    
    // تهيئة أزرار التكبير والتصغير المخصصة
    initCustomZoomButtons();

    document.getElementById('userAvatar')?.addEventListener('click', uploadProfileImage);
    document.getElementById('layersItem')?.addEventListener('click', toggleMenu);
    document.getElementById('addLayerItem')?.addEventListener('click', openLayerFileDialog);
    document.getElementById('myLocationItem')?.addEventListener('click', getMyLocation);
    document.getElementById('logoutItem')?.addEventListener('click', () => window.location.href = 'login.html');
    document.getElementById('logoItem')?.addEventListener('click', () => map.setView([24.7136, 46.6753], 13));
    document.getElementById('layerFileInput')?.addEventListener('change', handleLayerFile);
    
    document.getElementById('cameraItem')?.addEventListener('click', openCamera);
    loadImagesFromLocalStorage();

    document.querySelectorAll('.menu-item').forEach(btn => {
        btn.onclick = () => {
            changeLayer(btn.dataset.layer);
            document.getElementById('layersMenu')?.classList.remove('show');
            document.getElementById('layersItem')?.classList.remove('active');
        };
    });

    if (typeof initDrawingTools === 'function') {
        initDrawingTools();
    }
    if (typeof bindDrawingEvents === 'function') {
        bindDrawingEvents();
    }

    if (typeof bindMeasureEvents === 'function') {
        bindMeasureEvents();
    }
});
// ========== ربط أزرار البحث ==========
function bindSearchEvents() {
    const searchBtn = document.getElementById('searchLocationBtn');
    const closeSearchBtn = document.getElementById('closeSearchBtn');
    const searchContainer = document.getElementById('searchContainer');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (searchContainer) {
                const isVisible = searchContainer.style.display === 'block';
                searchContainer.style.display = isVisible ? 'none' : 'block';
                if (!isVisible) {
                    const searchInput = document.getElementById('searchInput');
                    if (searchInput) searchInput.focus();
                }
            }
        });
    }
    
    if (closeSearchBtn && searchContainer) {
        closeSearchBtn.addEventListener('click', () => {
            searchContainer.style.display = 'none';
        });
    }
    
    // إغلاق البحث عند النقر خارجها
    document.addEventListener('click', (e) => {
        if (searchContainer && searchBtn) {
            if (!searchContainer.contains(e.target) && !searchBtn.contains(e.target)) {
                searchContainer.style.display = 'none';
            }
        }
    });
}

// استدعاء الدالة بعد تحميل الخريطة
if (typeof map !== 'undefined') {
    setTimeout(bindSearchEvents, 1000);
}
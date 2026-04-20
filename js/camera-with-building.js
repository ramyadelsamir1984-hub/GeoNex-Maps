// ========== كاميرا المباني - تصوير + بيانات المبنى ==========

let cameraStream = null;
let currentPhotoData = null;
let imageMarkers = imageMarkers || [];

function initCameraWithBuilding() {
    const cameraBtn = document.getElementById('cameraItem');
    if (cameraBtn) {
        cameraBtn.onclick = openBuildingCamera;
    }
}

async function openBuildingCamera() {
    try {
        // فتح الكاميرا
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: "environment" }, 
            audio: false 
        });
        
        cameraStream = stream;
        
        // إنشاء نافذة الكاميرا
        const modal = document.createElement('div');
        modal.id = 'cameraModal';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: black; z-index: 10000;
        `;
        
        const video = document.createElement('video');
        video.srcObject = stream;
        video.autoplay = true;
        video.playsInline = true;
        video.style.cssText = `
            width: 100%; height: 100%; object-fit: cover;
        `;
        
        // أزرار التحكم
        const controls = document.createElement('div');
        controls.style.cssText = `
            position: fixed; bottom: 30px; left: 0; right: 0;
            display: flex; justify-content: center; gap: 20px;
            z-index: 10001; padding: 15px;
        `;
        
        const captureBtn = document.createElement('button');
        captureBtn.innerHTML = '<i class="fas fa-camera"></i> تصوير المبنى';
        captureBtn.style.cssText = `
            background: #4ade80; border: none; padding: 12px 30px;
            border-radius: 50px; font-size: 16px; font-weight: bold;
            color: #0a2b4e; cursor: pointer;
        `;
        
        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '<i class="fas fa-times"></i> إغلاق';
        closeBtn.style.cssText = `
            background: #ef4444; border: none; padding: 12px 30px;
            border-radius: 50px; font-size: 16px; font-weight: bold;
            color: white; cursor: pointer;
        `;
        
        controls.appendChild(captureBtn);
        controls.appendChild(closeBtn);
        modal.appendChild(video);
        modal.appendChild(controls);
        document.body.appendChild(modal);
        
        // التقاط الصورة
        captureBtn.onclick = async () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            currentPhotoData = canvas.toDataURL('image/jpeg', 0.9);
            
            // إغلاق الكاميرا
            stream.getTracks().forEach(track => track.stop());
            modal.remove();
            
            // طلب موقع المبنى
            showMessage('📍 انقر على الخريطة لتحديد موقع المبنى');
            map.once('click', async (e) => {
                const { lat, lng } = e.latlng;
                await fetchBuildingData(lat, lng);
            });
        };
        
        closeBtn.onclick = () => {
            stream.getTracks().forEach(track => track.stop());
            modal.remove();
        };
        
    } catch(error) {
        console.error('Camera error:', error);
        if(error.name === 'NotAllowedError') {
            showMessage('⚠️ الرجاء السماح باستخدام الكاميرا', true);
        } else if(error.name === 'NotFoundError') {
            showMessage('⚠️ لا توجد كاميرا متصلة بالجهاز', true);
        } else {
            showMessage('⚠️ حدث خطأ في فتح الكاميرا', true);
        }
    }
}

async function fetchBuildingData(lat, lng) {
    showMessage('🏢 جاري البحث عن بيانات المبنى...');
    
    // إنشاء منطقة بحث حول النقطة (30 متر)
    const latOffset = 0.0003;
    const lngOffset = 0.0003;
    
    const bbox = `${lat - latOffset},${lng - lngOffset},${lat + latOffset},${lng + lngOffset}`;
    
    // استعلام Overpass API
    const overpassQuery = `
        [out:json][timeout:25];
        (
            way["building"](${bbox});
            relation["building"](${bbox});
        );
        out body;
        >;
        out skel qt;
    `;
    
    try {
        const response = await fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: overpassQuery,
            headers: { 'Content-Type': 'text/plain' }
        });
        
        const data = await response.json();
        
        if (!data.elements || data.elements.length === 0) {
            showMessage('⚠️ لا توجد بيانات مبنى في هذا الموقع', true);
            addPhotoToMapWithBuildingInfo(currentPhotoData, lat, lng, null);
            return;
        }
        
        const buildingInfo = extractBuildingInfo(data.elements);
        addPhotoToMapWithBuildingInfo(currentPhotoData, lat, lng, buildingInfo);
        
    } catch(error) {
        console.error('Overpass error:', error);
        showMessage('⚠️ فشل في جلب بيانات المبنى', true);
        addPhotoToMapWithBuildingInfo(currentPhotoData, lat, lng, null);
    }
}

function extractBuildingInfo(elements) {
    const buildingElement = elements.find(el => 
        el.tags && (el.tags.building || el.tags['building:part'])
    );
    
    if (!buildingElement || !buildingElement.tags) {
        return {
            name: 'مبنى غير محدد',
            type: 'غير معروف',
            levels: 'غير محدد',
            height: 'غير محدد',
            material: 'غير محدد',
            roofShape: 'غير محدد',
            address: 'عنوان غير محدد',
            usage: 'غير محدد'
        };
    }
    
    const tags = buildingElement.tags;
    
    // حساب المساحة
    let area = null;
    if (buildingElement.bounds) {
        const bounds = buildingElement.bounds;
        const width = Math.abs(bounds.maxlon - bounds.minlon) * 111319.9;
        const heightVal = Math.abs(bounds.maxlat - bounds.minlat) * 111319.9;
        area = (width * heightVal).toFixed(0);
    }
    
    // حساب الارتفاع من عدد الأدوار
    let heightValue = tags.height;
    if (!heightValue && tags['building:levels']) {
        const levels = parseInt(tags['building:levels']);
        if (!isNaN(levels)) {
            heightValue = (levels * 3) + ' متر (تقديري)';
        }
    }
    
    return {
        name: tags.name || 'مبنى سكني/تجاري',
        type: getBuildingType(tags.building),
        levels: tags['building:levels'] || tags.levels || 'غير محدد',
        height: heightValue || 'غير محدد',
        material: tags['building:material'] || tags.material || 'غير محدد',
        roofShape: tags['roof:shape'] || tags.roof_shape || 'مسطح',
        address: tags['addr:street'] ? `${tags['addr:street']} ${tags['addr:housenumber'] || ''}` : 'عنوان غير محدد',
        area: area ? `${Number(area).toLocaleString()} م²` : 'غير محدد',
        yearBuilt: tags['start_date'] || tags['building:start_date'] || 'غير محدد',
        usage: tags['building:use'] || tags.usage || tags.building || 'سكني',
        architect: tags.architect || 'غير معروف'
    };
}

function getBuildingType(buildingTag) {
    const types = {
        'yes': 'مبنى عام',
        'house': 'منزل سكني',
        'apartments': 'عمارة سكنية',
        'commercial': 'مبنى تجاري',
        'industrial': 'مبنى صناعي',
        'public': 'مبنى حكومي',
        'school': 'مدرسة',
        'hospital': 'مستشفى',
        'hotel': 'فندق',
        'church': 'كنيسة',
        'mosque': 'مسجد',
        'retail': 'مركز تجاري',
        'garage': 'جراج',
        'roof': 'سطح مبنى'
    };
    return types[buildingTag] || buildingTag || 'مبنى';
}

function addPhotoToMapWithBuildingInfo(photoData, lat, lng, buildingInfo) {
    const now = new Date();
    const dateStr = now.toLocaleString('ar-SA');
    
    // بناء محتوى البوب أب
    let popupContent = `
        <div class="building-popup" style="direction:rtl; text-align:right; min-width:300px; max-width:380px;">
            <div style="background: linear-gradient(135deg, #0a2b4e, #0d3b66); padding:12px; border-radius:12px; margin-bottom:10px;">
                <h4 style="color:#ffaa00; margin:0 0 5px 0;">
                    <i class="fas fa-building"></i> ${buildingInfo ? buildingInfo.name : 'صورة مضافة'}
                </h4>
                <div style="font-size:11px; color:#7bc5e8;">
                    <i class="fas fa-calendar-alt"></i> ${dateStr}
                </div>
            </div>
    `;
    
    // الصورة
    popupContent += `
        <div style="text-align:center; margin-bottom:12px;">
            <img src="${photoData}" alt="صورة المبنى" style="width:100%; max-height:200px; border-radius:12px; box-shadow:0 2px 10px rgba(0,0,0,0.3); object-fit:cover;">
        </div>
    `;
    
    // بيانات المبنى
    if (buildingInfo) {
        popupContent += `
            <div style="background: rgba(0,0,0,0.35); border-radius:12px; padding:12px; margin-top:5px;">
                <table style="width:100%; font-size:12px; color:white; border-collapse:collapse;">
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:6px; width:40%;"><i class="fas fa-tag"></i> نوع المبنى:</td>
                        <td style="padding:6px; color:#7bc5e8;">${buildingInfo.type}</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:6px;"><i class="fas fa-layer-group"></i> عدد الأدوار:</td>
                        <td style="padding:6px; color:#7bc5e8; font-weight:bold;">${buildingInfo.levels}</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:6px;"><i class="fas fa-ruler-vertical"></i> الارتفاع:</td>
                        <td style="padding:6px; color:#7bc5e8;">${buildingInfo.height}</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:6px;"><i class="fas fa-church"></i> مواد البناء:</td>
                        <td style="padding:6px; color:#7bc5e8;">${buildingInfo.material}</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:6px;"><i class="fas fa-home"></i> شكل السقف:</td>
                        <td style="padding:6px; color:#7bc5e8;">${buildingInfo.roofShape}</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:6px;"><i class="fas fa-chart-area"></i> المساحة التقريبية:</td>
                        <td style="padding:6px; color:#7bc5e8;">${buildingInfo.area}</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:6px;"><i class="fas fa-calendar-alt"></i> سنة البناء:</td>
                        <td style="padding:6px; color:#7bc5e8;">${buildingInfo.yearBuilt}</td>
                    </tr>
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.1);">
                        <td style="padding:6px;"><i class="fas fa-briefcase"></i> الاستخدام الحالي:</td>
                        <td style="padding:6px; color:#7bc5e8;">${buildingInfo.usage}</td>
                    </tr>
                    <tr>
                        <td style="padding:6px;"><i class="fas fa-map-marker-alt"></i> العنوان:</td>
                        <td style="padding:6px; color:#7bc5e8; font-size:11px;">${buildingInfo.address}</td>
                    </tr>
                </table>
            </div>
        `;
    }
    
    // زر الحذف
    popupContent += `
            <div style="margin-top:12px; text-align:center;">
                <button class="delete-building-photo" style="background:#ef4444; border:none; padding:6px 18px; border-radius:25px; color:white; cursor:pointer; font-size:12px;">
                    <i class="fas fa-trash-alt"></i> حذف الصورة
                </button>
            </div>
        </div>
    `;
    
    // أيقونة مخصصة
    const iconColor = buildingInfo ? '#4ade80' : '#ffaa00';
    const customIcon = L.divIcon({
        className: 'building-photo-icon',
        html: `<div style="background: #0a2b4e; border-radius: 50%; width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; border: 2px solid ${iconColor}; box-shadow: 0 2px 10px rgba(0,0,0,0.3);">
                <i class="fas fa-camera" style="color: white; font-size: 18px;"></i>
              </div>`,
        iconSize: [42, 42],
        popupAnchor: [0, -21]
    });
    
    const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
    marker.bindPopup(popupContent, { maxWidth: 380 });
    
    // حفظ البيانات
    const imageObj = {
        id: Date.now(),
        marker: marker,
        imageData: photoData,
        buildingInfo: buildingInfo,
        lat: lat,
        lng: lng,
        date: dateStr
    };
    
    if (typeof imageMarkers !== 'undefined') {
        imageMarkers.push(imageObj);
        saveImagesToStorage();
    }
    
    // حدث حذف الصورة
    marker.on('popupopen', () => {
        setTimeout(() => {
            const deleteBtn = document.querySelector('.delete-building-photo');
            if (deleteBtn) {
                deleteBtn.onclick = () => {
                    map.removeLayer(marker);
                    const index = imageMarkers.findIndex(img => img.id === imageObj.id);
                    if (index !== -1) imageMarkers.splice(index, 1);
                    saveImagesToStorage();
                    showMessage('🗑️ تم حذف الصورة');
                };
            }
        }, 100);
    });
    
    marker.openPopup();
    
    const message = buildingInfo ? 
        `✅ تم إضافة ${buildingInfo.name} (${buildingInfo.levels} دور | ${buildingInfo.height})` : 
        '✅ تم إضافة الصورة إلى الخريطة';
    showMessage(message);
}

function saveImagesToStorage() {
    const currentUserEmail = localStorage.getItem('currentUser');
    if (currentUserEmail && typeof imageMarkers !== 'undefined') {
        const imagesToSave = imageMarkers.map(img => ({
            id: img.id,
            imageData: img.imageData,
            buildingInfo: img.buildingInfo,
            lat: img.lat,
            lng: img.lng,
            date: img.date
        }));
        localStorage.setItem(`mapImages_${currentUserEmail}`, JSON.stringify(imagesToSave));
    }
}

function loadBuildingPhotosFromStorage() {
    const currentUserEmail = localStorage.getItem('currentUser');
    if (currentUserEmail) {
        const savedImages = localStorage.getItem(`mapImages_${currentUserEmail}`);
        if (savedImages) {
            const images = JSON.parse(savedImages);
            images.forEach(img => {
                addPhotoToMapWithBuildingInfo(img.imageData, img.lat, img.lng, img.buildingInfo);
            });
        }
    }
}

// تهيئة الكاميرا
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initCameraWithBuilding, 500);
    setTimeout(loadBuildingPhotosFromStorage, 1000);
});
// ========== حفظ الرسومات ==========
function saveDrawingToStorage(drawing) {
    const userEmail = localStorage.getItem('currentUser');
    if (userEmail) {
        let drawings = localStorage.getItem(`geonex_drawings_${userEmail}`);
        drawings = drawings ? JSON.parse(drawings) : [];
        drawings.push(drawing);
        localStorage.setItem(`geonex_drawings_${userEmail}`, JSON.stringify(drawings));
    }
}
// ========== قياس المساحات (Area Measurement) ==========

let isMeasuringArea = false;
let areaMeasureLayer = null;
let areaMeasurePoints = [];
let areaMeasureMarkers = [];
let areaMeasureLines = [];
let currentDrawingPolygon = null;

function initAreaMeasure() {
    const measureAreaBtn = document.getElementById('measureAreaBtn');
    if (measureAreaBtn) {
        measureAreaBtn.addEventListener('click', toggleAreaMeasure);
    }
    
    // إغلاق نتيجة المساحة
    const closeAreaResult = document.getElementById('closeAreaResult');
    if (closeAreaResult) {
        closeAreaResult.addEventListener('click', () => {
            document.getElementById('areaMeasureResult').style.display = 'none';
        });
    }
}

function toggleAreaMeasure() {
    const btn = document.getElementById('measureAreaBtn');
    
    if (isMeasuringArea) {
        // إيقاف القياس
        stopAreaMeasure();
        btn.classList.remove('active');
        showMessage('تم إلغاء قياس المساحة');
    } else {
        // بدء القياس
        startAreaMeasure();
        btn.classList.add('active');
    }
}

function startAreaMeasure() {
    isMeasuringArea = true;
    areaMeasurePoints = [];
    areaMeasureMarkers = [];
    areaMeasureLines = [];
    
    // إنشاء طبقة للرسم
    areaMeasureLayer = L.layerGroup().addTo(map);
    
    // تغيير شكل المؤشر
    map.getContainer().style.cursor = 'crosshair';
    
    showMessage('انقر على الخريطة لتحديد نقاط المضلع، ثم اضغط على زر "إنهاء القياس" لحساب المساحة');
    
    // إضافة مستمعات النقر
    map.on('click', areaMeasureClickHandler);
    
    // إضافة زر إنهاء القياس المؤقت
    addFinishMeasureButton();
}

function addFinishMeasureButton() {
    // إزالة الزر القديم إن وجد
    const oldBtn = document.getElementById('tempFinishMeasureBtn');
    if (oldBtn) oldBtn.remove();
    
    // إنشاء زر جديد
    const finishBtn = document.createElement('button');
    finishBtn.id = 'tempFinishMeasureBtn';
    finishBtn.innerHTML = '<i class="fas fa-check-circle"></i> إنهاء القياس وحساب المساحة';
    finishBtn.style.cssText = `
        position: fixed;
        bottom: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: #2c7da0;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 40px;
        font-size: 14px;
        font-weight: bold;
        cursor: pointer;
        z-index: 1000;
        box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        gap: 8px;
        font-family: 'Segoe UI', Tahoma;
    `;
    
    finishBtn.onclick = () => {
        if (areaMeasurePoints.length >= 3) {
            finishAreaMeasure();
        } else {
            showMessage('⚠️ يجب تحديد 3 نقاط على الأقل قبل إنهاء القياس', true);
        }
    };
    
    document.body.appendChild(finishBtn);
}

function removeFinishMeasureButton() {
    const btn = document.getElementById('tempFinishMeasureBtn');
    if (btn) btn.remove();
}

function areaMeasureClickHandler(e) {
    if (!isMeasuringArea) return;
    
    const latlng = e.latlng;
    areaMeasurePoints.push(latlng);
    
    // إضافة نقطة
    const marker = L.circleMarker(latlng, {
        radius: 7,
        color: '#ffaa00',
        fillColor: '#ffaa00',
        fillOpacity: 0.9,
        weight: 3
    }).addTo(areaMeasureLayer);
    
    // إضافة رقم النقطة
    marker.bindTooltip(`${areaMeasurePoints.length}`, {
        permanent: true,
        direction: 'top',
        offset: [0, -12],
        className: 'vertex-tooltip'
    });
    
    areaMeasureMarkers.push(marker);
    
    // رسم الخطوط بين النقاط
    if (areaMeasurePoints.length >= 2) {
        // إزالة الخط السابق
        areaMeasureLines.forEach(line => {
            areaMeasureLayer.removeLayer(line);
        });
        areaMeasureLines = [];
        
        // رسم جميع الخطوط بين النقاط
        for (let i = 1; i < areaMeasurePoints.length; i++) {
            const line = L.polyline([areaMeasurePoints[i-1], areaMeasurePoints[i]], {
                color: '#ffaa00',
                weight: 4,
                opacity: 0.9,
                dashArray: '5, 5'
            }).addTo(areaMeasureLayer);
            areaMeasureLines.push(line);
        }
    }
    
    // عرض رسالة بعدد النقاط
    showMessage(`✅ تم إضافة النقطة ${areaMeasurePoints.length} | حدد ${areaMeasurePoints.length >= 3 ? 'اضغط زر إنهاء القياس' : 'نقاط إضافية'}`);
}

function finishAreaMeasure() {
    if (areaMeasurePoints.length < 3) {
        showMessage('⚠️ يجب تحديد 3 نقاط على الأقل لقياس المساحة', true);
        return;
    }
    
    // إزالة جميع الخطوط المؤقتة
    areaMeasureLines.forEach(line => {
        areaMeasureLayer.removeLayer(line);
    });
    areaMeasureLines = [];
    
    // إزالة النقاط المؤقتة
    areaMeasureMarkers.forEach(marker => {
        areaMeasureLayer.removeLayer(marker);
    });
    areaMeasureMarkers = [];
    
    // إغلاق المضلع (إضافة النقطة الأولى كنقطة أخيرة)
    const closedPoints = [...areaMeasurePoints];
    
    // رسم المضلع النهائي
    const polygon = L.polygon(closedPoints, {
        color: '#2c7da0',
        weight: 4,
        fillColor: '#2c7da0',
        fillOpacity: 0.35,
        opacity: 0.9
    }).addTo(areaMeasureLayer);
    
    // حساب المساحة
    const area = calculatePolygonArea(areaMeasurePoints);
    
    // عرض المساحة
    displayAreaResult(area);
    
    // تنسيق المساحة للعرض
    const formattedArea = formatAreaDisplay(area);
    
    // إضافة نقاط الرأس مع أرقامها
    closedPoints.forEach((point, index) => {
        const vertexMarker = L.circleMarker(point, {
            radius: 8,
            color: '#ffaa00',
            fillColor: '#ffffff',
            fillOpacity: 1,
            weight: 3
        }).addTo(areaMeasureLayer);
        
        // إضافة رقم النقطة
        vertexMarker.bindTooltip(`${index + 1}`, {
            permanent: true,
            direction: 'top',
            offset: [0, -15],
            className: 'vertex-tooltip'
        });
    });
    
    // إضافة popup للمضلع
    polygon.bindPopup(`
        <div style="text-align:center; direction:rtl; font-family: 'Segoe UI', Tahoma; min-width: 180px;">
            <strong><i class="fas fa-draw-polygon"></i> قياس المساحة</strong>
            <hr style="margin: 8px 0; border-color: rgba(255,255,255,0.2);">
            <span style="font-size: 20px; color: #ffaa00; font-weight: bold;">${formattedArea}</span>
            <hr style="margin: 8px 0; border-color: rgba(255,255,255,0.2);">
            <div style="font-size: 11px; color: #7bc5e8; margin-bottom: 8px;">
                📍 عدد النقاط: ${closedPoints.length}
            </div>
            <button onclick="removeLastAreaPolygon()" style="background:#ff4444; border:none; padding:8px 20px; border-radius:30px; color:white; cursor:pointer; margin-top:5px; font-size:12px; width:100%;">
                <i class="fas fa-trash-alt"></i> حذف القياس
            </button>
        </div>
    `).openPopup();
    
    // حفظ مرجع المضلع للحذف لاحقاً
    window.lastAreaPolygon = polygon;
    window.lastAreaLayer = areaMeasureLayer;
    
    // إنهاء وضع القياس
    isMeasuringArea = false;
    map.getContainer().style.cursor = '';
    map.off('click', areaMeasureClickHandler);
    
    // إزالة زر إنهاء القياس
    removeFinishMeasureButton();
    
    document.getElementById('measureAreaBtn').classList.remove('active');
    
    showMessage(`✅ تم قياس المساحة: ${formattedArea}`);
}

function stopAreaMeasure() {
    isMeasuringArea = false;
    map.getContainer().style.cursor = '';
    
    // إزالة المستمعات
    map.off('click', areaMeasureClickHandler);
    
    // إزالة زر إنهاء القياس
    removeFinishMeasureButton();
    
    // تنظيف العناصر من الخريطة
    if (areaMeasureLayer) {
        map.removeLayer(areaMeasureLayer);
        areaMeasureLayer = null;
    }
    
    areaMeasurePoints = [];
    areaMeasureMarkers = [];
    areaMeasureLines = [];
    currentDrawingPolygon = null;
}

function calculatePolygonArea(points) {
    if (points.length < 3) return 0;
    
    let area = 0;
    const len = points.length;
    
    // حساب المساحة باستخدام قانون المساحة (Shoelace formula)
    for (let i = 0; i < len; i++) {
        const p1 = points[i];
        const p2 = points[(i + 1) % len];
        area += p1.lng * p2.lat - p2.lng * p1.lat;
    }
    
    area = Math.abs(area) / 2;
    
    // تحويل من درجة مربعة إلى متر مربع
    const metersPerDegree = 111319.9;
    area = area * metersPerDegree * metersPerDegree;
    
    return area;
}

function formatAreaDisplay(area) {
    if (area >= 1000000) {
        return (area / 1000000).toFixed(3) + ' كم²';
    } else if (area >= 10000) {
        return (area / 10000).toFixed(2) + ' هكتار';
    } else if (area >= 100) {
        return Math.round(area).toLocaleString() + ' م²';
    } else {
        return area.toFixed(2) + ' م²';
    }
}

function displayAreaResult(area) {
    const resultDiv = document.getElementById('areaMeasureResult');
    const valueSpan = document.getElementById('areaMeasureValue');
    const unitSpan = document.getElementById('areaMeasureUnit');
    
    if (resultDiv && valueSpan && unitSpan) {
        if (area >= 1000000) {
            valueSpan.textContent = (area / 1000000).toFixed(3);
            unitSpan.textContent = 'كم²';
        } else if (area >= 10000) {
            valueSpan.textContent = (area / 10000).toFixed(2);
            unitSpan.textContent = 'هكتار';
        } else {
            valueSpan.textContent = Math.round(area).toLocaleString();
            unitSpan.textContent = 'م²';
        }
        resultDiv.style.display = 'block';
        
        // إخفاء النتيجة بعد 8 ثواني
        setTimeout(() => {
            if (resultDiv && resultDiv.style.display === 'block') {
                resultDiv.style.display = 'none';
            }
        }, 8000);
    }
}

function removeLastAreaPolygon() {
    if (window.lastAreaPolygon && window.lastAreaLayer) {
        window.lastAreaLayer.removeLayer(window.lastAreaPolygon);
        window.lastAreaPolygon = null;
        window.lastAreaLayer = null;
        showMessage('🗑️ تم حذف قياس المساحة');
        
        // إخفاء نتيجة المساحة
        const resultDiv = document.getElementById('areaMeasureResult');
        if (resultDiv) {
            resultDiv.style.display = 'none';
        }
    } else {
        showMessage('لا يوجد قياس مساحة لحذفه', true);
    }
}

// تصدير الدوال للاستخدام العام
window.removeLastAreaPolygon = removeLastAreaPolygon;
window.toggleAreaMeasure = toggleAreaMeasure;

// تهيئة أداة قياس المساحة
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initAreaMeasure, 500);
});
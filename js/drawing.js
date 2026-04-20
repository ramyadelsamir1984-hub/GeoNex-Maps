let drawnItems = null;
let drawingMode = false;
let currentTool = null;
let points = [];
let tempMarkers = [];

function initDrawingTools() {
    drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);
    console.log('أدوات الرسم جاهزة');
}

function showMessage(msg, isError = false) {
    const div = document.createElement('div');
    div.className = 'drawing-info';
    div.style.background = isError ? 'rgba(220, 53, 69, 0.9)' : 'rgba(0, 0, 0, 0.8)';
    div.innerHTML = '<i class="fas fa-paint-brush"></i> ' + msg;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 2000);
}

function resetDrawing() {
    drawingMode = false;
    currentTool = null;
    points = [];
    map.getContainer().style.cursor = '';
    document.querySelectorAll('.draw-btn').forEach(btn => btn.classList.remove('active'));
    // إزالة النقاط المؤقتة
    tempMarkers.forEach(marker => map.removeLayer(marker));
    tempMarkers = [];
}

// حساب المسافة بين نقطتين (بالمتر)
function calculateDistance(latlng1, latlng2) {
    const R = 6371000; // نصف قطر الأرض بالمتر
    const dLat = (latlng2.lat - latlng1.lat) * Math.PI / 180;
    const dLon = (latlng2.lng - latlng1.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(latlng1.lat * Math.PI / 180) * Math.cos(latlng2.lat * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// حساب المساحة (بالمتر المربع)
function calculateArea(latlngs) {
    let area = 0;
    const pointsCount = latlngs.length;
    for (let i = 0; i < pointsCount; i++) {
        const p1 = latlngs[i];
        const p2 = latlngs[(i + 1) % pointsCount];
        area += (p2.lng * 111320 * p1.lat * 110574) - (p1.lng * 111320 * p2.lat * 110574);
    }
    return Math.abs(area / 2);
}

// إضافة نقاط الرسم المؤقتة
function addTempMarker(latlng, index, total, onDelete) {
    const marker = L.marker(latlng, {
        icon: L.divIcon({
            className: 'vertex-marker',
            html: `<div style="background: #ffaa00; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 4px black;"></div>`,
            iconSize: [12, 12],
            className: 'vertex-marker'
        })
    }).addTo(map);

    marker.bindPopup(`
        <div style="text-align: center; direction: rtl;">
            <strong>📍 نقطة ${index + 1}</strong><br>
            خط العرض: ${latlng.lat.toFixed(6)}<br>
            خط الطول: ${latlng.lng.toFixed(6)}<br>
            <button onclick="removeVertex(${index})" class="draw-popup-btn">🗑️ حذف</button>
        </div>
    `);

    tempMarkers.push(marker);
    return marker;
}

// حذف نقطة رأس
window.removeVertex = function (index) {
    if (points[index]) {
        points.splice(index, 1);
        // إعادة بناء النقاط المؤقتة
        tempMarkers.forEach(m => map.removeLayer(m));
        tempMarkers = [];
        points.forEach((p, i) => addTempMarker(p, i, points.length));

        // إعادة رسم الشكل المؤقت
        if (currentTool === 'line' && tempLine) {
            drawnItems.removeLayer(tempLine);
            tempLine = L.polyline(points, { color: '#f39c12', weight: 4, dashArray: '5, 5' });
            drawnItems.addLayer(tempLine);
        } else if (currentTool === 'polygon' && tempPoly) {
            drawnItems.removeLayer(tempPoly);
            if (points.length >= 3) {
                tempPoly = L.polygon(points, { color: '#e74c3c', weight: 3, fillOpacity: 0.3, dashArray: '5, 5' });
            } else {
                tempPoly = L.polyline(points, { color: '#e74c3c', weight: 3, dashArray: '5, 5' });
            }
            drawnItems.addLayer(tempPoly);
        }
        showMessage(`تم حذف النقطة ${index + 1}`);
    }
};

// ========== رسم نقطة ==========
function startPoint() {
    resetDrawing();
    drawingMode = true;
    currentTool = 'point';
    map.getContainer().style.cursor = 'crosshair';
    showMessage('انقر على الخريطة لإضافة نقطة');
    document.getElementById('drawPoint').classList.add('active');

    map.once('click', function (e) {
        if (drawingMode && currentTool === 'point') {
            const marker = L.marker(e.latlng, {
                icon: L.divIcon({
                    className: 'custom-draw-marker',
                    html: '<i class="fas fa-map-marker-alt" style="font-size: 28px; color: #e74c3c; text-shadow: 0 2px 4px rgba(0,0,0,0.3);"></i>',
                    iconSize: [28, 28],
                    popupAnchor: [0, -14]
                })
            });

            marker.bindPopup(`
                <div style="text-align: center; direction: rtl;">
                    <strong>📍 نقطة</strong><br>
                    خط العرض: ${e.latlng.lat.toFixed(6)}<br>
                    خط الطول: ${e.latlng.lng.toFixed(6)}<br>
                    <button onclick="deleteItem(this)" class="draw-popup-btn">🗑️ حذف</button>
                </div>
            `);

            drawnItems.addLayer(marker);
            showMessage('تم إضافة النقطة بنجاح');
            resetDrawing();
        }
    });
}

// ========== رسم خط ==========
let tempLine = null;
function startLine() {
    resetDrawing();
    drawingMode = true;
    currentTool = 'line';
    points = [];
    tempMarkers = [];
    map.getContainer().style.cursor = 'crosshair';
    showMessage('انقر لبدء الرسم - انقر مرتين لإنهاء الرسم');
    document.getElementById('drawLine').classList.add('active');
    tempLine = null;

    function addPoint(e) {
        points.push(e.latlng);

        // إضافة نقطة مؤقتة
        addTempMarker(e.latlng, points.length - 1, points.length);

        // تحديث الخط المؤقت
        if (tempLine) drawnItems.removeLayer(tempLine);
        tempLine = L.polyline(points, { color: '#f39c12', weight: 4, dashArray: '5, 5' });
        drawnItems.addLayer(tempLine);
    }

    function finishLine() {
        if (points.length >= 2) {
            // حساب الطول الإجمالي
            let totalLength = 0;
            for (let i = 0; i < points.length - 1; i++) {
                totalLength += calculateDistance(points[i], points[i + 1]);
            }

            // إنشاء الخط النهائي
            const finalLine = L.polyline(points, { color: '#f39c12', weight: 4 });

            // إنشاء جدول النقاط
            let pointsTable = '<table style="width:100%; font-size:11px; direction:rtl;">';
            points.forEach((p, i) => {
                pointsTable += `<tr><td><strong>نقطة ${i + 1}</strong></td><td>${p.lat.toFixed(4)}</td><td>${p.lng.toFixed(4)}</td></tr>`;
            });
            pointsTable += '</table>';

            finalLine.bindPopup(`
                <div style="text-align: center; direction: rtl; min-width: 250px;">
                    <strong>📏 خط</strong><br>
                    عدد النقاط: ${points.length}<br>
                    الطول الإجمالي: ${(totalLength / 1000).toFixed(3)} كم (${totalLength.toFixed(0)} م)<br>
                    <hr>
                    <strong>الإحداثيات:</strong><br>
                    ${pointsTable}
                    <button onclick="deleteItem(this)" class="draw-popup-btn" style="margin-top:8px;">🗑️ حذف الخط</button>
                </div>
            `);

            drawnItems.addLayer(finalLine);
            if (tempLine) drawnItems.removeLayer(tempLine);
            showMessage(`تم إضافة الخط بطول ${(totalLength / 1000).toFixed(2)} كم`);
        } else {
            showMessage('الخط يحتاج على الأقل نقطتين', true);
        }

        // تنظيف النقاط المؤقتة
        tempMarkers.forEach(m => map.removeLayer(m));
        tempMarkers = [];
        resetDrawing();
        map.off('click', addPoint);
        map.off('dblclick', finishLine);
    }

    map.on('click', addPoint);
    map.on('dblclick', finishLine);
}

// ========== رسم مضلع ==========
let tempPoly = null;
function startPolygon() {
    resetDrawing();
    drawingMode = true;
    currentTool = 'polygon';
    points = [];
    tempMarkers = [];
    map.getContainer().style.cursor = 'crosshair';
    showMessage('انقر لبدء الرسم - انقر مرتين لإنهاء الرسم');
    document.getElementById('drawPolygon').classList.add('active');
    tempPoly = null;

    function addPoint(e) {
        points.push(e.latlng);

        // إضافة نقطة مؤقتة
        addTempMarker(e.latlng, points.length - 1, points.length);

        // تحديث الشكل المؤقت
        if (tempPoly) drawnItems.removeLayer(tempPoly);
        if (points.length >= 3) {
            tempPoly = L.polygon(points, { color: '#e74c3c', weight: 3, fillOpacity: 0.3, dashArray: '5, 5' });
        } else {
            tempPoly = L.polyline(points, { color: '#e74c3c', weight: 3, dashArray: '5, 5' });
        }
        drawnItems.addLayer(tempPoly);
    }

    function finishPolygon() {
        if (points.length >= 3) {
            // حساب المساحة
            const area = calculateArea(points);
            const areaKm = (area / 1000000).toFixed(3);

            // حساب المحيط
            let perimeter = 0;
            for (let i = 0; i < points.length; i++) {
                const next = (i + 1) % points.length;
                perimeter += calculateDistance(points[i], points[next]);
            }

            // إنشاء جدول النقاط
            let pointsTable = '<table style="width:100%; font-size:11px; direction:rtl;">';
            points.forEach((p, i) => {
                pointsTable += `<tr><td><strong>نقطة ${i + 1}</strong></td><td>${p.lat.toFixed(4)}</td><td>${p.lng.toFixed(4)}</td></tr>`;
            });
            pointsTable += '</table>';

            // إنشاء المضلع النهائي
            const finalPolygon = L.polygon(points, { color: '#e74c3c', weight: 3, fillColor: '#e74c3c', fillOpacity: 0.3 });

            finalPolygon.bindPopup(`
                <div style="text-align: center; direction: rtl; min-width: 280px;">
                    <strong>🔷 مضلع</strong><br>
                    عدد النقاط: ${points.length}<br>
                    المساحة: ${areaKm} كم² (${(area).toFixed(0)} م²)<br>
                    المحيط: ${(perimeter / 1000).toFixed(3)} كم (${perimeter.toFixed(0)} م)<br>
                    <hr>
                    <strong>الإحداثيات:</strong><br>
                    ${pointsTable}
                    <button onclick="deleteItem(this)" class="draw-popup-btn" style="margin-top:8px;">🗑️ حذف المضلع</button>
                </div>
            `);

            drawnItems.addLayer(finalPolygon);
            if (tempPoly) drawnItems.removeLayer(tempPoly);
            showMessage(`تم إضافة المضلع بمساحة ${areaKm} كم²`);
        } else {
            showMessage('المضلع يحتاج على الأقل 3 نقاط', true);
        }

        tempMarkers.forEach(m => map.removeLayer(m));
        tempMarkers = [];
        resetDrawing();
        map.off('click', addPoint);
        map.off('dblclick', finishPolygon);
    }

    map.on('click', addPoint);
    map.on('dblclick', finishPolygon);
}

// ========== رسم دائرة ==========
function startCircle() {
    resetDrawing();
    drawingMode = true;
    currentTool = 'circle';
    map.getContainer().style.cursor = 'crosshair';
    showMessage('انقر لتحديد المركز ثم اسحب لتحديد نصف القطر');
    document.getElementById('drawCircle').classList.add('active');
    let center = null, tempCircle = null;

    map.once('click', function (e) {
        center = e.latlng;
        showMessage('اسحب لتحديد نصف القطر');

        // إضافة نقطة المركز المؤقتة
        const centerMarker = L.marker(center, {
            icon: L.divIcon({
                html: '<div style="background: #3498db; width: 10px; height: 10px; border-radius: 50%; border: 2px solid white;"></div>',
                iconSize: [10, 10]
            })
        }).addTo(map);
        tempMarkers.push(centerMarker);

        function onMove(moveEvent) {
            if (tempCircle) drawnItems.removeLayer(tempCircle);
            const radius = center.distanceTo(moveEvent.latlng);
            tempCircle = L.circle(center, { radius: radius, color: '#3498db', weight: 3, fillOpacity: 0.3, dashArray: '5, 5' });
            drawnItems.addLayer(tempCircle);
        }

        function onUp(upEvent) {
            const radius = center.distanceTo(upEvent.latlng);
            const area = Math.PI * radius * radius;
            const areaKm = (area / 1000000).toFixed(3);

            const finalCircle = L.circle(center, { radius: radius, color: '#3498db', weight: 3, fillColor: '#3498db', fillOpacity: 0.3 });

            finalCircle.bindPopup(`
                <div style="text-align: center; direction: rtl;">
                    <strong>⭕ دائرة</strong><br>
                    المركز: (${center.lat.toFixed(6)}, ${center.lng.toFixed(6)})<br>
                    نصف القطر: ${radius.toFixed(2)} متر<br>
                    المساحة: ${areaKm} كم² (${area.toFixed(0)} م²)<br>
                    <button onclick="deleteItem(this)" class="draw-popup-btn">🗑️ حذف الدائرة</button>
                </div>
            `);

            drawnItems.addLayer(finalCircle);
            if (tempCircle) drawnItems.removeLayer(tempCircle);
            showMessage(`تم إضافة الدائرة بمساحة ${areaKm} كم²`);

            tempMarkers.forEach(m => map.removeLayer(m));
            tempMarkers = [];
            resetDrawing();
            map.off('mousemove', onMove);
            map.off('mouseup', onUp);
        }

        map.on('mousemove', onMove);
        map.once('mouseup', onUp);
    });
}

// ========== رسم مستطيل ==========
function startRectangle() {
    resetDrawing();
    drawingMode = true;
    currentTool = 'rectangle';
    map.getContainer().style.cursor = 'crosshair';
    showMessage('انقر واسحب لتحديد المستطيل');
    document.getElementById('drawRectangle').classList.add('active');
    let start = null, tempRect = null;

    map.once('click', function (e) {
        start = e.latlng;

        // إضافة نقطة البداية المؤقتة
        const startMarker = L.marker(start, {
            icon: L.divIcon({
                html: '<div style="background: #2ecc71; width: 10px; height: 10px; border-radius: 50%; border: 2px solid white;"></div>',
                iconSize: [10, 10]
            })
        }).addTo(map);
        tempMarkers.push(startMarker);

        function onMove(moveEvent) {
            if (tempRect) drawnItems.removeLayer(tempRect);
            const bounds = L.latLngBounds(start, moveEvent.latlng);
            tempRect = L.rectangle(bounds, { color: '#2ecc71', weight: 3, fillOpacity: 0.3, dashArray: '5, 5' });
            drawnItems.addLayer(tempRect);
        }

        function onUp(upEvent) {
            const bounds = L.latLngBounds(start, upEvent.latlng);
            const width = Math.abs(start.lng - upEvent.latlng.lng) * 111320;
            const height = Math.abs(start.lat - upEvent.latlng.lat) * 110574;
            const area = width * height;
            const areaKm = (area / 1000000).toFixed(3);

            const finalRect = L.rectangle(bounds, { color: '#2ecc71', weight: 3, fillColor: '#2ecc71', fillOpacity: 0.3 });

            finalRect.bindPopup(`
                <div style="text-align: center; direction: rtl;">
                    <strong>⬛ مستطيل</strong><br>
                    الزاوية: (${start.lat.toFixed(6)}, ${start.lng.toFixed(6)})<br>
                    العرض: ${width.toFixed(2)} متر<br>
                    الارتفاع: ${height.toFixed(2)} متر<br>
                    المساحة: ${areaKm} كم² (${area.toFixed(0)} م²)<br>
                    <button onclick="deleteItem(this)" class="draw-popup-btn">🗑️ حذف المستطيل</button>
                </div>
            `);

            drawnItems.addLayer(finalRect);
            if (tempRect) drawnItems.removeLayer(tempRect);
            showMessage(`تم إضافة المستطيل بمساحة ${areaKm} كم²`);

            tempMarkers.forEach(m => map.removeLayer(m));
            tempMarkers = [];
            resetDrawing();
            map.off('mousemove', onMove);
            map.off('mouseup', onUp);
        }

        map.on('mousemove', onMove);
        map.once('mouseup', onUp);
    });
}

function cancelDrawing() {
    tempMarkers.forEach(m => map.removeLayer(m));
    tempMarkers = [];
    if (tempLine) drawnItems.removeLayer(tempLine);
    if (tempPoly) drawnItems.removeLayer(tempPoly);
    tempLine = null;
    tempPoly = null;
    resetDrawing();
    showMessage('تم إلغاء الرسم');
}

function clearAll() {
    if (drawnItems && drawnItems.getLayers().length > 0) {
        if (confirm('هل أنت متأكد من مسح جميع الرسومات؟')) {
            drawnItems.clearLayers();
            showMessage('تم مسح جميع الرسومات');
        }
    } else {
        showMessage('لا توجد رسومات لمسحها');
    }
    resetDrawing();
}

function deleteItem(btn) {
    const popup = btn.closest('.leaflet-popup');
    if (popup && popup._source) {
        drawnItems.removeLayer(popup._source);
        showMessage('تم حذف العنصر');
    }
}

function exportDrawings() {
    if (!drawnItems || drawnItems.getLayers().length === 0) {
        alert('لا توجد رسومات لتصديرها');
        return;
    }
    const geojson = drawnItems.toGeoJSON();
    const url = URL.createObjectURL(new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `drawings_${Date.now()}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
    showMessage('تم تصدير الرسومات كـ GeoJSON');
}

function bindDrawingEvents() {
    document.getElementById('drawPoint')?.addEventListener('click', startPoint);
    document.getElementById('drawLine')?.addEventListener('click', startLine);
    document.getElementById('drawPolygon')?.addEventListener('click', startPolygon);
    document.getElementById('drawCircle')?.addEventListener('click', startCircle);
    document.getElementById('drawRectangle')?.addEventListener('click', startRectangle);
    document.getElementById('cancelDrawing')?.addEventListener('click', cancelDrawing);
    document.getElementById('clearAllDrawings')?.addEventListener('click', clearAll);
    document.getElementById('exportDrawings')?.addEventListener('click', exportDrawings);
    console.log('تم ربط أزرار الرسم');
}

window.deleteItem = deleteItem;
window.removeVertex = removeVertex;
// ========== أدوات قياس الطول ==========
let measureMode = false;
let measurePoints = [];
let measureLines = [];
let measureMarkers = [];
let currentUnit = 'km';

// تحويل المسافة حسب الوحدة المختارة
function formatDistance(meters) {
    switch (currentUnit) {
        case 'meter':
            return { value: meters.toFixed(2), unit: 'متر' };
        case 'cm':
            return { value: (meters * 100).toFixed(0), unit: 'سنتيمتر' };
        case 'km':
            return { value: (meters / 1000).toFixed(3), unit: 'كيلومتر' };
        default:
            return { value: (meters / 1000).toFixed(3), unit: 'كيلومتر' };
    }
}

// عرض نتيجة القياس
function showMeasureResult(meters) {
    const result = formatDistance(meters);
    const measureValue = document.getElementById('measureValue');
    const measureUnitSpan = document.getElementById('measureUnit');
    const measureResult = document.getElementById('measureResult');

    if (measureValue) measureValue.textContent = result.value;
    if (measureUnitSpan) measureUnitSpan.textContent = result.unit;
    if (measureResult) measureResult.style.display = 'block';

    setTimeout(() => {
        if (measureResult) measureResult.style.display = 'none';
    }, 5000);
}

function hideMeasureResult() {
    const measureResult = document.getElementById('measureResult');
    if (measureResult) measureResult.style.display = 'none';
}

function clearMeasure() {
    measureLines.forEach(line => map.removeLayer(line));
    measureMarkers.forEach(marker => map.removeLayer(marker));
    measureLines = [];
    measureMarkers = [];
    measurePoints = [];
}

function finishMeasure() {
    if (measurePoints.length >= 2) {
        let totalDistance = 0;
        for (let i = 0; i < measurePoints.length - 1; i++) {
            totalDistance += measurePoints[i].distanceTo(measurePoints[i + 1]);
        }
        showMeasureResult(totalDistance);
    }
    clearMeasure();
    measureMode = false;
    map.getContainer().style.cursor = '';
    document.getElementById('measureDistanceItem')?.classList.remove('active');
}

function startMeasure() {
    if (measureMode) {
        finishMeasure();
    }

    measureMode = true;
    measurePoints = [];
    clearMeasure();
    map.getContainer().style.cursor = 'crosshair';

    const measureBtn = document.getElementById('measureDistanceItem');
    if (measureBtn) measureBtn.classList.add('active');

    if (typeof showMessage === 'function') {
        showMessage('انقر لبدء القياس - انقر مرتين لإنهاء القياس');
    }

    let tempLine = null;

    function addPoint(e) {
        measurePoints.push(e.latlng);

        const marker = L.marker(e.latlng, {
            icon: L.divIcon({
                className: 'measure-marker',
                html: `<div style="background: #ffaa00; width: 10px; height: 10px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 4px black;"></div>`,
                iconSize: [10, 10]
            })
        }).bindPopup(`
            <div style="text-align: center;">
                <strong>📍 نقطة القياس</strong><br>
                خط العرض: ${e.latlng.lat.toFixed(6)}<br>
                خط الطول: ${e.latlng.lng.toFixed(6)}
            </div>
        `);
        marker.addTo(map);
        measureMarkers.push(marker);

        if (tempLine) map.removeLayer(tempLine);
        if (measurePoints.length >= 2) {
            tempLine = L.polyline(measurePoints, {
                color: '#ffaa00',
                weight: 3,
                opacity: 0.8,
                dashArray: '5, 5'
            }).addTo(map);
            measureLines.push(tempLine);
        }

        if (measurePoints.length >= 2) {
            let partialDistance = 0;
            for (let i = 0; i < measurePoints.length - 1; i++) {
                partialDistance += measurePoints[i].distanceTo(measurePoints[i + 1]);
            }
            const result = formatDistance(partialDistance);
            if (typeof showMessage === 'function') {
                showMessage(`المسافة الحالية: ${result.value} ${result.unit} - انقر مرتين لإنهاء`);
            }
        }
    }

    function finish() {
        if (measurePoints.length >= 2) {
            let totalDistance = 0;
            for (let i = 0; i < measurePoints.length - 1; i++) {
                totalDistance += measurePoints[i].distanceTo(measurePoints[i + 1]);
            }
            showMeasureResult(totalDistance);

            const finalLine = L.polyline(measurePoints, {
                color: '#ffaa00',
                weight: 4,
                opacity: 0.9
            }).bindPopup(`
                <div style="text-align: center; direction: rtl;">
                    <strong>📏 المسافة المقاسة</strong><br>
                    عدد النقاط: ${measurePoints.length}<br>
                    المسافة الإجمالية: ${formatDistance(totalDistance).value} ${formatDistance(totalDistance).unit}
                </div>
            `).addTo(map);
            measureLines.push(finalLine);
        }

        clearMeasure();
        measureMode = false;
        map.getContainer().style.cursor = '';
        document.getElementById('measureDistanceItem')?.classList.remove('active');
        map.off('click', addPoint);
        map.off('dblclick', finish);
    }

    map.on('click', addPoint);
    map.on('dblclick', finish);
}

function toggleUnitMenu() {
    const menu = document.getElementById('measureUnitMenu');
    if (menu) {
        menu.classList.toggle('show');
    }
}

function setUnit(unit, element) {
    currentUnit = unit;

    document.querySelectorAll('.unit-item').forEach(item => {
        item.classList.remove('active');
    });
    if (element) element.classList.add('active');

    const menu = document.getElementById('measureUnitMenu');
    if (menu) menu.classList.remove('show');

    if (typeof showMessage === 'function') {
        showMessage(`تم تغيير وحدة القياس إلى ${unit === 'meter' ? 'متر' : unit === 'cm' ? 'سنتيمتر' : 'كيلومتر'}`);
    }
}

function bindMeasureEvents() {
    const measureBtn = document.getElementById('measureDistanceItem');
    const closeResultBtn = document.getElementById('closeMeasureResult');

    if (measureBtn) {
        measureBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (measureMode) {
                finishMeasure();
            } else {
                startMeasure();
            }
        });

        let pressTimer;
        measureBtn.addEventListener('mousedown', () => {
            pressTimer = setTimeout(() => {
                toggleUnitMenu();
            }, 500);
        });
        measureBtn.addEventListener('mouseup', () => {
            clearTimeout(pressTimer);
        });
        measureBtn.addEventListener('mouseleave', () => {
            clearTimeout(pressTimer);
        });
    }

    if (closeResultBtn) {
        closeResultBtn.addEventListener('click', hideMeasureResult);
    }

    document.querySelectorAll('.unit-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            const unit = item.dataset.unit;
            setUnit(unit, item);
        });
    });

    document.addEventListener('click', (e) => {
        const menu = document.getElementById('measureUnitMenu');
        const btn = document.getElementById('measureDistanceItem');
        if (menu && btn && !btn.contains(e.target) && !menu.contains(e.target)) {
            menu.classList.remove('show');
        }
    });
}
// tools-bar.js - أدوات الخريطة الإضافية

// ========== تصدير الخريطة كصورة ==========
async function exportMapAsImage() {
    if (!map) {
        showMessage('الخريطة غير متاحة', true);
        return;
    }
    
    showMessage('جاري تحضير الخريطة للتصدير...');
    
    try {
        // إخفاء العناصر العائمة مؤقتاً للحصول على صورة نظيفة
        const elementsToHide = [
            document.querySelector('.custom-zoom-buttons'),
            document.querySelector('.top-buttons'),
            document.querySelector('.tools-bar'),
            document.querySelector('.drawing-tools'),
            document.querySelector('.map-info-panel'),
            document.querySelector('.scale-control'),
            document.querySelector('.leaflet-control-minimap'),
            document.querySelector('.search-container'),
            document.querySelector('.layer-table-container'),
            document.querySelector('.measure-result'),
            document.querySelector('.area-measure-result')
        ];
        
        // حفظ الحالة الأصلية وإخفاء العناصر
        const originalDisplays = [];
        elementsToHide.forEach((el, index) => {
            if (el) {
                originalDisplays[index] = el.style.display;
                el.style.display = 'none';
            }
        });
        
        // الحصول على عنصر الخريطة
        const mapElement = document.getElementById('map');
        if (!mapElement) {
            throw new Error('عنصر الخريطة غير موجود');
        }
        
        // التقاط صورة للخريطة باستخدام html2canvas مع إعدادات خاصة
        const canvas = await html2canvas(mapElement, {
            scale: 2, // جودة عالية
            backgroundColor: '#0a1a2f',
            useCORS: true, // السماح بتحميل الصور من مصادر خارجية
            allowTaint: false,
            logging: false,
            windowWidth: mapElement.scrollWidth,
            windowHeight: mapElement.scrollHeight,
            onclone: (clonedDoc, element) => {
                // التأكد من أن الخريطة تظهر في النسخة المستنسخة
                const clonedMap = clonedDoc.getElementById('map');
                if (clonedMap) {
                    clonedMap.style.background = '#0a1a2f';
                }
            }
        });
        
        // إعادة ظهور العناصر المخفية
        elementsToHide.forEach((el, index) => {
            if (el) {
                el.style.display = originalDisplays[index];
            }
        });
        
        // تحويل canvas إلى رابط للتحميل
        const imageData = canvas.toDataURL('image/png');
        
        // إنشاء رابط التحميل
        const link = document.createElement('a');
        const now = new Date();
        const timestamp = `${now.getFullYear()}-${(now.getMonth()+1).toString().padStart(2,'0')}-${now.getDate().toString().padStart(2,'0')}_${now.getHours().toString().padStart(2,'0')}-${now.getMinutes().toString().padStart(2,'0')}-${now.getSeconds().toString().padStart(2,'0')}`;
        link.download = `GeoNex_Map_${timestamp}.png`;
        link.href = imageData;
        link.click();
        
        showMessage('تم تصدير الخريطة بنجاح ✓');
        
    } catch (error) {
        console.error('Export error:', error);
        showMessage('حدث خطأ أثناء تصدير الخريطة', true);
        
        // إعادة ظهور العناصر في حالة الخطأ
        const elementsToHide = [
            document.querySelector('.custom-zoom-buttons'),
            document.querySelector('.top-buttons'),
            document.querySelector('.tools-bar'),
            document.querySelector('.drawing-tools'),
            document.querySelector('.map-info-panel'),
            document.querySelector('.scale-control'),
            document.querySelector('.leaflet-control-minimap')
        ];
        elementsToHide.forEach(el => {
            if (el) el.style.display = '';
        });
    }
}

// ========== تصدير الخريطة مع طبقات الرسم (بديل أفضل) ==========
async function exportMapWithDrawings() {
    if (!map) {
        showMessage('الخريطة غير متاحة', true);
        return;
    }
    
    showMessage('جاري تصدير الخريطة مع الرسومات...');
    
    try {
        // إخفاء العناصر العائمة
        const uiElements = document.querySelectorAll('.custom-zoom-buttons, .top-buttons, .tools-bar, .drawing-tools, .map-info-panel, .scale-control, .leaflet-control-minimap');
        uiElements.forEach(el => {
            if (el) el.style.display = 'none';
        });
        
        const mapElement = document.getElementById('map');
        
        // الحصول على إحداثيات الخريطة الحالية لعمل لقطة أفضل
        const bounds = map.getBounds();
        const center = map.getCenter();
        const zoom = map.getZoom();
        
        // التقاط الصورة
        const canvas = await html2canvas(mapElement, {
            scale: 2.5,
            backgroundColor: '#0a1a2f',
            useCORS: true,
            logging: false
        });
        
        // إعادة العناصر
        uiElements.forEach(el => {
            if (el) el.style.display = '';
        });
        
        // إضافة معلومات الخريطة على الصورة (اختياري)
        const finalCanvas = document.createElement('canvas');
        const ctx = finalCanvas.getContext('2d');
        
        finalCanvas.width = canvas.width;
        finalCanvas.height = canvas.height + 60; // مساحة إضافية للنص
        
        // رسم الصورة الأصلية
        ctx.fillStyle = '#0a1a2f';
        ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);
        ctx.drawImage(canvas, 0, 0);
        
        // إضافة معلومات الخريطة
        ctx.font = '12px Arial';
        ctx.fillStyle = '#7bc5e8';
        ctx.textAlign = 'center';
        const dateStr = new Date().toLocaleString('ar-EG');
        ctx.fillText(`GeoNex Maps | ${dateStr} | مركز: ${center.lat.toFixed(4)}°, ${center.lng.toFixed(4)}° | تكبير: ${zoom}`, finalCanvas.width/2, canvas.height + 25);
        
        // إضافة العلامة المائية
        ctx.font = 'bold 10px Arial';
        ctx.fillStyle = 'rgba(123, 197, 232, 0.5)';
        ctx.fillText('GeoNex Maps', finalCanvas.width - 80, finalCanvas.height - 10);
        
        // تحميل الصورة
        const link = document.createElement('a');
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        link.download = `GeoNex_Map_${timestamp}.png`;
        link.href = finalCanvas.toDataURL('image/png');
        link.click();
        
        showMessage('تم تصدير الخريطة بنجاح ✓');
        
    } catch (error) {
        console.error('Export error:', error);
        showMessage('حدث خطأ أثناء تصدير الخريطة', true);
        
        const uiElements = document.querySelectorAll('.custom-zoom-buttons, .top-buttons, .tools-bar, .drawing-tools, .map-info-panel, .scale-control, .leaflet-control-minimap');
        uiElements.forEach(el => {
            if (el) el.style.display = '';
        });
    }
}

// ========== تصدير الخريطة باستخدام Leaflet Image (بديل آخر) ==========
function exportMapViaLeaflet() {
    if (!map) {
        showMessage('الخريطة غير متاحة', true);
        return;
    }
    
    showMessage('جاري تصدير الخريطة...');
    
    // الحصول على إحداثيات الخريطة الحالية
    const center = map.getCenter();
    const zoom = map.getZoom();
    const bounds = map.getBounds();
    
    // استخدام خدمة خارجية للحصول على صورة الخريطة (Google Static Maps API بديل)
    // ملاحظة: هذه الطريقة تتطلب مفتاح API، لكنها تعمل كبديل
    
    // الحل: استخدام html2canvas مع تأخير لضمان تحميل جميع الطبقات
    setTimeout(async () => {
        try {
            const mapElement = document.getElementById('map');
            
            // إخفاء العناصر العائمة
            const elementsToHide = [
                '.custom-zoom-buttons', '.top-buttons', '.tools-bar', 
                '.drawing-tools', '.map-info-panel', '.scale-control', 
                '.leaflet-control-minimap', '.search-container'
            ];
            elementsToHide.forEach(selector => {
                const el = document.querySelector(selector);
                if (el) el.style.display = 'none';
            });
            
            // إضافة خلفية مؤقتة للخريطة
            const originalBg = mapElement.style.background;
            mapElement.style.background = '#0a1a2f';
            
            const canvas = await html2canvas(mapElement, {
                scale: 2,
                backgroundColor: '#0a1a2f',
                useCORS: true,
                allowTaint: false,
                logging: false
            });
            
            // استعادة الخلفية والعناصر
            mapElement.style.background = originalBg;
            elementsToHide.forEach(selector => {
                const el = document.querySelector(selector);
                if (el) el.style.display = '';
            });
            
            // تحميل الصورة
            const link = document.createElement('a');
            const now = new Date();
            const filename = `GeoNex_Map_${now.getFullYear()}-${now.getMonth()+1}-${now.getDate()}_${now.getHours()}-${now.getMinutes()}.png`;
            link.download = filename;
            link.href = canvas.toDataURL('image/png');
            link.click();
            
            showMessage('تم تصدير الخريطة بنجاح!');
            
        } catch (error) {
            console.error(error);
            showMessage('فشل تصدير الخريطة، حاول مرة أخرى', true);
            
            // إعادة العناصر
            const elementsToHide = [
                '.custom-zoom-buttons', '.top-buttons', '.tools-bar', 
                '.drawing-tools', '.map-info-panel', '.scale-control', 
                '.leaflet-control-minimap', '.search-container'
            ];
            elementsToHide.forEach(selector => {
                const el = document.querySelector(selector);
                if (el) el.style.display = '';
            });
        }
    }, 300);
}

// ========== ربط أزرار شريط الأدوات ==========
function bindToolsBarEvents() {
    // زر تصدير الخريطة - استخدم الدالة المناسبة
    const exportBtn = document.getElementById('exportMapBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportMapAsImage);
    }
    
    // زر ملء الشاشة
    const fullscreenBtn = document.getElementById('fullscreenBtn');
    if (fullscreenBtn) {
        fullscreenBtn.addEventListener('click', toggleFullscreen);
    }
    
    // زر قياس المساحة (سيتم ربطه في ملف area-measure.js)
    const measureAreaBtn = document.getElementById('measureAreaBtn');
    if (measureAreaBtn) {
        measureAreaBtn.addEventListener('click', () => {
            if (typeof toggleAreaMeasure === 'function') {
                toggleAreaMeasure();
            } else {
                showMessage('قياس المساحة قيد التطوير', true);
            }
        });
    }
    
    // زر جدول الطبقات
    const layerTableBtn = document.getElementById('layerTableBtn');
    if (layerTableBtn) {
        layerTableBtn.addEventListener('click', () => {
            const container = document.getElementById('layerTableContainer');
            if (container) {
                container.style.display = container.style.display === 'none' ? 'block' : 'none';
                if (typeof updateLayerTable === 'function') {
                    updateLayerTable();
                }
            }
        });
    }
}

// ========== وظيفة ملء الشاشة ==========
function toggleFullscreen() {
    const elem = document.documentElement;
    
    if (!document.fullscreenElement) {
        elem.requestFullscreen().catch(err => {
            showMessage(`خطأ في ملء الشاشة: ${err.message}`, true);
        });
        showMessage('وضع ملء الشاشة');
    } else {
        document.exitFullscreen();
        showMessage('الخروج من ملء الشاشة');
    }
}

// ========== دالة عرض الرسائل ==========
function showMessage(msg, isError = false) {
    const div = document.createElement('div');
    div.className = 'drawing-info';
    div.style.background = isError ? 'rgba(220, 53, 69, 0.9)' : 'rgba(44, 125, 160, 0.9)';
    div.innerHTML = `<i class="fas ${isError ? 'fa-exclamation-triangle' : 'fa-check-circle'}"></i> ${msg}`;
    document.body.appendChild(div);
    
    setTimeout(() => {
        div.remove();
    }, 2500);
}

// ========== التهيئة ==========
document.addEventListener('DOMContentLoaded', () => {
    bindToolsBarEvents();
});

// تصدير الدوال للاستخدام العام
window.exportMapAsImage = exportMapAsImage;
window.exportMapWithDrawings = exportMapWithDrawings;
window.exportMapViaLeaflet = exportMapViaLeaflet;
window.toggleFullscreen = toggleFullscreen;
window.showMessage = showMessage;
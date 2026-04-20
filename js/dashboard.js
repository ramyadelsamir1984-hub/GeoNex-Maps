// dashboard.js - لوحة التحكم الكاملة
// تم التعديل ليعمل بشكل صحيح مع النظام الحالي

let currentUserEmail = null;
let allBuildings = [];
let allDrawings = [];
let allPhotos = [];
let buildingTypeChart = null;
let activityChart = null;

// ========== التحقق من تسجيل الدخول ==========
function isLoggedIn() {
    return localStorage.getItem('currentUser') !== null;
}

function getUser() {
    const userEmail = localStorage.getItem('currentUser');
    if (!userEmail) return null;
    
    const users = JSON.parse(localStorage.getItem('geonex_users') || '[]');
    return users.find(u => u.email === userEmail);
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

// ========== تحميل البيانات ==========
function loadAllData() {
    currentUserEmail = localStorage.getItem('currentUser');
    
    if (!currentUserEmail) {
        window.location.href = 'login.html';
        return;
    }
    
    // تحميل الصور من localStorage
    const savedImages = localStorage.getItem(`mapImages_${currentUserEmail}`);
    if (savedImages) {
        allPhotos = JSON.parse(savedImages);
        // المباني هي الصور التي تحتوي على buildingInfo
        allBuildings = allPhotos.filter(p => p.buildingInfo !== null);
    } else {
        allPhotos = [];
        allBuildings = [];
    }
    
    // تحميل الرسومات
    const savedDrawings = localStorage.getItem(`geonex_drawings_${currentUserEmail}`);
    if (savedDrawings) {
        allDrawings = JSON.parse(savedDrawings);
    } else {
        allDrawings = [];
    }
    
    // تحديث الأعداد في الشريط الجانبي
    document.getElementById('buildingsCount').textContent = allBuildings.length;
    document.getElementById('drawingsCount').textContent = allDrawings.length;
    document.getElementById('photosCount').textContent = allPhotos.length;
    
    // عرض البيانات
    displayBuildings();
    displayDrawings();
    displayPhotos();
    displayStatistics();
}

// ========== عرض المباني ==========
function displayBuildings(searchTerm = '') {
    const container = document.getElementById('buildingsGrid');
    if (!container) return;
    
    let filtered = [...allBuildings];
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filtered = filtered.filter(b => 
            b.buildingInfo?.name?.toLowerCase().includes(term) ||
            b.buildingInfo?.type?.toLowerCase().includes(term) ||
            b.buildingInfo?.address?.toLowerCase().includes(term)
        );
    }
    
    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-building"></i>
                <p>لا توجد مباني مسجلة</p>
                <small>استخدم كاميرا المباني لتصوير المباني وإضافتها</small>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filtered.map(building => `
        <div class="building-card" onclick="showBuildingDetails(${building.id})">
            <img class="building-card-image" src="${building.imageData}" alt="${building.buildingInfo?.name || 'مبنى'}">
            <div class="building-card-info">
                <div class="building-card-name">${building.buildingInfo?.name || 'مبنى غير محدد'}</div>
                <div class="building-card-details">
                    <span><i class="fas fa-layer-group"></i> ${building.buildingInfo?.levels || '?'} دور</span>
                    <span><i class="fas fa-ruler-vertical"></i> ${building.buildingInfo?.height || '?'} م</span>
                    <span><i class="fas fa-tag"></i> ${building.buildingInfo?.type || '?'}</span>
                </div>
                <div class="building-card-address">
                    <i class="fas fa-map-marker-alt"></i> ${building.buildingInfo?.address || 'عنوان غير محدد'}
                </div>
                <div class="building-card-date">
                    <i class="fas fa-calendar-alt"></i> ${building.date || ''}
                </div>
            </div>
        </div>
    `).join('');
}

// ========== عرض الرسومات ==========
function displayDrawings() {
    const container = document.getElementById('drawingsList');
    if (!container) return;
    
    // تحديث الإحصائيات
    const points = allDrawings.filter(d => d.type === 'point').length;
    const lines = allDrawings.filter(d => d.type === 'line').length;
    const polygons = allDrawings.filter(d => d.type === 'polygon').length;
    const circles = allDrawings.filter(d => d.type === 'circle').length;
    
    const pointsEl = document.getElementById('totalPoints');
    const linesEl = document.getElementById('totalLines');
    const polygonsEl = document.getElementById('totalPolygons');
    const circlesEl = document.getElementById('totalCircles');
    
    if (pointsEl) pointsEl.textContent = points;
    if (linesEl) linesEl.textContent = lines;
    if (polygonsEl) polygonsEl.textContent = polygons;
    if (circlesEl) circlesEl.textContent = circles;
    
    if (allDrawings.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-draw-polygon"></i>
                <p>لا توجد رسومات على الخريطة</p>
                <small>استخدم أدوات الرسم لإضافة نقاط وخطوط ومضلعات</small>
            </div>
        `;
        return;
    }
    
    const typeIcons = {
        'point': 'fa-map-marker-alt',
        'line': 'fa-draw-polygon',
        'polygon': 'fa-shapes',
        'circle': 'fa-circle',
        'rectangle': 'fa-square'
    };
    
    const typeNames = {
        'point': 'نقطة',
        'line': 'خط',
        'polygon': 'مضلع',
        'circle': 'دائرة',
        'rectangle': 'مستطيل'
    };
    
    container.innerHTML = allDrawings.map((drawing, index) => `
        <div class="drawing-item">
            <div class="drawing-info">
                <i class="fas ${typeIcons[drawing.type]}"></i>
                <div class="drawing-details">
                    <h4>${typeNames[drawing.type]} #${index + 1}</h4>
                    <p>${drawing.createdAt ? new Date(drawing.createdAt).toLocaleString('ar-SA') : 'تاريخ غير محدد'}</p>
                </div>
            </div>
            <div class="drawing-coords">
                ${drawing.coordinates ? drawing.coordinates.substring(0, 50) + '...' : ''}
            </div>
        </div>
    `).join('');
}

// ========== عرض الصور ==========
function displayPhotos(filter = 'all') {
    const container = document.getElementById('photosGallery');
    if (!container) return;
    
    let filtered = [...allPhotos];
    if (filter === 'building') {
        filtered = filtered.filter(p => p.buildingInfo !== null);
    } else if (filter === 'photo') {
        filtered = filtered.filter(p => p.buildingInfo === null);
    }
    
    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-images"></i>
                <p>لا توجد صور</p>
                <small>قم بتصوير المباني أو إضافة صور من الكاميرا</small>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filtered.map(photo => `
        <div class="photo-card" onclick="showPhotoDetails(${photo.id})">
            <img src="${photo.imageData}" alt="صورة">
            <div class="photo-card-info">
                <div class="photo-card-title">${photo.buildingInfo?.name || 'صورة عادية'}</div>
                <div class="photo-card-date"><i class="fas fa-calendar-alt"></i> ${photo.date || ''}</div>
            </div>
        </div>
    `).join('');
}

// ========== عرض الإحصائيات ==========
function displayStatistics() {
    // إحصائيات عامة
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);
    
    const lastWeekCount = allPhotos.filter(p => {
        if (!p.date) return false;
        const photoDate = new Date(p.date);
        return photoDate > lastWeek;
    }).length;
    
    const statBuildings = document.getElementById('statBuildings');
    const statDrawings = document.getElementById('statDrawings');
    const statPhotos = document.getElementById('statPhotos');
    const statLastWeek = document.getElementById('statLastWeek');
    
    if (statBuildings) statBuildings.textContent = allBuildings.length;
    if (statDrawings) statDrawings.textContent = allDrawings.length;
    if (statPhotos) statPhotos.textContent = allPhotos.length;
    if (statLastWeek) statLastWeek.textContent = lastWeekCount;
    
    // إحصائيات أنواع المباني
    const buildingTypes = {};
    allBuildings.forEach(b => {
        const type = b.buildingInfo?.type || 'غير محدد';
        buildingTypes[type] = (buildingTypes[type] || 0) + 1;
    });
    
    // رسم المخطط الدائري
    const ctx = document.getElementById('buildingTypeChart')?.getContext('2d');
    if (ctx && Object.keys(buildingTypes).length > 0) {
        if (buildingTypeChart) buildingTypeChart.destroy();
        buildingTypeChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: Object.keys(buildingTypes),
                datasets: [{
                    data: Object.values(buildingTypes),
                    backgroundColor: ['#ffaa00', '#4ade80', '#7bc5e8', '#ff4444', '#a855f7', '#f97316'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { position: 'bottom', labels: { color: 'white', font: { size: 11 } } }
                }
            }
        });
    } else if (ctx) {
        // عرض رسالة إذا لم توجد بيانات
        ctx.canvas.parentElement.innerHTML = '<div class="empty-state" style="padding:40px"><i class="fas fa-chart-pie"></i><p>لا توجد بيانات كافية لعرض المخطط</p></div>';
    }
    
    // النشاط الشهري
    const monthlyData = {};
    allPhotos.forEach(p => {
        if (p.date) {
            try {
                const month = new Date(p.date).toLocaleString('ar', { month: 'short' });
                monthlyData[month] = (monthlyData[month] || 0) + 1;
            } catch(e) {}
        }
    });
    
    const chartCtx = document.getElementById('activityChart')?.getContext('2d');
    if (chartCtx && Object.keys(monthlyData).length > 0) {
        if (activityChart) activityChart.destroy();
        activityChart = new Chart(chartCtx, {
            type: 'line',
            data: {
                labels: Object.keys(monthlyData),
                datasets: [{
                    label: 'عدد الإضافات',
                    data: Object.values(monthlyData),
                    borderColor: '#7bc5e8',
                    backgroundColor: 'rgba(123, 197, 232, 0.1)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { labels: { color: 'white' } }
                },
                scales: {
                    y: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } },
                    x: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } }
                }
            }
        });
    } else if (chartCtx) {
        chartCtx.canvas.parentElement.innerHTML = '<div class="empty-state" style="padding:40px"><i class="fas fa-chart-line"></i><p>لا توجد بيانات كافية لعرض المخطط</p></div>';
    }
    
    // تقرير تفصيلي
    const reportBody = document.getElementById('reportTableBody');
    if (reportBody) {
        const lastBuildingDate = allBuildings[0]?.date || '-';
        const lastDrawingDate = allDrawings[0]?.createdAt ? new Date(allDrawings[0].createdAt).toLocaleString('ar-SA') : '-';
        const lastPhotoDate = allPhotos[0]?.date || '-';
        
        reportBody.innerHTML = `
            <tr>
                <td><i class="fas fa-building"></i> المباني المسجلة</td>
                <td>${allBuildings.length}</td>
                <td>${lastBuildingDate}</td>
                <td><button class="view-btn" onclick="switchToTab('buildings')">عرض</button></td>
            </tr>
            <tr>
                <td><i class="fas fa-draw-polygon"></i> الرسومات</td>
                <td>${allDrawings.length}</td>
                <td>${lastDrawingDate}</td>
                <td><button class="view-btn" onclick="switchToTab('drawings')">عرض</button></td>
            </tr>
            <tr>
                <td><i class="fas fa-images"></i> الصور المضافة</td>
                <td>${allPhotos.length}</td>
                <td>${lastPhotoDate}</td>
                <td><button class="view-btn" onclick="switchToTab('photos')">عرض</button></td>
            </tr>
        `;
    }
}

// ========== التبديل بين التبويبات ==========
function switchToTab(tabName) {
    // تحديث التبويب النشط في الشريط الجانبي
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-tab') === tabName) {
            item.classList.add('active');
        }
    });
    
    // إخفاء جميع المحتويات
    document.getElementById('buildingsTab').style.display = 'none';
    document.getElementById('drawingsTab').style.display = 'none';
    document.getElementById('photosTab').style.display = 'none';
    document.getElementById('statsTab').style.display = 'none';
    
    // إظهار المحتوى المحدد
    if (tabName === 'buildings') document.getElementById('buildingsTab').style.display = 'block';
    if (tabName === 'drawings') document.getElementById('drawingsTab').style.display = 'block';
    if (tabName === 'photos') document.getElementById('photosTab').style.display = 'block';
    if (tabName === 'stats') document.getElementById('statsTab').style.display = 'block';
}

// ========== عرض تفاصيل المبنى ==========
function showBuildingDetails(id) {
    const building = allBuildings.find(b => b.id === id);
    if (!building) return;
    
    const modal = document.getElementById('buildingModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    
    if (!modal || !modalTitle || !modalBody) return;
    
    modalTitle.innerHTML = `<i class="fas fa-building"></i> ${building.buildingInfo?.name || 'تفاصيل المبنى'}`;
    
    modalBody.innerHTML = `
        <img src="${building.imageData}" alt="صورة المبنى">
        <table class="modal-details-table">
            <tr><td><i class="fas fa-tag"></i> نوع المبنى</td><td>${building.buildingInfo?.type || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-layer-group"></i> عدد الأدوار</td><td>${building.buildingInfo?.levels || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-ruler-vertical"></i> الارتفاع</td><td>${building.buildingInfo?.height || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-church"></i> مواد البناء</td><td>${building.buildingInfo?.material || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-home"></i> شكل السقف</td><td>${building.buildingInfo?.roofShape || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-chart-area"></i> المساحة</td><td>${building.buildingInfo?.area || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-calendar-alt"></i> سنة البناء</td><td>${building.buildingInfo?.yearBuilt || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-briefcase"></i> الاستخدام</td><td>${building.buildingInfo?.usage || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-map-marker-alt"></i> العنوان</td><td>${building.buildingInfo?.address || 'غير محدد'}</td></tr>
            <tr><td><i class="fas fa-clock"></i> تاريخ الإضافة</td><td>${building.date || 'غير محدد'}</td></tr>
        </table>
        <div style="margin-top:15px; text-align:center;">
            <button onclick="window.location.href='map.html'" style="background:#2c7da0; border:none; padding:8px 20px; border-radius:25px; color:white; cursor:pointer;">
                <i class="fas fa-map"></i> عرض على الخريطة
            </button>
        </div>
    `;
    
    modal.style.display = 'flex';
}

// ========== عرض تفاصيل الصورة ==========
function showPhotoDetails(id) {
    const photo = allPhotos.find(p => p.id === id);
    if (!photo) return;
    
    const modal = document.getElementById('buildingModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    
    if (!modal || !modalTitle || !modalBody) return;
    
    modalTitle.innerHTML = `<i class="fas fa-image"></i> ${photo.buildingInfo?.name || 'تفاصيل الصورة'}`;
    
    modalBody.innerHTML = `
        <img src="${photo.imageData}" alt="صورة">
        ${photo.buildingInfo ? `
            <table class="modal-details-table">
                <tr><td><i class="fas fa-tag"></i> نوع المبنى</td><td>${photo.buildingInfo.type || 'غير محدد'}</td></tr>
                <tr><td><i class="fas fa-layer-group"></i> عدد الأدوار</td><td>${photo.buildingInfo.levels || 'غير محدد'}</td></tr>
                <tr><td><i class="fas fa-ruler-vertical"></i> الارتفاع</td><td>${photo.buildingInfo.height || 'غير محدد'}</td></tr>
                <tr><td><i class="fas fa-map-marker-alt"></i> العنوان</td><td>${photo.buildingInfo.address || 'غير محدد'}</td></tr>
            </table>
        ` : '<p style="text-align:center;color:#7bc5e8;padding:20px;">📷 صورة عادية بدون بيانات مبنى</p>'}
        <div style="margin-top:15px; text-align:center;">
            <button onclick="window.location.href='map.html'" style="background:#2c7da0; border:none; padding:8px 20px; border-radius:25px; color:white; cursor:pointer;">
                <i class="fas fa-map"></i> عرض على الخريطة
            </button>
        </div>
    `;
    
    modal.style.display = 'flex';
}

// ========== إغلاق المودال ==========
function closeModal() {
    const modal = document.getElementById('buildingModal');
    if (modal) modal.style.display = 'none';
}

// ========== إعداد مستمعات الأحداث ==========
function setupEventListeners() {
    // أزرار التبويبات
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            const tabName = item.getAttribute('data-tab');
            if (tabName) switchToTab(tabName);
        });
    });
    
    // بحث المباني
    const searchInput = document.getElementById('searchBuilding');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            displayBuildings(e.target.value);
        });
    }
    
    // فلتر الصور
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            displayPhotos(btn.getAttribute('data-filter'));
        });
    });
    
    // زر تسجيل الخروج
    const logoutBtn = document.getElementById('logoutDashboardBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            logout();
        });
    }
    
    // إغلاق المودال عند النقر على الـ close أو خارج المودال
    const modal = document.getElementById('buildingModal');
    const closeBtn = document.querySelector('.modal-close');
    
    if (closeBtn) {
        closeBtn.onclick = closeModal;
    }
    
    if (modal) {
        modal.onclick = (e) => {
            if (e.target === modal) closeModal();
        };
    }
}

// ========== التهيئة عند تحميل الصفحة ==========
document.addEventListener('DOMContentLoaded', () => {
    // التحقق من تسجيل الدخول
    if (!isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }
    
    loadAllData();
    setupEventListeners();
});

// تصدير الدوال العالمية للاستخدام من HTML
window.showBuildingDetails = showBuildingDetails;
window.showPhotoDetails = showPhotoDetails;
window.switchToTab = switchToTab;
window.closeModal = closeModal;
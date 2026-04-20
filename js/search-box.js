// search-box.js - نظام البحث عن الأماكن

let searchControl = null;
let currentSearchMarker = null;

// تهيئة نظام البحث
function initSearchBox() {
    const searchBtn = document.getElementById('searchLocationBtn');
    const searchContainer = document.getElementById('searchContainer');
    const closeSearchBtn = document.getElementById('closeSearchBtn');
    const searchInput = document.getElementById('searchInput');
    
    console.log('initSearchBox called', { searchBtn: !!searchBtn, searchContainer: !!searchContainer });
    
    if (!searchBtn || !searchContainer) {
        console.error('عناصر البحث غير موجودة');
        return;
    }
    
    // إزالة المستمعات القديمة لتجنب التكرار
    const newSearchBtn = searchBtn.cloneNode(true);
    searchBtn.parentNode.replaceChild(newSearchBtn, searchBtn);
    
    // فتح نافذة البحث
    newSearchBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        console.log('Search button clicked');
        if (searchContainer.style.display === 'none' || searchContainer.style.display === '') {
            searchContainer.style.display = 'block';
            if (searchInput) searchInput.focus();
        } else {
            searchContainer.style.display = 'none';
        }
    });
    
    // إغلاق نافذة البحث
    if (closeSearchBtn) {
        const newCloseBtn = closeSearchBtn.cloneNode(true);
        closeSearchBtn.parentNode.replaceChild(newCloseBtn, closeSearchBtn);
        newCloseBtn.addEventListener('click', () => {
            searchContainer.style.display = 'none';
        });
    }
    
    // البحث عند الكتابة
    if (searchInput) {
        const newSearchInput = searchInput.cloneNode(true);
        searchInput.parentNode.replaceChild(newSearchInput, searchInput);
        
        newSearchInput.addEventListener('input', debounce(function() {
            const query = this.value.trim();
            console.log('Search input:', query);
            if (query.length > 2) {
                searchLocation(query);
            } else if (query.length === 0) {
                clearSearchResults();
            }
        }, 500));
        
        // البحث عند الضغط على Enter
        newSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const query = newSearchInput.value.trim();
                if (query.length > 0) {
                    searchLocation(query);
                }
            }
        });
    }
    
    // إغلاق النافذة عند النقر خارجها
    document.addEventListener('click', (e) => {
        if (searchContainer && newSearchBtn) {
            if (!searchContainer.contains(e.target) && !newSearchBtn.contains(e.target)) {
                searchContainer.style.display = 'none';
            }
        }
    });
}

// دالة منع التكرار (debounce)
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func.apply(this, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// البحث عن موقع باستخدام Nominatim API (OpenStreetMap)
async function searchLocation(query) {
    const resultsContainer = document.getElementById('searchResults');
    if (!resultsContainer) return;
    
    console.log('Searching for:', query);
    
    // عرض حالة التحميل
    resultsContainer.innerHTML = `
        <div class="search-result-item" style="justify-content: center;">
            <i class="fas fa-spinner fa-spin"></i>
            <span>جاري البحث...</span>
        </div>
    `;
    
    try {
        // استخدام API مفتوح للبحث عن الأماكن
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=10&accept-language=ar`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('Search results:', data);
        
        if (data && data.length > 0) {
            displaySearchResults(data);
        } else {
            resultsContainer.innerHTML = `
                <div class="empty-results">
                    <i class="fas fa-search"></i>
                    <p>لا توجد نتائج لـ "${query}"</p>
                    <small>حاول بكلمات أخرى</small>
                </div>
            `;
        }
    } catch (error) {
        console.error('Search error:', error);
        resultsContainer.innerHTML = `
            <div class="empty-results">
                <i class="fas fa-exclamation-triangle"></i>
                <p>حدث خطأ في البحث</p>
                <small>يرجى المحاولة مرة أخرى</small>
            </div>
        `;
    }
}

// عرض نتائج البحث
function displaySearchResults(results) {
    const resultsContainer = document.getElementById('searchResults');
    if (!resultsContainer) return;
    
    resultsContainer.innerHTML = results.map(result => `
        <div class="search-result-item" onclick="goToLocation(${result.lat}, ${result.lon}, '${escapeHtml(result.display_name)}')">
            <i class="fas fa-map-marker-alt"></i>
            <div class="result-info">
                <div class="result-name">${getDisplayName(result)}</div>
                <div class="result-address">${getAddress(result)}</div>
            </div>
            <div class="result-coord">
                ${parseFloat(result.lat).toFixed(4)}°, ${parseFloat(result.lon).toFixed(4)}°
            </div>
        </div>
    `).join('');
}

// الحصول على اسم الموقع للعرض
function getDisplayName(result) {
    if (result.name) return result.name;
    if (result.display_name) {
        const parts = result.display_name.split(',');
        return parts[0];
    }
    return 'موقع';
}

// الحصول على العنوان
function getAddress(result) {
    if (result.address) {
        const addr = [];
        if (result.address.city) addr.push(result.address.city);
        if (result.address.town) addr.push(result.address.town);
        if (result.address.village) addr.push(result.address.village);
        if (result.address.country) addr.push(result.address.country);
        if (addr.length > 0) return addr.join(', ');
    }
    
    if (result.display_name) {
        const parts = result.display_name.split(',');
        return parts.slice(1, 4).join(', ');
    }
    return '';
}

// الانتقال إلى الموقع على الخريطة
function goToLocation(lat, lng, name) {
    if (typeof map === 'undefined' || !map) {
        console.error('الخريطة غير موجودة');
        showSearchMessage('الخريطة لم يتم تحميلها بعد');
        return;
    }
    
    console.log('Going to location:', lat, lng, name);
    
    // إزالة العلامة السابقة إذا وجدت
    if (currentSearchMarker) {
        map.removeLayer(currentSearchMarker);
    }
    
    // تحويل الإحداثيات إلى أرقام
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    
    // الانتقال إلى الموقع
    map.setView([latitude, longitude], 15);
    
    // إضافة علامة للموقع
    currentSearchMarker = L.marker([latitude, longitude]).addTo(map);
    currentSearchMarker.bindPopup(`
        <div style="direction: rtl; text-align: center;">
            <strong><i class="fas fa-search-location"></i> موقع البحث</strong><br>
            ${escapeHtml(name)}<br>
            <small>${latitude.toFixed(6)}°, ${longitude.toFixed(6)}°</small>
        </div>
    `).openPopup();
    
    // إخفاء نافذة البحث
    const searchContainer = document.getElementById('searchContainer');
    if (searchContainer) {
        searchContainer.style.display = 'none';
    }
    
    // إزالة العلامة بعد 10 ثواني
    setTimeout(() => {
        if (currentSearchMarker) {
            map.removeLayer(currentSearchMarker);
            currentSearchMarker = null;
        }
    }, 10000);
    
    // عرض رسالة تأكيد
    showSearchMessage(`تم الانتقال إلى: ${getDisplayName({display_name: name})}`);
}

// مسح نتائج البحث
function clearSearchResults() {
    const resultsContainer = document.getElementById('searchResults');
    if (resultsContainer) {
        resultsContainer.innerHTML = `
            <div class="empty-results">
                <i class="fas fa-search"></i>
                <p>✏️ اكتب كلمة للبحث عن الأماكن...</p>
            </div>
        `;
    }
}

// عرض رسالة مؤقتة
function showSearchMessage(message) {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'drawing-info';
    msgDiv.style.background = 'rgba(44, 125, 160, 0.9)';
    msgDiv.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
    document.body.appendChild(msgDiv);
    
    setTimeout(() => {
        msgDiv.remove();
    }, 2000);
}

// دالة لمنع حقن HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// تصدير الدوال للاستخدام العام
window.goToLocation = goToLocation;
window.searchLocation = searchLocation;

// تهيئة البحث بعد تحميل الصفحة والخريطة
document.addEventListener('DOMContentLoaded', () => {
    // تأخير التهيئة قليلاً لضمان تحميل الخريطة
    setTimeout(() => {
        initSearchBox();
    }, 1000);
});
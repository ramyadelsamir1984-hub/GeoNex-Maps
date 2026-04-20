(function () {
    'use strict';

    let progress = 0;
    const fillBar = document.getElementById('progressFill');
    const percentSpan = document.getElementById('progressPercent');
    const statusSpan = document.getElementById('loadingStatus');

    // إجمالي الوقت = 6 ثواني (أبطأ)
    const totalDuration = 6000; // 6 seconds
    const startTime = Date.now();

    const messages = [
        'تشغيل النظام',
        'تحميل الخرائط',
        'تجهيز الكاميرا',
        'مرحباً بك في GeoField'
    ];

    function updateProgress() {
        const elapsed = Date.now() - startTime;
        progress = Math.min(100, (elapsed / totalDuration) * 100);

        fillBar.style.width = progress + '%';
        percentSpan.textContent = Math.floor(progress);

        if (progress < 25) {
            statusSpan.textContent = messages[0];
        } else if (progress < 50) {
            statusSpan.textContent = messages[1];
        } else if (progress < 80) {
            statusSpan.textContent = messages[2];
        } else {
            statusSpan.textContent = messages[3];
        }

        if (progress >= 100) {
            clearInterval(timer);
            setTimeout(() => {
                const splash = document.querySelector('.splash-screen');
                splash.style.opacity = '0';
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 400);
            }, 300);
        }
    }

    // تحديث كل 30ms عشان يكون أبطأ وأسلس
    const timer = setInterval(updateProgress, 30);

    window.addEventListener('load', () => {
        const elapsed = Date.now() - startTime;
        if (elapsed < totalDuration) {
            const remaining = totalDuration - elapsed;
            setTimeout(() => {
                if (progress < 100) {
                    progress = 100;
                    fillBar.style.width = '100%';
                    percentSpan.textContent = '100';
                    statusSpan.textContent = messages[3];
                    setTimeout(() => {
                        document.querySelector('.splash-screen').style.opacity = '0';
                        setTimeout(() => {
                            window.location.href = 'login.html';
                        }, 400);
                    }, 300);
                }
            }, remaining);
        }
    });
})();
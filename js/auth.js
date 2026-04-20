// auth.js - نظام المصادقة الكامل لـ GeoNex Maps

const AUTH_KEY = 'geonex_current_user';
const USERS_KEY = 'geonex_users';

const Auth = {
    // تسجيل الدخول
    login(email, password) {
        const users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            const sessionUser = {
                email: user.email,
                name: user.name,
                loginTime: new Date().toISOString()
            };
            localStorage.setItem(AUTH_KEY, JSON.stringify(sessionUser));
            localStorage.setItem('currentUser', email);
            return true;
        }
        return false;
    },

    // تسجيل الخروج
    logout() {
        localStorage.removeItem(AUTH_KEY);
        localStorage.removeItem('currentUser');
        window.location.href = 'login.html';
    },

    // التحقق من حالة تسجيل الدخول
    isLoggedIn() {
        return localStorage.getItem(AUTH_KEY) !== null;
    },

    // الحصول على بيانات المستخدم الحالي
    getUser() {
        const sessionUser = JSON.parse(localStorage.getItem(AUTH_KEY));
        if (!sessionUser) return null;
        
        const users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        const fullUser = users.find(u => u.email === sessionUser.email);
        
        return fullUser || sessionUser;
    },

    // الحصول على اسم المستخدم الحالي
    getUserName() {
        const user = this.getUser();
        return user ? (user.name || user.email.split('@')[0]) : 'مستخدم';
    },

    // الحصول على البريد الإلكتروني للمستخدم الحالي
    getUserEmail() {
        const sessionUser = JSON.parse(localStorage.getItem(AUTH_KEY));
        return sessionUser ? sessionUser.email : null;
    },

    // تسجيل مستخدم جديد
    register(name, email, password) {
        const users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        
        // التحقق من وجود المستخدم
        if (users.find(u => u.email === email)) {
            return false; // المستخدم موجود بالفعل
        }
        
        // إضافة المستخدم الجديد
        const newUser = {
            id: Date.now(),
            name: name,
            email: email,
            password: password,
            createdAt: new Date().toISOString()
        };
        
        users.push(newUser);
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
        
        // تسجيل الدخول تلقائياً
        localStorage.setItem(AUTH_KEY, JSON.stringify({
            email: email,
            name: name,
            loginTime: new Date().toISOString()
        }));
        localStorage.setItem('currentUser', email);
        
        return true;
    },

    // التحقق من وجود البريد الإلكتروني
    emailExists(email) {
        const users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        return users.some(u => u.email === email);
    },

    // إعادة تعيين كلمة المرور
    resetPassword(email, newPassword) {
        let users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        const userIndex = users.findIndex(u => u.email === email);
        
        if (userIndex !== -1) {
            users[userIndex].password = newPassword;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            return true;
        }
        return false;
    },

    // تغيير كلمة المرور للمستخدم الحالي
    changePassword(oldPassword, newPassword) {
        const currentUser = this.getUser();
        if (!currentUser) return false;
        
        if (currentUser.password !== oldPassword) return false;
        
        let users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        const userIndex = users.findIndex(u => u.email === currentUser.email);
        
        if (userIndex !== -1) {
            users[userIndex].password = newPassword;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            
            // تحديث الجلسة
            const sessionUser = JSON.parse(localStorage.getItem(AUTH_KEY));
            if (sessionUser) {
                localStorage.setItem(AUTH_KEY, JSON.stringify({
                    ...sessionUser,
                    loginTime: new Date().toISOString()
                }));
            }
            return true;
        }
        return false;
    },

    // تحديث بيانات المستخدم
    updateProfile(name, profileImage) {
        const currentUser = this.getUser();
        if (!currentUser) return false;
        
        let users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        const userIndex = users.findIndex(u => u.email === currentUser.email);
        
        if (userIndex !== -1) {
            if (name) users[userIndex].name = name;
            if (profileImage) users[userIndex].profileImage = profileImage;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            
            // تحديث الجلسة
            const sessionUser = JSON.parse(localStorage.getItem(AUTH_KEY));
            if (sessionUser && name) {
                sessionUser.name = name;
                localStorage.setItem(AUTH_KEY, JSON.stringify(sessionUser));
            }
            return true;
        }
        return false;
    },

    // حذف حساب المستخدم
    deleteAccount() {
        const currentUser = this.getUser();
        if (!currentUser) return false;
        
        let users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        const newUsers = users.filter(u => u.email !== currentUser.email);
        localStorage.setItem(USERS_KEY, JSON.stringify(newUsers));
        
        // حذف بيانات المستخدم من التطبيق
        localStorage.removeItem(`mapImages_${currentUser.email}`);
        localStorage.removeItem(`geonex_drawings_${currentUser.email}`);
        localStorage.removeItem(`profileImage_${currentUser.email}`);
        
        this.logout();
        return true;
    },

    // الحصول على جميع المستخدمين (للاستخدام الإداري)
    getAllUsers() {
        return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    },

    // التحقق من صحة البريد الإلكتروني
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    // التحقق من صحة كلمة المرور (8 أحرف على الأقل)
    validatePassword(password) {
        return password && password.length >= 6;
    },

    // التحقق من صحة الاسم
    validateName(name) {
        return name && name.trim().length >= 2;
    }
};

// تصدير Auth للاستخدام العام
window.Auth = Auth;

// دالة مساعدة للتحقق من المصادقة عند تحميل الصفحات المحمية
function requireAuth() {
    if (!Auth.isLoggedIn()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// دالة مساعدة لإظهار رسائل الخطأ
function showAuthError(message) {
    const errorDiv = document.getElementById('authError');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 3000);
    } else {
        alert(message);
    }
}

// دالة مساعدة لإظهار رسائل النجاح
function showAuthSuccess(message) {
    const successDiv = document.getElementById('authSuccess');
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.style.display = 'block';
        setTimeout(() => {
            successDiv.style.display = 'none';
        }, 3000);
    } else {
        console.log(message);
    }
}

window.requireAuth = requireAuth;
window.showAuthError = showAuthError;
window.showAuthSuccess = showAuthSuccess;